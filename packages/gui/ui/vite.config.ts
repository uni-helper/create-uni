import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  root: __dirname,
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  plugins: [
    vue({ features: { vapor: true } }),
    UnoCSS(),
    viteSingleFile(),
  ],
  build: {
    outDir: resolve(__dirname, '../dist/ui'),
    emptyOutDir: true,
    minify: mode === 'development' ? false : 'terser',
    terserOptions: { compress: { passes: 2 } },
    // 单文件内联，没有 modulepreload 链接，polyfill 是死代码
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
}))
