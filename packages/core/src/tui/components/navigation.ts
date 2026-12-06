import type { Section } from '../draft'
import type { Surface } from '../render'
import { centerLabel, textWidth } from '../render'

interface NavigationProps {
  items: Section[]
  section: Section
  focused: boolean
  select: (id: string) => void
  stepTab: (delta: number) => void
  focus: () => void
}

export function drawNavigation(s: Surface, pad: number, y: number, short: boolean, props: NavigationProps) {
  const { items, section, focused, select, stepTab, focus } = props
  const available = Math.max(0, s.cols - pad * 2)
  const widths = items.map(item => textWidth(item.label) + 2)
  const total = widths.reduce((sum, w) => sum + w, 0)
  if (!short)
    s.text(pad, y + 1, available, '─'.repeat(available), 'muted')
  if (total > available) {
    s.text(pad, y, 3, ' ‹ ', 'accent', () => stepTab(-1))
    const width = available - 6
    const label = `${items.indexOf(section) + 1}/${items.length}  ${section.label}`
    s.text(pad + 3, y, width, centerLabel(label, width), focused ? 'active' : 'title', focus)
    s.text(s.cols - pad - 3, y, 3, ' › ', 'accent', () => stepTab(1))
    return
  }
  let x = pad
  for (const [index, item] of items.entries()) {
    const current = section.id === item.id
    const width = widths[index]
    const click = () => select(item.id)
    s.text(x, y, width, ` ${item.label}`, current ? (focused ? 'active' : 'accent') : 'plain', click)
    if (current && !short)
      s.text(x, y + 1, width, '━'.repeat(width), 'accent', click)
    x += width
  }
}
