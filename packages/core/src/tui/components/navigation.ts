import type { Section } from '../draft'
import type { Surface } from '../render'

interface NavigationProps {
  items: Section[]
  section: Section
  focused: boolean
  select: (id: string) => void
  stepTab: (delta: number) => void
  focus: () => void
}

export function drawNavigation(s: Surface, navWidth: number, top: number, bottom: number, props: NavigationProps) {
  const { items, section, focused, select, stepTab, focus } = props
  const { cols } = s
  if (navWidth) {
    s.text(2, top, navWidth - 3, '配置导航', 'muted')
    const navRows = Math.max(1, bottom - top - 2)
    const first = Math.max(0, items.indexOf(section) - navRows + 1)
    items.slice(first, first + navRows).forEach((tab, i) => {
      const current = section.id === tab.id
      s.text(1, top + 2 + i, navWidth - 2, `${current ? '▸' : ' '} ${tab.label}`, current ? (focused ? 'active' : 'accent') : 'plain', () => select(tab.id))
    })
    for (let y = top; y < bottom; y++)
      s.text(navWidth - 1, y, 1, '│', 'muted')
  }
  else {
    s.text(1, top, 4, ' ‹ ', 'active', () => stepTab(-1))
    s.text(6, top, cols - 12, `${section.label}  ${items.indexOf(section) + 1}/${items.length}`, focused ? 'active' : 'accent', focus)
    s.text(cols - 5, top, 4, ' › ', 'active', () => stepTab(1))
  }
}
