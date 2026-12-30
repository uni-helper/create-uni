import type { BrowserWindow, IpcMessage, Webview } from '@webviewjs/webview'
import type { Buffer } from 'node:buffer'
import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { Application } from '@webviewjs/webview'

const DATA_KEYS = ['templateList', 'plugin', 'module', 'css', 'ui'] as const

// macOS 的无边框窗口没有系统圆角，只有开透明后页面 CSS 画的圆角才可见
const IS_MACOS = process.platform === 'darwin'

// 界面按苹果手机（iPhone SE/8 的 16:9）的宽高比排版，窗口只能等比缩放
const ASPECT_RATIO = 9 / 16
const DEFAULT_WINDOW_WIDTH = 375
const DEFAULT_WINDOW_HEIGHT = Math.round(DEFAULT_WINDOW_WIDTH / ASPECT_RATIO)
const MIN_WINDOW_WIDTH = Math.round(DEFAULT_WINDOW_WIDTH * 0.75)
const MAX_ZOOM = 2

interface GuiInput {
  data?: string
  error?: string
}

export function createWebview(): void {
  const cwd = process.cwd()
  const { data, error } = readInput()

  const app = new Application()
  // 尺寸按逻辑像素解释（默认为物理像素，HiDPI 屏幕上会缩小一半）；
  // 无边框窗口同样支持拖拽边缘缩放（依赖 Tao 原生行为）
  const win = app.createBrowserWindow({
    title: 'Uni Creator',
    width: DEFAULT_WINDOW_WIDTH,
    height: DEFAULT_WINDOW_HEIGHT,
    logical: true,
    resizable: true,
    maximizable: false,
    decorations: false,
    transparent: IS_MACOS,
  })
  win.setMinSize(MIN_WINDOW_WIDTH, Math.round(MIN_WINDOW_WIDTH / ASPECT_RATIO), true)

  applyWindowIcon(app, win)

  let cleanupResize: (() => void) | undefined
  app.on('application-close-requested', () => {
    cleanupResize?.()
    app.exit()
  })

  if (!data) {
    showFallback(win, cwd, error ?? '配置数据无效。', '请通过 <code>create-uni --gui</code> 启动这个窗口。')
    app.run()
    return
  }

  const preload = buildPreload(cwd, data)
  const isDev = Boolean(process.env.CREATE_UNI_GUI_DEV)

  const html = readIndexHtml()
  if (!html) {
    showFallback(
      win,
      cwd,
      '界面尚未构建。',
      isDev ? '请先运行 <code>pnpm dev</code>，等界面构建完成后再重新打开窗口。' : '请先运行 <code>pnpm build:gui</code>。',
    )
    app.run()
    return
  }

  cleanupResize = bindIpc(win.createWebview({ html, preload, enableDevtools: isDev, transparent: IS_MACOS }), win, cwd)
  app.run()
}

// macOS 无边框窗口没有标题栏图标，只能改 Dock 图标；其余平台用预生成的 RGBA 设置窗口图标
const WINDOW_ICON_SIZE = 64

function applyWindowIcon(app: Application, win: BrowserWindow): void {
  if (process.platform === 'darwin') {
    let png: Buffer
    try {
      png = readFileSync(join(__dirname, 'icon.png'))
    }
    catch {
      return
    }
    // Dock 图标要等应用激活后再设置，提前调用会被系统覆盖回默认可执行文件图标
    app.whenReady({ autoRun: false })
      .then(() => app.setDockIcon(png))
      .catch(() => {})
    return
  }

  try {
    const rgba = readFileSync(join(__dirname, 'icon.rgba'))
    win.setWindowIcon(rgba, WINDOW_ICON_SIZE, WINDOW_ICON_SIZE)
  }
  catch {}
}

