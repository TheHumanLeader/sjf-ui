import { createVaporApp } from 'vue'
import App from './App.vue'
import SJFUI from '@/sjfui'
import { applySjfTheme, readStoredSjfTheme } from '@/core/theme'
import '@/styles/index.css'
import './styles.css'
import './theme.css'
import './component-demo.css'
import './list-demo.css'
import {readPreviewMotion} from './preview'

applySjfTheme(readStoredSjfTheme())

const app = createVaporApp(App)
app.use(SJFUI, {
  defaultSize: 'nm',
  motion: readPreviewMotion(),
  overlay: {
    mount: () => '#sjf-overlay-root',
  },
})
app.mount('#app')
