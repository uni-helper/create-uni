import type { Cell, Style } from '@simon_he/vue-tui/core'
import process from 'node:process'
import { charCellWidth, createTerminal } from '@simon_he/vue-tui/core'

export type Tone = 'plain' | 'title' | 'muted' | 'accent' | 'active' | 'formFocus' | 'button' | 'warning'
export const styles: Record<Tone, Style> = {
  plain: {},
  title: { bold: true },
  muted: { dim: true },
  accent: { fg: 'green', bold: true },
  active: { inverse: true, bold: true },
  formFocus: { inverse: true },
  button: { bg: 'green', fg: 'black', bold: true },
  warning: { fg: 'yellow', bold: true },
}

function sgr(style: Style) {
  const codes = [0]
  if (style.bold)
    codes.push(1)
  if (style.dim)
    codes.push(2)
  if (style.inverse || (process.env.NO_COLOR && style.bg))
    codes.push(7)
  if (!process.env.NO_COLOR) {
    if (style.bg === 'green')
      codes.push(42)
    if (style.fg === 'black')
      codes.push(30)
    if (style.fg === 'green')
      codes.push(32)
    if (style.fg === 'yellow')
      codes.push(33)
  }
  return `\x1B[${codes.join(';')}m`
}

export function renderRow(cells: readonly Cell[], boundaries?: Set<number>, offset = 0) {
  let row = ''
  let lastStyle: Style | undefined
  for (let x = 0; x < cells.length; x++) {
    const cell = cells[x]
    if (cell.continuation)
      continue
    // 各区域按缓冲区的绝对列起笔，防止终端字宽差异把后面的分隔线推偏。
    if (x > 0 && boundaries?.has(offset + x))
      row += `\x1B[${x + 1}G`
    if (cell.style !== lastStyle) {
      row += sgr(cell.style)
      lastStyle = cell.style
    }
    row += cell.ch
  }
  return row
}

function textWidth(text: string) {
  return Array.from(text).reduce((total, ch) => total + charCellWidth(ch), 0)
}

// 完成面板直接写入终端历史，长命令由终端自然折行，便于退出后复制。
export function printTerminalLines(lines: { text: string, tone: Tone }[]) {
  const widths = lines.map(line => textWidth(line.text))
  const term = createTerminal({ cols: Math.max(1, ...widths), rows: lines.length })
  try {
    lines.forEach(({ text, tone }, y) => term.write(text, { x: 0, y, style: styles[tone] }))
    term.commit()
    const rows = lines.map((_, y) => renderRow(term.getRow(y).slice(0, widths[y])))
    process.stdout.write(`${rows.join('\x1B[0m\n')}\x1B[0m\n`)
  }
  finally {
    term.dispose()
  }
}

export function centerLabel(text: string, width: number) {
  const cells = textWidth(text)
  const padding = Math.max(0, Math.floor((width - cells) / 2))
  return ' '.repeat(padding) + text
}

export function clip(text: string, width: number, tail = false) {
  const chars = Array.from(text)
  if (tail)
    chars.reverse()
  const visible = []
  for (const ch of chars) {
    if (ch < ' ' || ch === '\x7F')
      continue
    width -= charCellWidth(ch)
    if (width < 0)
      break
    visible.push(ch)
  }
  return (tail ? visible.reverse() : visible).join('')
}

export interface Surface {
  cols: number
  rows: number
  text: (x: number, y: number, width: number, value: string, tone?: Tone, click?: () => void) => void
  overlay: (x: number, y: number, width: number, height: number) => void
}
