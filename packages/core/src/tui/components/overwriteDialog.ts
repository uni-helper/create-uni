import type { Screen } from '../terminal'

export function overwriteDialog(target: string, decide: (overwrite: boolean) => void): Screen {
  let overwrite = false
  return {
    draw(s) {
      const w = Math.min(54, s.cols)
      const h = Math.min(8, s.rows)
      const x = Math.floor((s.cols - w) / 2)
      const y = Math.floor((s.rows - h) / 2)
      s.overlay(x, y, w, h)
      s.text(x, y, w, '─'.repeat(w), 'warning')
      s.text(x + 2, y + 1, w - 4, '覆盖已有目录？', 'warning')
      s.text(x + 2, y + 2, w - 4, target, 'title')
      s.text(x + 2, y + 3, w - 4, '创建将删除这个目录中的已有文件。')
      const half = Math.floor((w - 5) / 2)
      s.text(x + 2, y + 5, half, ' 保留文件 ', overwrite ? 'plain' : 'active', () => decide(false))
      s.text(x + 3 + half, y + 5, half, ' 清空并创建 ', overwrite ? 'active' : 'plain', () => decide(true))
      s.text(x, y + h - 1, w, '─'.repeat(w), 'warning')
    },
    key(_, key) {
      if (key.name === 'escape')
        decide(false)
      if (key.name === 'tab' || key.name === 'left' || key.name === 'right')
        overwrite = !overwrite
      if (key.name === 'return')
        decide(overwrite)
    },
  }
}
