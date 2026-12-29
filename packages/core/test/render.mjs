import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import cssOptions from '../../config/src/css.data.ts'
import modules from '../../config/src/module.data.ts'
import plugins from '../../config/src/plugin.data.ts'
import uiOptions from '../../config/src/ui.data.ts'

const core = join(import.meta.dirname, '..')
export const fullArgs = [
  '-e',
  ...plugins.flatMap(({ value }) => ['-p', value]),
  ...modules.flatMap(({ value }) => ['-m', value]),
]
const fullTemplates = [
  'config/lint',
  ...plugins.map(({ value }) => `plugin/${value}`),
  ...modules.map(({ value }) => `module/${value}`),
]

function checkProject(cli, cwd, name, { ts, ui, css, full, legacy }) {
  const args = [name]
  if (ts)
    args.push('--ts')
  if (ui)
    args.push('-u', ui)
  if (css)
    args.push('--css', css)
  if (full)
    args.push(...fullArgs)
  if (legacy)
    args.push('-m', 'unocss')

  try {
    execFileSync(process.execPath, [cli, ...args], { cwd, stdio: 'pipe', encoding: 'utf8', timeout: 30000 })
    const dir = join(cwd, name)
    const read = file => readFileSync(join(dir, file), 'utf8')
    const ext = ts ? 'ts' : 'js'
    const pkg = JSON.parse(read('package.json'))
    assert.equal(pkg.name, name)
    assert.ok(existsSync(join(dir, `${ext}config.json`)))
    assert.ok(existsSync(join(dir, `src/main.${ext}`)))
    assert.equal(read('src/App.vue').includes('<script setup lang="ts">'), Boolean(ts))
    assert.ok(read('index.html').includes(`src/main.${ext}`))
    assert.deepEqual(readdirSync(dir, { recursive: true }).filter(file => file.endsWith('.ejs')), [])

    // 对照源码片段检查发布包生成的项目，覆盖自动补插件和 UI 覆盖基础依赖的情况。
    const effectiveCss = ui === 'ano' || legacy ? 'unocss' : css
    const templates = ['base']
    if (ts)
      templates.push('config/typescript')
    if (full)
      templates.push(...fullTemplates)
    else if (ui)
      templates.push('plugin/import')
    if (effectiveCss)
      templates.push(`module/${effectiveCss}`)
    if (ui)
      templates.push(`UI/${ui}`)
    const fragments = templates.map(id => JSON.parse(readFileSync(join(core, 'template', id, 'package.json'), 'utf8')))
    for (const key of ['scripts', 'dependencies', 'devDependencies'])
      assert.deepEqual(pkg[key], Object.assign({}, ...fragments.map(fragment => fragment[key])))

    const vite = read(`vite.config.${ext}`)
    assert.equal(vite.includes('UnoCSS('), effectiveCss === 'unocss')
    assert.equal(vite.includes('WeappTailwindcss('), effectiveCss === 'tailwindcss')
    assert.equal(vite.match(/\bComponents\(/g)?.length ?? 0, full || ui ? 1 : 0)
  }
  catch (cause) {
    throw new Error(`生成检查失败：create-uni ${args.join(' ')}`, { cause })
  }
}

export function testRender(cli, cwd) {
  let count = 0
  for (const full of [false, true]) {
    for (const ts of [false, true]) {
      for (const { value: css } of cssOptions) {
        for (const { value: ui } of uiOptions)
          checkProject(cli, cwd, `sample-${++count}`, { ts, ui, css, full })
      }
    }
  }
  checkProject(cli, cwd, 'legacy', { legacy: true })
  process.stdout.write(`模板生成检查通过，共 ${count + 1} 组。\n`)
}
