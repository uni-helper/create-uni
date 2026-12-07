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
  selected?: boolean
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

  let custom = true
  let communityTemplate: (typeof templates)[number] | undefined

  function choices(options: readonly Pick<Options, 'label' | 'value' | 'hint'>[], selected: string | null, set: (value: string | null) => void) {
    return options.map(o => ({
      label: stripColors(o.label),
      hint: o.hint,
      selected: selected === o.value,
      apply: () => set(o.value),
    }))
  }

  function multi(options: readonly (Options & { value: string })[], list: string[], autoImport = false) {
    const fields = options.map((o) => {
      const automatic = autoImport && o.value === 'import'
      return {
        label: stripColors(o.label),
        selected: automatic || list.includes(o.value),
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
    const selectedCount = fields.filter(field => field.selected).length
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

  function sections(query: string): Section[] {
    const items: Section[] = [{
      id: 'basic',
      label: '创建项目',
      title: '设置项目名称和创建方式',
      fields: [
        { label: '项目名称', value: draft.projectName, hint: '输入项目名称或目标目录' },
        { label: '自定义配置', selected: custom, hint: '自行选择开发语言、插件和组件库', apply: () => { custom = true } },
        { label: '使用社区模板', selected: !custom, hint: '从社区维护的 Git 模板创建项目', apply: () => { custom = false } },
      ],
    }]
    if (custom) {
      items.push(
        {
          id: 'environment',
          label: '开发环境',
          title: '选择开发语言和代码检查',
          fields: [
            ...choices([
              { label: 'JavaScript', value: 'js', hint: '使用 JavaScript 创建项目' },
              { label: 'TypeScript', value: 'ts', hint: '使用 TypeScript 创建项目' },
            ], draft.needsTypeScript ? 'ts' : 'js', (value) => { draft.needsTypeScript = value === 'ts' }),
            { label: 'ESLint', selected: draft.needsEslint, hint: '切换 ESLint 配置', apply: () => { draft.needsEslint = !draft.needsEslint } },
          ],
        },
        { id: 'plugins', label: 'Vite 插件', title: '配置 Vite 插件', ...multi(PLUGINS, draft.pluginList, !!draft.UIName) },
        { id: 'modules', label: '扩展库', title: '添加扩展库', ...multi(MODULES, draft.moduleList) },
        { id: 'ui', label: '组件库', title: '选择组件库', fields: choices(UI, draft.UIName, (value) => { draft.UIName = value }) },
        { id: 'css', label: '原子化 CSS', title: '选择原子化 CSS', fields: draft.UIName === 'ano'
          ? [{ label: 'UnoCSS', selected: true, hint: '使用 ano-ui 时必须启用 UnoCSS' }]
          : choices(CSS, draft.cssType, (value) => { draft.cssType = value }) },
      )
    }
    else {
      const keyword = query.trim().toLowerCase()
      items.push({
        id: 'template',
        label: '社区模板',
        title: '选择社区模板',
        fields: templates.filter(t => t.label.toLowerCase().includes(keyword)).map(t => ({
          label: t.label,
          selected: communityTemplate === t,
          hint: t.plainDescription,
          apply: () => { communityTemplate = t },
        })),
      })
    }
    return items
  }

  function projectName() {
    return draft.projectName.trim() || DEFAULT_PROJECT_NAME
  }

  function answers(): Answers | undefined {
    if (custom)
      return { ...draft, projectName: projectName(), templateType: { type: 'custom' }, cssType: draft.UIName === 'ano' ? 'unocss' : draft.cssType }
    if (communityTemplate)
      return { projectName: projectName(), templateType: { type: communityTemplate.value, url: communityTemplate.url } }
  }

  function preview(compact: boolean) {
    const groups = [
      { section: 'basic', label: '项目目录', values: [projectName()] },
      { section: 'basic', label: '创建方式', values: [custom ? '自定义配置' : '使用社区模板'] },
    ]
    if (!custom) {
      groups.push({ section: 'template', label: '模板', values: [communityTemplate?.label ?? '待选择'] })
      return groups
    }
    if (compact)
      return groups
    const plugins = [...draft.pluginList]
    if (draft.UIName && !plugins.includes('import'))
      plugins.push('import（自动）')
    return [...groups, { section: 'environment', label: '开发环境', values: [[draft.needsTypeScript ? 'TypeScript' : 'JavaScript', draft.needsEslint && 'ESLint'].filter(Boolean).join(' · ')] }, { section: 'ui', label: '组件库', values: [[UI.find(o => o.value && o.value === draft.UIName)?.name, draft.UIName === 'ano' ? 'unocss' : draft.cssType].filter(Boolean).join(' · ') || '无'] }, { section: 'plugins', label: 'Vite 插件', values: plugins.length ? plugins : ['无'] }, { section: 'modules', label: '扩展库', values: draft.moduleList.length ? draft.moduleList : ['无'] }]
  }

  return { draft, sections, answers, preview }
}
