<script setup vapor lang="ts">
defineProps<{
  step: { title: string, icon: string }
}>()
</script>

<template>
  <div class="flex items-center pb-2">
    <span class="mr-2 inline-block text-xl text-zinc-500" :class="step.icon" />
    <span class="text-sm font-medium text-zinc-700 dark:text-zinc-300">{{ step.title }}</span>
  </div>
</template>
