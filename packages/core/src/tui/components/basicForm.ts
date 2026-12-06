import type { Key } from 'node:readline'
import type { Area } from '../layout'
import type { Surface } from '../render'
import type { EditorProps } from './fieldEditor'
import { DEFAULT_PROJECT_NAME } from '../draft'
import { clip } from '../render'

export function createBasicForm(draft: { projectName: string, needsEslint: boolean }, clearError: () => void) {
  let caret = 0

  function insert(text: string) {
    const chars = Array.from(draft.projectName)
    const clean = Array.from(text).filter(ch => ch >= ' ' && (ch < '\x7F' || ch > '\x9F'))
    chars.splice(caret, 0, ...clean)
    caret += clean.length
    draft.projectName = chars.join('')
    clearError()
  }

  function nameKey(text: string, key: Key) {
    const chars = Array.from(draft.projectName)
    switch (key.name) {
      case 'left':
        caret = Math.max(0, caret - 1)
        break
      case 'right':
        caret = Math.min(chars.length, caret + 1)
        break
      case 'home':
        caret = 0
        break
      case 'end':
        caret = chars.length
        break
      case 'backspace':
        if (caret > 0)
          chars.splice(--caret, 1)
        break
      case 'delete':
        chars.splice(caret, 1)
        break
      default:
        if (text && !key.ctrl && !key.meta && !text.includes('\x1B'))
          insert(text)
        return
    }
    draft.projectName = chars.join('')
    clearError()
  }

  function draw(s: Surface, { x, y: top, width, height }: Area, { fields, cursor, focused, edit }: EditorProps) {
    const stacked = width < 32
    const labelWidth = stacked ? 0 : 12
    const controlWidth = width - labelWidth
    const groupCount = fields.length > 1 ? 3 : 1
    const gap = height >= fields.length + (stacked ? groupCount : 0) + groupCount - 1 ? 1 : 0
    let line = 0
    const layout = fields.map((field, i) => {
      const label = field.mark ? (fields[i - 1]?.mark ? '' : '开发语言') : field.label
      if (i > 0 && label)
        line += gap
      const labelLine = line
      if (stacked && label)
        line++
      return { field, label, labelLine, controlLine: line++ }
    })
    const offset = Math.max(0, layout[cursor].controlLine - height + 1)
    layout.forEach(({ field, label, labelLine, controlLine }, i) => {
      const chosen = focused && i === cursor
      const click = () => edit(i, field)
      if (label && labelLine >= offset && labelLine < offset + height) {
        const groupFocused = chosen || (field.mark && focused && fields[cursor].mark)
        s.text(x, top + labelLine - offset, stacked ? width : labelWidth, `${groupFocused ? '›' : ' '} ${label}`, groupFocused ? 'accent' : 'muted', field.mark ? undefined : click)
      }
      if (controlLine < offset || controlLine >= offset + height)
        return
      let value: string
      if (field.mark) {
        value = `${field.mark} ${field.label}`
      }
      else if (field.apply) {
        value = `${draft.needsEslint ? '[x]' : '[ ]'} ESLint`
      }
      else if (!draft.projectName) {
        value = `${chosen ? '▏' : ''}${DEFAULT_PROJECT_NAME}`
      }
      else if (chosen) {
        const chars = Array.from(draft.projectName)
        value = `${clip(chars.slice(0, caret).join(''), controlWidth - 3, true)}▏${chars.slice(caret).join('')}`
      }
      else {
        value = draft.projectName
      }
      const tone = chosen ? 'formFocus' : (i === 0 && !draft.projectName ? 'muted' : 'plain')
      s.text(x + labelWidth, top + controlLine - offset, controlWidth, `${chosen ? '›' : ' '} ${value}`, tone, click)
    })
  }

  return { draw, insert, nameKey }
}
