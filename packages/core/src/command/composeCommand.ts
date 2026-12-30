import process from 'node:process'
import { pkgFromUserAgent } from '../utils'

export function composeCommand(
  command: string,
) {
  const { name, version } = pkgFromUserAgent(process.env.npm_config_user_agent) ?? {
    name: 'npm',
    version: undefined,
  }
  const isYarn1 = name === 'yarn' && Boolean(version?.startsWith('1.'))

  let pkgManager = 'npx'
  if (name === 'pnpm')
    pkgManager = 'pnpm dlx'
  if (name === 'yarn' && !isYarn1)
    pkgManager = 'yarn dlx'
  if (name === 'bun')
    pkgManager = 'bun x'

  return `${pkgManager} ${command}@latest`
}
