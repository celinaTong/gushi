import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useLearningStore, LEARNING_STORAGE_KEY, LEARNING_BACKUP_KEY } from '../src/stores/learning'

// jsdom + Node 26 未提供 localStorage，注入内存版 Storage 桩
function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v) },
    removeItem: (k: string) => { map.delete(k) },
    clear: () => { map.clear() },
  }
}
Object.defineProperty(window, 'localStorage', {
  value: createMemoryStorage(),
  configurable: true,
  writable: true,
})

beforeEach(() => {
  window.localStorage.clear()
  setActivePinia(createPinia())
})

describe('LearningStore 持久化与状态规则（LEARNING_SPEC）', () => {
  it('收藏切换与刷新恢复', () => {
    const s = useLearningStore()
    s.init()
    s.toggleFavorite('chunxiao')
    expect(s.isFavorite('chunxiao')).toBe(true)
    setActivePinia(createPinia())
    const s2 = useLearningStore()
    s2.init()
    expect(s2.isFavorite('chunxiao')).toBe(true)
  })

  it('进入详情记录最近并置为学习中，播放不自动判定已学习', () => {
    const s = useLearningStore()
    s.init()
    s.markVisited('chunxiao')
    expect(s.getStatus('chunxiao')).toBe('learning')
    expect(s.getRecentPoemIds()).toContain('chunxiao')
    expect(s.getStatus('chunxiao')).not.toBe('learned')
    s.markLearned('chunxiao')
    expect(s.getStatus('chunxiao')).toBe('learned')
    expect(s.record.learned).toContain('chunxiao')
    // 已学习后再进入不被降级
    s.markVisited('chunxiao')
    expect(s.getStatus('chunxiao')).toBe('learned')
  })

  it('LocalStorage 损坏时从备份恢复', () => {
    const s = useLearningStore()
    s.init()
    s.toggleFavorite('yongliu')
    // 先产生有效备份，再破坏主记录
    window.localStorage.setItem(LEARNING_BACKUP_KEY, window.localStorage.getItem(LEARNING_STORAGE_KEY)!)
    window.localStorage.setItem(LEARNING_STORAGE_KEY, '{broken-json')
    setActivePinia(createPinia())
    const s2 = useLearningStore()
    const result = s2.init()
    expect(result.recoveredFromCorruption).toBe(true)
    expect(s2.isFavorite('yongliu')).toBe(true)
  })

  it('主记录与备份均损坏时安全重置不崩溃', () => {
    window.localStorage.setItem(LEARNING_STORAGE_KEY, 'not-json')
    const s = useLearningStore()
    const result = s.init()
    expect(result.recoveredFromCorruption).toBe(true)
    expect(s.record.favorites).toEqual([])
  })

  it('LocalStorage 不可用时降级为内存态仍可操作', () => {
    const orig = window.localStorage.setItem.bind(window.localStorage)
    const spy = () => { throw new Error('quota exceeded') }
    window.localStorage.setItem = spy
    try {
      const s = useLearningStore()
      const result = s.init()
      expect(result.degraded).toBe(true)
      s.toggleFavorite('jiangxue')
      expect(s.isFavorite('jiangxue')).toBe(true)
    } finally {
      window.localStorage.setItem = orig
    }
  })

  it('旧版本记录迁移并保留有效字段', () => {
    window.localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify({
      version: 0, favorites: ['cunju'], learned: [], recent: [], poemStatus: {},
    }))
    const s = useLearningStore()
    const result = s.init()
    expect(result.migratedFromVersion).toBe(0)
    expect(s.record.version).toBe(1)
    expect(s.isFavorite('cunju')).toBe(true)
  })
})
