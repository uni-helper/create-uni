import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

function replaceNameContent(filePath: string, projectName: string) {
  if (!existsSync(filePath))
    return
  const fileContent = JSON.parse(readFileSync(filePath, 'utf8'))
  fileContent.name = projectName
  writeFileSync(filePath, `${JSON.stringify(fileContent, null, 2)}\n`)
}

function toValidPackageName(name: string) {
  return name
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, '-')
    .replace(/^[._]+/, '')
    .replace(/[^a-z0-9-~._]+/g, '-') || 'uni-app'
}

export function replaceProjectName(root: string, _name?: string) {
  const projectName = toValidPackageName(basename(root))
  const pkgPath = join(root, 'package.json')

  replaceNameContent(pkgPath, projectName)
}
