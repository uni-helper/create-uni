<script setup vapor lang="ts">
import { computed, ref, watch } from 'vue'
import AppDrawer from '@/components/AppDrawer.vue'
import { USER_EVENT } from '@/constants/USER_EVENT'

interface TemplateEntry {
  label: string
  value: string
  description?: string
  website?: string
  playground?: string
  github?: string
  gitee?: string
}

interface MenuSection {
  label: string
  items: TemplateEntry[]
}

const props = defineProps<{
  useTemplate: string
}>()

const emit = defineEmits<{ change: [value: string] }>()

const open = ref(false)
const drawer = ref<TemplateEntry | null>(null)

// 关闭动画期间 drawer 已置空，保留最后一次的数据让抽屉内容跟着一起滑出
const shown = ref<TemplateEntry | null>(null)
watch(() => drawer.value, (item) => {
  if (item)
    shown.value = item
})

const sections = computed<MenuSection[]>(() => {
  const result: MenuSection[] = [{ label: '', items: [{ label: '自定义模板', value: 'custom' }] }]

  for (const item of window.create_uni_data.templateList) {
    if (item.list) {
      result.push({
        label: item.label,
        items: item.list.map(sub => ({
          label: sub.label,
          value: sub.value,
          description: sub.plainDescription,
          website: sub.website,
          playground: sub.playground,
          github: sub.url.github,
          gitee: sub.url.gitee,
        })),
      })
    }
    else {
      result.push({
        label: '',
        items: [{
          label: item.label,
          value: item.value,
          description: item.plainDescription,
          website: item.website,
          playground: item.playground,
          github: item.url.github,
          gitee: item.url.gitee,
        }],
      })
    }
  }

  return result
})

const selectedLabel = computed(() => {
  for (const section of sections.value) {
    const found = section.items.find(item => item.value === props.useTemplate)
    if (found)
      return found.label
  }
  return props.useTemplate
})

const drawerLinks = computed<{ icon: string, url: string }[]>(() => {
  const item = shown.value
  if (!item)
    return []

  const links: { icon: string, url: string }[] = []
  if (item.github)
    links.push({ icon: 'i-lucide-github', url: toHref(item.github) })
  if (item.gitee)
    links.push({ icon: 'i-app-gitee', url: toHref(item.gitee) })
  if (item.website)
    links.push({ icon: 'i-lucide-book-text', url: toHref(item.website) })
  if (item.playground)
    links.push({ icon: 'i-app-demo', url: toHref(item.playground) })
  return links
})

function toHref(url: string): string {
  return url.match(/https?:\/\/\S+/)?.[0] ?? url
}

function choose(value: string) {
  emit('change', value)
  open.value = false
}

function openUrl(url: string) {
  window.ipc.postMessage(`${USER_EVENT.OPEN}|${url}`)
}
</script>

<template>
  <div class="relative">
    <button class="select-trigger" @click="open = !open">
      <span class="truncate">{{ selectedLabel }}</span>
      <span class="i-lucide-chevron-down inline-block h-4 w-4 shrink-0 opacity-50" />
    </button>

    <div v-if="open" class="fixed inset-0 z-40" @click="open = false" />
    <div v-if="open" class="select-panel">
      <div v-for="(section, sectionIndex) in sections" :key="sectionIndex">
        <div
          v-if="section.label"
          class="border-b border-dashed border-zinc-500/50 px-2 py-1.5 text-sm font-medium text-zinc-500"
        >
          {{ section.label }}
        </div>
        <div
          v-for="item in section.items"
          :key="item.value"
          class="select-item"
          @click="choose(item.value)"
        >
          <span class="truncate">{{ item.label }}</span>
          <button
            v-if="item.github || item.gitee"
            class="shrink-0 cursor-pointer text-zinc-500"
            @click.stop="drawer = item"
          >
            <span class="i-lucide-ellipsis inline-block h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  </div>

  <AppDrawer :open="drawer !== null" @close="drawer = null">
    <div v-if="shown">
      <div class="mx-2 grid gap-1.5 border-b border-dashed border-zinc-500/50 p-4 text-center">
        <h2 class="text-lg font-semibold leading-none tracking-tight">
          {{ shown.label }}
        </h2>
        <p v-if="shown.description" class="text-sm text-zinc-500 dark:text-zinc-400">
          {{ shown.description }}
        </p>
      </div>
      <div class="mt-4 flex justify-center space-x-3 text-2xl">
        <button
          v-for="link in drawerLinks"
          :key="link.icon"
          class="cursor-pointer text-zinc-400 transition-transform duration-200 hover:-translate-y-0.5"
          @click="openUrl(link.url)"
        >
          <span :class="link.icon" class="inline-block h-6 w-6" />
        </button>
      </div>
      <div class="mt-auto flex flex-col gap-2 p-4">
        <button class="btn-outline h-9" @click="drawer = null">
          Cancel
        </button>
      </div>
    </div>
  </AppDrawer>
</template>
