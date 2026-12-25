import { createApp } from 'vue'
import { createHead } from '@unhead/vue/client'

import './styles/tokens.css'
import './styles/auth-form.css'
import './styles/glass.css'
import './styles/phone.css'
import App from './App.vue'
import router from './router'
import i18n from './i18n'
import { watchKeyboard } from './utils/keyboard'

watchKeyboard()
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
  document.documentElement.classList.add('is-standalone')
  document.querySelector('meta[name="viewport"]').content += ', maximum-scale=1, user-scalable=no'
}

const head = createHead()
const app = createApp(App)
app.use(i18n)
app.use(router)
app.use(head)
router.isReady().then(() => app.mount('#app'))
