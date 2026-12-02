<script setup vapor lang="ts">
import type { Options } from '@create-uni/config'
import { computed, ref, watch } from 'vue'
import AppDrawer from '@/components/AppDrawer.vue'
import { USER_EVENT } from '@/constants/USER_EVENT'

const props = defineProps<{
  item: Options | null
}>()

const emit = defineEmits<{ close: [] }>()

// 关闭动画期间 item 已置空，保留最后一次的数据让抽屉内容跟着一起滑出
const shown = ref<Options | null>(null)
watch(() => props.item, (item) => {
  if (item)
    shown.value = item
})

const links = computed(() => {
  const result: { icon: string, url: string }[] = []
  if (shown.value?.github)
    result.push({ icon: 'i-lucide-github', url: shown.value.github })
  if (shown.value?.website)
    result.push({ icon: 'i-lucide-book-text', url: shown.value.website })
  return result
})

function openUrl(url: string) {
  window.ipc.postMessage(`${USER_EVENT.OPEN}|${url}`)
}
</script>

<template>
  <AppDrawer :open="item !== null" @close="emit('close')">
    <div v-if="shown">
      <div class="mx-2 grid gap-1.5 border-b border-dashed border-zinc-500/50 p-4 text-center">
        <h2 class="text-lg font-semibold leading-none tracking-tight">
          {{ shown.name }}
        </h2>
        <p v-if="shown.hint" class="text-sm text-zinc-500 dark:text-zinc-400">
          {{ shown.hint }}
        </p>
      </div>
      <div class="mt-4 flex justify-center space-x-3 text-2xl">
        <button
          v-for="link in links"
          :key="link.icon"
          class="cursor-pointer text-zinc-400 transition-transform duration-200 hover:-translate-y-0.5"
          @click="openUrl(link.url)"
        >
          <span :class="link.icon" class="inline-block h-6 w-6" />
        </button>
      </div>
      <div class="mt-auto flex flex-col gap-2 p-4">
        <button class="btn-outline h-9" @click="emit('close')">
          Cancel
        </button>
      </div>
    </div>
  </AppDrawer>
</template>
