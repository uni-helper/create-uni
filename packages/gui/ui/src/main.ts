import { createVaporApp } from 'vue'
import App from './App.vue'
import '@unocss/reset/tailwind.css'
import 'virtual:uno.css'
import './style.css'

if (window.create_uni_platform === 'darwin')
  document.documentElement.classList.add('platform-darwin')

createVaporApp(App).mount('#app')
