<script setup vapor lang="ts">
import { ref } from 'vue'
import { USER_EVENT } from '@/constants/USER_EVENT'

const dark = ref(document.documentElement.classList.contains('dark'))

function toggleDark() {
  dark.value = !dark.value
  document.documentElement.classList.toggle('dark', dark.value)
}

function openUrl(url: string) {
  window.ipc.postMessage(`${USER_EVENT.OPEN}|${url}`)
}
</script>

<template>
  <footer class="mt-auto rounded-t-xl bg-zinc-100 p-4 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
    <div class="flex items-center justify-between">
      <div class="italic">
        <p>
          © 2025 Design by
          <span
            class="cursor-pointer whitespace-pre hover:underline"
            @click="openUrl('https://github.com/FliPPeDround')"
          >FliPPeDround</span>.
        </p>
        <span
          class="cursor-pointer whitespace-pre text-zinc-400/70 hover:underline"
          @click="openUrl('https://github.com/uni-helper/create-uni')"
        >MIT License</span>
      </div>

      <button
        class="btn-outline h-8 w-8 rounded-full"
        @click="toggleDark"
      >
        <span :class="dark ? 'i-lucide-sun' : 'i-lucide-moon'" class="inline-block h-4 w-4" />
      </button>
    </div>
  </footer>
</template>
