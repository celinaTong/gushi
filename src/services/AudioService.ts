/**
 * 唯一音频服务接口契约（T004 / AUDIO_SPEC 1.0）
 * 本文件定义接口与状态约定；运行时实现由 T015 提供，不得另建第二个 AudioService。
 */
import type {
  AudioListener,
  AudioSnapshot,
  FullAudioTiming,
} from '../types/audio'

export interface AudioServiceContract {
  /** 订阅状态变化，返回取消订阅函数 */
  subscribe(listener: AudioListener): () => void
  /** 获取当前状态快照 */
  getSnapshot(): AudioSnapshot

  /** 播放整首（须由用户交互触发） */
  playFull(poemId: string, fullAudio: string, timing: FullAudioTiming): Promise<void>
  /** 播放单句（须由用户交互触发） */
  playLine(poemId: string, lineId: string, audio: string): Promise<void>

  /** 暂停 / 继续 / 停止（结束或停止后状态复位为 idle） */
  pause(): void
  resume(): Promise<void>
  stop(): void

  /** 设置循环（整首循环或单句循环） */
  setLoop(loop: boolean): void

  /** 加载或播放失败后的重试（重播最后一次请求） */
  retry(): Promise<void>

  /** 页面切换或组件卸载时清理播放与监听 */
  dispose(): void
}

/** 时序存储约定：整首高亮按 poemId 索引实测分句时序 */
export type TimingTable = Record<string, FullAudioTiming>
