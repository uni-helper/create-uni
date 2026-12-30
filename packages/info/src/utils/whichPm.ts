import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

function pathExists(path: string) {
  return fs.access(path).then(() => true, () => false)
}

export async function whichPm() {
  const pkgPath = process.cwd()
  const modulesPath = join(pkgPath, 'node_modules')

  if (await pathExists(join(modulesPath, '.yarn-integrity')) || await pathExists(join(pkgPath, 'yarn.lock')))
    return 'yarn'

  if (await pathExists(join(modulesPath, '.modules.yaml')))
    return 'pnpm'

  if (await pathExists(join(pkgPath, 'bun.lockb')) || await pathExists(join(pkgPath, 'bun.lock')))
    return 'bun'

  return (await pathExists(modulesPath)) ? 'npm' : undefined
}
