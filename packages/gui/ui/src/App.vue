<script setup vapor lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue'
import AppFooter from '@/components/AppFooter.vue'
import AppHeader from '@/components/AppHeader.vue'
import { USER_EVENT } from '@/constants/USER_EVENT'
import CLIInterface from '@/page/CLIInterface.vue'

const menu = reactive({ visible: false, x: 0, y: 0 })

function openMenu(event: MouseEvent) {
  menu.visible = true
  menu.x = Math.min(event.clientX, window.innerWidth - 168)
  menu.y = Math.min(event.clientY, window.innerHeight - 168)
}

function closeMenu() {
  menu.visible = false
}

function openUrl(url: string) {
  closeMenu()
  window.ipc.postMessage(`${USER_EVENT.OPEN}|${url}`)
}

function reload() {
  closeMenu()
  window.location.reload()
}

function exit() {
  closeMenu()
  window.ipc.postMessage(USER_EVENT.CLOSE)
}

onMounted(() => document.addEventListener('click', closeMenu))
onUnmounted(() => document.removeEventListener('click', closeMenu))
</script>

<template>
  <div
    class="app-shell flex h-[100vh] flex-col overflow-y-auto bg-white text-zinc-900 transition-colors duration-200 dark:bg-zinc-900 dark:text-zinc-100"
    @contextmenu.prevent="openMenu"
  >
    <AppHeader />
    <CLIInterface />
    <AppFooter />

    <div
      v-if="menu.visible"
      class="popover-surface fixed z-50 w-40 p-1"
      :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
    >
      <button class="select-item" @click="openUrl('https://github.com/uni-helper/create-uni')">
        Github
      </button>
      <button class="select-item" @click="openUrl('https://afdian.com/a/flippedround')">
        Sponsor
      </button>
      <div class="my-1 -mx-1 h-px bg-zinc-200 dark:bg-zinc-700" />
      <button class="select-item" @click="reload">
        Reload
      </button>
      <button class="select-item" @click="exit">
        Exit
      </button>
    </div>
  </div>
</template>
