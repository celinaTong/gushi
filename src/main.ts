import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/main.css'
import { useLearningStore } from './stores/learning'

const app = createApp(App)
app.use(createPinia())
app.use(router)

// 唯一学习状态源在应用启动时初始化（损坏恢复 / 版本迁移）
useLearningStore().init()

app.mount('#app')
