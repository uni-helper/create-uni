import type { Buffer } from 'node:buffer'
import type { Key } from 'node:readline'
import type { Surface } from './render'
import { spawn } from 'node:child_process'
import process from 'node:process'
import { emitKeypressEvents } from 'node:readline'
import { PassThrough } from 'node:stream'
import { StringDecoder } from 'node:string_decoder'
import { createTerminal } from '@simon_he/vue-tui/core'
import { Cancelled } from './onCancel'

import { clip, renderRow, styles } from './render'

export interface Screen {
  // 有动画时返回距下一帧的毫秒数。
  draw: (s: Surface) => number | void
  key: (text: string, key: Key) => void
  wheel?: (x: number, y: number, delta: number) => void
  paste?: (text: string) => void
}

export async function openTerminal<T>(setup: (finish: (result: T) => void) => Screen): Promise<T> {
  const { stdin, stdout } = process
  if (!stdin.isTTY || !stdout.isTTY)
    throw new Error('交互模式需要终端。请在终端运行，或使用 npm create uni my-app 通过参数创建项目。')

  const term = createTerminal({ cols: stdout.columns || 80, rows: stdout.rows || 24 })
  const keyboard = new PassThrough()
  const decoder = new StringDecoder('utf8')
  const wasRaw = stdin.isRaw
  let hits: { x: number, y: number, width: number, click: () => void }[] = []
  let previous: string[] = []
  let pending = ''
  let paste: string | undefined
  let escapeTimer: ReturnType<typeof setTimeout> | undefined
  let frameTimer: ReturnType<typeof setTimeout> | undefined
  let screen: Screen
  let stopped = false
  let linkError = ''
  let fail: (error: unknown) => void

  function openUrl(url: string) {
    const windows = process.platform === 'win32'
    const command = windows ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open'
    const args = windows ? ['url.dll,FileProtocolHandler', url] : [url]
    const child = spawn(command, args, { stdio: 'ignore', windowsHide: true })
    function showError() {
      dispatch(() => {
        linkError = `无法打开浏览器：${url}`
      })
    }
    child.once('error', showError)
    child.once('exit', (code) => {
      if (code !== 0)
        showError()
    })
    child.unref()
  }

  function paint() {
    clearTimeout(frameTimer)
    const { cols, rows } = term.size()
    const boundaries = new Set<number>()
    hits = []
    term.clear()
    const nextFrameMs = screen.draw({
      cols,
      rows,
      text(x, y, width, value, tone = 'plain', click) {
        width = Math.min(cols - x, width)
        if (x < 0 || y < 0 || y >= rows || width <= 0)
          return
        boundaries.add(y * cols + x)
        boundaries.add(y * cols + x + width)
        const style = styles[tone]
        term.fill(x, y, width, 1, ' ', style)
        term.write(clip(value, width), { x, y, style })
        if (click) {
          hits.push({ x, y, width, click })
        }
        else if ('href' in style && style.href) {
          const url = style.href
          hits.push({ x, y, width, click: () => openUrl(url) })
        }
      },
      overlay(x, y, w, h) {
        hits = []
        term.clear(x, y, w, h)
      },
    })
    if (linkError) {
      term.fill(0, rows - 1, cols, 1, ' ', styles.warning)
      term.write(clip(linkError, cols), { x: 0, y: rows - 1, style: styles.warning })
      hits = hits.filter(hit => hit.y !== rows - 1)
    }
    term.commit()
    // 只发送改变的行，并跳过宽字符的续格，避免在中文后额外输出空格。
    let output = ''
    for (let y = 0; y < rows; y++) {
      const row = renderRow(term.getRow(y), boundaries, y * cols)
      if (previous[y] !== row) {
        previous[y] = row
        output += `\x1B[${y + 1};1H${row}\x1B[0m`
      }
    }
    if (output)
      stdout.write(output)
    if (nextFrameMs !== undefined)
      frameTimer = setTimeout(dispatch, nextFrameMs)
  }

  function dispatch(action?: () => void) {
    if (stopped)
      return
    try {
      action?.()
      if (!stopped)
        paint()
    }
    catch (error) {
      stopped = true
      fail(error)
    }
  }

  function onKey(text: string, key: Key) {
    dispatch(() => {
      if (key.ctrl && (key.name === 'c' || key.name === 'd'))
        throw new Cancelled()
      screen.key(text || '', key)
    })
  }

  // 鼠标和括号粘贴与键盘共用 stdin。先拆出完整报告，再把普通按键交给 readline。
  const pasteStart = '\x1B[200~'
  const pasteEnd = '\x1B[201~'
  function onData(chunk: Buffer | string) {
    linkError = ''
    clearTimeout(escapeTimer)
    pending += typeof chunk === 'string' ? chunk : decoder.write(chunk)
    while (pending && !stopped) {
      if (paste !== undefined) {
        const end = pending.indexOf(pasteEnd)
        if (end < 0) {
          const keep = Math.max(0, pending.length - pasteEnd.length + 1)
          paste += pending.slice(0, keep)
          pending = pending.slice(keep)
          return
        }
        const value = paste + pending.slice(0, end)
        paste = undefined
        pending = pending.slice(end + pasteEnd.length)
        dispatch(() => screen.paste?.(value))
        continue
      }
      if (pending.startsWith(pasteStart)) {
        paste = ''
        pending = pending.slice(pasteStart.length)
        continue
      }
      const report = pending.startsWith('\x1B[<') ? pending.slice(3) : undefined
      const mouse = report && /^(\d+);(\d+);(\d+)(M)/i.exec(report)
      if (mouse) {
        pending = pending.slice(3 + mouse[0].length)
        const [button, x, y] = [+mouse[1], +mouse[2] - 1, +mouse[3] - 1]
        if (mouse[4] === 'M') {
          dispatch(() => {
            if (button === 64 || button === 65)
              screen.wheel?.(x, y, button === 64 ? -1 : 1)
            if (button === 0)
              hits.find(h => h.y === y && x >= h.x && x < h.x + h.width)?.click()
          })
        }
        continue
      }
      if (pasteStart.startsWith(pending) || (report !== undefined && /^[\d;]*$/.test(report))) {
        escapeTimer = setTimeout(() => {
          const rest = pending
          pending = ''
          if (rest === '\x1B')
            onKey(rest, { name: 'escape' })
          else
            keyboard.write(rest)
        }, 70)
        return
      }
      const next = pending.indexOf('\x1B', 1)
      keyboard.write(next < 0 ? pending : pending.slice(0, next))
      pending = next < 0 ? '' : pending.slice(next)
    }
  }

  function resize() {
    dispatch(() => {
      previous = []
      term.resize(stdout.columns || 80, stdout.rows || 24)
    })
  }
  function cancel() {
    stopped = true
    fail(new Cancelled())
  }

  try {
    return await new Promise<T>((resolve, reject) => {
      fail = reject
      screen = setup((result) => {
        stopped = true
        resolve(result)
      })
      emitKeypressEvents(keyboard)
      keyboard.on('keypress', onKey)
      stdin.setRawMode(true)
      stdin.on('data', onData)
      stdin.resume()
      stdin.once('end', cancel)
      for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.once(signal, cancel)
      stdout.on('resize', resize)
      stdout.write('\x1B[?1049h\x1B[?7l\x1B[?25l\x1B[?1000h\x1B[?1006h\x1B[?2004h\x1B[2J')
      paint()
    })
  }
  finally {
    clearTimeout(frameTimer)
    clearTimeout(escapeTimer)
    keyboard.destroy()
    stdin.off('data', onData)
    stdin.off('end', cancel)
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.off(signal, cancel)
    stdout.off('resize', resize)
    stdin.setRawMode(wasRaw)
    stdin.pause()
    term.dispose()
    stdout.write('\x1B[0m\x1B[?2004l\x1B[?1006l\x1B[?1000l\x1B[?25h\x1B[?7h\x1B[?1049l')
  }
}
