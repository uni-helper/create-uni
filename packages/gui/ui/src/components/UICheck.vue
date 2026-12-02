<script setup vapor lang="ts">
import type { Options } from '@create-uni/config'
import { computed, ref } from 'vue'
import OptionDrawer from '@/components/OptionDrawer.vue'

const props = defineProps<{
  value: string | null
  options: Options[]
}>()

const emit = defineEmits<{ change: [value: string | null] }>()

const open = ref(false)
const drawer = ref<Options | null>(null)

const selected = computed(() => props.options.find(item => item.value === props.value))

function choose(value: string | null) {
  emit('change', value)
  open.value = false
}
</script>

<template>
  <div class="relative">
    <button class="select-trigger" @click="open = !open">
      <span class="truncate" :class="selected ? '' : 'text-zinc-400 dark:text-zinc-500'">
        {{ selected ? selected.name : '不需要组件库' }}
      </span>
      <span class="i-lucide-chevron-down inline-block h-4 w-4 shrink-0 opacity-50" />
    </button>

    <div v-if="open" class="fixed inset-0 z-40" @click="open = false" />
    <div v-if="open" class="select-panel">
      <div
        v-for="(item, index) in options"
        :key="item.value ?? `none-${index}`"
        class="select-item"
        @click="choose(item.value)"
      >
        <span class="truncate">{{ item.name }}</span>
        <button
          v-if="item.value && (item.github || item.website)"
          class="shrink-0 cursor-pointer text-zinc-500"
          @click.stop="drawer = item"
        >
          <span class="i-lucide-ellipsis inline-block h-4 w-4" />
        </button>
      </div>
    </div>
  </div>

  <OptionDrawer :item="drawer" @close="drawer = null" />
</template>
