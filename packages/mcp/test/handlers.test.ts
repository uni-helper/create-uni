import { Buffer } from 'node:buffer'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildCommandArgs, createCustom, createWithTemplate, executeCreateCommand } from '../src/handlers'
import { templatePromptBuilder } from '../src/utils'

const { syncMock } = vi.hoisted(() => ({
  syncMock: vi.fn(),
}))

vi.mock('cross-spawn', () => ({
  sync: syncMock,
}))

const tempDirs: string[] = []

function makeTempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'cu-mcp-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  syncMock.mockReset()
  while (tempDirs.length)
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('buildCommandArgs', () => {
  it('omits sentinel space values for UIName and cssType', () => {
    expect(buildCommandArgs({
      name: 'demo',
      UIName: ' ',
      cssType: ' ',
      pluginList: [],
      moduleList: [],
    })).toEqual(['demo'])
  })

  it('includes valid UIName and cssType values', () => {
    expect(buildCommandArgs({
      name: 'demo',
      needsTypeScript: true,
      needsEslint: true,
      UIName: 'wot',
      cssType: 'unocss',
      pluginList: ['pages'],
      moduleList: ['pinia'],
    })).toEqual(['demo', '--ts', '-e', '-u', 'wot', '--css', 'unocss', '-p', 'pages', '-m', 'pinia'])
  })
})

describe('executeCreateCommand', () => {
  it('reports non-zero exit status with stderr', () => {
    syncMock.mockReturnValue({
      status: 1,
      stderr: Buffer.from('boom error'),
      stdout: Buffer.alloc(0),
    })

    expect(executeCreateCommand(['demo'])).toEqual({
      success: false,
      error: 'boom error',
    })
  })
})

describe('handlers error reporting', () => {
  it('returns isError when target directory is non-empty', async () => {
    const dir = makeTempDir()
    writeFileSync(join(dir, 'existing.txt'), 'keep')

    const customResult = await createCustom({
      name: dir,
      force: false,
      needsTypeScript: false,
      pluginList: [],
      moduleList: [],
      UIName: ' ',
      cssType: ' ',
      needsEslint: false,
    })
    expect(customResult.isError).toBe(true)

    const templateResult = await createWithTemplate({
      name: dir,
      force: false,
      templateType: 'vitesse',
    })
    expect(templateResult.isError).toBe(true)
  })

  it('returns isError when CLI exits non-zero', async () => {
    const dir = join(makeTempDir(), 'new-app')
    syncMock.mockReturnValue({
      status: 2,
      stderr: Buffer.from('invalid option'),
      stdout: Buffer.alloc(0),
    })

    const result = await createCustom({
      name: dir,
      force: false,
      needsTypeScript: false,
      pluginList: [],
      moduleList: [],
      UIName: ' ',
      cssType: ' ',
      needsEslint: false,
    })

    expect(result.isError).toBe(true)
    expect(syncMock).toHaveBeenCalledWith('npx', ['create-uni@latest', dir], { stdio: 'pipe' })
    expect(result.content[0]).toEqual({
      type: 'text',
      text: '创建项目失败: invalid option',
    })
  })
})

describe('templatePromptBuilder', () => {
  it('prefers plainDescription without ANSI escape sequences', () => {
    const output = templatePromptBuilder([
      {
        label: 'vitesse',
        value: 'vitesse',
        description: '由\x1B[32mUni Helper\x1B[39m维护',
        plainDescription: '由Uni Helper维护',
        url: { github: 'https://github.com/uni-helper/vitesse-uni-app.git' },
      },
    ], '请选择')

    expect(output).toBe('请选择: \n- vitesse: 由Uni Helper维护')
  })
})
