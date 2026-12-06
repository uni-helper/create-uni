export type Focus = 'nav' | 'editor' | 'preview' | 'create'

export interface Area {
  x: number
  y: number
  width: number
  height: number
}

export function panelLayout(cols: number, rows: number) {
  const short = rows < 21
  const pad = cols >= 96 ? 4 : cols >= 50 ? 2 : 1
  const navY = short ? 1 : 4
  const top = navY + (short ? 2 : 3)
  const bottom = rows - (short ? 2 : 3)
  const previewWidth = cols >= 76 ? Math.min(42, Math.floor(cols / 3)) : 0
  const sidebar: Area | undefined = previewWidth
    ? { x: cols - pad - previewWidth, y: top, width: previewWidth, height: bottom - top }
    : undefined
  const width = (sidebar?.x ?? cols) - pad * 2
  const y = top + (short ? 1 : 2)
  const hintY = bottom - (short ? 1 : 2)
  const fieldArea = { x: pad, y, width, height: Math.max(1, hintY - y) }
  const previewTab = { x: pad, y, width, height: Math.max(1, bottom - y) }
  return { pad, short, navY, top, sidebar, fieldArea, hintY, previewTab }
}
