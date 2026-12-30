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

// PWA Service Worker 注册（T030 / T031）：仅生产构建启用，避免开发态缓存干扰热更新
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // 注册失败不影响主应用离线前的正常使用
    })
  })
}
