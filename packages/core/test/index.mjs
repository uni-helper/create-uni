import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import spawn from 'cross-spawn'
import uiOptions from '../../config/src/ui.data.ts'
import { testCli } from './cli.mjs'
import { testClone } from './clone.mjs'
import { fullArgs, testRender } from './render.mjs'

const core = join(import.meta.dirname, '..')
const info = join(core, '../info')
const cwd = mkdtempSync(join(tmpdir(), 'cu-'))
const cli = join(cwd, 'package/dist/outfile.cjs')
const full = process.argv.includes('--full')
const npmArgs = ['install', '--prefer-offline', '--no-audit', '--no-fund']

// Windows 上的 npm、pnpm 可能是 .cmd 包装脚本。
function run(dir, command, args, options = {}) {
  const result = spawn.sync(command, args, { cwd: dir, stdio: 'inherit', ...options })
  if (result.error)
    throw result.error
  if (result.status !== 0)
    throw new Error(`${dir} 中的 ${command} ${args.join(' ')} 执行失败（${result.signal || result.status}）`)
}

function checkPackage() {
  const archive = join(cwd, 'create-uni.tgz')
  run(core, 'pnpm', ['pack', '--out', archive], { stdio: ['ignore', 'ignore', 'inherit'] })
  const size = statSync(archive).size
  process.stdout.write(`发布包大小 ${size} 字节（预算 80 KiB）。\n`)
  assert.ok(size <= 80 * 1024, `create-uni 发布包大小 ${size} 字节，超出 80 KiB 预算`)
  execFileSync('tar', ['-xzf', 'create-uni.tgz'], { cwd })
  testRender(cli, cwd)
  testCli(cli, cwd)
  testClone(cli, cwd)
}

function buildSample(name, args, { npm = false, dev = false, checkPeers = false, remote = false } = {}) {
  const dir = join(cwd, name)
  process.stdout.write(`\n::group::创建并构建 ${name} ${args.join(' ')}\n`)
  run(cwd, process.execPath, [cli, name, ...args])
  if (npm) {
    run(dir, 'npm', npmArgs)
    // 在安装过依赖的样例里运行，避免 info 未找到 uni-app 仍以 0 退出。
    run(info, 'pnpm', ['build'])
    const report = execFileSync(process.execPath, [join(info, 'dist/outfile.cjs'), 'all'], { cwd: dir, encoding: 'utf8' })
    process.stdout.write(report)
    assert.ok(report.includes('@dcloudio/uni-app:'), '环境报告缺少 uni-app 版本')
  }
  else {
    // 用全插件样例提前发现 npm 的 peer 依赖冲突，无需重复安装。
    if (checkPeers) {
      process.stdout.write('检查全插件样例的 npm 依赖解析。\n')
      run(dir, 'npm', [...npmArgs, '--dry-run', '--ignore-scripts'], { stdio: ['ignore', 'ignore', 'inherit'] })
    }
    // vitesse 的 postinstall 在 Windows 上经 cmd 运行 npx 会解析错路径（npm/cli#10344）。
    const env = remote && process.platform === 'win32'
      ? { ...process.env, npm_config_script_shell: 'pwsh' }
      : process.env
    run(dir, 'pnpm', ['install', '--no-frozen-lockfile', '--prefer-offline'], { env })
  }

  function build(platform, output) {
    if (npm)
      run(dir, 'npm', ['run', 'build', '--', platform])
    else
      run(dir, 'pnpm', ['build', platform])
    // unh 可能吞掉编译器的退出码，额外检查本次生成的产物。
    const file = join(dir, 'dist/build', output)
    const artifact = statSync(file, { throwIfNoEntry: false })
    assert.ok(artifact?.isFile() && artifact.size > 0, `未生成有效的 ${file}`)
  }

  build('h5', 'h5/index.html')
  if (dev)
    run(dir, process.execPath, [join(core, '../../scripts/dev.cjs'), dir])
  build(remote ? 'wx' : 'mp-weixin', 'mp-weixin/app.js')
  // 顺序复用包管理器缓存，每轮只保留一个样例的 node_modules。
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  process.stdout.write('::endgroup::\n')
}

try {
  checkPackage()
  if (full || process.argv.includes('--build')) {
    buildSample('basic', [], { npm: true })
    buildSample('tailwind', ['--ts', ...fullArgs, '--css', 'tailwindcss'], { dev: true, checkPeers: true })
    buildSample('ano', ['--ts', '-u', 'ano', '--css', 'unocss'])
    buildSample('uview', ['-u', 'uview-pro'])
  }
  if (full) {
    for (const { value } of uiOptions) {
      const ui = value ? ['-u', value] : []
      buildSample(`js-${value || 'base'}`, [...fullArgs, ...ui])
      buildSample(`ts-${value || 'base'}`, ['--ts', ...fullArgs, ...ui])
    }
    buildSample('vitesse', ['-t', 'vitesse'], { remote: true })
  }
}
finally {
  rmSync(cwd, { recursive: true, force: true, maxRetries: 5 })
}
