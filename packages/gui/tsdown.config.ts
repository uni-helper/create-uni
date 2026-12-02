import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/bin.ts'],
  format: ['cjs'],
  platform: 'node',
  target: 'node24',
  dts: true,
  clean: true,
})
