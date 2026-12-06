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
    const lines: { label: string, value: string, inset: number, tone: Tone, section: string }[] = []
    const groups = preview()
    for (const [index, group] of groups.entries()) {
      const primary = index === 0
      if (primary)
        lines.push({ label: '', value: group.label, inset: 0, tone: 'muted', section: group.section })
      const inset = primary ? 0 : Math.min(10, Math.floor(width / 2))
      let label = primary ? '' : group.label
      for (let rest of group.values) {
        while (rest) {
          const fit = clip(rest, width - inset)
          const space = fit.lastIndexOf(' ')
          const part = !primary && fit.length < rest.length && space > 0 ? fit.slice(0, space + 1) : fit
          if (!part)
            break
          lines.push({ label, value: part.trimEnd(), inset, tone: primary ? 'accent' : rest === '无' ? 'muted' : 'plain', section: group.section })
          label = ''
          rest = rest.slice(part.length)
        }
      }
      if (index !== groups.length - 1)
        lines.push({ label: '', value: '', inset: 0, tone: 'plain', section: group.section })
    }
    // 先收起组间空行，把有限的高度留给实际配置值。
    for (let i = lines.length - 1; lines.length > height && i > 2; i--) {
      if (!lines[i].value)
        lines.splice(i, 1)
    }
    maxOffset = Math.max(0, lines.length - height)
    offset = Math.min(offset, maxOffset)
    lines.slice(offset, offset + height).forEach((line, row) => {
      const click = () => select(line.section)
      if (line.label)
        s.text(x, y + row, line.inset, line.label, 'muted', click)
      if (line.value)
        s.text(x + line.inset, y + row, width - line.inset, line.value, line.tone, click)
    })
  }

  function drawSidebar(s: Surface, area: Area, focused: boolean, focus: () => void) {
    const { x, y, width, height } = area
    for (let row = y; row < y + height; row++)
      s.text(x, row, 1, '│', 'muted')
    s.text(x + 2, y, width - 2, `${focused ? '› ' : ''}创建预览`, focused ? 'active' : 'title', focus)
    draw(s, { x: x + 2, y: y + 2, width: width - 2, height: Math.max(1, height - 2) })
    if (maxOffset > 0) {
      const indicator = `${offset + 1}/${maxOffset + 1}`
      const w = indicator.length
      s.text(x + width - w, y, w, indicator, 'muted', focus)
    }
  }

  function scroll(delta: number) {
    offset = Math.max(0, Math.min(maxOffset, offset + delta))
  }

  function reset() {
    offset = 0
  }

  return { draw, drawSidebar, scroll, reset }
}
