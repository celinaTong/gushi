<script setup lang="ts">
/** 古诗详情页（T008 / PRD 4.2）：逐句图文拼音、整首/单句朗读、高亮、收藏、已学习 */
import { computed, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getPoemById } from '../services/poems'
import { getTimingFor } from '../services/timing'
import { useLearningStore } from '../stores/learning'
import { useAudio } from '../composables/useAudio'
import PoemImage from '../components/PoemImage.vue'
import PlayControlBar from '../components/PlayControlBar.vue'

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const { audio, snapshot } = useAudio()

const poem = computed(() => getPoemById(String(route.params.id)))
const activeLineId = computed(() => snapshot.value.activeLineId)
const isFavorite = computed(() => (poem.value ? learning.isFavorite(poem.value.id) : false))
const isLearned = computed(() => (poem.value ? learning.getStatus(poem.value.id) === 'learned' : false))

function ensureVisited() {
  if (poem.value) learning.markVisited(poem.value.id)
}
watch(() => route.params.id, () => { audio.stop(); ensureVisited() }, { immediate: true })
onBeforeUnmount(() => audio.stop())

function playFull() {
  if (!poem.value) return
  void audio.playFull(poem.value.id, poem.value.fullAudio, getTimingFor(poem.value))
}
function playLine(lineId: string, src: string) {
  if (!poem.value) return
  void audio.playLine(poem.value.id, lineId, src)
}
function toggleFavorite() {
  if (poem.value) learning.toggleFavorite(poem.value.id)
}
function markLearned() {
  if (poem.value) learning.markLearned(poem.value.id)
}
function toggleLoop() {
  audio.setLoop(!snapshot.value.loop)
}
</script>

<template>
  <div class="page">
    <div class="topbar">
      <button class="back-btn tap-target" aria-label="返回" @click="router.back()">‹ 返回</button>
    </div>

    <div v-if="!poem" class="state-box card">
      <div class="state-emoji">🌼</div>
      <div class="state-text">没有找到这首古诗</div>
      <button class="btn-primary tap-target" @click="router.push('/')">回到首页</button>
    </div>

    <template v-else>
      <section class="hero card">
        <div class="hero-cover">
          <PoemImage :src="poem.cover" :alt="poem.title + ' 封面'" />
        </div>
        <h1 class="poem-title">{{ poem.title }}</h1>
        <p class="poem-meta">{{ poem.dynasty }} · {{ poem.author }}</p>
        <div class="hero-actions">
          <button class="btn-ghost tap-target" :class="{ active: isFavorite }" @click="toggleFavorite">
            {{ isFavorite ? '★ 已收藏' : '☆ 收藏' }}
          </button>
          <button class="btn-ghost tap-target" :class="{ active: isLearned }" :disabled="isLearned" @click="markLearned">
            {{ isLearned ? '✓ 已学习' : '✓ 标记已学习' }}
          </button>
        </div>
      </section>

      <PlayControlBar
        :snapshot="snapshot"
        @play-full="playFull"
        @pause="audio.pause()"
        @resume="audio.resume()"
        @stop="audio.stop()"
        @toggle-loop="toggleLoop"
        @retry="audio.retry()"
      />

      <section class="lines-section">
        <h2 class="section-title">一句一句读</h2>
        <div class="line-list">
          <div
            v-for="line in poem.lines"
            :key="line.lineId"
            class="line-card card"
            :class="{ highlighted: activeLineId === line.lineId }"
          >
            <button class="line-play tap-target" :aria-label="'朗读：' + line.text" @click="playLine(line.lineId, line.audio)">
              ▶
            </button>
            <div class="line-image">
              <PoemImage :src="line.illustration" :alt="line.text + ' 插画'" />
            </div>
            <div class="line-text-wrap">
              <div class="line-pinyin">{{ line.pinyin }}</div>
              <div class="line-text">{{ line.text }}</div>
            </div>
          </div>
        </div>
      </section>

      <section class="explanation card">
        <h2 class="section-title">小故事</h2>
        <p>{{ poem.explanation }}</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.page { padding: 8px 16px 24px; }
.topbar { display: flex; align-items: center; min-height: 48px; }
.back-btn { background: transparent; font-size: 17px; color: var(--primary-dark); font-weight: 600; text-align: left; }
.hero { padding: 16px; text-align: center; margin-bottom: 12px; }
.hero-cover { width: 70%; max-width: 280px; margin: 0 auto 12px; }
.poem-title { font-size: 28px; font-weight: 700; margin: 0; word-break: break-all; }
.poem-meta { color: var(--text-sub); font-size: 15px; margin: 6px 0 14px; }
.hero-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; }
.btn-ghost.active { border-color: var(--primary); color: var(--primary-dark); background: #FCE9CF; }
.section-title { font-size: 18px; margin: 0 0 10px; }
.lines-section { margin-top: 18px; }
.line-list { display: flex; flex-direction: column; gap: 12px; }
.line-card {
  display: flex; align-items: center; gap: 10px;
  padding: 10px; transition: background 0.2s, box-shadow 0.2s;
}
.line-card.highlighted {
  background: #FCE9CF;
  box-shadow: 0 0 0 2px var(--primary);
}
.line-play {
  flex-shrink: 0; width: 48px; height: 48px; border-radius: 50%;
  background: var(--primary); color: #fff; font-size: 16px;
}
.line-image { width: 96px; flex-shrink: 0; }
.line-text-wrap { flex: 1; min-width: 0; text-align: center; }
.line-pinyin { font-size: 14px; color: var(--text-sub); margin-bottom: 4px; }
.line-text { font-size: 28px; font-weight: 700; line-height: 1.3; }
.explanation { margin-top: 18px; padding: 16px; }
.explanation p { margin: 0; font-size: 17px; line-height: 1.7; }
</style>
