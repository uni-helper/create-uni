<script setup vapor lang="ts">
import { USER_EVENT } from '@/constants/USER_EVENT'

function dragWindow(event: MouseEvent) {
  if (event.button !== 0)
    return
  window.ipc.postMessage(USER_EVENT.DRAG_WINDOW)
}
</script>

<template>
  <div
    class="flex select-none items-start p-6"
    style="app-region: drag"
    @mousedown="dragWindow"
  >
    <h1 class="text-3xl font-bold text-zinc-800 dark:text-zinc-200">
      Uni Creator
    </h1>
    <span class="ml-2 rounded-md bg-zinc-200 px-2 py-1 text-xs font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300">Beta</span>
  </div>
</template>
