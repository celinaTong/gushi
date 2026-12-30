/** 订阅唯一 AudioService 状态快照（不自建播放状态源） */
import { onMounted, onUnmounted, ref } from 'vue'
import { audioService } from '../services/audio'
import type { AudioSnapshot } from '../types/audio'

export function useAudio() {
  const snapshot = ref<AudioSnapshot>(audioService.getSnapshot())
  let unsub: (() => void) | null = null

  onMounted(() => {
    snapshot.value = audioService.getSnapshot()
    unsub = audioService.subscribe((s) => {
      snapshot.value = s
    })
  })

  onUnmounted(() => {
    unsub?.()
    unsub = null
  })

  return { audio: audioService, snapshot }
}
