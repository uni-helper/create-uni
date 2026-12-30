<script setup vapor lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import OptionCheck from '@/components/OptionCheck.vue'
import StepLabel from '@/components/StepLabel.vue'
import TemplateCheck from '@/components/TemplateCheck.vue'
import UICheck from '@/components/UICheck.vue'
import { USER_EVENT } from '@/constants/USER_EVENT'

interface FormData {
  projectName: string
  useTemplate: string
  requireTypeScript: boolean
  requiredPlugins: string[]
  requiredModules: string[]
  requireUI: string | null
  requireCss: string | null
  requireESLint: boolean
  installationPath: string
}

interface Step {
  title: string
  icon: string
  value: string
}

const customSteps: Step[] = [
  { title: 'Project Name', icon: 'i-app-rename', value: 'name' },
  { title: 'Template', icon: 'i-app-template', value: 'template' },
  { title: 'TypeScript', icon: 'i-app-typescript', value: 'ts' },
  { title: 'Plugins', icon: 'i-lucide-blocks', value: 'plugins' },
  { title: 'Modules', icon: 'i-lucide-package', value: 'modules' },
  { title: 'UI', icon: 'i-lucide-puzzle', value: 'ui' },
  { title: 'Atomic CSS', icon: 'i-lucide-palette', value: 'css' },
  { title: 'ESLint', icon: 'i-app-eslint', value: 'eslint' },
  { title: 'Install Path', icon: 'i-lucide-folder', value: 'path' },
]

const templateSteps: Step[] = [customSteps[0], customSteps[1], customSteps[8]]

const pluginOptions = window.create_uni_data.plugin
const moduleOptions = window.create_uni_data.module
const uiOptions = window.create_uni_data.ui
const cssOptions = window.create_uni_data.css

const steps = ref<Step[]>(customSteps)
const currentStep = ref('name')

const formData = reactive<FormData>({
  projectName: '',
  useTemplate: 'custom',
  requireTypeScript: true,
  requiredPlugins: [],
  requiredModules: [],
  requireUI: null,
  requireCss: null,
  requireESLint: true,
  installationPath: window.create_uni_current_dir,
})

const currentIndex = computed(() => steps.value.findIndex(item => item.value === currentStep.value))
const currentStepInfo = computed(() => steps.value[currentIndex.value] ?? steps.value[0])
const progress = computed(() => ((currentIndex.value + 1) / steps.value.length) * 100)

function onNameInput(event: Event) {
  formData.projectName = (event.target as HTMLInputElement).value
}

function handleTemplateChange(value: string) {
  formData.useTemplate = value
  steps.value = value === 'custom' ? customSteps : templateSteps
}

function togglePlugin(value: string) {
  toggleListItem('requiredPlugins', value)
}

function toggleModule(value: string) {
  toggleListItem('requiredModules', value)
}

function toggleListItem(field: 'requiredPlugins' | 'requiredModules', value: string) {
  const list = formData[field]
  const index = list.indexOf(value)
  if (index === -1)
    list.push(value)
  else
    list.splice(index, 1)
}

function setUI(value: string | null) {
  formData.requireUI = value
  if (value === 'ano')
    formData.requireCss = 'unocss'
}

function next() {
  if (currentIndex.value < steps.value.length - 1)
    currentStep.value = steps.value[currentIndex.value + 1].value
}

function back() {
  if (currentIndex.value > 0)
    currentStep.value = steps.value[currentIndex.value - 1].value
}

function pickFolder() {
  window.ipc.postMessage(USER_EVENT.FILE_PATH)
}

function install() {
  window.ipc.postMessage(`${USER_EVENT.INSTALL}|${JSON.stringify(formData)}`)
}

function onPathEvent(event: WindowEventMap['pathEvent']) {
  formData.installationPath = event.detail.path
}

onMounted(() => window.addEventListener('pathEvent', onPathEvent))
onUnmounted(() => window.removeEventListener('pathEvent', onPathEvent))
</script>

