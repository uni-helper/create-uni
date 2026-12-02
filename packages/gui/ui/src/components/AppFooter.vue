<script setup vapor lang="ts">
import { ref } from 'vue'
import { USER_EVENT } from '@/constants/USER_EVENT'

const dark = ref(document.documentElement.classList.contains('dark'))
let transitionSeq = 0

function applyDark(next: boolean) {
  dark.value = next
  document.documentElement.classList.toggle('dark', next)
}

function toggleDark(event: MouseEvent) {
  const next = !dark.value
  if (!document.startViewTransition) {
    applyDark(next)
    return
  }

  const x = event.clientX
  const y = event.clientY
  const root = document.documentElement
  root.style.setProperty('--x', `${x}px`)
  root.style.setProperty('--y', `${y}px`)
  root.style.setProperty(
    '--r',
    `${Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))}px`,
  )

  // 快照在 transition-colors 渐变结束前拍摄，需临时禁用过渡才能拍到最终配色；
  // 连续点击时旧过渡会先 finished，用序号保证只清理最新一次
  const id = ++transitionSeq
  root.classList.add('theme-switching')
  const cleanup = () => {
    if (id === transitionSeq)
      root.classList.remove('theme-switching')
  }
  document.startViewTransition(() => applyDark(next)).finished.then(cleanup, cleanup)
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
