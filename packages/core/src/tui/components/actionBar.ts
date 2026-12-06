import type { Section } from '../draft'
import type { Focus } from '../layout'
import type { Surface } from '../render'
import { textWidth } from '../render'

export function drawHeader(s: Surface, pad: number, short: boolean, focused: boolean, create: () => void) {
  const h = short ? 1 : 3
  const y = short ? 0 : 1
  for (let row = 0; row < h; row++)
    s.text(0, row, s.cols, '', 'masthead')
  s.text(pad, y, 10, 'create-uni', 'brand')

  const label = focused ? ' › F10 创建 ' : ' F10 创建 '
  const w = textWidth(label)
  const buttonX = s.cols - pad - w
  if (buttonX - pad >= 31)
    s.text(pad + 13, y, buttonX - pad - 13, '新建 uni-app 项目', 'masthead')
  s.text(buttonX, y, w, label, focused ? 'button' : 'active', create)
}

interface FooterProps {
  section: Section
  next?: Section
  cursor: number
  focus: Focus
  activate: () => void
}

export function drawFooter(s: Surface, pad: number, short: boolean, { section, next, cursor, focus, activate }: FooterProps) {
  const y = s.rows - (short ? 1 : 2)
  const available = Math.max(0, s.cols - pad * 2)
  s.text(pad, y - 1, available, '─'.repeat(available), 'muted')
  const review = focus === 'preview' || (focus === 'editor' && section.id === 'preview')
  const editing = focus === 'editor' && !review
  const submitting = review || focus === 'create' || (editing && !next)
  let action = '编辑'
  if (submitting)
    action = '创建项目'
  else if (editing && next)
    action = s.cols >= 66 ? `继续 · ${next.label}` : '下一步'
  const label = ` ↵ ${action} `
  const actionWidth = textWidth(label)
  const actionX = s.cols - pad - actionWidth
  s.text(actionX, y, actionWidth, label, 'button', activate)
  const name = section.id === 'basic' && cursor === 0
  const hints: string[] = []
  if (focus === 'nav') {
    hints.push('←→ 切换分类')
  }
  else if (review) {
    hints.push('↑↓ 滚动')
  }
  else if (editing) {
    hints.push(name ? '输入名称' : '空格 选择')
    if (section.toggleAll)
      hints.push(section.selectedCount === section.fields.length ? 'A 清除' : 'A 全选')
    hints.push('↑↓ 移动')
  }
  hints.push('Tab 切区', focus === 'nav' ? 'Esc 退出' : 'Esc 导航')
  let x = pad
  for (const hint of hints) {
    const w = textWidth(hint)
    if (x + w > actionX - 1)
      continue
    s.text(x, y, w, hint, 'plain')
    x += w + 2
  }
}
