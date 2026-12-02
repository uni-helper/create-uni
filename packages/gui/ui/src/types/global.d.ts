import type { Options, TemplateList } from '@create-uni/config'

declare global {
  interface Window {
    ipc: {
      postMessage: (message: string) => void
    }
    create_uni_data: {
      templateList: TemplateList[]
      plugin: Options[]
      module: Options[]
      css: Options[]
      ui: Options[]
    }
    create_uni_current_dir: string
    create_uni_platform: string
  }

  interface PathEventDetail {
    path: string
  }

  interface PathEvent extends CustomEvent<PathEventDetail> {}

  interface WindowEventMap {
    pathEvent: PathEvent
  }
}

export {}
