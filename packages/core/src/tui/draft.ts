import type { Options, TemplateValue } from '@create-uni/config'
import { CSS, MODULES, PLUGINS, TEMPLATES, UI } from '@create-uni/config'
import { stripColors } from 'kolorist'

export const DEFAULT_PROJECT_NAME = 'unh-project'

export interface Answers {
  projectName: string
  templateType: TemplateValue
  shouldOverwrite?: boolean
  needsTypeScript?: boolean
  pluginList?: string[]
  moduleList?: string[]
  UIName?: string | null
  cssType?: string | null
  needsEslint?: boolean
}

export interface Field {
  label: string
  mark?: string
  hint?: string
  value?: string
  apply?: () => void
}

export interface Section {
  id: string
  label: string
  title: string
  fields: Field[]
  selectedCount?: number
  toggleAll?: () => void
}

export function createDraft() {
  const draft = {
    projectName: '',
    templateType: { type: 'custom' } as TemplateValue,
    needsTypeScript: false,
    needsEslint: true,
    pluginList: [] as string[],
    moduleList: [] as string[],
    UIName: null as string | null,
    cssType: null as string | null,
  }
  const templates = TEMPLATES.flatMap(t => t.list
    ? t.list.map(child => ({ ...child, label: `${t.label} / ${child.label}` }))
    : [t])

  function choices(options: readonly Pick<Options, 'label' | 'value' | 'hint'>[], selected: string | null, set: (value: string | null) => void) {
    return options.map(o => ({
      label: stripColors(o.label),
      hint: o.hint,
      mark: selected === o.value ? '●' : '○',
      apply: () => set(o.value),
    }))
  }

  function multi(options: readonly (Options & { value: string })[], list: string[], autoImport = false) {
    const fields = options.map((o) => {
      const automatic = autoImport && o.value === 'import'
      return {
        label: stripColors(o.label),
        mark: automatic || list.includes(o.value) ? '[x]' : '[ ]',
        hint: automatic ? '已按组件库要求自动启用此插件' : o.hint,
        apply() {
          if (automatic)
            return
          const i = list.indexOf(o.value)
          if (i === -1)
            list.push(o.value)
          else list.splice(i, 1)
        },
      }
    })
    const selectedCount = fields.filter(field => field.mark === '[x]').length
    function toggleAll() {
      if (selectedCount === fields.length) {
        list.length = 0
        return
      }
      for (const { value } of options) {
        if (!list.includes(value) && !(autoImport && value === 'import'))
          list.push(value)
      }
    }
    return { fields, selectedCount, toggleAll }
  }

  function sections(): Section[] {
    const custom = draft.templateType.type === 'custom'
    const basics: Field[] = [{ label: '项目名称', value: draft.projectName, hint: '输入项目名称或目标目录' }]
    if (custom) {
      basics.push(
        ...choices([
          { label: 'JavaScript', value: 'js', hint: '使用 JavaScript 创建项目' },
          { label: 'TypeScript', value: 'ts', hint: '使用 TypeScript 创建项目' },
        ], draft.needsTypeScript ? 'ts' : 'js', (value) => { draft.needsTypeScript = value === 'ts' }),
        { label: '代码检查', value: draft.needsEslint ? 'ESLint 已启用' : 'ESLint 已关闭', hint: '切换 ESLint 配置', apply: () => { draft.needsEslint = !draft.needsEslint } },
      )
    }
    const templateFields = [
      { label: '自定义模板', mark: custom ? '●' : '○', hint: '按需搭配插件和模块并选择组件库', apply: () => { draft.templateType = { type: 'custom' } } },
      ...templates.map(t => ({
        label: t.label,
        mark: draft.templateType.type === t.value ? '●' : '○',
        hint: t.plainDescription,
        apply: () => { draft.templateType = { type: t.value, url: t.url } },
      })),
    ]
    const items: Section[] = [
      { id: 'basic', label: '基础配置', title: '设置项目信息', fields: basics },
      { id: 'template', label: '项目模板', title: '选择起始模板', fields: templateFields },
    ]
    if (custom) {
      items.push(
        { id: 'plugins', label: 'Vite 插件', title: '配置 Vite 插件', ...multi(PLUGINS, draft.pluginList, !!draft.UIName) },
        { id: 'modules', label: '扩展库', title: '添加扩展库', ...multi(MODULES, draft.moduleList) },
        { id: 'ui', label: '组件库', title: '选择组件库', fields: choices(UI, draft.UIName, (value) => { draft.UIName = value }) },
        { id: 'css', label: '原子化 CSS', title: '选择原子化 CSS', fields: draft.UIName === 'ano'
          ? [{ label: 'UnoCSS', mark: '●', hint: '使用 ano-ui 时必须启用 UnoCSS' }]
          : choices(CSS, draft.cssType, (value) => { draft.cssType = value }) },
      )
    }
    return items
  }

  function answers(): Answers {
    const base = { projectName: draft.projectName.trim() || DEFAULT_PROJECT_NAME, templateType: draft.templateType }
    return draft.templateType.type === 'custom'
      ? { ...draft, ...base, cssType: draft.UIName === 'ano' ? 'unocss' : draft.cssType }
      : base
  }

  function preview() {
    const a = answers()
    const groups = [
      { section: 'basic', label: '项目目录', values: [a.projectName] },
      { section: 'template', label: '模板', values: [a.templateType.type === 'custom' ? '自定义模板' : a.templateType.type] },
    ]
    if (a.templateType.type !== 'custom') {
      groups.push({ section: 'template', label: '获取方式', values: ['Git 克隆'] })
      return groups
    }
    const plugins = [...draft.pluginList]
    if (draft.UIName && !plugins.includes('import'))
      plugins.push('import（自动）')
    return [...groups, { section: 'basic', label: '开发环境', values: [[draft.needsTypeScript ? 'TypeScript' : 'JavaScript', draft.needsEslint && 'ESLint'].filter(Boolean).join(' · ')] }, { section: 'ui', label: '界面方案', values: [[UI.find(o => o.value && o.value === draft.UIName)?.name, a.cssType].filter(Boolean).join(' · ') || '无'] }, { section: 'plugins', label: 'Vite 插件', values: plugins.length ? plugins : ['无'] }, { section: 'modules', label: '扩展库', values: draft.moduleList.length ? draft.moduleList : ['无'] }]
  }

  return { draft, sections, answers, preview }
}
