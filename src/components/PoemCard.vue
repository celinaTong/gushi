<script setup lang="ts">
/** 古诗卡片（T010）：封面、标题、作者、分类标签 */
import type { Poem } from '../types/poem'
import PoemImage from './PoemImage.vue'

defineProps<{ poem: Poem }>()
</script>

<template>
  <router-link :to="`/poem/${poem.id}`" class="poem-card card">
    <PoemImage :src="poem.cover" :alt="poem.title + ' 封面'" />
    <div class="card-body">
      <div class="card-title">{{ poem.title }}</div>
      <div class="card-sub">{{ poem.dynasty }} · {{ poem.author }}</div>
      <span class="tag">{{ poem.category }}</span>
    </div>
  </router-link>
</template>

<style scoped>
.poem-card {
  display: block;
  text-decoration: none;
  color: inherit;
  overflow: hidden;
}
.card-body {
  padding: 10px 12px 12px;
}
.card-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
  line-height: 1.3;
  word-break: break-all;
}
.card-sub {
  font-size: 13px;
  color: var(--text-sub);
  margin-top: 4px;
}
.tag {
  display: inline-block;
  margin-top: 8px;
  padding: 2px 10px;
  border-radius: 12px;
  background: #E7F2E6;
  color: #4F7C56;
  font-size: 12px;
}
</style>