function bindIpc(webview: Webview, win: BrowserWindow, cwd: string): () => void {
  const cleanupResize = bindProportionalResize(webview, win)

  webview.onIpcMessage((message: IpcMessage) => {
    const raw = message.body.toString()
    const separator = raw.indexOf('|')
    const event = separator === -1 ? raw : raw.slice(0, separator)
    const payload = separator === -1 ? '' : raw.slice(separator + 1)

    switch (event) {
      case 'file_path':
        pickDirectory(cwd).then((path) => {
          if (!path)
            return
          try {
            webview.evaluateScript(
              `window.dispatchEvent(new CustomEvent('pathEvent', { detail: { path: ${JSON.stringify(path)} } }))`,
            )
          }
          catch {}
        })
        break
      case 'drag_window':
        try {
          win.startDragging()
        }
        catch {}
        break
      case 'open':
        openBrowser(payload)
        break
      case 'install':
        cleanupResize()
        process.stdout.write(`${payload}\n`, () => win.close())
        break
      case 'close':
        cleanupResize()
        win.close()
        break
    }
  })

  return cleanupResize
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

// 窗口最大宽度按主屏可用区域的 95% 计算（保持宽高比后不能超过屏高）
function maxWindowWidth(win: BrowserWindow): number {
  try {
    const monitor = win.getPrimaryMonitor()
    if (!monitor || monitor.scaleFactor <= 0)
      return Number.POSITIVE_INFINITY
    const maxHeight = Math.floor((monitor.size.height / monitor.scaleFactor) * 0.95)
    const maxWidth = Math.floor((monitor.size.width / monitor.scaleFactor) * 0.95)
    return Math.max(MIN_WINDOW_WIDTH, Math.min(maxWidth, Math.round(maxHeight * ASPECT_RATIO)))
  }
  catch {
    return Number.POSITIVE_INFINITY
  }
}

// Tao 没有原生宽高比约束：监听 resize，把尺寸校正回固定比例，
// 同时按窗口宽度同步 webview 缩放，让界面内容跟着窗口等比放大/缩小
function bindProportionalResize(webview: Webview, win: BrowserWindow): () => void {
  const maxWidth = maxWindowWidth(win)
  const initial = win.getInnerSize()
  const initialScale = win.scaleFactor() || 1
  let base = { width: initial.width / initialScale, height: initial.height / initialScale }
  let master: 'width' | 'height' | null = null
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  win.on('resize', ({ width, height }) => {
    const scaleFactor = win.scaleFactor() || 1
    const logicalWidth = width / scaleFactor
    const logicalHeight = height / scaleFactor

    if (master === null) {
      const deltaWidth = Math.abs(logicalWidth - base.width)
      const deltaHeight = Math.abs(logicalHeight - base.height)
      if (deltaWidth === 0 && deltaHeight === 0)
        return
      // 先判断用户拖的是哪条边：哪边变化大就以哪边为准
      master = deltaWidth >= deltaHeight ? 'width' : 'height'
    }

    let targetWidth: number
    let targetHeight: number
    if (master === 'width') {
      targetWidth = clamp(logicalWidth, MIN_WINDOW_WIDTH, maxWidth)
      targetHeight = Math.round(targetWidth / ASPECT_RATIO)
    }
    else {
      const maxHeight = Math.round(maxWidth / ASPECT_RATIO)
      targetHeight = clamp(logicalHeight, Math.round(MIN_WINDOW_WIDTH / ASPECT_RATIO), maxHeight)
      targetWidth = Math.round(targetHeight * ASPECT_RATIO)
    }

    if (Math.abs(logicalWidth - targetWidth) > 0.5 || Math.abs(logicalHeight - targetHeight) > 0.5)
      win.setSize(targetWidth, targetHeight, true)

    const zoom = clamp(targetWidth / DEFAULT_WINDOW_WIDTH, MIN_WINDOW_WIDTH / DEFAULT_WINDOW_WIDTH, MAX_ZOOM)
    try {
      webview.zoom(zoom)
    }
    catch {}

    clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      master = null
      try {
        const size = win.getInnerSize()
        const scale = win.scaleFactor() || 1
        base = { width: size.width / scale, height: size.height / scale }
      }
      catch {}
    }, 200)
  })

  return () => {
    clearTimeout(idleTimer)
    idleTimer = undefined
  }
}

function readInput(): GuiInput {
  const raw = process.env.CREATE_UNI_GUI_INPUT
  if (!raw)
    return { error: '没有收到配置数据（CREATE_UNI_GUI_INPUT）。' }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  }
  catch {
    return { error: '配置数据（CREATE_UNI_GUI_INPUT）不是合法的 JSON。' }
  }

  if (typeof parsed !== 'object' || parsed === null)
    return { error: '配置数据（CREATE_UNI_GUI_INPUT）不是对象。' }

  const data = parsed as Record<string, unknown>
  if (!DATA_KEYS.every(key => Array.isArray(data[key])))
    return { error: `配置数据缺少 ${DATA_KEYS.join(' / ')} 字段。` }

  return { data: JSON.stringify(data) }
}

