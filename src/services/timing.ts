/**
 * 整首高亮实测分句时序表（AUDIO_SPEC 3.0 / D0-DEC-005）
 * 由媒体制作依据整首 MP3 实测波形填充；禁止平均句长估算。
 * 阶段三 T021 已交付 12 首实测时序，整首播放时按命中区间逐句高亮。
 */
import raw from '../data/audio-timing.json'
import type { FullAudioTiming } from '../types/audio'
import type { TimingTable } from './AudioService'
import type { Poem } from '../types/poem'

export const timingTable = raw as TimingTable

/** 取得某首诗的实测时序；无实测数据时返回空 lines（不估算） */
export function getTimingFor(poem: Poem): FullAudioTiming {
  const measured = timingTable[poem.id]
  if (measured && Array.isArray(measured.lines) && measured.lines.length === poem.lines.length) {
    return measured
  }
  return { poemId: poem.id, durationSec: poem.duration, lines: [] }
}
