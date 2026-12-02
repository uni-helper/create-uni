import type { TemplateList } from './type'
import { green, lightMagenta, trueColor as rgb, stripColors } from 'kolorist'

const templates = [
  {
    label: `vitesse-uni-app`,
    description: `由${green('Uni Helper')}维护的快速启动模板`,
    value: 'vitesse',
    url: {
      github: 'https://github.com/uni-helper/vitesse-uni-app.git',
    },
    website: 'https://vitesse-docs.netlify.app/',
    playground: 'https://vitesse-uni-app.netlify.app/',
  },
  {
    label: `wot`,
    description: `由${green('Wot UI')}提供的基于 vitesse-uni-app 的快速启动模板`,
    value: 'wot',
    list: [
      {
        label: `wot-starter`,
        description: `由${rgb(77, 128, 240)('Wot UI')}提供的基于 vitesse-uni-app 的快速启动模板(集成 wot-ui v1)`,
        value: 'wot-starter',
        url: {
          github: '-b v1 https://github.com/wot-ui/wot-starter.git',
        },
        website: 'https://starter-v1.wot-ui.cn/',
        playground: 'https://starter-v1.wot-ui.cn/demo/#/',
      },
      {
        label: `wot-starter-v2`,
        description: `由${rgb(77, 128, 240)('Wot UI')}提供的基于 vitesse-uni-app 的快速启动模板(集成 @wot-ui/ui@2)`,
        value: 'wot-starter-v2',
        url: {
          github: '-b v2 https://github.com/wot-ui/wot-starter.git',
        },
        website: 'https://starter.wot-ui.cn/',
        playground: 'https://starter.wot-ui.cn/demo/#/',
      },
      {
        label: 'wot-starter-retail',
        description: `基于${rgb(77, 128, 240)('Wot UI')}的 uni-app 零售行业模板`,
        value: 'wot-starter-retail',
        url: {
          github: 'https://github.com/wot-ui/wot-starter-retail.git',
        },
        playground: 'https://starter-retail.wot-ui.cn/',
      },
    ],
  },
  {
    label: `uView Pro`,
    description: `由 ${green('uView Pro')} 提供的快速开发模板`,
    value: 'uview-pro',
    list: [
      {
        label: `uView-Pro-Starter`,
        description: `由 ${green('uView Pro')} 提供的基于 vitesse-uni-app 的快速启动模板`,
        value: 'uview-pro-starter',
        url: {
          github: 'https://github.com/anyup/uView-Pro-Starter.git',
        },
        website: 'https://uviewpro.cn/',
        playground: 'https://h5.uviewpro.cn/',
      },
      {
        label: `uView-Pro-Demo`,
        description: `由 ${green('uView Pro')} 提供的完整组件演示模板`,
        value: 'uview-pro-demo',
        url: {
          github: 'https://github.com/anyup/uView-Pro.git',
        },
        website: 'https://uviewpro.cn/',
        playground: 'https://h5.uviewpro.cn/',
      },
    ],
  },
  {
    label: `unisave`,
    description: `拥抱 web 开发，${lightMagenta('拯救')}uniapp。适配所有 (app、mp、web) 平台`,
    value: 'unisave',
    url: {
      github: 'https://github.com/sunpm/unisave.git',
    },
    website: 'https://unisave-docs.netlify.app/',
    playground: 'https://uni-save.netlify.app/',
  },
  {
    label: `tmui3.2`,
    description: `优质 Vue3 TS Pinia Vite 跨端组件库模板`,
    value: 'tmui32',
    url: {
      gitee: 'https://gitee.com/LYTB/tmui-design.git',
    },
    website: 'https://tmui.design/',
    playground: 'https://tmui.design/h5by32/',
  },
  {
    label: `hy-starter`,
    description: `由${green('Hy‑App UI')}提供的快速启动模板`,
    value: 'hy-starter',
    url: {
      github: 'https://github.com/MrGao-hy/init-uniapp.git',
    },
    website: 'https://www.hy-design-uni.top/',
    playground: 'https://h5.hy-design-uni.top/',
  },
] as TemplateList[]

function withPlainDescription(item: TemplateList): TemplateList {
  const plainDescription = item.description ? stripColors(item.description) : undefined
  if (item.list) {
    return {
      ...item,
      plainDescription,
      list: item.list.map(sub => ({
        ...sub,
        plainDescription: sub.description ? stripColors(sub.description) : undefined,
      })),
    }
  }
  return { ...item, plainDescription }
}

export default templates.map(withPlainDescription)
