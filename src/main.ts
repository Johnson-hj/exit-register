import { createApp } from 'vue'
import { initializeDarkMode } from '@/utils/dark-mode'
import App from './App.vue'
import router from './router'
import { store } from './store'
import 'normalize.css/normalize.css'
import './styles/index.less'
import './styles/tailwind.css'
import 'virtual:svg-icons-register'

initializeDarkMode()

const app = createApp(App)
app.use(store)
app.use(router)

app.mount('#app')
