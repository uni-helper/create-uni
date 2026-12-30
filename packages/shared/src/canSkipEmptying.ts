import { existsSync, readdirSync, statSync } from 'node:fs'

export function canSkipEmptying(dir: string) {
  if (!existsSync(dir))
    return true

  if (!statSync(dir).isDirectory())
    return false

  const files = readdirSync(dir)
  if (files.length === 0)
    return true

  if (files.length === 1 && files[0] === '.git')
    return true

  return false
}
