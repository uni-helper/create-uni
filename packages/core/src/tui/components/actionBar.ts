import type { Section } from '../draft'
import type { Focus } from '../layout'
import type { Surface } from '../render'
import { centerLabel } from '../render'

export function drawHeader(s: Surface, short: boolean, focused: boolean, create: () => void) {
  const { cols } = s
  const buttonW = Math.min(cols, 16)
  s.text(1, short ? 0 : 1, cols - buttonW - 2, 'create-uni  /  新建项目', 'title')
  s.text(cols - buttonW, short ? 0 : 1, buttonW - 1, centerLabel(focused ? '› F10 创建项目' : 'F10 创建项目', buttonW - 1), focused ? 'active' : 'button', create)
  s.text(0, short ? 1 : 2, cols, '─'.repeat(cols), 'muted')
}

interface FooterProps {
  section: Section
  next?: Section
  cursor: number
  focus: Focus
  advance: () => void
}

export function drawFooter(s: Surface, { section, next, cursor, focus, advance }: FooterProps) {
  const { cols, rows } = s
  s.text(0, rows - 2, cols, '─'.repeat(cols), 'muted')
  const reviewing = focus === 'preview' || section.id === 'preview'
  const canAdvance = !reviewing && focus !== 'create'
  const actionWidth = canAdvance ? Math.min(cols, cols < 54 ? 16 : 24) : 0
  const typingName = section.id === 'basic' && cursor === 0
  let help = `${typingName ? '输入名称' : '空格 选择'}  Enter ${next ? '继续' : '创建'}`
  if (section.toggleAll)
    help = `A ${section.selectedCount === section.fields.length ? '取消全选' : '全选'}  ${help}`
  if (focus === 'nav')
    help = '↑↓ 选分类  Enter 编辑'
  else if (focus === 'create')
    help = 'Enter 创建项目'
  else if (reviewing)
    help = '↑↓ 滚动预览  Enter 创建'
  const shortcuts = cols >= 76 ? '   Tab 切区   F10 创建   Ctrl+C 退出' : ''
  s.text(1, rows - 1, cols - actionWidth - 1, help + shortcuts, 'muted')
  if (canAdvance) {
    const label = !next ? '↵ 创建项目 F10' : cols < 54 ? '↵ 下一步' : `↵ 下一步 → ${next.label}`
    s.text(cols - actionWidth, rows - 1, actionWidth - 1, centerLabel(label, actionWidth - 1), 'button', advance)
  }
}
