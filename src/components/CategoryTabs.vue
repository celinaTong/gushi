<script setup lang="ts">
/** 分类筛选标签（T010） */
import type { PoemCategory } from '../types/poem'

defineProps<{ modelValue: PoemCategory | '全部'; categories: PoemCategory[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: PoemCategory | '全部'] }>()
</script>

<template>
  <div class="tabs" role="tablist">
    <button
      v-for="tab in ['全部', ...categories]"
      :key="tab"
      class="tab"
      :class="{ active: modelValue === tab }"
      role="tab"
      :aria-selected="modelValue === tab"
      @click="emit('update:modelValue', tab as PoemCategory | '全部')"
    >
      {{ tab }}
    </button>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 4px 0;
  scrollbar-width: none;
}
.tabs::-webkit-scrollbar { display: none; }
.tab {
  flex: 0 0 auto;
  min-height: 48px;
  padding: 0 18px;
  border-radius: 24px;
  background: var(--card);
  color: var(--text-sub);
  font-size: 15px;
  font-weight: 600;
  border: 1px solid var(--border);
}
.tab.active {
  background: var(--primary);
  color: #fff;
  border-color: var(--primary);
}
</style>
