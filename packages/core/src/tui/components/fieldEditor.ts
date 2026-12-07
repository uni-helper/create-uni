import type { Field } from '../draft'
import type { Area } from '../layout'
import type { Surface } from '../render'
import { clip } from '../render'

export interface EditorProps {
  fields: Field[]
  cursor: number
  focused: boolean
  edit: (index: number, field: Field) => void
}

export function selectionMark(field: Field) {
  return field.selected ? '●' : '○'
}

export function drawOptions(s: Surface, { x, y, width, height }: Area, { fields, cursor, focused, edit }: EditorProps) {
  const stride = height >= fields.length * 2 - 1 ? 2 : 1
  const visible = Math.ceil(height / stride)
  const first = Math.max(0, cursor - visible + 1)
  fields.slice(first, first + visible).forEach((field, row) => {
    const index = first + row
    const chosen = focused && index === cursor
    const click = () => edit(index, field)
    const line = y + row * stride
    s.text(x, line, width, `${chosen ? '›' : ' '} ${selectionMark(field)}  ${field.label}`, chosen ? 'active' : field.selected ? 'accent' : 'plain', click)
  })
}

export function drawEnvironment(s: Surface, { x, y, width, height }: Area, { fields, cursor, focused, edit }: EditorProps) {
  const lintRow = height >= 6 ? 4 : 3
  const rows = [1, 2, lintRow + 1]
  const offset = Math.max(0, rows[cursor] - height + 1)
  if (!offset)
    s.text(x, y, width, '开发语言', 'title')
  if (lintRow >= offset && lintRow < offset + height)
    s.text(x, y + lintRow - offset, width, '代码检查', 'title')
  fields.forEach((field, i) => {
    const row = rows[i] - offset
    if (row < 0 || row >= height)
      return
    const chosen = focused && i === cursor
    s.text(x, y + row, width, `${chosen ? '›' : ' '} ${selectionMark(field)} ${field.label}`, chosen ? 'active' : field.selected ? 'accent' : 'plain', () => edit(i, field))
  })
}

export function drawFieldHint(s: Surface, x: number, y: number, width: number, short: boolean, hint: string, error: string) {
  const text = error || hint
  if (!text)
    return
  const firstLine = clip(text, width - 2)
  s.text(x, y, 2, error ? '! ' : '│ ', error ? 'warning' : 'accent')
  s.text(x + 2, y, width - 2, firstLine, error ? 'warning' : 'plain')
  if (!short && firstLine.length < text.length)
    s.text(x + 2, y + 1, width - 2, text.slice(firstLine.length), error ? 'warning' : 'plain')
}
