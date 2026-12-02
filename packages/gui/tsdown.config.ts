import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/bin.ts'],
  format: ['cjs'],
  platform: 'node',
  target: 'node24',
  dts: false,
  minify: true,
  copy: [
    { from: 'assets/icon.png', to: 'dist' },
    { from: 'assets/icon.rgba', to: 'dist' },
  ],
  // 界面产物在 dist/ui，只清理 tsdown 自己的输出
  clean: ['dist/*.cjs', 'dist/*.d.cts'],
})
