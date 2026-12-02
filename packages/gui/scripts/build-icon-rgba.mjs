import { Buffer } from 'node:buffer'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'

const ICON_SIZE = 64
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = PNG.sync.read(readFileSync(join(root, 'assets', 'icon.png')))

if (src.width !== src.height || src.width % ICON_SIZE !== 0)
  throw new Error(`icon.png 尺寸 ${src.width}x${src.height} 必须是 ${ICON_SIZE} 的整数倍正方形`)

const scale = src.width / ICON_SIZE
const out = Buffer.alloc(ICON_SIZE * ICON_SIZE * 4)

// 按预乘 alpha 做面积平均，避免透明边缘混入未预乘的 RGB 后发黑
for (let y = 0; y < ICON_SIZE; y++) {
  for (let x = 0; x < ICON_SIZE; x++) {
    let r = 0
    let g = 0
    let b = 0
    let a = 0
    for (let sy = y * scale; sy < (y + 1) * scale; sy++) {
      for (let sx = x * scale; sx < (x + 1) * scale; sx++) {
        const i = (sy * src.width + sx) * 4
        const alpha = src.data[i + 3] / 255
        r += src.data[i] * alpha
        g += src.data[i + 1] * alpha
        b += src.data[i + 2] * alpha
        a += alpha
      }
    }
    const o = (y * ICON_SIZE + x) * 4
    if (a > 0) {
      out[o] = Math.round(r / a)
      out[o + 1] = Math.round(g / a)
      out[o + 2] = Math.round(b / a)
    }
    out[o + 3] = Math.round((a / (scale * scale)) * 255)
  }
}

writeFileSync(join(root, 'assets', 'icon.rgba'), out)
console.log(`assets/icon.rgba: ${ICON_SIZE}x${ICON_SIZE}, ${out.length} bytes`)
