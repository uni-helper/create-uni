# @create-uni/gui

`create-uni --gui` 打开的桌面窗口。TypeScript 实现，用 tsdown 打成 CJS（`dist/index.cjs`、`dist/bin.cjs`）：`@webviewjs/webview`（内置 `tao`/`wry` 的预编译二进制）开一个 375×667（iPhone SE 16:9）无边框、等比缩放窗口，界面源码在 `ui/`，由 Vite 打成单个 `dist/ui/index.html` 后加载。

## 命令

```bash
pnpm build:gui                # 根目录：cd packages/gui && pnpm build（vite build + tsdown）
pnpm -C packages/gui build    # 等价于上面，产出 dist 和 dist/ui
pnpm -C packages/gui dev      # tsdown --watch + 界面 vite build --watch（并行）
pnpm -C packages/gui build:ui # 只构建界面到 packages/gui/dist/ui/index.html
pnpm dev                      # core/info/mcp watch + gui 的两个 watch
pnpm play --gui               # 另开终端，经 CLI 打开窗口
```

bin 指向 `dist/bin.cjs`，所以运行前要先有 `dist`（`pnpm build:gui`，或 `pnpm dev` 里的 tsdown watch）。界面由 `vite build --watch` 直接写进 `dist/ui`，改 `ui/` 下的源码后刷新窗口即可看到。直接验证需要完整的配置 JSON（`templateList` / `plugin` / `module` / `css` / `ui` 五个数组）。不带 `CREATE_UNI_GUI_INPUT` 直接运行只会看到内置提示页，这是预期行为。

## 关键约束

