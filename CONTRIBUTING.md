# 参与贡献

感谢你愿意花时间改进 `create-uni`。这份文档说明项目结构、本地开发流程、测试方式和提交规范，读完就能跑起来提第一个 PR。

## 前置条件

| 工具 | 版本 | 出处 |
| :---: | :---: | :--- |
| Node.js | 24.x | CI 矩阵（`.github/workflows/*_test.yml`、`lint.yml`）。仓库没有 `.node-version`，根 `package.json` 也没有 `engines`，本地用其他版本一般不报错，但 CI 只验证 24。`packages/gui` 单独声明了 `node >= 24`，因为 `@webviewjs/webview` 要求 24+ |
| pnpm | 12.3.4 | 根 `package.json` 的 `packageManager` 字段（`packages/config`、`packages/core`、`packages/info`、`packages/mcp`、`packages/shared` 也各自声明了同一版本） |

`packages/core`、`packages/info`、`packages/mcp` 是纯 TypeScript + tsup；`packages/gui` 是 TypeScript + tsdown，原生窗口来自 `@webviewjs/webview` 的预编译二进制。所有包都不需要 Rust/Cargo 工具链。

## 仓库结构

```text
create-uni/
├── packages/
│   ├── config/     模板、插件、模块、UI 库、原子化 CSS 的选项数据（私有包，直接以源码被引用）
│   ├── core/       脚手架本体 create-uni：解析参数、交互提问、下载/渲染模板
│   │   └── template/  本地模板片段，EJS 渲染后拼到项目里
│   ├── gui/        --gui 打开的桌面窗口，TypeScript + tsdown，基于 @webviewjs/webview；ui/ 是内置界面源码（Vue Vapor + UnoCSS + vite）
│   ├── info/       @create-uni/info：检测 uni-app 项目的依赖、环境和 VSCode 插件
│   ├── mcp/        @create-uni/mcp：MCP 服务，把创建项目的能力暴露给 AI 助手
│   └── shared/     公用方法：banner、spinner、目录非空判断（私有包）
├── scripts/        dev 健康检查、uni-app 升级检测
└── .github/        CI、发布 workflow 和截图
```

## 本地开发

```shell
pnpm i            # 安装依赖并链接根清单中声明的 create-uni、@create-uni/info、@create-uni/gui
pnpm dev          # turbo 并行跑所有包的 dev：core/info/mcp 的 tsup watch、gui 的 tsdown + 界面 vite build watch
```

按包单独启动：

```shell
pnpm dev:core     # 只 watch packages/core，产物 packages/core/dist/outfile.cjs
pnpm dev:gui      # 只 watch packages/gui（tsdown --watch + 界面 vite build --watch）
pnpm dev:info     # 只 watch packages/info
pnpm dev:mcp      # 只 watch packages/mcp
```

`packages/config` 和 `packages/shared` 没有构建步骤，它们的 `main` 直接指向 `src/index.ts`，改完立刻生效。`packages/gui` 改 `src/*.ts` 后由 tsdown 重新打包，产物在 `packages/gui/dist`；改 `packages/gui/ui` 下的界面源码后由 `vite build --watch` 重新写 `packages/gui/dist/ui/index.html`。

改 GUI 的流程：`pnpm dev`（core 以 dev 模式 watch；gui 同时跑 tsdown watch 和界面构建 watch，`--gui` 时会设置 `CREATE_UNI_GUI_DEV=1` 打开 DevTools），另开一个终端跑 `pnpm play --gui`。

### 构建与本地试用

```shell
pnpm build:core   # 构建 create-uni CLI
pnpm build:gui    # 构建 gui 的 dist 和界面（dist/ui/index.html）
pnpm build        # turbo 全量构建（core/info/mcp 的产物 + gui 的 dist 和界面）
pnpm play         # node ./packages/core/dist/outfile.cjs，用刚构建的产物跑一次
```

`pnpm build:core` 之后，根目录的 `create-uni` 命令也可用（`pnpm create-uni`），参数与线上版本一致；建议在临时目录里跑，避免在仓库里生成项目。

