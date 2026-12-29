import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

export function testClone(cli, cwd) {
  const repo = join(cwd, 'fixture')
  mkdirSync(repo)
  const git = (...args) => execFileSync('git', args, { cwd: repo })
  git('init', '-q')
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ name: 'fixture', private: true }))
  git('add', 'package.json')
  git('-c', 'user.name=CI', '-c', 'user.email=ci@example.invalid', 'commit', '-qm', 'test: 初始化模板', '--no-gpg-sign')

  // 禁止访问网络，让镜像失败，只有回退到 GitHub 地址时才能克隆本地仓库。
  execFileSync(process.execPath, [cli, 'Local Template', '-t', 'vitesse'], {
    cwd,
    timeout: 30000,
    env: {
      ...process.env,
      GIT_ALLOW_PROTOCOL: 'file',
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `url.${pathToFileURL(repo).href}.insteadOf`,
      GIT_CONFIG_VALUE_0: 'https://github.com/uni-helper/vitesse-uni-app.git',
    },
  })
  const target = join(cwd, 'Local Template')
  const pkg = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'))
  assert.deepEqual(pkg, { name: 'local-template', private: true })
  assert.ok(!existsSync(join(target, '.git')))
  process.stdout.write('模板克隆回退、项目改名和 .git 清理检查通过。\n')
}
