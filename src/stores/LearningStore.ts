/**
 * 唯一学习状态服务接口契约（T005 / LEARNING_SPEC 1.0）
 * 本文件定义接口与行为约定；Pinia 实现由 T014 提供，不得另建第二个 LearningStore。
 */
import type {
  LearningRecord,
  PoemLearnStatus,
  StorageResult,
} from '../types/learning'

export interface LearningStoreContract {
  readonly record: LearningRecord
  readonly initResult: StorageResult

  /** 初始化：读取、恢复、迁移 LocalStorage */
  init(): StorageResult

  /** 收藏 / 取消收藏 */
  toggleFavorite(poemId: string): void
  isFavorite(poemId: string): boolean

  /** 进入详情页：记录最近学习，状态未学习→学习中（不自动判定已学习） */
  markVisited(poemId: string): void

  /** 手动标记已学习（播放音频不得调用此方法） */
  markLearned(poemId: string): void

  getStatus(poemId: string): PoemLearnStatus
  getRecentPoemIds(limit?: number): string[]
}
