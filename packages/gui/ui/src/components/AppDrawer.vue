<script setup vapor lang="ts">
defineProps<{
  open: boolean
}>()

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <div v-if="open">
    <div class="animate-create-fade fixed inset-0 z-50 bg-black/60" @click="emit('close')" />
    <div class="app-drawer animate-create-sheet fixed inset-x-0 bottom-0 z-50 rounded-t-[10px] border-t border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
      <div class="mx-auto mt-4 h-2 w-[100px] rounded-full bg-zinc-200 dark:bg-zinc-700" />
      <slot />
    </div>
  </div>
</template>
