# create-uni

一个 uni-app 项目脚手架 monorepo。`packages/core` 是 `create-uni` CLI（`npm create uni`），它把 `packages/config` 里的选项渲染成本地模板拼出一个新项目，或者直接 clone 远程模板仓库；`--gui` 交给 `@create-uni/gui`（基于 `@webviewjs/webview` 的桌面窗口）选配置，`--info` 交给 `@create-uni/info` 检测环境。

## Project

- 语言与运行时：TypeScript（`strict: true`，目标 `es2018`），构建产物是 CJS（tsup，`target: node14`，生产 `terser` 压缩）。`packages/gui` 也是 TypeScript，用 tsdown 打包成 CJS（`dist/index.cjs`、`dist/bin.cjs`）。
- Node.js：CI 全部用 24.x。仓库没有 `.node-version`，也没有根 `engines`；`packages/gui` 声明 `node >= 24`（`@webviewjs/webview` 的要求）。
- pnpm：`12.3.4`，由根 `package.json` 的 `packageManager` 固定。`pnpm-workspace.yaml` 用 `packages: packages/*` 声明工作区。根 `package.json` 通过 `link:` 依赖把 `create-uni`、`@create-uni/gui`、`@create-uni/info` 指向本地目录。
- `packages/gui` 不需要原生编译：`@webviewjs/webview` 通过 optionalDependencies 安装当前平台的预编译二进制，所以开发、CI 和发布都不需要 Rust 工具链。
- 发布物：`create-uni`（`packages/core`）、`@create-uni/info`、`@create-uni/mcp`、`@create-uni/gui` → npm；gui 是 TS 源码、tsdown 打出的 JS 包，原生窗口由依赖 `@webviewjs/webview` 的平台二进制提供。`packages/config`、`packages/shared` 是 `private` 内部包，不发布；gui 界面的源码在 `packages/gui/ui`，构建后随 gui 一起发布。
- 入口：`packages/core`、`packages/info`、`packages/mcp` 都打包成单个 `dist/outfile.cjs`；`packages/gui` 的 bin 是 `dist/bin.cjs`，加载 `dist/index.cjs`，界面是 `dist/ui/index.html`。

## Commands

```bash
pnpm i                # 安装依赖并链接根清单中声明的三个本地包
pnpm dev              # turbo 并行 dev：core/info/mcp 的 tsup watch、gui 的 tsdown + 界面 vite build watch
pnpm dev:core         # 只 watch packages/core（CREATE_UNI_DEV=true，产物 packages/core/dist/outfile.cjs）
pnpm dev:gui          # 只 watch packages/gui（tsdown --watch + 界面 vite build --watch）
pnpm dev:info         # 只 watch packages/info
pnpm dev:mcp          # 只 watch packages/mcp
pnpm build            # turbo 全量构建（core/info/mcp 的产物 + gui 的 dist 和界面）
pnpm build:core       # 构建 CLI（tsup），产出 packages/core/dist/outfile.cjs
pnpm build:gui        # 构建 gui（界面 vite build + tsdown），产出 packages/gui/dist（含 dist/ui）
pnpm build:info       # 构建 @create-uni/info
pnpm build:mcp        # 构建 @create-uni/mcp
pnpm play             # node packages/core/dist/outfile.cjs，用刚构建的产物跑一次
pnpm lint             # eslint .（根配置 @uni-helper/eslint-config）
pnpm lint:fix         # eslint . --fix
pnpm typecheck        # 检查工作区的 TypeScript 源码和 GUI 的 Vue 组件
pnpm test:core        # 打包 CLI 并离线验证生成和克隆，--build 加跑四个样例，--full 追加所有 UI 和远程模板
pnpm -C packages/mcp test   # vitest，唯一的单元测试（inline snapshot）
pnpm release:core     # cd packages/core && bumpp（info/mcp/gui 同理）
pnpm up               # 升级 packages/core/template 依赖（taze）+ uni-app 版本（uvm）
```

## Architecture

| 路径 | 职责 |
| --- | --- |
| `packages/core/src/index.ts` | CLI 唯一入口：minimist 解析参数、分发、决定渲染哪些模板片段、落盘 |
| `packages/core/src/command/` | `--help` / `--info` / `--gui` 三个旁路；`composeCommand.ts` 按当前包管理器拼出 `npx`/`pnpm dlx`/`yarn dlx`/`bun x` + `@latest` |
| `packages/core/src/tui/` | 终端配置面板，`components/` 存放界面组件，`draft.ts` 管理配置草稿和预览，`terminal.ts` 用 `@simon_he/vue-tui/core` 绘制界面并处理鼠标、键盘输入，`file.ts` 处理目录覆盖 |
| `packages/core/src/utils/` | `renderTemplate`（EJS + 目录递归 + `_filename` → `.filename` + package.json 深合并）、`cloneRepo`（远程模板，失败按 URL 列表重试）、`validateArgv`（参数白名单校验）、`sortDependencies`（package.json 字段排序） |
| `packages/core/template/` | 本地模板片段：`base`、`config/{typescript,lint}`、`plugin/*`、`module/*`、`UI/*`、`UI/atomicCSS` |
| `packages/config/src/*.data.ts` | 模板/插件/模块/UI/CSS 的选项数据。CLI、GUI、MCP 三处都读这里 |
| `packages/info/src/` | 读 `@dcloudio/uni-app` 依赖与环境、VSCode/Volar 插件，输出项目体检报告 |
| `packages/mcp/src/` | MCP 服务，暴露 `create-with-template`、`create-custom` 两个工具 |
| `packages/gui/src/index.ts` | `@webviewjs/webview` 开 375×667 无边框窗口（iPhone SE 16:9、逻辑像素，可拖拽边缘等比缩放、界面同步缩放）：preload 注入选项、IPC 处理安装/拖拽/开浏览器/选目录，stdout 回传 JSON；tsdown 产出 `dist/index.cjs`，bin 是 `dist/bin.cjs` |
| `packages/gui/ui/src/` | gui 界面的 Vue Vapor 应用（`<script setup vapor>` + UnoCSS），`vite-plugin-singlefile` 打成单个 `dist/ui/index.html` |
| `packages/shared/src/` | banner 打印、spinner、目录非空判断 |

