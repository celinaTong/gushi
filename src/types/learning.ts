/**
 * 本地学习数据契约（PRD 第 4.4.3、6.2 节；LEARNING_SPEC）
 * LearningStore 是唯一学习状态源，不得另建状态副本。
 */

export type PoemLearnStatus = 'unstarted' | 'learning' | 'learned'

export interface RecentEntry {
  poemId: string
  /** 最近访问时间（Unix 毫秒时间戳） */
  visitedAt: number
}

export interface LearningRecord {
  version: number
  favorites: string[] // 收藏古诗 ID 集合
  learned: string[]   // 已学习古诗 ID 集合（仅手动标记）
  recent: RecentEntry[] // 最近学习记录
  poemStatus: Record<string, PoemLearnStatus>
}

export interface StorageResult {
  ok: boolean
  /** LocalStorage 不可用或写入失败时为 true，页面仍可运行（内存态） */
  degraded: boolean
  recoveredFromCorruption: boolean
  migratedFromVersion: number | null
  error?: string
}
