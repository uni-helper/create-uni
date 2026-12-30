import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

function runCli(cli, cwd, args) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 30000,
  })
}

export function testCli(cli, cwd) {
  // 1. --ts 在项目名之前仍应识别项目名并生成 TS 项目
  const tsBeforeName = runCli(cli, cwd, ['--ts', 'cli-ts-first'])
  assert.equal(tsBeforeName.status, 0, tsBeforeName.stderr)
  assert.ok(existsSync(join(cwd, 'cli-ts-first/src/main.ts')))
  const tsConfig = JSON.parse(readFileSync(join(cwd, 'cli-ts-first/tsconfig.json'), 'utf8'))
  assert.ok(Array.isArray(tsConfig.include))
  assert.ok(!('includes' in tsConfig))

  // 2. --ts=false 应生成 JS 项目
  const tsFalse = runCli(cli, cwd, ['cli-ts-false', '--ts=false'])
  assert.equal(tsFalse.status, 0, tsFalse.stderr)
  assert.ok(existsSync(join(cwd, 'cli-ts-false/src/main.js')))
  assert.ok(existsSync(join(cwd, 'cli-ts-false/jsconfig.json')))

  // 3. 传入模板分组名应报错并提示子模板，不创建目标目录
  const groupTemplate = runCli(cli, cwd, ['cli-group-template', '-t', 'wot'])
  assert.notEqual(groupTemplate.status, 0)
  assert.ok(groupTemplate.stderr.includes('wot-starter'), groupTemplate.stderr)
  assert.ok(!existsSync(join(cwd, 'cli-group-template')))

  // 4. 重复 -p 参数不应重复注入插件
  const dupPlugin = runCli(cli, cwd, ['cli-dup-plugin', '-p', 'pages', '-p', 'pages'])
  assert.equal(dupPlugin.status, 0, dupPlugin.stderr)
  const dupVite = readFileSync(join(cwd, 'cli-dup-plugin/vite.config.js'), 'utf8')
  assert.equal(dupVite.match(/\bUniPages\(/g)?.length ?? 0, 1)

  // 5. --help 文案应使用 -u, --ui
  const help = runCli(cli, cwd, ['--help'])
  assert.equal(help.status, 0, help.stderr)
  assert.ok(help.stdout.includes('-u,   --ui'), help.stdout)
  assert.ok(!/\s-ui\b/.test(help.stdout), help.stdout)

  // 6. 目标路径为已存在普通文件时应给出清晰错误而非 ENOTDIR
  const existingFile = join(cwd, 'cli-existing-file')
  writeFileSync(existingFile, 'keep')
  const fileTarget = runCli(cli, cwd, ['cli-existing-file'])
  assert.notEqual(fileTarget.status, 0)
  assert.ok(!fileTarget.stderr.includes('ENOTDIR'), fileTarget.stderr)
  assert.ok(fileTarget.stderr.includes('不是目录'), fileTarget.stderr)

  // 7. 使用 . 与嵌套路径创建项目时包名应取目录名并带末尾换行
  const dotDir = join(cwd, 'dot-app')
  mkdirSync(dotDir)
  const dotRes = runCli(cli, dotDir, ['.'])
  assert.equal(dotRes.status, 0, dotRes.stderr)
  const dotPkgRaw = readFileSync(join(dotDir, 'package.json'), 'utf8')
  assert.ok(dotPkgRaw.endsWith('\n'))
  assert.equal(JSON.parse(dotPkgRaw).name, 'dot-app')

  const nestedRes = runCli(cli, cwd, ['./nested/My App'])
  assert.equal(nestedRes.status, 0, nestedRes.stderr)
  const nestedPkgRaw = readFileSync(join(cwd, 'nested/My App/package.json'), 'utf8')
  assert.ok(nestedPkgRaw.endsWith('\n'))
  assert.equal(JSON.parse(nestedPkgRaw).name, 'my-app')

  // 8. JS + tdesign + vitest + unocss 模板兼容性检查
  const combo = runCli(cli, cwd, ['cli-js-combo', '-u', 'tdesign', '-m', 'vitest', '--css', 'unocss'])
  assert.equal(combo.status, 0, combo.stderr)
  execFileSync(process.execPath, ['--check', join(cwd, 'cli-js-combo/test/index.test.js')])
  assert.ok(!readFileSync(join(cwd, 'cli-js-combo/src/components/InputEntry.vue'), 'utf8').includes('lang="ts"'))
  assert.ok(readFileSync(join(cwd, 'cli-js-combo/src/components/AppLogos.vue'), 'utf8').includes('uni-helper-logo__label'))
  assert.ok(!readFileSync(join(cwd, 'cli-js-combo/src/components/AppFooter.vue'), 'utf8').includes('window?.open'))

  process.stdout.write('CLI 参数边界、包名规范化与模板兼容性检查通过。\n')
}
