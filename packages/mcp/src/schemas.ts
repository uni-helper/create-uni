import { CSS, MODULES, PLUGINS, TEMPLATES, UI } from '@create-uni/config'
import { z } from 'zod'
import { getConfigValuesAsEnum, getTemplateValuesAsEnum, promptBuilder, templatePromptBuilder } from './utils'
/**
 * 基于core包中的数据定义Zod schema
 * 为AI提供更好的理解和描述
 */

// 模板类型schema
const templateTypeSchema = z.enum(getTemplateValuesAsEnum(TEMPLATES))
  .describe(templatePromptBuilder(TEMPLATES, '预设模板类型, 每个模板都有不同的特点'))

// 插件类型schema
const pluginListSchema = z.array(z.enum(getConfigValuesAsEnum(PLUGINS)))
  .optional()
  .default([])
  .describe(promptBuilder(PLUGINS, '支持安装的插件列表, 每个插件提供特定功能'))

// 模块类型schema
const moduleListSchema = z.array(z.enum(getConfigValuesAsEnum(MODULES)))
  .optional()
  .default([])
  .describe(promptBuilder(MODULES, '支持安装的模块列表, 每个模块提供特定功能'))

// UI组件库类型schema
const uiNameSchema = z.enum(getConfigValuesAsEnum(UI))
  .optional()
  .default(' ')
  .describe(promptBuilder(UI, 'UI组件库名称, 选择合适的组件库加速开发'))

// 原子化CSS类型schema
const cssTypeSchema = z.enum(getConfigValuesAsEnum(CSS))
  .optional()
  .default(' ')
  .describe(promptBuilder(CSS, '原子化CSS方案, unocss与tailwindcss互斥, 也可以选择都不使用'))

// 基础创建参数schema
const baseCreateSchema = {
  name: z.string().describe('项目路径名称（将作为文件夹名称）').default('.'),
  force: z.boolean().optional().describe('是否强制覆盖已存在的目录, 默认为false').default(false),
}

// 预设模板创建schema
export const createWithTemplateSchema = z.object({
  ...baseCreateSchema,
  templateType: templateTypeSchema,
})

// 自定义模板创建schema
export const createCustomSchema = z.object({
  ...baseCreateSchema,
  needsTypeScript: z.boolean().optional().describe('是否需要TypeScript支持, 提供类型安全和更好的开发体验').default(false),
  pluginList: pluginListSchema,
  moduleList: moduleListSchema,
  UIName: uiNameSchema,
  cssType: cssTypeSchema,
  needsEslint: z.boolean().optional().describe('是否需要ESLint配置, 统一代码风格和质量').default(false),
})

export type CreateWithTemplateOptions = z.output<typeof createWithTemplateSchema>
export type CreateCustomOptions = z.output<typeof createCustomSchema>
