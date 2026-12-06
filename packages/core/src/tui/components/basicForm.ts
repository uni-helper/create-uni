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
    const sideBySide = width >= 34
    const gap = height >= (sideBySide ? 8 : 9) ? 1 : 0
    const langY = 2 + gap
    const lintY = langY + (sideBySide ? 2 : 3) + gap
    const rows = [1, langY + 1, langY + (sideBySide ? 1 : 2), lintY + 1]
    const offset = Math.max(0, rows[cursor] - height + 1)
    const drawLabel = (row: number, label: string) => {
      if (row >= offset && row < offset + height)
        s.text(x, top + row - offset, width, label, 'title')
    }
    drawLabel(0, '项目名称')
    if (fields.length > 1) {
      drawLabel(langY, '开发语言')
      drawLabel(lintY, '代码检查')
    }
    fields.forEach((field, i) => {
      const row = rows[i] - offset
      if (row < 0 || row >= height)
        return
      const chosen = focused && i === cursor
      const click = () => edit(i, field)
      const language = i === 1 || i === 2
      const left = x + (sideBySide && i === 2 ? 17 : 0)
      const w = language && sideBySide ? 16 : width
      let value = field.label
      if (i === 0) {
        const chars = Array.from(draft.projectName)
        const leading = clip(chars.slice(0, caret).join(''), w - 4, true)
        value = chosen ? `${leading}▏${chars.slice(caret).join('') || (!chars.length ? DEFAULT_PROJECT_NAME : '')}` : draft.projectName || DEFAULT_PROJECT_NAME
      }
      else if (language) {
        value = `${field.mark} ${field.label}`
      }
      else {
        value = `${draft.needsEslint ? '[x]' : '[ ]'} ESLint`
      }
      const selected = field.mark === '●' || (i === 3 && draft.needsEslint)
      s.text(left, top + row, w, `${chosen ? '›' : ' '} ${value}`, chosen ? 'active' : selected ? 'accent' : 'plain', click)
    })
  }

  return { draw, insert, nameKey }
}