改动 gui 的界面时：`pnpm dev` 里界面的 `vite build --watch` 会把新的单文件 HTML 写进 `packages/gui/dist/ui`，刷新窗口即可看到；只有要以非 dev 模式运行（`pnpm build:gui` 后执行 `node packages/gui/dist/bin.cjs`）或发布时才需要手动构建。`packages/gui/dist` 在 `.gitignore` 里，不入库，`@create-uni/gui` 的 `prepublishOnly` 会在发布前构建 dist 和界面。

模板相关的改动通常在 `packages/core/template/` 和 `packages/config/src/*.data.ts` 两处，前者是文件内容，后者是交互选项，两边要同时加。

## 测试与检查

```shell
pnpm lint         # eslint .（根配置 @uni-helper/eslint-config）
pnpm lint:fix     # eslint . --fix
pnpm typecheck    # 检查工作区的 TypeScript 源码和 GUI 的 Vue 组件
pnpm test:core         # 构建并打包 CLI，离线检查项目生成和模板克隆
pnpm test:core --build # 加跑日常 CI 的四个真实样例
pnpm test:core --full  # 加跑全插件下的各 UI 组合和远程 vitesse 模板
pnpm -C packages/mcp test # vitest，packages/mcp 的单元测试（含 inline snapshot）
```

根 `pnpm typecheck` 先用 `tsc --noEmit` 检查工作区的 Node 包，再调用 GUI 包的类型检查命令，由 `vue-tsc` 检查 Vue 组件。

Core 测试从 `pnpm pack` 生成的发布包运行 CLI，检查 80 KiB 体积预算，在系统临时目录生成项目并自动清理。离线检查覆盖 JS/TS、所有 CSS 和 UI 选项、基础与全插件配置、旧参数 `-m unocss`。远程模板逻辑通过本地 Git 仓库验证镜像回退、项目改名和清理 `.git`。

日常 CI 会依次在以下样例里安装依赖，构建 H5 和微信小程序并检查实际产物。

| 样例 | 安装方式 | 额外检查 |
| --- | --- | --- |
| JS 基础项目 | npm | 构建并运行 `@create-uni/info`，检查报告中的 uni-app 版本 |
| TS、ESLint、全插件、全模块、Tailwind CSS | pnpm | npm 依赖解析和微信小程序 dev 首次编译 |
| TS、Ano UI、UnoCSS | pnpm | 验证 UnoCSS 集成 |
| JS、uView Pro | pnpm | 验证自动引入组件 |

每周三及手动选择 `full` 时，同一工作流还会用全插件配置分别构建各 UI 的 JS 和 TS 项目，并从上游克隆 `vitesse` 构建。日常流程不依赖远程模板仓库的可用性。

`packages/mcp` 的测试比对 inline snapshot。选项文案在 `packages/config/src/*.data.ts` 里，改了文案就要同步快照：先跑测试看差异，确认新输出正确后运行 `pnpm -C packages/mcp test -- -u`。

`packages/gui` 没有单元测试，验证方式是 `pnpm dev`（gui 的 tsdown watch + 界面 `vite build --watch`）后另开终端 `pnpm play --gui`。不带配置数据直接运行 `node packages/gui/dist/bin.cjs` 只会看到内置提示页，这是预期行为。

### 提交前

`simple-git-hooks` 已在 `pnpm i` 时装好，`pre-commit` 会执行 `pnpm lint-staged`，即对暂存文件跑 `eslint --fix`。类型检查和测试需要单独运行。

## 代码架构

`packages/core` 的主流程：

1. `src/index.ts` 用 minimist 解析参数，交给 `src/command/index.ts` 判断是 `--help`、`--info`、`--gui` 还是正常创建。
2. `--gui` 走 `src/command/actions/gui.ts`：把 `packages/config` 里的选项序列化成 JSON 通过环境变量传给 `@create-uni/gui`，子进程 stdout 回传用户选择的配置。`--info` 同理，转调 `@create-uni/info`。
3. 没有项目名时进入 `src/tui/`，通过 TUI 配置总览修改模板、插件、模块等；有项目名时用 `src/utils/validateArgv.ts` 校验参数，非法值直接退出并提示可选值。
4. `src/utils/renderTemplate.ts` 用 EJS 渲染 `template/` 下的文件，`cloneRepo.ts` 下载远程模板，`sortDependencies.ts` 排好 `package.json` 字段顺序后落盘。