### 关键约束

- **gui 要先构建 dist，界面产物在 `dist/ui`**：`packages/gui` 的 bin 指向 `dist/bin.cjs`，运行前需要 `pnpm build:gui`（`pnpm dev` 里的 tsdown watch 会构建）；界面由 `packages/gui/ui` 的 Vite 应用生成到 `dist/ui/index.html`，GUI 用 `readFileSync` 读取，缺失时显示内置提示页。`pnpm dev`/`pnpm dev:gui` 并行跑 `tsdown --watch` 和 `vite build --watch`，界面直接写进 `dist/ui`，不再启动或探测 dev server；`CREATE_UNI_GUI_DEV` 只用于开启 DevTools 和调整提示文案。发布时 `prepublishOnly` 会构建 dist 和界面。
- **构建期有两条代码路径**：`// #if CREATE_UNI_DEV` / `// #if !CREATE_UNI_DEV` 由 `unplugin-preprocessor-directives`（esbuild 插件）在构建时裁剪。dev 分支用本地 `pnpm create-uni-gui` 并设置 `CREATE_UNI_GUI_DEV=1`，发布分支用 `composeCommand()` 拼出的远程命令。改 `command/actions/{gui,info}.ts` 时两个分支都要写，重复声明靠 `// #ts-expect-error` 压住。
- **`@create-uni/config` 和 `@create-uni/shared` 不以构建产物被消费**：它们的 `main` 指向 `src/index.ts`，`exports` 支持直接引用源码。`@create-uni/config` 为 `src/type` 和 `src/template.data` 显式声明了无扩展名入口，以便 `bundler` 模式解析。
- **`ano` 强制 UnoCSS**：`src/index.ts` 里选中 `ano` 时会覆盖用户传入的 cssType；`-m unocss` 是旧版写法，会被迁移成 `--css unocss`。
- **模板渲染顺序**：`base` → `config/*` → `plugin/*`（选了任何 UI 库时自动补 `import` 插件）→ `module/*` → `UI/*`。后渲染的片段通过 `deepMerge` 覆盖前面的 `package.json`。
- **非 custom 模板不走本地渲染**：`templateType.type !== 'custom'` 时直接 `cloneRepo` 到目标目录，`packages/core/template` 完全不参与。

## Conventions

- ESLint 用 `@uni-helper/eslint-config`，`no-console` 是 warning，忽略 `dist/outfile.cjs`、`packages/core/template/**/*.test.js`。代码风格跟随仓库现状：单引号、无分号、2 空格缩进。
- `.vscode/settings.json` 关掉了 Prettier、保存时跑 ESLint 修复。
- 注释和交互文案用中文；给 agent/用户的报告类文本也用中文。
- `packages/mcp/test/promptBuilder.test.ts` 用 inline snapshot 断言提示词文案。改动 `packages/config/src/*.data.ts` 的 `description` 会连带改动快照，先跑测试看差异再 `-u`。
- `packages/core/test` 从发布包运行 CLI。日常 CI 在 macOS 和 Windows 各用一个 Runner 跑 `pnpm test:core --build`，包含在生成项目里验证 `packages/info`。
- 提交信息用 Conventional Commits（`feat:`、`fix:`、`chore:`、`ci:` 等），`pre-commit` 由 `simple-git-hooks` 跑 `lint-staged`（只做 `eslint --fix`）。
- 版本互相独立：四个包各自 `bumpp`，tag 前缀分别是 `core-v*`、`info-v*`、`mcp-v*`、`gui-v*`；对应 release workflow 在 tag push 时用 `pnpm publish` + OIDC trusted publishing 发布，不需要 NPM_TOKEN。
- `pnpm-workspace.yaml` 里设了 `minimumReleaseAgeExclude: ['@types/node@22.20.2']` 和 `trustPolicy: off`；新依赖装不上或版本被卡住时先看这里。
- `packages/gui` 改 `src/*.ts` 后由 tsdown watch 重新打包；改 `ui/` 下的界面源码时 `vite build --watch` 会把单文件 HTML 重新写进 `dist/ui`，刷新窗口即可看到。它的原生窗口来自 `@webviewjs/webview` 预编译二进制，不需要 Rust 工具链。只想跑 CLI 时用 `pnpm dev:core`。
