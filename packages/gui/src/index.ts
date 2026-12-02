import type { BrowserWindow, IpcMessage, Webview } from '@webviewjs/webview'
import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import { join } from 'node:path'
import process from 'node:process'
import { Application } from '@webviewjs/webview'

const DEV_SERVER_URL = 'http://localhost:4006/'
const DATA_KEYS = ['templateList', 'plugin', 'module', 'css', 'ui'] as const

interface GuiInput {
  data?: string
  error?: string
}

export function createWebview(): void {
  const cwd = process.cwd()
  const { data, error } = readInput()

  const app = new Application()
  const win = app.createBrowserWindow({
    title: 'Uni Creator',
    width: 375,
    height: 667,
    resizable: false,
    decorations: false,
  })

  app.on('application-close-requested', () => app.exit())

  if (!data) {
    showFallback(win, cwd, error ?? '配置数据无效。', '请通过 <code>create-uni --gui</code> 启动这个窗口。')
    app.run()
    return
  }

  const preload = buildPreload(cwd, data)

  if (process.env.CREATE_UNI_GUI_DEV) {
    isReachable(DEV_SERVER_URL).then((ready) => {
      if (!ready) {
        showFallback(win, cwd, 'UI 开发服务器未启动。', '请先运行 <code>pnpm dev</code>，再重新打开窗口。')
        return
      }
      try {
        bindIpc(win.createWebview({ url: DEV_SERVER_URL, preload, enableDevtools: true }), win, cwd)
      }
      catch {}
    })
    app.run()
    return
  }

  const html = readIndexHtml()
  if (!html) {
    showFallback(win, cwd, '界面尚未构建。', '请先运行 <code>pnpm build:ui</code>。')
    app.run()
    return
  }

  bindIpc(win.createWebview({ html, preload }), win, cwd)
  app.run()
}

function bindIpc(webview: Webview, win: BrowserWindow, cwd: string): void {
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
        process.stdout.write(`${payload}\n`, () => win.close())
        break
      case 'close':
        win.close()
        break
    }
  })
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
    return readFileSync(join(__dirname, '..', 'src', 'ui', 'index.html'), 'utf8')
  }
  catch {
    return null
  }
}

function buildPreload(cwd: string, data: string): string {
  return `window.create_uni_current_dir = ${JSON.stringify(cwd)};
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
    bindIpc(win.createWebview({ html: fallbackHtml(message, hint) }), win, cwd)
  }
  catch {}
}

function fallbackHtml(message: string, hint: string): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
html, body { margin: 0; height: 100%; }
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

function isReachable(url: string, timeout = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const request = http.get(url, (response) => {
      response.resume()
      resolve(true)
    })
    request.on('error', () => resolve(false))
    request.setTimeout(timeout, () => {
      request.destroy()
      resolve(false)
    })
  })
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
