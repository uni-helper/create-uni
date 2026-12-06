import type { TemplateValue } from '@create-uni/config'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { canSkipEmptying } from '@create-uni/shared'
import { overwriteDialog } from './components/overwriteDialog'
import { Cancelled } from './onCancel'

export function needsOverwrite(target: string, template: TemplateValue) {
  return !canSkipEmptying(target) || (template.type !== 'custom' && existsSync(join(target, '.git')))
}

export default async function askForceOverwrite(target: string, template: TemplateValue) {
  if (!needsOverwrite(target, template))
    return false
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new Error(`目标目录「${target}」非空。请更换目录，或使用 --force 覆盖。`)

  const { openTerminal } = await import('./terminal')
  const overwrite = await openTerminal<boolean>(finish => overwriteDialog(target, finish))
  if (!overwrite)
    throw new Cancelled()
  return true
}