构建期有两条代码路径靠 `unplugin-preprocessor-directives` 切换：`// #if CREATE_UNI_DEV` 分支只在 `pnpm dev`（`CREATE_UNI_DEV=true`）时生效，用 `pnpm create-uni-gui` 这类本地命令；发布版走 `// #if !CREATE_UNI_DEV` 分支，用 `npx @create-uni/gui@latest` 这类远程命令。改这块时两个分支都要考虑，tsup 会按当前构建丢掉另一个分支。

## 提交规范

提交信息使用 [Conventional Commits](https://www.conventionalcommits.org/)，类型取自 `git log` 里现有用法：`feat`、`fix`、`refactor`、`docs`、`ci`、`build`、`test`、`style`、`chore`。常用格式：

```text
feat: 新增 hy-app 组件库选项
fix(core): 修复同名目录覆盖判断
ci: 将 node 版本更新至 24.x
```

范围（括号里的部分）可选，通常写包名或文件名，如 `feat(plugin):`、`fix(scripts/dev.cjs):`。

一个 PR 只解决一个问题。改到下面这些内容时，请在同一个 PR 里同步更新：

- 新增或调整模板、插件、模块、UI 库：`packages/config/src/*.data.ts` 与 README 里的对应表格
- 改动 CLI 参数：`packages/core/src/index.ts` 的 alias、`packages/core/src/constants/index.ts` 的帮助文案、README 的参数说明表
- 改动构建或脚本：`package.json` 的 `scripts` 与本文档的命令

## Pull Request 指南

- 说明改了什么、为什么改，涉及交互或参数设计时先开 issue 讨论方案。
- 本地至少跑通 `pnpm lint`。改动 `packages/core` 时，按上文手动生成一次项目。
- 面向 `main` 的 PR 在 `core_test.yml` 中使用两个 Node 24 任务，`Core (macos-latest)` 和 `Core (windows-latest)` 各占一个 Runner。两个任务均须成功，单个平台失败不会取消另一个平台。同一 PR 有新提交时取消旧运行。
- 新增 UI 库、插件和模块后，测试会从 `packages/config/src` 自动读取选项。需要特别验证的集成场景可以加到 `packages/core/test/index.mjs`。

## 发布

只有维护者需要执行。版本号用 [bumpp](https://github.com/antfu/bumpp) 提升：

```shell
pnpm release:core   # 等价于 cd packages/core && bumpp
pnpm release:info
pnpm release:mcp
pnpm release:gui
```

`bumpp` 提交并打 tag 后，对应的 release workflow 负责发布：

| 包 | 触发方式 | workflow |
| :---: | :--- | :---: |
| `create-uni` | tag `core-v*` | `core_release.yml` |
| `@create-uni/info` | tag `info-v*` | `info_release.yml` |
| `@create-uni/mcp` | tag `mcp-v*` | `mcp_release.yml` |
| `@create-uni/gui` | tag `gui-v*` | `gui_release.yml` |

gui 不再编译原生模块：workflow 安装依赖后直接 `pnpm publish`（`prepublishOnly` 会构建 dist 和界面），通过 npm trusted publishing（OIDC）发布，不需要 NPM_TOKEN。原生窗口二进制由依赖 `@webviewjs/webview` 在安装时按平台提供。

`pnpm up` 会跑 `taze` 批量升级 `packages/core/template` 下的依赖，再用 `@dcloudio/uvm` 更新 uni-app 版本；`.github/workflows/uni-app_update.yml` 每周一自动执行，只在 `@dcloudio/uni-app` 版本变化时提 PR。

## 行为准则

本项目遵循 uni-helper 组织的行为准则：[CODE_OF_CONDUCT.md](https://github.com/uni-helper/.github/blob/main/CODE_OF_CONDUCT.md)。

## 问题与讨论

有疑问、想提需求，或者不确定某个改动该怎么设计，直接开 [issue](https://github.com/uni-helper/create-uni/issues) 说清楚场景即可。
