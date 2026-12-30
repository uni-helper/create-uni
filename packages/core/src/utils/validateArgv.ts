import type { TemplateValue } from '@create-uni/config'

import process from 'node:process'
import { CSS, MODULES, PLUGINS, TEMPLATES, UI } from '@create-uni/config'
import { bold, gray } from 'kolorist'

type ArgvBase = string | boolean | null | undefined
type ArgvList = ArgvBase | ArgvBase[]

/**
 * 旧版本中 unocss 作为模块存在，这里做兼容处理
 */
const LEGACY_MODULES = ['unocss']

function validateTemplateType(argvTemplate: ArgvBase | ArgvBase[]): TemplateValue {
  if (argvTemplate === undefined || argvTemplate === null || argvTemplate === false)
    return { type: 'custom' }
  if (Array.isArray(argvTemplate)) {
    console.error(`${bold(`仅支持通过 ${gray('-t')} 指定一个模板`)}`)
    process.exit(1)
  }
  if (typeof argvTemplate !== 'string' || !argvTemplate) {
    console.error(`${bold(`请通过 ${gray('-t')} 指定模板名称`)}`)
    process.exit(1)
  }

  for (const item of TEMPLATES) {
    if (item.list) {
      const subTemplate = item.list.find(subItem => subItem.value === argvTemplate)
      if (subTemplate) {
        return {
          type: subTemplate.value,
          url: subTemplate.url,
        }
      }
      if (item.value === argvTemplate) {
        const children = item.list.map(subItem => subItem.value).join('、')
        console.error(`${bold(`${gray(argvTemplate)} 是模板分组`)}，请指定子模板: ${gray(children)}`)
        process.exit(1)
      }
    }
    else if (item.value === argvTemplate) {
      return {
        type: item.value,
        url: item.url,
      }
    }
  }

  console.error(`${bold(`暂不支持 ${gray(argvTemplate)} 模板`)}`)
  process.exit(1)
}

function validateUIName(argvUIName: ArgvBase | ArgvBase[]) {
  if (argvUIName === undefined || argvUIName === null || argvUIName === false)
    return null
  const uiValues = UI.filter(item => item.value).map(item => item.value).join('、')
  if (Array.isArray(argvUIName)) {
    console.error(`${bold(`仅支持通过 ${gray('-u')} 指定一个 UI库`)}，可选值: ${gray(uiValues)}`)
    process.exit(1)
  }
  if (typeof argvUIName !== 'string' || !argvUIName) {
    console.error(`${bold(`请通过 ${gray('-u')} 指定 UI库`)}，可选值: ${gray(uiValues)}`)
    process.exit(1)
  }
  const UIName = UI.find(item => item.value === argvUIName)?.value
  if (!UIName) {
    console.error(`${bold(`暂不支持 ${gray(argvUIName)} UI库`)}，可选值: ${gray(uiValues)}`)
    process.exit(1)
  }
  return UIName
}

function validateCssType(argvCss: ArgvBase | ArgvBase[]): string | null {
  if (argvCss === undefined || argvCss === null || argvCss === false)
    return null
  const cssType = [argvCss].flat()[0]
  const cssValues = CSS.filter(item => item.value).map(item => item.value).join('、')
  if (typeof cssType !== 'string' || !cssType) {
    console.error(`${bold(`请通过 ${gray('--css')} 指定原子化CSS`)}，可选值: ${gray(cssValues)}`)
    process.exit(1)
  }
  const value = CSS.find(item => item.value === cssType)?.value
  if (!value) {
    console.error(`${bold(`暂不支持 ${gray(cssType)} 原子化CSS`)}，可选值: ${gray(cssValues)}`)
    process.exit(1)
  }
  return value
}

function validatePlugins(argvPlugins: ArgvList): string[] {
  if (!argvPlugins)
    return []
  const pluginList = [argvPlugins].flat().filter((item): item is string | boolean => item !== undefined && item !== null && item !== false)
  const invalidType = pluginList.some(item => typeof item !== 'string' || !item)
  if (invalidType) {
    console.error(`${bold(`请通过 ${gray('-p')} 指定插件名称`)}`)
    process.exit(1)
  }
  const plugins = pluginList as string[]
  const missedPluginList = plugins.filter(item => !PLUGINS.some(plugin => plugin.value === item))
  if (missedPluginList.length) {
    console.error(`${bold(`暂不支持 ${gray(missedPluginList.join(', '))} 插件`)}`)
    process.exit(1)
  }
  return Array.from(new Set(plugins))
}

function validateModules(argvModules: ArgvList): string[] {
  if (!argvModules)
    return []
  const moduleList = [argvModules].flat().filter((item): item is string | boolean => item !== undefined && item !== null && item !== false)
  const invalidType = moduleList.some(item => typeof item !== 'string' || !item)
  if (invalidType) {
    console.error(`${bold(`请通过 ${gray('-m')} 指定模块名称`)}`)
    process.exit(1)
  }
  const modules = moduleList as string[]
  const missedModuleList = modules.filter(item => !MODULES.some(module => module.value === item) && !LEGACY_MODULES.includes(item))
  if (missedModuleList.length) {
    console.error(`${bold(`暂不支持 ${gray(missedModuleList.join(', '))} 模块`)}`)
    process.exit(1)
  }
  return Array.from(new Set(modules))
}

export {
  validateCssType,
  validateModules,
  validatePlugins,
  validateTemplateType,
  validateUIName,
}
