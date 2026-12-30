import { describe, expect, it } from 'vitest'
import raw from '../src/data/poems.json'
import { validatePoemsFile, poems, getPoemById, getPoemsByCategory } from '../src/services/poems'
import type { PoemsFile } from '../src/types/poem'

describe('正式诗词数据校验（DATA_SPEC）', () => {
  it('12 首启用古诗通过全部校验规则', () => {
    expect(validatePoemsFile(raw)).toEqual([])
    expect(poems.length).toBe(12)
  })

  it('ID 与 PRD 5.1 清单一致且排序连续', () => {
    const expected = [
      'chunxiao', 'yongliu', 'cunju', 'xiaochi', 'chishang', 'xiaochujingcisi',
      'yonge', 'jingyesi', 'minnonger', 'shanxing', 'wanglushanpubu', 'jiangxue',
    ]
    expect(poems.map((p) => p.id)).toEqual(expected)
    expect(poems.map((p) => p.sort)).toEqual(expected.map((_, i) => i + 1))
  })

  it('逐句数量按实际内容统计，路径符合约定', () => {
    const file = raw as PoemsFile
    const totalLines = file.poems.reduce((n, p) => n + p.lines.length, 0)
    expect(totalLines).toBe(48)
    for (const p of poems) {
      expect(p.lines.length).toBeGreaterThan(0)
      for (const l of p.lines) {
        expect(l.illustration).toBe(`/images/${p.id}/${l.lineId}.webp`)
        expect(l.audio).toBe(`/audio/${p.id}/${l.lineId}.mp3`)
      }
    }
  })

  it('分类筛选与按 ID 查找正常', () => {
    expect(getPoemById('chunxiao')?.title).toBe('春晓')
    expect(getPoemsByCategory('春天').length).toBe(3)
    expect(getPoemsByCategory('全部').length).toBe(12)
  })

  it('重复 ID 或非法路径会被检出', () => {
    const broken = structuredClone(raw) as PoemsFile
    broken.poems[1].id = broken.poems[0].id
    broken.poems[0].cover = '/public/images/x/cover.webp'
    const issues = validatePoemsFile(broken)
    expect(issues.some((i) => i.field === 'id' && i.message.includes('重复'))).toBe(true)
    expect(issues.some((i) => i.field === 'cover')).toBe(true)
  })
})
