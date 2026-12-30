import process from 'node:process'
import { CSS, MODULES, PLUGINS, TEMPLATES, UI } from '@create-uni/config'
import { sync } from 'cross-spawn'
import { composeCommand } from '../composeCommand'

export function actionGuiCLI() {
  // #if CREATE_UNI_DEV
  // @ts-expect-error compile
  const fullCustomCommand = 'pnpm create-uni-gui'
  process.env.CREATE_UNI_GUI_DEV = '1'
  // #endif

  // #if !CREATE_UNI_DEV
  // @ts-expect-error compile
  // eslint-disable-next-line ts/no-redeclare
  const fullCustomCommand = composeCommand('@create-uni/gui')
  // #endif

  const input = JSON.stringify({
    templateList: TEMPLATES,
    plugin: PLUGINS,
    module: MODULES,
    css: CSS,
    ui: UI,
  })

  const [command, ..._args] = fullCustomCommand.split(' ')

  process.env.CREATE_UNI_GUI_INPUT = input
  const { error, status, stdout } = sync(command, [..._args], {
    stdio: ['inherit', 'pipe', 'inherit'],
  })

  if (error)
    throw new Error(`Error executing command: ${error.message}`)

  if (status !== 0)
    throw new Error(`图形界面启动或运行失败（退出码：${status ?? 'unknown'}）`)

  let data: any
  const rawOutput = stdout?.toString() ?? ''
  const lines = rawOutput.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  if (lines.length === 0)
    process.exit(0)

  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(lines[i])
      if (parsed && typeof parsed === 'object' && 'useTemplate' in parsed) {
        if (parsed.useTemplate === 'custom')
          parsed.useTemplate = null
        data = parsed
        break
      }
    }
    catch {
      // 忽略包管理器（如 dlx）在 JSON 前输出的非结构化日志
    }
  }

  if (!data)
    throw new Error(`无法解析图形界面返回的配置数据：\n${rawOutput.trim()}`)

  return data
}
