<script setup lang="ts">
/** 底部导航（T010 / D0-DEC-002）：首页 / 听古诗 / 我的 */
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

function isActive(key: 'home' | 'mine'): boolean {
  if (key === 'home') return route.name === 'home' || route.name === 'poem'
  return route.name === 'mine'
}

function goHome() {
  router.push('/')
}
function goListen() {
  // D0-DEC-002：听古诗指向首页推荐朗读区，不新增路由
  router.push({ path: '/', hash: '#recommend' })
}
function goMine() {
  router.push('/mine')
}
</script>

<template>
  <nav class="bottom-nav" aria-label="底部导航">
    <button class="nav-item tap-target" :class="{ active: isActive('home') }" @click="goHome">
      <span class="nav-icon">🏠</span>
      <span>首页</span>
    </button>
    <button class="nav-item tap-target" @click="goListen">
      <span class="nav-icon">🎵</span>
      <span>听古诗</span>
    </button>
    <button class="nav-item tap-target" :class="{ active: isActive('mine') }" @click="goMine">
      <span class="nav-icon">⭐</span>
      <span>我的</span>
    </button>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: 0;
  width: 100%;
  max-width: 640px;
  height: calc(var(--nav-height) + env(safe-area-inset-bottom, 0px));
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: var(--card);
  border-top: 1px solid var(--border);
  display: flex;
  align-items: stretch;
  z-index: 100;
}
.nav-item {
  flex: 1;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 13px;
  color: var(--text-sub);
  min-height: 48px;
}
.nav-item.active {
  color: var(--primary-dark);
  font-weight: 700;
}
.nav-icon {
  font-size: 24px;
  line-height: 1;
}
</style>
