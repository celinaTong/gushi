<script setup lang="ts">
/** 插画/封面组件：加载失败显示绘本占位图（AC-016 / T029） */
import { ref, watch } from 'vue'

const props = defineProps<{ src: string; alt: string; ratio?: string }>()
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<template>
  <div class="poem-image" :style="{ aspectRatio: ratio || '4 / 3' }">
    <img v-if="!failed" :src="src" :alt="alt" loading="lazy" @error="failed = true" />
    <div v-else class="img-placeholder" role="img" :aria-label="alt + ' 占位图'">🌼</div>
  </div>
</template>

<style scoped>
.poem-image {
  width: 100%;
  overflow: hidden;
  border-radius: 12px;
  background: #FCE9CF;
}
.poem-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.img-placeholder {
  width: 100%;
  height: 100%;
  border-radius: 0;
}
</style>
