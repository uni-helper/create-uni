import type { Screen } from '../terminal'
import { clip, textWidth } from '../render'

export function overwriteDialog(target: string, decide: (overwrite: boolean) => void): Screen {
  let overwrite = false
  return {
    draw(s) {
      const w = Math.min(52, s.cols)
      const h = Math.min(9, s.rows)
      const x = Math.floor((s.cols - w) / 2)
      const y = Math.floor((s.rows - h) / 2)
      const inner = w - 4
      s.overlay(x, y, w, h)
      s.text(x, y, w, `┏${'━'.repeat(Math.max(0, w - 2))}┓`, 'warning')
      for (let row = y + 1; row < y + h - 1; row++) {
        s.text(x, row, 1, '│', 'muted')
        s.text(x + w - 1, row, 1, '│', 'muted')
      }
      s.text(x + 2, y + 1, inner, '覆盖已有目录？', 'title')
      const path = textWidth(target) > inner ? `…${clip(target, inner - 1, true)}` : target
      s.text(x + 2, y + 3, inner, path, 'warning')
      s.text(x + 2, y + 4, inner, '创建将删除目录中的已有文件。')
      const half = Math.floor((w - 5) / 2)
      s.text(x + 2, y + h - 3, half, `${overwrite ? '  ' : '› '}保留文件`, overwrite ? 'plain' : 'active', () => decide(false))
      s.text(x + 3 + half, y + h - 3, half, `${overwrite ? '› ' : '  '}清空并创建`, overwrite ? 'destructive' : 'plain', () => decide(true))
      s.text(x, y + h - 1, w, `└${'─'.repeat(Math.max(0, w - 2))}┘`, 'muted')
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
