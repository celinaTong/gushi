/**
 * 路由（T011 / PRD 7.1、D0-DEC-002）
 * 三页面路由：/、/poem/:id、/mine；不私增第四路由。
 * 「听古诗」底部导航指向首页推荐朗读区（由 HomeView 处理），不另建路由。
 */
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import PoemDetailView from '../views/PoemDetailView.vue'
import MineView from '../views/MineView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '诗词小乐园' } },
    { path: '/poem/:id', name: 'poem', component: PoemDetailView, meta: { title: '古诗学习' } },
    { path: '/mine', name: 'mine', component: MineView, meta: { title: '我的学习' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.afterEach((to) => {
  document.title = (to.meta.title as string) || '诗词小乐园'
})

export default router
