<script setup lang="ts">
/** 播放控制条（T010）：整首播放/暂停/继续/循环/重试，状态由唯一 AudioService 驱动 */
import type { AudioSnapshot } from '../types/audio'

const props = defineProps<{ snapshot: AudioSnapshot }>()
const emit = defineEmits<{
  playFull: []
  pause: []
  resume: []
  stop: []
  toggleLoop: []
  retry: []
}>()

const isThisPlaying = () =>
  props.snapshot.mode === 'full' && (props.snapshot.state === 'playing' || props.snapshot.state === 'loading')
const isPaused = () => props.snapshot.mode === 'full' && props.snapshot.state === 'paused'
const hasError = () => props.snapshot.state === 'error'
</script>

<template>
  <div class="play-bar card">
    <div class="controls">
      <button v-if="!isThisPlaying() && !isPaused()" class="btn-primary tap-target" @click="emit('playFull')">
        ▶ 整首朗读
      </button>
      <button v-else-if="isThisPlaying()" class="btn-primary tap-target" @click="emit('pause')">
        ⏸ 暂停
      </button>
      <button v-else class="btn-primary tap-target" @click="emit('resume')">
        ▶ 继续
      </button>

      <button
        class="btn-ghost tap-target"
        :class="{ 'loop-on': snapshot.loop }"
        @click="emit('toggleLoop')"
        :aria-pressed="snapshot.loop"
      >
        🔁 循环{{ snapshot.loop ? '开' : '关' }}
      </button>
      <button v-if="isThisPlaying() || isPaused()" class="btn-ghost tap-target" @click="emit('stop')">
        ⏹ 停止
      </button>
    </div>
    <div v-if="hasError()" class="error-line" role="alert">
      <span>{{ snapshot.error?.message || '播放失败' }}</span>
      <button class="retry-btn" @click="emit('retry')">重试</button>
    </div>
  </div>
</template>

<style scoped>
.play-bar {
  padding: 14px;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.loop-on {
  border-color: var(--primary);
  color: var(--primary-dark);
}
.error-line {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 14px;
  color: var(--error);
  background: #FDEEE7;
  padding: 8px 12px;
  border-radius: 10px;
}
.retry-btn {
  min-height: 48px;
  padding: 0 16px;
  border-radius: 20px;
  background: var(--error);
  color: #fff;
  font-weight: 600;
  flex-shrink: 0;
}
</style>
