import { CSS, MODULES, UI } from '@create-uni/config'
import templates from '@create-uni/config/src/template.data'
import { expect, it } from 'vitest'
import { getConfigValuesAsEnum, getTemplateValuesAsEnum, promptBuilder, templatePromptBuilder } from '../src/utils'

it('promptBuilder', () => {
  expect(promptBuilder(MODULES, '需要安装的模块列表，增强应用功能')).toMatchInlineSnapshot(`
    "需要安装的模块列表，增强应用功能: 
    - pinia: 符合直觉的 Vue.js 状态管理库
    - vitest: Vitest 是一个基于 Vite 的测试框架
    - uniNetwork: 为 uni-app 打造的基于 Promise 的网络请求库
    - uniUse: uni-app 组合式工具集
    - uniPromises: uni-app promise 化的 API
    - uniEcharts: 适用于 uni-app 的 Apache ECharts 组件
    - zPaging: 支持全平台的高性能 uni-app 分页组件
    - uniHighlight: 基于 sugar-high 的 uni-app 轻量级代码高亮组件"
  `)

  expect(promptBuilder(UI, '是否需要安装UI组件库')).toMatchInlineSnapshot(`
    "是否需要安装UI组件库: 
    - " ": 不安装
    - uni: UniApp官方组件库
    - wot: 适用于 uni-app 的轻量美观组件库
    - wot2: 面向 AI 辅助开发的轻量美观组件库
    - tdesign: TDesign 组件库 uni-app 版
    - uview-pro: 支持 Vue 3 和 TypeScript 的 uni-app 框架
    - nut: 京东风格的轻量级移动端组件库
    - uv: 多平台快速开发的UI框架
    - ano: 基于 UnoCSS 的轻量高效组件库
    - hy-app: 内置 i18n 和 SCSS 全局变量的 Vue 3 + TS 组件库"
  `)
})

it('cssPromptBuilder', () => {
  expect(promptBuilder(CSS, '原子化CSS方案, unocss与tailwindcss互斥')).toMatchInlineSnapshot(`
    "原子化CSS方案, unocss与tailwindcss互斥: 
    - " ": 不安装
    - unocss: 即时按需的原子级 CSS 引擎
    - tailwindcss: 通过 weapp-tailwindcss 适配小程序的原子化 CSS 框架"
  `)
})

it('getConfigValuesAsEnum', () => {
  expect(getConfigValuesAsEnum(UI)).toMatchInlineSnapshot(`
    [
      " ",
      "uni",
      "wot",
      "wot2",
      "tdesign",
      "uview-pro",
      "nut",
      "uv",
      "ano",
      "hy-app",
    ]
  `)
})

it('templatePromptBuilder', () => {
  expect(templatePromptBuilder(templates, '请选择项目模板')).toMatchInlineSnapshot(`
    "请选择项目模板: 
    - vitesse: 由Uni Helper维护的快速启动模板
    - wot-starter: 由Wot UI提供的基于 vitesse-uni-app 的快速启动模板(集成 wot-ui v1)
    - wot-starter-v2: 由Wot UI提供的基于 vitesse-uni-app 的快速启动模板(集成 @wot-ui/ui@2)
    - wot-starter-retail: 基于Wot UI的 uni-app 零售行业模板
    - uview-pro-starter: 由 uView Pro 提供的基于 vitesse-uni-app 的快速启动模板
    - uview-pro-demo: 由 uView Pro 提供的完整组件演示模板
    - unisave: 用 Web 技术开发 App 和小程序并适配网页端
    - tmui32: 优质 Vue3 TS Pinia Vite 跨端组件库模板
    - hy-starter: 由Hy‑App UI提供的快速启动模板"
  `)
})

it('getTemplateValuesAsEnum', () => {
  expect(getTemplateValuesAsEnum(templates)).toMatchInlineSnapshot(`
    [
      "vitesse",
      "wot-starter",
      "wot-starter-v2",
      "wot-starter-retail",
      "uview-pro-starter",
      "uview-pro-demo",
      "unisave",
      "tmui32",
      "hy-starter",
    ]
  `)
})