function readIndexHtml(): string | null {
  try {
    return readFileSync(join(__dirname, 'ui', 'index.html'), 'utf8')
  }
  catch {
    return null
  }
}

function buildPreload(cwd: string, data: string): string {
  return `window.create_uni_current_dir = ${JSON.stringify(cwd)};
window.create_uni_platform = ${JSON.stringify(process.platform)};
window.create_uni_data = ${data};
addEventListener('error', (event) => {
  if (!event.error && event.message === 'Script error.')
    return;
  show_create_uni_error(event.error && (event.error.stack || event.error.message) || event.message);
});
addEventListener('unhandledrejection', (event) => show_create_uni_error(String(event.reason)));
function show_create_uni_error(text) {
  if (window.__create_uni_error_shown)
    return;
  window.__create_uni_error_shown = true;
  const el = document.createElement('pre');
  el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;margin:0;padding:16px;overflow:auto;background:#18181b;color:#fca5a5;font:12px/1.6 ui-monospace,SFMono-Regular,monospace;white-space:pre-wrap';
  el.textContent = '界面加载出错：\\n' + text;
  (document.body || document.documentElement).appendChild(el);
}
`
}

function showFallback(win: BrowserWindow, cwd: string, message: string, hint: string): void {
  try {
    bindIpc(win.createWebview({ html: fallbackHtml(message, hint), transparent: IS_MACOS }), win, cwd)
  }
  catch {}
}

function fallbackHtml(message: string, hint: string): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
html, body { margin: 0; height: 100%;${IS_MACOS ? ' background: transparent;' : ''} }
${IS_MACOS ? 'body { border-radius: 10px; overflow: hidden; }' : ''}
body {
  display: grid;
  place-items: center;
  background: #fafafa;
  color: #3f3f46;
  font: 14px/1.6 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  -webkit-user-select: none;
  user-select: none;
}
main { width: 300px; }
h1 { margin: 0 0 12px; font-size: 18px; }
p { margin: 0 0 8px; }
code { padding: 1px 4px; border-radius: 4px; background: #e4e4e7; font-size: 12px; }
button {
  margin-top: 16px;
  width: 100%;
  padding: 8px 0;
  border: 0;
  border-radius: 6px;
  background: #27272a;
  color: #fafafa;
  font-size: 13px;
  cursor: pointer;
}
</style>
</head>
<body>
<main>
<h1>Uni Creator</h1>
<p>${message}</p>
<p>${hint}</p>
<button onclick="window.ipc.postMessage('close')">关闭窗口</button>
</main>
</body>
</html>`
}

function openBrowser(url: string): void {
  if (!url)
    return
  import('open').then(({ default: open }) => open(url)).catch(() => {})
}

function pickDirectory(defaultPath: string): Promise<string> {
  if (process.platform === 'darwin') {
    return runCommand('osascript', ['-e', macFolderScript(defaultPath)])
      .then(path => path.replace(/\/+$/, ''))
  }

  if (process.platform === 'win32')
    return runCommand('powershell.exe', ['-NoProfile', '-STA', '-Command', windowsFolderScript(defaultPath)])

  return runCommand('zenity', [
    '--file-selection',
    '--directory',
    '--title=Select a directory',
    `--filename=${defaultPath}/`,
  ])
    .catch(() => runCommand('kdialog', ['--getexistingdirectory', defaultPath]))
    .catch(() => '')
}

function runCommand(file: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(file, args, { windowsHide: true }, (error, stdout) => {
      if (error)
        reject(error)
      else
        resolve(stdout.trim())
    })
  })
}

function macFolderScript(defaultPath: string): string {
  const escaped = defaultPath.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return `try
set chosen to choose folder with prompt "Select a directory" default location POSIX file "${escaped}"
return POSIX path of chosen
on error number -128
return ""
end try`
}

function windowsFolderScript(defaultPath: string): string {
  const escaped = defaultPath.replace(/'/g, '\'\'')
  return `Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
$dialog.Description = 'Select a directory'
$dialog.SelectedPath = '${escaped}'
if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($dialog.SelectedPath) }`
}
