<script setup lang="ts">
/** 首页（T007 / PRD 4.1）：今日推荐、分类、12 首古诗列表、最近学习 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { categories, getPoemById, getPoemsByCategory, poems } from '../services/poems'
import { getTimingFor } from '../services/timing'
import { useLearningStore } from '../stores/learning'
import { useAudio } from '../composables/useAudio'
import type { PoemCategory } from '../types/poem'
import PoemCard from '../components/PoemCard.vue'
import PoemImage from '../components/PoemImage.vue'
import CategoryTabs from '../components/CategoryTabs.vue'

const learning = useLearningStore()
const { audio, snapshot } = useAudio()
const route = useRoute()
const activeCategory = ref<PoemCategory | '全部'>('全部')

const list = computed(() => getPoemsByCategory(activeCategory.value))
// 今日推荐：按日期取一首，稳定可复现
const recommend = computed(() => poems[new Date().getDate() % poems.length] || poems[0])
const recentPoems = computed(() =>
  learning.getRecentPoemIds(6)
    .map((id) => getPoemById(id))
    .filter((p): p is NonNullable<typeof p> => !!p),
)

const isRecommendPlaying = computed(() =>
  snapshot.value.mode === 'full' && snapshot.value.poemId === recommend.value.id &&
  (snapshot.value.state === 'playing' || snapshot.value.state === 'loading'),
)

function playRecommend() {
  const p = recommend.value
  if (isRecommendPlaying.value) {
    if (snapshot.value.state === 'playing') audio.pause()
    else void audio.resume()
    return
  }
  void audio.playFull(p.id, p.fullAudio, getTimingFor(p))
}
function stopAudio() { audio.stop() }

onBeforeUnmount(() => stopAudio())
onMounted(() => scrollToRecommendIfNeeded())
watch(() => route.hash, () => scrollToRecommendIfNeeded())

function scrollToRecommendIfNeeded() {
  if (route.hash === '#recommend') {
    requestAnimationFrame(() => {
      document.getElementById('recommend')?.scrollIntoView({ behavior: 'smooth' })
    })
  }
}
</script>

<template>
  <div class="page">
    <header class="header">
      <h1 class="page-title">诗词小乐园</h1>
      <p class="subtitle">一起看画、听诗、读古诗吧</p>
    </header>

    <section id="recommend" class="recommend card">
      <div class="recommend-cover">
        <PoemImage :src="recommend.cover" :alt="recommend.title + ' 封面'" />
      </div>
      <div class="recommend-info">
        <span class="badge">今日推荐</span>
        <h2 class="recommend-title">{{ recommend.title }}</h2>
        <p class="recommend-author">{{ recommend.dynasty }} · {{ recommend.author }}</p>
        <div class="recommend-actions">
          <button class="btn-primary tap-target" @click="playRecommend">
            {{ isRecommendPlaying ? (snapshot.state === 'playing' ? '⏸ 暂停' : '▶ 继续') : '▶ 听一听' }}
          </button>
          <router-link :to="`/poem/${recommend.id}`" class="btn-ghost tap-target link-btn">去学习</router-link>
        </div>
        <div v-if="snapshot.state === 'error' && snapshot.mode === 'full'" class="error-line" role="alert">
          <span>{{ snapshot.error?.message || '播放失败' }}</span>
          <button class="retry-btn" @click="audio.retry()">重试</button>
        </div>
      </div>
    </section>

    <section v-if="recentPoems.length" class="section">
      <h2 class="section-title">最近学习</h2>
      <div class="recent-row">
        <router-link v-for="p in recentPoems" :key="p.id" :to="`/poem/${p.id}`" class="recent-item">
          <PoemImage :src="p.cover" :alt="p.title" ratio="1 / 1" />
          <span>{{ p.title }}</span>
        </router-link>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">按分类选诗</h2>
      <CategoryTabs v-model="activeCategory" :categories="categories" />
      <div class="poem-grid">
        <PoemCard v-for="p in list" :key="p.id" :poem="p" />
      </div>
      <div v-if="list.length === 0" class="state-box card">这个分类还没有古诗哦 🌼</div>
    </section>

  </div>
</template>

<style scoped>
.page { padding: 16px 16px 24px; }
.header { margin-bottom: 14px; }
.subtitle { color: var(--text-sub); font-size: 15px; margin: 6px 0 0; }
.recommend { padding: 14px; display: flex; gap: 14px; align-items: stretch; }
.recommend-cover { width: 42%; flex-shrink: 0; }
.recommend-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.badge {
  align-self: flex-start;
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 12px;
  background: #FCE9CF;
  color: var(--primary-dark);
  font-weight: 600;
}
.recommend-title { font-size: 20px; margin: 8px 0 2px; line-height: 1.3; word-break: break-all; }
.recommend-author { font-size: 13px; color: var(--text-sub); margin: 0 0 10px; }
.recommend-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.link-btn { text-decoration: none; }
.error-line {
  margin-top: 8px; font-size: 13px; color: var(--error);
  background: #FDEEE7; padding: 6px 8px; border-radius: 8px;
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
}
.retry-btn { min-height: 48px; padding: 0 12px; border-radius: 16px; background: var(--error); color: #fff; font-weight: 600; }
.section { margin-top: 22px; }
.section-title { font-size: 18px; margin: 0 0 10px; }
.recent-row { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 4px; }
.recent-item {
  flex: 0 0 72px; display: flex; flex-direction: column; align-items: center;
  gap: 4px; text-decoration: none; color: var(--text); font-size: 12px;
}
.recent-item :deep(.poem-image) { width: 72px; }
.poem-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-top: 8px; }
</style>
