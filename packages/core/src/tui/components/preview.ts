import type { Area } from '../layout'
import type { Surface, Tone } from '../render'
import { clip } from '../render'

interface PreviewGroup {
  section: string
  label: string
  values: string[]
}

export function createPreview(preview: () => PreviewGroup[], select: (section: string) => void) {
  let offset = 0
  let maxOffset = 0

  function draw(s: Surface, { x, y, width, height }: Area) {
    const lines: { value: string, tone: Tone, section: string }[] = []
    for (const group of preview()) {
      lines.push({ section: group.section, value: group.label, tone: 'muted' })
      for (const value of group.values) {
        let rest = value
        while (rest) {
          const part = clip(rest, width)
          if (!part)
            break
          lines.push({ section: group.section, value: part, tone: 'title' })
          rest = rest.slice(part.length)
        }
      }
      lines.push({ section: group.section, value: '', tone: 'plain' })
    }
    maxOffset = Math.max(0, lines.length - 1 - height)
    offset = Math.min(offset, maxOffset)
    lines.slice(offset, offset + height).forEach((line, row) => {
      const click = line.value ? () => select(line.section) : undefined
      s.text(x, y + row, width, line.value, line.tone, click)
    })
  }

  function drawSidebar(s: Surface, area: Area, focused: boolean, focus: () => void) {
    const { x, y, width, height } = area
    for (let row = y; row < y + height; row++)
      s.text(x, row, 1, '│', 'muted')
    s.text(x + 2, y, width - 3, '创建预览', focused ? 'active' : 'accent', focus)
    draw(s, { x: x + 2, y: y + 2, width: width - 3, height: Math.max(1, height - 2) })
  }

  function scroll(delta: number) {
    offset = Math.max(0, Math.min(maxOffset, offset + delta))
  }

  function reset() {
    offset = 0
  }

  return { draw, drawSidebar, scroll, reset }
}