- **跨进程通信靠环境变量和 stdout**：`packages/core` 把选项列表 JSON 塞进 `CREATE_UNI_GUI_INPUT` 再 spawn 本包，`src/index.ts` 把它拼成 `window.create_uni_data=...` 的 preload 注入页面（当前目录注入 `window.create_uni_current_dir`）。用户确认后，`install` 分支把 JSON 写到 stdout 再关窗，`packages/core` 的 `command/actions/gui.ts` 读 stdout 解析。stdout 上只能有这一条 JSON，其他调试输出不要用 stdout。
- **dev 和发布模式都读 `dist/ui/index.html`**：core 的 dev 分支（`// #if CREATE_UNI_DEV`）会设置 `CREATE_UNI_GUI_DEV=1`，本包只把它用于开启 DevTools 和调整提示文案；界面来源统一是 `dist/ui/index.html`，由 `vite build --watch`（dev）或 `pnpm build`（发布）生成。`dist` 整体在 `.gitignore` 里不入库，`files: ["dist"]` 会把界面一起发布；发布时 `prepublishOnly` 会先构建界面和 dist。
- **tsdown 只清理自己的产物**：`tsdown.config.ts` 的 `clean` 限定为 `dist/*.cjs`、`dist/*.d.cts`，不要改回 `true`，否则 watch 重建会删掉 `dist/ui`。
- **产物面向 bin 消费，不生成 dts**：本包只被 `create-uni --gui` 以 bin 方式 spawn，没有类型消费方，所以 `tsdown.config.ts` 里 `dts: false`、`minify: true`，`package.json` 不声明 `types`。界面构建用 terser（`compress.passes: 2`）并关掉 `modulePreload` polyfill——单文件内联用不到，这些都是为了压小发布体积（GUI 包体积是核心目标，别退回 esbuild minify / 别打开 polyfill）。
- **失败时不白屏**：无 `CREATE_UNI_GUI_INPUT`、JSON 缺字段、界面未构建时，`src/index.ts` 加载内置提示页（带关闭按钮）；页面脚本抛错时 preload 注入的监听会盖一层错误覆盖层。排查 GUI 先看这两处。
- **IPC 协议**：页面用 `window.ipc.postMessage('event|payload')`，`src/index.ts` 按第一个 `|` 拆开。事件名约定在 `ui/src/constants/USER_EVENT.ts`，加事件要两边一起改。
- **窗口等比缩放**：窗口必须用逻辑像素创建（`logical: true`，默认是物理像素，HiDPI 屏上会小一半）。宽高比固定为 iPhone SE 的 16:9（默认 375×667，`ASPECT_RATIO` 常量）。Tao 没有原生宽高比约束：`bindProportionalResize` 监听 `resize`，按变化更大的那条边判断拖动意图，把尺寸校正回该比例（宽度 281 到主屏高度 95% 对应的宽度），再用 `webview.zoom(宽度 / 375)` 让界面整体等比放大/缩小，界面始终按 375×667 的 CSS 视口排版。`maximizable: false` 防止最大化破坏比例；`setMinSize` 对程序化 `setSize` 不生效，上下限由校正逻辑自己夹住。
- **macOS 圆角靠透明窗口 + CSS**：`decorations: false` 的无边框窗口在 macOS 上是矩形，系统不会加圆角。所以 macOS 上窗口和 webview 都开 `transparent`（非 macOS 保持不透明，避免 Windows/Linux 透明窗口的兼容问题），页面根容器 `.app-shell` 在 `html.platform-darwin` 下加 `border-radius: 10px`（`create_uni_platform` 由 preload 注入）。固定定位的 `.app-drawer` 不受根容器 `overflow` 裁剪，要自己补底部圆角；窗口透明后圆角外透出的是桌面，不能再给 `body` 设不透明背景。
- **两套图标资源**：`assets/icon.png`（256px 量化 PNG）给 macOS `setDockIcon`，它只收编码后的图片；`assets/icon.rgba`（64×64 原始 RGBA，16 KB）给 Windows/Linux `setWindowIcon`，运行时直接读字节，不依赖解码库。改 `icon.png` 后要跑 `pnpm -C packages/gui icon:rgba` 重新生成（pngjs 只是该脚本的 devDependency）。
- **选目录没有跨平台 Node 原生 API**：macOS 走 `osascript`（`choose folder`），Windows 走 PowerShell 的 `FolderBrowserDialog`，Linux 先试 `zenity` 再试 `kdialog`。选择结果通过 `evaluateScript` 以 `pathEvent` CustomEvent 回传页面。
- **`@webviewjs/webview` 要求 Node >= 24**，`package.json` 的 `engines` 同步声明；各平台二进制由它的 optionalDependencies 在安装时提供，所以本包和 CI 都不需要 Rust 工具链。
- `src/bin.ts`（产物 `dist/bin.cjs`）只做一件事：调用 `createWebview()`。
- 界面依赖（vue 3.6 RC、UnoCSS、@iconify-json/lucide 等）都是 `devDependencies`，会被 Vite 内联进单个 HTML；运行时依赖只有 `@webviewjs/webview` 和 `open`。
- **界面是 Vue Vapor 应用**：所有 SFC 都写 `<script setup vapor>`，入口用 `createVaporApp`，`@vitejs/plugin-vue` 开启 `features.vapor`。Vapor 不支持 Teleport/Transition 等，弹层都是自绘 `fixed` 元素 + `style.css` 里的 CSS 动画；图标用 UnoCSS `presetIcons`（`i-lucide-*` + `uno.config.ts` 里内联的 `app` 集合），图标 `span` 必须带 `inline-block`，否则 `inline` 元素宽高为 0。

## 发布

`gui_release.yml` 在 push `gui-v*` tag 时触发（`bump.config.ts` 配置为 `tag: 'gui-v%s'`，即 `pnpm release:gui` 打出的 tag）：`sxzz/workflows/setup-js` 安装依赖后直接 `pnpm publish --access public --no-git-checks`，走 npm trusted publishing（OIDC + `id-token: write`），不需要 NPM_TOKEN；`prepublishOnly` 会先跑 `pnpm build` 生成 dist 和界面。没有平台矩阵，也不需要预编译产物。
