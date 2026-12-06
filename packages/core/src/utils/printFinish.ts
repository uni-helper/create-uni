import { basename, relative, sep } from 'node:path'
import process from 'node:process'
import { getCommand } from './getCommand'

function cdCommand(dir: string) {
  const path = dir.startsWith('-') ? `.${sep}${dir}` : dir
  if (/^[\w./-]+$/.test(path) || (process.platform === 'win32' && /^[\w./\\-]+$/.test(path)))
    return `cd ${path}`
  if (process.platform === 'win32')
    return `cd "${path}"`
  return `cd '${path.replace(/'/g, `'\\''`)}'`
}

export async function printFinish(root: string, cwd: string, packageManager: string) {
  const dir = relative(cwd, root)
  const commands = []
  if (dir)
    commands.push(cdCommand(dir))
  commands.push(getCommand(packageManager, 'install'), getCommand(packageManager, 'dev'))

  const { stdout } = process
  if (!stdout.isTTY) {
    stdout.write(`项目已创建 · ${dir || '.'}\n${commands.join('\n')}\n`)
    return
  }

  const { printFinishCard } = await import('../tui/components/finishCard')
  printFinishCard(dir || basename(root) || root, commands)
}
