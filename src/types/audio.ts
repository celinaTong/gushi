/**
 * 音频服务契约类型（PRD 第 4.3 节；AUDIO_SPEC）
 * AudioService 是唯一播放控制入口，不得建立第二个播放状态源。
 */

export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export type PlayMode = 'none' | 'full' | 'line'

export type AudioErrorCode =
  | 'LOAD_FAILED'
  | 'PLAY_FAILED'
  | 'AUTOPLAY_BLOCKED'
  | 'RESOURCE_MISSING'
  | 'UNKNOWN'

export interface AudioError {
  code: AudioErrorCode
  message: string
  src?: string
}

/** 整首音频的分句时序（由实测时长定义，禁止平均句长估算） */
export interface LineTiming {
  lineId: string
  startSec: number // 该句在整首音频中的起始秒
  endSec: number   // 该句在整首音频中的结束秒
}

export interface FullAudioTiming {
  poemId: string
  durationSec: number
  lines: LineTiming[]
}

export interface AudioSnapshot {
  state: PlaybackState
  mode: PlayMode
  poemId: string | null
  /** 当前高亮句：整首模式由 currentTime 命中 LineTiming 推导；单句模式为所播句 */
  activeLineId: string | null
  currentTimeSec: number
  durationSec: number
  loop: boolean
  error: AudioError | null
}

export type AudioListener = (snapshot: AudioSnapshot) => void
