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

export function drawOptions(s: Surface, { x, y, width, height }: Area, { fields, cursor, focused, edit }: EditorProps) {
  const stride = height >= fields.length * 2 - 1 ? 2 : 1
  const visible = Math.ceil(height / stride)
  const first = Math.max(0, cursor - visible + 1)
  fields.slice(first, first + visible).forEach((field, row) => {
    const index = first + row
    const chosen = focused && index === cursor
    const selected = field.mark === '●' || field.mark === '[x]'
    const click = () => edit(index, field)
    const line = y + row * stride
    s.text(x, line, width, `${chosen ? '›' : ' '} ${field.mark}  ${field.label}`, chosen ? 'active' : selected ? 'accent' : 'plain', click)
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
