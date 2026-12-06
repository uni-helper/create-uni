import type { Cell, Style } from '@simon_he/vue-tui/core'
import process from 'node:process'
import { charCellWidth } from '@simon_he/vue-tui/core'

// 品牌色取自仓库的提示符标志。成对指定色带的前景和背景，正文沿用终端主题。
const depth = process.stdout.getColorDepth?.() ?? 1
const pine = depth >= 8 ? '#123e32' : 'black'
const mint = depth >= 8 ? '#91edb6' : 'green'
const paper = depth >= 8 ? '#e4f6e9' : 'white'
const cardBackground = depth >= 8 ? '#e1dfef' : 'white'
const codeBackground = depth >= 8 ? '#edecf5' : 'white'
const ink = depth >= 8 ? '#22263a' : 'black'

export const styles = {
  plain: {},
  title: { bold: true },
  muted: { dim: true },
  accent: { fg: 'green', bold: true },
  finishPaper: { fg: ink, bg: cardBackground },
  finishTitle: { fg: ink, bg: cardBackground, bold: true },
  finishAccent: { fg: depth >= 8 ? '#5744a0' : 'blue', bg: cardBackground, bold: true },
  finishStatus: { fg: depth >= 8 ? '#26553d' : 'black', bg: depth >= 8 ? '#d9eeda' : 'green', bold: true },
  finishCode: { fg: depth >= 8 ? '#594486' : 'blue', bg: codeBackground },
  finishExecutable: { fg: depth >= 8 ? '#246653' : 'green', bg: codeBackground },
  finishPath: { fg: depth >= 8 ? '#884925' : 'red', bg: codeBackground },
  finishGithub: { fg: 'white', bg: depth >= 8 ? '#393353' : 'blue', bold: true },
  finishSponsor: { fg: depth >= 8 ? '#722d49' : 'black', bg: depth >= 8 ? '#f4dce5' : 'magentaBright', bold: true },
  active: { fg: paper, bg: pine, bold: true },
  brand: { fg: mint, bg: pine, bold: true },
  masthead: { fg: paper, bg: pine },
  button: { fg: pine, bg: mint, bold: true },
  warning: { fg: 'yellow', bold: true },
  destructive: { fg: 'black', bg: 'yellow', bold: true },
} satisfies Record<string, Style>
export type Tone = keyof typeof styles

function colorCode(color: string, channel: 38 | 48 | 58) {
  if (color.startsWith('#')) {
    const rgb = Number.parseInt(color.slice(1), 16)
    if (depth === 8) {
      const cube = (channel: number) => Math.max(0, Math.min(5, Math.round((channel - 55) / 40)))
      const index = 16 + 36 * cube(rgb >> 16) + 6 * cube((rgb >> 8) & 255) + cube(rgb & 255)
      return channel === 58 ? `58:5:${index}` : `${channel};5;${index}`
    }
    const channels = [rgb >> 16, (rgb >> 8) & 255, rgb & 255]
    return channel === 58 ? `58:2::${channels.join(':')}` : `${channel};2;${channels.join(';')}`
  }
  const index = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'].indexOf(color.replace(/Bright$/, ''))
  const bright = color.endsWith('Bright')
  if (channel === 58)
    return `58:5:${index + (bright ? 8 : 0)}`
  return String((channel === 48 ? 40 : 30) + index + (bright ? 60 : 0))
}

function sgr(style: Style) {
  const codes = ['0']
  if (style.bold)
    codes.push('1')
  if (style.dim)
    codes.push('2')
  if (process.env.NO_COLOR) {
    if (style.bg && style.bold)
      codes.push('7')
  }
  else {
    if (style.fg)
      codes.push(colorCode(style.fg, 38))
    if (style.bg)
      codes.push(colorCode(style.bg, 48))
  }
  return `\x1B[${codes.join(';')}m`
}

export function renderRow(cells: readonly Cell[], boundaries?: Set<number>, offset = 0) {
  let row = ''
  let lastStyle: Style | undefined
  for (let x = 0; x < cells.length; x++) {
    const cell = cells[x]
    if (cell.continuation)
      continue
    // 各区域按缓冲区的绝对列起笔，防止终端字宽差异把后面的分隔线推偏。
    if (x > 0 && boundaries?.has(offset + x))
      row += `\x1B[${x + 1}G`
    if (cell.style !== lastStyle) {
      row += sgr(cell.style)
      lastStyle = cell.style
    }
    row += cell.ch
  }
  return row
}

export function textWidth(text: string) {
  return Array.from(text).reduce((total, ch) => total + charCellWidth(ch), 0)
}

export function terminalText(text: string, tone: Tone, url?: string) {
  const style: Style = styles[tone]
  if (!url)
    return `${sgr(style)}${text}\x1B[0m`

  // 有些终端强制给 OSC 8 链接加虚线，但允许应用指定线条颜色。
  const underline = style.bg && !process.env.NO_COLOR ? `;${colorCode(style.bg, 58)}` : ''
  return `${sgr(style)}\x1B[24${underline}m\x1B]8;;${url}\x1B\\${text}\x1B]8;;\x1B\\\x1B[0m`
}

export function centerLabel(text: string, width: number) {
  const cells = textWidth(text)
  const padding = Math.max(0, Math.floor((width - cells) / 2))
  return ' '.repeat(padding) + text
}

export function clip(text: string, width: number, tail = false) {
  const chars = Array.from(text)
  if (tail)
    chars.reverse()
  const visible = []
  for (const ch of chars) {
    if (ch < ' ' || ch === '\x7F')
      continue
    width -= charCellWidth(ch)
    if (width < 0)
      break
    visible.push(ch)
  }
  return (tail ? visible.reverse() : visible).join('')
}

export interface Surface {
  cols: number
  rows: number
  text: (x: number, y: number, width: number, value: string, tone?: Tone, click?: () => void) => void
  overlay: (x: number, y: number, width: number, height: number) => void
}
