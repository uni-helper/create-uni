import { lstatSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

export function visitFiles(dir: string, visit: (file: string) => void) {
  for (const filename of readdirSync(dir)) {
    if (filename === '.git')
      continue

    const path = resolve(dir, filename)
    if (lstatSync(path).isDirectory())
      visitFiles(path, visit)
    else
      visit(path)
  }
}