<template>
  <div class="p-6 pt-0">
    <div class="mb-6">
      <div class="h-1 rounded-full bg-zinc-200 dark:bg-zinc-700">
        <div
          class="h-full rounded-full bg-zinc-600 transition-all duration-300 ease-in-out dark:bg-zinc-400"
          :style="{ width: `${progress}%` }"
        />
      </div>
      <div class="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        Step {{ currentIndex + 1 }} of {{ steps.length }}: {{ currentStepInfo.title }}
      </div>
    </div>

    <div class="mb-6 rounded-lg bg-gradient-to-b from-zinc-100 to-white p-6 dark:from-zinc-800 dark:to-zinc-900">
      <div class="mb-6">
        <div v-if="currentStep === 'name'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <input
            id="projectName"
            name="projectName"
            class="field"
            placeholder="uni-app"
            autocomplete="off"
            :value="formData.projectName"
            @input="onNameInput"
          >
        </div>

        <div v-else-if="currentStep === 'template'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <TemplateCheck :use-template="formData.useTemplate" @change="handleTemplateChange" />
        </div>

        <div v-else-if="currentStep === 'ts'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <label class="flex cursor-pointer items-center space-x-2">
            <input
              type="radio"
              name="typescript"
              class="radio"
              :checked="formData.requireTypeScript"
              @change="formData.requireTypeScript = true"
            >
            <span class="text-sm text-zinc-600 dark:text-zinc-400">Yes</span>
          </label>
          <label class="flex cursor-pointer items-center space-x-2">
            <input
              type="radio"
              name="typescript"
              class="radio"
              :checked="!formData.requireTypeScript"
              @change="formData.requireTypeScript = false"
            >
            <span class="text-sm text-zinc-600 dark:text-zinc-400">No</span>
          </label>
        </div>

        <div v-else-if="currentStep === 'plugins'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <OptionCheck :check-list="formData.requiredPlugins" :options="pluginOptions" @change="togglePlugin" />
        </div>

        <div v-else-if="currentStep === 'modules'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <OptionCheck :check-list="formData.requiredModules" :options="moduleOptions" @change="toggleModule" />
        </div>

        <div v-else-if="currentStep === 'ui'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <UICheck :value="formData.requireUI" :options="uiOptions" @change="setUI" />
        </div>

        <div v-else-if="currentStep === 'css'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <p v-if="formData.requireUI === 'ano'" class="text-xs text-zinc-500 dark:text-zinc-400">
            使用 ano-ui 时必须启用 UnoCSS
          </p>
          <label
            v-for="(item, index) in cssOptions"
            :key="item.value ?? `none-${index}`"
            class="flex items-center space-x-2"
            :class="formData.requireUI === 'ano' && item.value !== 'unocss' ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'"
          >
            <input
              type="radio"
              name="css"
              class="radio"
              :disabled="formData.requireUI === 'ano' && item.value !== 'unocss'"
              :checked="(formData.requireCss ?? 'none') === (item.value ?? 'none')"
              @change="formData.requireCss = item.value"
            >
            <span class="text-sm text-zinc-600 dark:text-zinc-400">{{ item.name }}</span>
          </label>
        </div>

        <div v-else-if="currentStep === 'eslint'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <label class="flex cursor-pointer items-center space-x-2">
            <input
              type="radio"
              name="eslint"
              class="radio"
              :checked="formData.requireESLint"
              @change="formData.requireESLint = true"
            >
            <span class="text-sm text-zinc-600 dark:text-zinc-400">Yes</span>
          </label>
          <label class="flex cursor-pointer items-center space-x-2">
            <input
              type="radio"
              name="eslint"
              class="radio"
              :checked="!formData.requireESLint"
              @change="formData.requireESLint = false"
            >
            <span class="text-sm text-zinc-600 dark:text-zinc-400">No</span>
          </label>
        </div>

        <div v-else-if="currentStep === 'path'" class="space-y-2">
          <StepLabel :step="currentStepInfo" />
          <div class="flex flex-col items-center">
            <span class="pt-2 text-center text-sm break-all text-zinc-600 dark:text-zinc-400">{{ formData.installationPath }}</span>
            <div class="my-2 w-full border-b border-dashed border-zinc-500/50" />
            <button class="btn-outline h-9 w-full" @click="pickFolder">
              Pick Folder
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="flex justify-between">
      <button
        class="btn-outline btn-sm w-[80px] disabled:opacity-50"
        :disabled="currentStep === 'name'"
        @click="back"
      >
        <span class="i-lucide-arrow-left h-4 w-4" />
        Back
      </button>

      <button
        v-if="currentStep !== 'path'"
        class="btn-primary btn-sm w-[80px]"
        @click="next"
      >
        Next
        <span class="i-lucide-arrow-right h-4 w-4" />
      </button>
      <button
        v-else
        class="btn-primary btn-sm w-[80px]"
        @click="install"
      >
        Install
        <span class="i-lucide-check h-4 w-4" />
      </button>
    </div>
  </div>
</template>
