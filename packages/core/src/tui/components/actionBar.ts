import type { Section } from '../draft'
import type { Focus } from '../layout'
import type { Surface } from '../render'
import { version } from '../../../package.json'
import { clip, textWidth } from '../render'

interface HeaderProps {
  focused: boolean
  enabled: boolean
  openedAt: number
  projectName: string
  editName: () => void
  create: () => void
}

const wordmark = 'create-uni'
const versionTag = `v${version}`

export function drawHeader(s: Surface, pad: number, short: boolean, props: HeaderProps) {
  const { focused, enabled, openedAt, projectName, editName, create } = props
  const y = short ? 0 : 1
  for (let row = 0; row < (short ? 1 : 3); row++)
    s.text(0, row, s.cols, '', 'masthead')

  const now = Date.now()
  const stepMs = 400
  const phase = focused ? now % (2 * stepMs) : 0
  const button = s.cols < 36 ? ' F10 ' : phase < stepMs ? ' ›  F10 创建 ' : '  › F10 创建 '
  const buttonWidth = textWidth(button)
  const buttonX = Math.max(pad, s.cols - pad - buttonWidth)
  s.text(buttonX, y, buttonWidth, button, 'button', create)

  const elapsed = Math.max(0, now - openedAt)
  const letterMs = 55
  const letters = Math.min(wordmark.length, 3 + Math.floor(elapsed / letterMs))
  const typing = enabled && letters < wordmark.length
  const name = typing ? `${wordmark.slice(0, letters)}▏` : wordmark
  s.text(pad, y, Math.min(wordmark.length, buttonX - pad - 1), name, 'brand', editName)

  const gap = 4
  const versionX = pad + wordmark.length + 2
  const versionEnd = versionX + textWidth(versionTag)
  if (versionEnd <= buttonX - 2)
    s.text(versionX, y, textWidth(versionTag), versionTag, enabled ? 'headerVersion' : 'masthead')

  const subtitleStart = versionEnd + gap
  const github = 'GitHub'
  const sponsor = '赞助'
  const sponsorX = buttonX - gap - textWidth(sponsor)
  const githubX = sponsorX - gap - textWidth(github)
  const showLinks = githubX >= subtitleStart
  if (showLinks) {
    s.text(githubX, y, textWidth(github), github, enabled ? 'headerGithub' : 'masthead')
    s.text(sponsorX, y, textWidth(sponsor), sponsor, enabled ? 'headerSponsor' : 'masthead')
  }

  const inlineWidth = (showLinks ? githubX : buttonX) - gap - subtitleStart
  const below = !short && inlineWidth < textWidth('新建 uni-app 项目')
  const subtitleX = below ? pad : subtitleStart
  const subtitleY = below ? 2 : y
  const width = below ? s.cols - pad - subtitleX : inlineWidth
  const subtitle = projectName.trim() || '新建 uni-app 项目'
  if (textWidth(subtitle) <= width)
    s.text(subtitleX, subtitleY, width, subtitle, 'masthead')
  else if (projectName.trim() && width >= 5)
    s.text(subtitleX, subtitleY, width, `…${clip(subtitle, width - 1, true)}`, 'masthead')

  if (typing)
    return letterMs - elapsed % letterMs
  if (focused)
    return stepMs - phase % stepMs
}

interface FooterProps {
  section: Section
  next?: Section
  cursor: number
  focus: Focus
  filtering: boolean
  activate: () => void
}

export function drawFooter(s: Surface, pad: number, short: boolean, { section, next, cursor, focus, filtering, activate }: FooterProps) {
  const y = s.rows - (short ? 1 : 2)
  const available = Math.max(0, s.cols - pad * 2)
  s.text(pad, y - 1, available, '─'.repeat(available), 'muted')
  const review = focus === 'preview' || (focus === 'editor' && section.id === 'preview')
  const editing = focus === 'editor' && !review
  const submitting = review || focus === 'create' || (editing && !next)
  let action = '编辑'
  if (editing && section.id === 'basic')
    action = ['选择创建方式', '进入开发环境', '选择社区模板'][cursor]
  else if (editing && section.id === 'template' && !section.fields[cursor]?.selected)
    action = section.fields.length ? '选用模板' : ''
  else if (submitting)
    action = '创建项目'
  else if (editing && next)
    action = s.cols >= 66 ? `继续 · ${next.label}` : '下一步'
  const label = action ? ` ↵ ${action} ` : ''
  const actionWidth = textWidth(label)
  const actionX = s.cols - pad - actionWidth
  s.text(actionX, y, actionWidth, label, 'button', activate)
  const name = section.id === 'basic' && cursor === 0
  const hints = ['←→ 切换分类']
  if (focus === 'nav' || focus === 'create') {
    hints.push(section.id === 'preview' ? '↑↓ 进入预览' : '↑↓ 进入选项')
  }
  else if (review) {
    hints.push('↑↓ 滚动')
  }
  else if (editing) {
    hints.push('↑↓ 移动')
    hints.push(name ? '输入名称' : '空格 选择')
    if (section.id === 'template')
      hints.push('输入筛选')
    if (section.toggleAll)
      hints.push(section.selectedCount === section.fields.length ? 'A 清除' : 'A 全选')
  }
  hints.push('Tab 切区', focus === 'nav' ? 'Esc 退出' : editing && filtering ? 'Esc 清除筛选' : 'Esc 导航')
  let x = pad
  for (const hint of hints) {
    const w = textWidth(hint)
    if (x + w > actionX - 1)
      continue
    s.text(x, y, w, hint, 'plain')
    x += w + 2
  }
}
