/**
 * 唯一音频服务实现（T015 / AUDIO_SPEC 1.0）
 * 全应用仅此一个播放控制入口与状态源；页面只订阅 getSnapshot()/subscribe() 并调用本实例方法。
 */
import type {
  AudioError,
  AudioErrorCode,
  AudioListener,
  AudioSnapshot,
  FullAudioTiming,
} from '../types/audio'
import type { AudioServiceContract, TimingTable } from './AudioService'

function makeError(code: AudioErrorCode, message: string, src?: string): AudioError {
  return { code, message, src }
}

export function createAudioService(): AudioServiceContract {
  let el: HTMLAudioElement | null = null
  let listeners = new Set<AudioListener>()
  let requestSeq = 0 // 单调递增，过滤过期异步事件
  let timing: FullAudioTiming | null = null
  let lastRequest:
    | { kind: 'full'; poemId: string; src: string; timing: FullAudioTiming }
    | { kind: 'line'; poemId: string; lineId: string; src: string }
    | null = null

  let snapshot: AudioSnapshot = {
    state: 'idle',
    mode: 'none',
    poemId: null,
    activeLineId: null,
    currentTimeSec: 0,
    durationSec: 0,
    loop: false,
    error: null,
  }

  function emit(): void {
    const copy: AudioSnapshot = { ...snapshot }
    listeners.forEach((l) => l(copy))
  }

  function patch(next: Partial<AudioSnapshot>): void {
    snapshot = { ...snapshot, ...next }
    emit()
  }

  function ensureElement(): HTMLAudioElement {
    if (!el) {
      el = new Audio()
      el.preload = 'none'
      bindEvents(el)
    }
    return el
  }

  function bindEvents(audio: HTMLAudioElement): void {
    audio.addEventListener('timeupdate', () => {
      if (snapshot.state !== 'playing') return
      const t = audio.currentTime
      let nextLine: string | null = snapshot.activeLineId
      if (snapshot.mode === 'full' && timing) {
        // 实测分句时序命中；句间停顿保持上一句高亮
        const hit = timing.lines.find((l) => t >= l.startSec && t < l.endSec)
        if (hit) nextLine = hit.lineId
      }
      patch({ currentTimeSec: t, activeLineId: nextLine })
    })
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration)) patch({ durationSec: audio.duration })
    })
    audio.addEventListener('ended', () => {
      if (snapshot.loop) {
        audio.currentTime = 0
        void audio.play().catch(() => {
          patch({ state: 'error', error: makeError('PLAY_FAILED', '循环播放失败', audio.src) })
        })
        return
      }
      // 结束复位
      patch({
        state: 'idle',
        mode: 'none',
        poemId: null,
        activeLineId: null,
        currentTimeSec: 0,
        durationSec: 0,
        error: null,
      })
    })
    audio.addEventListener('error', () => {
      if (snapshot.state === 'idle') return
      patch({ state: 'error', error: makeError('LOAD_FAILED', '音频加载失败，请重试', audio.src) })
    })
  }

  function stopInternal(): void {
    requestSeq += 1
    if (el) {
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
    timing = null
    patch({
      state: 'idle',
      mode: 'none',
      poemId: null,
      activeLineId: null,
      currentTimeSec: 0,
      durationSec: 0,
      error: null,
    })
  }

  async function start(src: string, seq: number, next: Partial<AudioSnapshot>): Promise<void> {
    const audio = ensureElement()
    audio.pause()
    audio.src = src
    audio.load()
    patch({ ...next, state: 'loading', error: null })
    try {
      await audio.play()
      if (seq !== requestSeq) return // 过期事件不覆盖新状态
      patch({ state: 'playing' })
    } catch (err) {
      if (seq !== requestSeq) return
      const name = (err as DOMException)?.name
      const code: AudioErrorCode = name === 'NotAllowedError' ? 'AUTOPLAY_BLOCKED' : 'PLAY_FAILED'
      patch({ state: 'error', error: makeError(code, code === 'AUTOPLAY_BLOCKED' ? '请点击播放按钮' : '音频播放失败，请重试', src) })
    }
  }

  const service: AudioServiceContract = {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot() {
      return { ...snapshot }
    },
    async playFull(poemId, fullAudio, fullTiming) {
      stopInternal()
      const seq = requestSeq
      timing = fullTiming
      lastRequest = { kind: 'full', poemId, src: fullAudio, timing: fullTiming }
      await start(fullAudio, seq, {
        mode: 'full',
        poemId,
        activeLineId: null,
        currentTimeSec: 0,
        durationSec: fullTiming.durationSec,
      })
    },
    async playLine(poemId, lineId, audio) {
      stopInternal()
      const seq = requestSeq
      timing = null
      lastRequest = { kind: 'line', poemId, lineId, src: audio }
      await start(audio, seq, {
        mode: 'line',
        poemId,
        activeLineId: lineId,
        currentTimeSec: 0,
        durationSec: 0,
      })
    },
    pause() {
      if (snapshot.state !== 'playing' || !el) return
      el.pause()
      patch({ state: 'paused' })
    },
    async resume() {
      if (snapshot.state !== 'paused' || !el) return
      const seq = requestSeq
      try {
        await el.play()
        if (seq === requestSeq) patch({ state: 'playing' })
      } catch (err) {
        if (seq !== requestSeq) return
        const name = (err as DOMException)?.name
        patch({ state: 'error', error: makeError(name === 'NotAllowedError' ? 'AUTOPLAY_BLOCKED' : 'PLAY_FAILED', '继续播放失败，请重试', el.src) })
      }
    },
    stop() {
      stopInternal()
    },
    setLoop(loop) {
      patch({ loop })
    },
    async retry() {
      if (!lastRequest) return
      if (lastRequest.kind === 'full') {
        await service.playFull(lastRequest.poemId, lastRequest.src, lastRequest.timing)
      } else {
        await service.playLine(lastRequest.poemId, lastRequest.lineId, lastRequest.src)
      }
    },
    dispose() {
      stopInternal()
      listeners.clear()
      if (el) {
        el.pause()
        el.removeAttribute('src')
        el.load()
        el = null
      }
    },
  }
  return service
}

export const audioService = createAudioService()
export type { TimingTable }
