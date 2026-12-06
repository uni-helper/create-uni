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
  const first = Math.max(0, cursor - height + 1)
  fields.slice(first, first + height).forEach((field, row) => {
    const index = first + row
    const chosen = focused && index === cursor
    s.text(x, y + row, width, `${chosen ? '›' : ' '} ${field.mark} ${field.label}`, chosen ? 'active' : 'plain', () => edit(index, field))
  })
}

export function drawFieldHint(s: Surface, x: number, y: number, width: number, short: boolean, hint: string, error: string) {
  const text = error || hint
  const firstLine = clip(text, width)
  const tone = error ? 'warning' : 'muted'
  s.text(x, y, width, firstLine, tone)
  if (!short)
    s.text(x, y + 1, width, text.slice(firstLine.length), tone)
}
