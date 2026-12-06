export type Focus = 'nav' | 'editor' | 'preview' | 'create'

export interface Area {
  x: number
  y: number
  width: number
  height: number
}

export function panelLayout(cols: number, rows: number) {
  const short = rows < 16
  const top = short ? 2 : 4
  const bottom = rows - 2
  const navWidth = cols >= 58 ? (cols >= 96 ? 19 : 15) : 0
  const previewWidth = cols >= 76 ? Math.min(34, Math.floor(cols * 0.3)) : 0
  const sidebar: Area | undefined = previewWidth
    ? { x: cols - previewWidth, y: top, width: previewWidth, height: bottom - top }
    : undefined

  const x = navWidth + (navWidth ? 2 : 1)
  const width = cols - previewWidth - x - 1
  const y = top + (short ? 1 : 2)
  const hintY = bottom - (short ? 1 : 2)
  const fieldArea = { x, y, width, height: Math.max(1, hintY - y) }
  const previewTab = { x, y, width, height: Math.max(1, bottom - y) }
  return { short, top, bottom, navWidth, sidebar, fieldArea, hintY, previewTab }
}
