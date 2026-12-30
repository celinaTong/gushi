/**
 * 唯一学习状态服务实现（T014 / LEARNING_SPEC 1.0）
 * 使用 Pinia；LocalStorage 损坏恢复、备份、版本迁移与降级均按契约执行。
 */
import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type {
  LearningRecord,
  PoemLearnStatus,
  StorageResult,
} from '../types/learning'
import type { LearningStoreContract } from './LearningStore'

export const LEARNING_STORAGE_KEY = 'gushi.learning.record'
export const LEARNING_BACKUP_KEY = 'gushi.learning.record.bak'
export const LEARNING_VERSION = 1
const RECENT_LIMIT = 20

function emptyRecord(): LearningRecord {
  return { version: LEARNING_VERSION, favorites: [], learned: [], recent: [], poemStatus: {} }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

/** 校验并规范化一条记录，返回 null 表示结构损坏不可修复 */
function normalizeRecord(raw: unknown): LearningRecord | null {
  if (!isObject(raw)) return null
  if (typeof raw.version !== 'number' || !Number.isInteger(raw.version) || raw.version < 0) return null
  if (!Array.isArray(raw.favorites) || !Array.isArray(raw.learned) || !Array.isArray(raw.recent) || !isObject(raw.poemStatus)) {
    return null
  }
  const strList = (arr: unknown[]): string[] =>
    Array.from(new Set(arr.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]+$/.test(x))))
  const favorites = strList(raw.favorites)
  const learned = strList(raw.learned)
  const statuses: Record<string, PoemLearnStatus> = {}
  for (const [k, v] of Object.entries(raw.poemStatus)) {
    if (/^[a-z0-9-]+$/.test(k) && (v === 'unstarted' || v === 'learning' || v === 'learned')) {
      statuses[k] = v
    }
  }
  // learned 与 poemStatus 保持自洽
  for (const id of learned) statuses[id] = 'learned'
  const recent = raw.recent
    .filter(isObject)
    .filter((r) => typeof r.poemId === 'string' && /^[a-z0-9-]+$/.test(r.poemId) && typeof r.visitedAt === 'number' && Number.isFinite(r.visitedAt))
    .map((r) => ({ poemId: r.poemId as string, visitedAt: r.visitedAt as number }))
    .sort((a, b) => b.visitedAt - a.visitedAt)
    .filter((r, i, arr) => arr.findIndex((x) => x.poemId === r.poemId) === i)
    .slice(0, RECENT_LIMIT)
  return {
    version: raw.version,
    favorites,
    learned,
    recent,
    poemStatus: statuses,
  }
}

/** 从旧版本迁移到当前版本（保留有效数据，仅补齐字段） */
function migrateRecord(raw: unknown): LearningRecord | null {
  const normalized = normalizeRecord(raw)
  if (!normalized) return null
  return { ...normalized, version: LEARNING_VERSION }
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export const useLearningStore = defineStore('learning', (): LearningStoreContract => {
  const record = reactive<LearningRecord>(emptyRecord())
  const initResult = reactive<StorageResult>({ ok: true, degraded: false, recoveredFromCorruption: false, migratedFromVersion: null })

  function replaceRecord(next: LearningRecord): void {
    Object.assign(record, next)
  }

  function setInitResult(next: StorageResult): void {
    Object.assign(initResult, next)
  }

  function persist(): void {
    const json = JSON.stringify(record)
    const prev = safeGet(LEARNING_STORAGE_KEY)
    if (prev) safeSet(LEARNING_BACKUP_KEY, prev)
    const ok = safeSet(LEARNING_STORAGE_KEY, json)
    if (!ok) {
      setInitResult({ ...initResult, ok: false, degraded: true, error: '写入 LocalStorage 失败' })
    }
  }

  function init(): StorageResult {
    const primary = safeGet(LEARNING_STORAGE_KEY)
    if (primary === null) {
      // 首次使用或读取不可用：尝试写入探测可用性
      const probe = safeSet(LEARNING_STORAGE_KEY, JSON.stringify(record))
      setInitResult(probe
        ? { ok: true, degraded: false, recoveredFromCorruption: false, migratedFromVersion: null }
        : { ok: false, degraded: true, recoveredFromCorruption: false, migratedFromVersion: null, error: 'LocalStorage 不可用' })
      return initResult
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(primary)
    } catch {
      parsed = null
    }

    let recoveredFromCorruption = false
    let source = parsed
    if (!normalizeRecord(parsed)) {
      // 主记录损坏，尝试备份
      const bak = safeGet(LEARNING_BACKUP_KEY)
      let bakParsed: unknown = null
      if (bak) {
        try {
          bakParsed = JSON.parse(bak)
        } catch {
          bakParsed = null
        }
      }
      if (normalizeRecord(bakParsed)) {
        source = bakParsed
        recoveredFromCorruption = true
      } else {
        replaceRecord(emptyRecord())
        persist()
        setInitResult({ ok: false, degraded: false, recoveredFromCorruption: true, migratedFromVersion: null, error: '学习记录损坏，已重置' })
        return initResult
      }
    }

    const migratedFromVersion = isObject(source) && typeof source.version === 'number' && source.version < LEARNING_VERSION
      ? source.version
      : null
    const normalized = migrateRecord(source)
    if (!normalized) {
      replaceRecord(emptyRecord())
      persist()
      setInitResult({ ok: false, degraded: false, recoveredFromCorruption: true, migratedFromVersion: null, error: '学习记录损坏，已重置' })
      return initResult
    }
    // 未来版本数据：只读保护，不覆盖
    if (normalized.version > LEARNING_VERSION) {
      replaceRecord(normalized)
      setInitResult({ ok: false, degraded: true, recoveredFromCorruption: false, migratedFromVersion: null, error: '学习记录来自更新版本，已只读保护' })
      return initResult
    }
    replaceRecord(normalized)
    if (recoveredFromCorruption || migratedFromVersion !== null) persist()
    setInitResult({ ok: true, degraded: false, recoveredFromCorruption, migratedFromVersion })
    return initResult
  }

  function toggleFavorite(poemId: string): void {
    const idx = record.favorites.indexOf(poemId)
    if (idx >= 0) record.favorites.splice(idx, 1)
    else record.favorites.push(poemId)
    persist()
  }

  function isFavorite(poemId: string): boolean {
    return record.favorites.includes(poemId)
  }

  function markVisited(poemId: string): void {
    const cur = record.poemStatus[poemId] ?? 'unstarted'
    if (cur === 'unstarted') record.poemStatus[poemId] = 'learning'
    const now = Date.now()
    const existing = record.recent.find((r) => r.poemId === poemId)
    if (existing) existing.visitedAt = now
    else record.recent.unshift({ poemId, visitedAt: now })
    record.recent.sort((a, b) => b.visitedAt - a.visitedAt)
    record.recent.splice(RECENT_LIMIT)
    persist()
  }

  function markLearned(poemId: string): void {
    record.poemStatus[poemId] = 'learned'
    if (!record.learned.includes(poemId)) record.learned.push(poemId)
    persist()
  }

  function getStatus(poemId: string): PoemLearnStatus {
    return record.poemStatus[poemId] ?? 'unstarted'
  }

  function getRecentPoemIds(limit = RECENT_LIMIT): string[] {
    return record.recent.slice(0, limit).map((r) => r.poemId)
  }

  return {
    record,
    initResult,
    init,
    toggleFavorite,
    isFavorite,
    markVisited,
    markLearned,
    getStatus,
    getRecentPoemIds,
  }
})
