import { createVaporApp } from 'vue'
import App from './App.vue'
import SJFUI from '@/sjfui'
import { applySjfTheme } from '@/core/theme'
import '@/styles/index.css'
import './styles.css'
import './theme.css'
import './component-demo.css'
import './list-demo.css'
import { currentTheme, previewMotion, settings } from './preview'

applySjfTheme(currentTheme.value)

const app = createVaporApp(App)
app.use(SJFUI, {
  ...settings,
  motion: previewMotion.value,
  overlay: {
    ...settings.overlay,
    mount: () => '#sjf-overlay-root',
  },
})
app.mount('#app')
