<script setup lang="ts">
/** 我的页面（T009 / PRD 4.4）：学习数量、收藏数量、收藏列表、最近学习、已学习古诗 */
import { computed } from 'vue'
import { getPoemById } from '../services/poems'
import { useLearningStore } from '../stores/learning'
import PoemCard from '../components/PoemCard.vue'
import PoemImage from '../components/PoemImage.vue'

const learning = useLearningStore()

const resolve = (ids: string[]) =>
  ids.map((id) => getPoemById(id)).filter((p): p is NonNullable<typeof p> => !!p)

const favorites = computed(() => resolve(learning.record.favorites))
const learned = computed(() => resolve(learning.record.learned))
const recent = computed(() => resolve(learning.getRecentPoemIds()))
</script>

<template>
  <div class="page">
    <header class="header">
      <h1 class="page-title">我的学习</h1>
    </header>

    <div class="stats">
      <div class="stat-card card">
        <div class="stat-num">{{ learned.length }}</div>
        <div class="stat-label">已学习</div>
      </div>
      <div class="stat-card card">
        <div class="stat-num">{{ favorites.length }}</div>
        <div class="stat-label">收藏</div>
      </div>
    </div>

    <div v-if="learning.initResult.degraded" class="warn-line" role="alert">
      学习记录暂时无法保存到本机，当前仅在本次使用中有效。
    </div>
    <div v-else-if="learning.initResult.recoveredFromCorruption" class="warn-line" role="status">
      学习记录曾出现异常，已自动恢复。
    </div>

    <section class="section">
      <h2 class="section-title">我的收藏</h2>
      <div v-if="favorites.length" class="poem-grid">
        <PoemCard v-for="p in favorites" :key="p.id" :poem="p" />
      </div>
      <div v-else class="state-box card">
        <div class="state-emoji">⭐</div>
        <div class="state-text">还没有收藏古诗，去首页点一点星星吧</div>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">已学习古诗</h2>
      <div v-if="learned.length" class="poem-grid">
        <PoemCard v-for="p in learned" :key="p.id" :poem="p" />
      </div>
      <div v-else class="state-box card">
        <div class="state-emoji">🌱</div>
        <div class="state-text">还没有标记已学习，读完后点一下「已学习」吧</div>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">最近学习</h2>
      <div v-if="recent.length" class="recent-row">
        <router-link v-for="p in recent" :key="p.id" :to="`/poem/${p.id}`" class="recent-item">
          <PoemImage :src="p.cover" :alt="p.title" ratio="1 / 1" />
          <span>{{ p.title }}</span>
        </router-link>
      </div>
      <div v-else class="state-box card">
        <div class="state-emoji">📖</div>
        <div class="state-text">还没有打开过古诗，去首页选一首吧</div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page { padding: 16px 16px 24px; }
.header { margin-bottom: 14px; }
.stats { display: flex; gap: 12px; }
.stat-card { flex: 1; padding: 16px; text-align: center; }
.stat-num { font-size: 32px; font-weight: 700; color: var(--primary-dark); }
.stat-label { font-size: 14px; color: var(--text-sub); margin-top: 4px; }
.warn-line {
  margin-top: 12px; padding: 10px 14px; font-size: 14px;
  color: var(--error); background: #FDEEE7; border-radius: 10px;
}
.section { margin-top: 22px; }
.section-title { font-size: 18px; margin: 0 0 10px; }
.poem-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.recent-row { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 4px; }
.recent-item {
  flex: 0 0 72px; display: flex; flex-direction: column; align-items: center;
  gap: 4px; text-decoration: none; color: var(--text); font-size: 12px;
}
.recent-item :deep(.poem-image) { width: 72px; }
</style>
