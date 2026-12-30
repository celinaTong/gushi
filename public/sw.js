/**
 * Service Worker（T030 / T031 / PRD 9.2 离线基础访问）
 * 策略：
 *  - 应用壳（/、/index.html、manifest、图标）安装时预缓存；
 *  - 导航请求网络优先，离线回退 /index.html（SPA 路由回退）；
 *  - 静态资源（JS/CSS/图片/音频）缓存优先，运行时按需缓存，音频按需加载不预取；
 *  - 版本化缓存名，activate 清理旧缓存，支持 SKIP_WAITING 更新。
 * 更新缓存版本号 CACHE_VERSION 即可触发新版本安装。
 */
const CACHE_VERSION = 'gushi-v3'
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // 导航请求：网络优先，离线回退缓存的 /index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE_VERSION).then((cache) => cache.put('/index.html', copy))
          }
          return res
        })
        .catch(() => caches.match('/index.html')),
    )
    return
  }

  // 静态资源与媒体：缓存优先，运行时按需缓存
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone()
        caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy))
      }
      return res
    })),
  )
})
