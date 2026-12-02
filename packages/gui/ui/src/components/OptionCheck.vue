<script setup vapor lang="ts">
import type { Options } from '@create-uni/config'
import { ref } from 'vue'
import OptionDrawer from '@/components/OptionDrawer.vue'

defineProps<{
  checkList: string[]
  options: Options[]
}>()

const emit = defineEmits<{ change: [value: string] }>()

const drawer = ref<Options | null>(null)

function toggle(value: string | null) {
  if (value)
    emit('change', value)
}
</script>

<template>
  <div class="max-h-60 space-y-2">
    <div
      v-for="(item, index) in options"
      :key="item.value ?? `none-${index}`"
      class="flex items-center space-x-2"
    >
      <input
        :id="`option-${index}`"
        type="checkbox"
        class="h-4 w-4 accent-zinc-700 dark:accent-zinc-300"
        :checked="item.value ? checkList.includes(item.value) : false"
        @change="toggle(item.value)"
      >
      <label
        :for="`option-${index}`"
        class="flex w-full items-center justify-between text-sm text-zinc-600 dark:text-zinc-300"
      >
        {{ item.name }}
        <button
          v-if="item.github || item.website"
          class="cursor-pointer text-zinc-500 opacity-50 hover:opacity-100"
          @click.stop.prevent="drawer = item"
        >
          <span class="i-lucide-ellipsis inline-block h-4 w-4" />
        </button>
      </label>
    </div>
  </div>

  <OptionDrawer :item="drawer" @close="drawer = null" />
</template>
