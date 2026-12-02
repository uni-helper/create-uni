<script setup vapor lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{ close: [] }>()

const rendered = ref(props.open)
const closing = ref(false)
const dragging = ref(false)
const dismissing = ref(false)
const dragY = ref(0)
const dragTransition = ref(false)

let startY = 0
let pointerId = -1
let sheetHeight = 320
let timer: number | undefined
let suppressClick = false

watch(() => props.open, (open) => {
  if (open) {
    window.clearTimeout(timer)
    closing.value = false
    dragging.value = false
    dismissing.value = false
    dragY.value = 0
    dragTransition.value = false
    suppressClick = false
    rendered.value = true
  }
  // 拖拽关闭的位移动画由 pointerup 里的 timer 收尾，这里只处理常规关闭
  else if (rendered.value && !dismissing.value) {
    window.clearTimeout(timer)
    closing.value = true
    timer = window.setTimeout(() => {
      closing.value = false
      rendered.value = false
    }, 200)
  }
})

const sheetStyle = computed(() => ({
  transform: `translateY(${dragY.value}px)`,
  transition: dragTransition.value ? 'transform 0.2s ease' : 'none',
}))

const backdropStyle = computed(() => ({
  opacity: String(Math.max(0, 1 - dragY.value / sheetHeight)),
  transition: dragTransition.value ? 'opacity 0.2s ease' : 'none',
}))

function onPointerDown(e: PointerEvent) {
  if (!props.open || closing.value || dismissing.value)
    return
  suppressClick = false
  dragging.value = true
  dragTransition.value = false
  startY = e.clientY
  pointerId = e.pointerId
  sheetHeight = (e.currentTarget as HTMLElement).offsetHeight
  try {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  catch {
    // 合成事件没有活动指针，忽略
  }
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== pointerId)
    return
  const delta = e.clientY - startY
  if (delta <= 0)
    return
  dragY.value = delta
  e.preventDefault()
}

function onPointerUp(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== pointerId)
    return
  dragging.value = false
  pointerId = -1
  suppressClick = dragY.value > 6
  dragTransition.value = true

  if (dragY.value > Math.min(140, sheetHeight * 0.3)) {
    dismissing.value = true
    dragY.value = sheetHeight
    timer = window.setTimeout(() => {
      rendered.value = false
      dismissing.value = false
      dragY.value = 0
      dragTransition.value = false
      emit('close')
    }, 220)
  }
  else {
    dragY.value = 0
  }
}

function onPointerCancel() {
  if (!dragging.value)
    return
  dragging.value = false
  pointerId = -1
  suppressClick = false
  dragTransition.value = true
  dragY.value = 0
}

function onClickCapture(e: MouseEvent) {
  if (!suppressClick)
    return
  suppressClick = false
  e.preventDefault()
  e.stopPropagation()
}

onUnmounted(() => window.clearTimeout(timer))
</script>

<template>
  <div v-if="rendered">
    <div
      class="fixed inset-0 z-50 bg-black/60"
      :class="closing ? 'animate-create-fade-out' : 'animate-create-fade'"
      :style="backdropStyle"
      @click="emit('close')"
    />
    <div
      class="app-drawer fixed inset-x-0 bottom-0 z-50 touch-none rounded-t-[10px] border-t border-zinc-200 bg-white select-none dark:border-zinc-700 dark:bg-zinc-900"
      :class="closing ? 'animate-create-sheet-out' : 'animate-create-sheet'"
      :style="sheetStyle"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @click.capture="onClickCapture"
    >
      <div class="mx-auto mt-4 h-2 w-[100px] cursor-grab rounded-full bg-zinc-200 dark:bg-zinc-700" />
      <slot />
    </div>
  </div>
</template>
