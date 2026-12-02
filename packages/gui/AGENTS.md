# @create-uni/gui

`create-uni --gui` 打开的桌面窗口。TypeScript 实现，用 tsdown 打成 CJS（`dist/index.cjs`、`dist/bin.cjs`）：`@webviewjs/webview`（内置 `tao`/`wry` 的预编译二进制）开一个 375×667 无边框窗口，界面是 `packages/ui` 打出来的单个 HTML。

## 命令

```bash
pnpm build:gui                # 根目录：cd packages/gui && tsdown → dist
pnpm -C packages/gui dev      # tsdown --watch
pnpm build:ui                 # 构建界面到 packages/gui/src/ui/index.html（非 dev 模式运行/发布前需要）
pnpm dev                      # core/info/mcp/gui watch + ui 的 vite dev server
pnpm play --gui               # 另开终端，经 CLI 打开窗口（dev 构建会加载 vite server）
```

bin 指向 `dist/bin.cjs`，所以运行前要先有 `dist`（`pnpm build:gui`，或 `pnpm dev` 里的 tsdown watch）。直接验证需要完整的配置 JSON（`templateList` / `plugin` / `module` / `css` / `ui` 五个数组）。不带 `CREATE_UNI_GUI_INPUT` 直接运行只会看到内置提示页，这是预期行为。

## 关键约束

- **跨进程通信靠环境变量和 stdout**：`packages/core` 把选项列表 JSON 塞进 `CREATE_UNI_GUI_INPUT` 再 spawn 本包，`src/index.ts` 把它拼成 `window.create_uni_data=...` 的 preload 注入页面（当前目录注入 `window.create_uni_current_dir`）。用户确认后，`install` 分支把 JSON 写到 stdout 再关窗，`packages/core` 的 `command/actions/gui.ts` 读 stdout 解析。stdout 上只能有这一条 JSON，其他调试输出不要用 stdout。
- **dev 和发布模式加载的界面来源不同**：core 的 dev 分支（`// #if CREATE_UNI_DEV`）会设置 `CREATE_UNI_GUI_DEV=1`，`src/index.ts` 先探测 `http://localhost:4006/`，可达就走 vite dev server（`packages/ui`，带 DevTools），否则显示提示页；非 dev 模式用 `readFileSync` 读同包的 `src/ui/index.html`。该文件由 `pnpm build:ui` 生成、被 `.gitignore` 排除，发布时 `prepublishOnly` 会构建 dist 和界面。
- **失败时不白屏**：无 `CREATE_UNI_GUI_INPUT`、JSON 缺字段、界面未构建、dev server 未启动时，`src/index.ts` 加载内置提示页（带关闭按钮）；页面脚本抛错时 preload 注入的监听会盖一层错误覆盖层。排查 GUI 先看这两处。
- **IPC 协议**：页面用 `window.ipc.postMessage('event|payload')`，`src/index.ts` 按第一个 `|` 拆开。事件名约定在 `packages/ui/src/constants/USER_EVENT.ts`，加事件要两边一起改。
- **选目录没有跨平台 Node 原生 API**：macOS 走 `osascript`（`choose folder`），Windows 走 PowerShell 的 `FolderBrowserDialog`，Linux 先试 `zenity` 再试 `kdialog`。选择结果通过 `evaluateScript` 以 `pathEvent` CustomEvent 回传页面。
- **`@webviewjs/webview` 要求 Node >= 24**，`package.json` 的 `engines` 同步声明；各平台二进制由它的 optionalDependencies 在安装时提供，所以本包和 CI 都不需要 Rust 工具链。
- `src/bin.ts`（产物 `dist/bin.cjs`）只做一件事：调用 `createWebview()`。

## 发布

`gui_release.yml` 在 push 到 main 且动了 `packages/gui` 或 `packages/ui` 时触发：安装依赖、`pnpm build:ui` 后直接 `npm publish`（提交信息带裸版本号发正式版，否则发 `next`），`prepublishOnly` 会先跑 tsdown 和界面构建。没有平台矩阵，也不需要预编译产物。
