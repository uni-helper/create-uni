import type { Key } from 'node:readline'
import type { Area } from '../layout'
import type { Surface } from '../render'
import type { EditorProps } from './fieldEditor'
import { DEFAULT_PROJECT_NAME } from '../draft'
import { clip } from '../render'
import { selectionMark } from './fieldEditor'

const caretBlinkMs = 500

export function createBasicForm(draft: { projectName: string }, clearError: () => void) {
  let caret = 0
  let blinkStartedAt: number | undefined

  function resetCaretBlink() {
    blinkStartedAt = undefined
  }

  function insert(text: string) {
    const chars = Array.from(draft.projectName)
    const clean = Array.from(text).filter(ch => ch >= ' ' && (ch < '\x7F' || ch > '\x9F'))
    chars.splice(caret, 0, ...clean)
    caret += clean.length
    draft.projectName = chars.join('')
    resetCaretBlink()
    clearError()
  }

  function nameKey(text: string, key: Key) {
    const chars = Array.from(draft.projectName)
    switch (key.name) {
      case 'left':
        caret = Math.max(0, caret - 1)
        resetCaretBlink()
        return
      case 'right':
        caret = Math.min(chars.length, caret + 1)
        resetCaretBlink()
        return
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
    resetCaretBlink()
    clearError()
  }

  function draw(s: Surface, { x, y: top, width, height }: Area, { fields, cursor, focused, edit }: EditorProps) {
    const modeRow = height >= 6 ? 3 : 2
    const rows = [1, modeRow + 1, modeRow + 2]
    const offset = Math.max(0, rows[cursor] - height + 1)
    const nameFocused = focused && cursor === 0 && width > 2
    let phase = 0
    if (nameFocused) {
      const now = Date.now()
      blinkStartedAt ??= now
      phase = (now - blinkStartedAt) % (2 * caretBlinkMs)
    }
    else {
      resetCaretBlink()
    }
    const drawLabel = (row: number, label: string) => {
      if (row >= offset && row < offset + height)
        s.text(x, top + row - offset, width, label, 'title')
    }
    drawLabel(0, '项目名称')
    drawLabel(modeRow, '创建方式')
    fields.forEach((field, i) => {
      const row = rows[i] - offset
      if (row < 0 || row >= height)
        return
      const chosen = focused && i === cursor
      const click = () => edit(i, field)
      let value: string
      if (i === 0) {
        const chars = Array.from(draft.projectName)
        const leading = clip(chars.slice(0, caret).join(''), width - 4, true)
        const caretGlyph = phase < caretBlinkMs ? '▏' : ' '
        value = chosen ? `${leading}${caretGlyph}${chars.slice(caret).join('') || (!chars.length ? DEFAULT_PROJECT_NAME : '')}` : draft.projectName || DEFAULT_PROJECT_NAME
      }
      else {
        value = `${selectionMark(field)} ${field.label}`
      }
      s.text(x, top + row, width, `${chosen ? '›' : ' '} ${value}`, chosen ? 'active' : field.selected ? 'accent' : 'plain', click)
    })
    if (nameFocused)
      return caretBlinkMs - phase % caretBlinkMs
  }

  return { draw, insert, nameKey, resetCaretBlink }
}
