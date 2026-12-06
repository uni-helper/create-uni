import type { Tone } from '../render'
import process from 'node:process'
import { funding, homepage } from '../../../package.json'
import { clip, terminalText, textWidth } from '../render'

const actions = {
  github: { label: '★ GitHub', url: homepage.split('#')[0], tone: 'finishGithub' },
  sponsor: { label: '♥ 赞助', url: funding, tone: 'finishSponsor' },
} as const

type Action = keyof typeof actions
interface Span {
  text: string
  tone: Tone
  action?: Action
}

function part(text: string, tone: Tone = 'finishPaper'): Span {
  return { text, tone }
}

function button(action: Action): Span {
  const { label, tone } = actions[action]
  return { text: `  ${label}  `, tone, action }
}

function commandSpans(command: string): Span[] {
  const split = command.indexOf(' ')
  if (split < 0)
    return [part(command, 'finishExecutable')]
  const executable = command.slice(0, split)
  return [
    part(executable, 'finishExecutable'),
    part(command.slice(split), executable === 'cd' ? 'finishPath' : 'finishCode'),
  ]
}

function wrap(value: string, width: number) {
  const lines: string[] = []
  while (value) {
    const line = clip(value, width)
    if (!line)
      break
    lines.push(line)
    value = value.slice(line.length)
  }
  return lines
}

function card(project: string, commands: string[], width: number): Span[][] {
  const github = button('github')
  const sponsor = button('sponsor')
  if (width < 18)
    return [[part('✓ 已创建', 'finishStatus')], [part(project, 'finishTitle')], [], ...commands.map(commandSpans), [], [github], [sponsor]]

  const pad = width >= 40 ? '    ' : '  '
  const inner = width - pad.length * 2
  function row(...content: Span[]) {
    const used = content.reduce((sum, span) => sum + textWidth(span.text), 0)
    return [part(pad), ...content, part(' '.repeat(inner - used) + pad)]
  }

  const status = part(' ✓ 已创建 ', 'finishStatus')
  const title = part(project, 'finishTitle')
  const space = inner - textWidth(project) - textWidth(status.text)
  const titles = space >= 2
    ? [row(title, part(' '.repeat(space)), status)]
    : [...wrap(project, inner).map(line => row(part(line, 'finishTitle'))), row(status)]
  const buttons = textWidth(github.text + sponsor.text) + 2 <= inner
    ? [row(github, part('  '), sponsor)]
    : [row(github), row(sponsor)]
  const codePadding = row(part(' '.repeat(inner), 'finishCode'))
  const code = commands.map((command) => {
    const fill = ' '.repeat(inner - textWidth(command) - 2)
    return row(part('  ', 'finishCode'), ...commandSpans(command), part(fill, 'finishCode'))
  })

  return [row(), ...titles, row(), ...(code.length ? [row(part('启动开发服务', 'finishAccent')), codePadding, ...code, codePadding, row()] : []), ...buttons, row()]
}

export function printFinishCard(project: string, commands: string[]) {
  const { stdout, env } = process
  // 文件名中的控制字符按可见文本显示。
  const visible = (value: string) => value.replace(/\p{Cc}/gu, ch => `\\x${ch.charCodeAt(0).toString(16).padStart(2, '0')}`)
  project = visible(project)
  commands = commands.map(visible)
  const preferred = Math.min(88, Math.max(62, ...commands.map(command => textWidth(command) + 10)))

  // 滚动历史中的按钮使用终端超链接；长命令留在框下以便完整复制。
  const width = Math.min(preferred, stdout.columns || 80)
  const inner = width - (width >= 40 ? 10 : 6)
  const outside = width >= 18 && commands.some(command => textWidth(command) > inner)
  const rows = card(project, outside ? [] : commands, width)
  if (outside)
    rows.push([], [part('启动开发服务', 'title')], [], ...commands.map(commandSpans), [])
  const output = rows.map(line => line.map(span =>
    terminalText(span.text, span.tone, span.action && env.TERM !== 'dumb' ? actions[span.action].url : undefined),
  ).join(''))
  stdout.write(`\n${output.join('\n')}\n\n`)
}
