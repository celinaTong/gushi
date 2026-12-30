/**
 * 正式诗词数据加载与校验（T012 / DATA_SPEC 1.0）
 * 唯一数据来源：src/data/poems.json；页面与服务不得自建数据副本。
 */
import raw from '../data/poems.json'
import type { Poem, PoemCategory, PoemsFile } from '../types/poem'

const CATEGORIES: PoemCategory[] = ['春天', '夏天', '自然', '山水']
const ID_PATTERN = /^[a-z0-9-]+$/
const COVER_PATTERN = /^\/images\/[a-z0-9-]+\/cover\.webp$/
const LINE_IMG_PATTERN = /^\/images\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/
const FULL_AUDIO_PATTERN = /^\/audio\/[a-z0-9-]+\/full\.mp3$/
const LINE_AUDIO_PATTERN = /^\/audio\/[a-z0-9-]+\/[a-z0-9-]+\.mp3$/

export interface ValidationIssue {
  poemId: string
  field: string
  message: string
}

/** 按 DATA_SPEC 第 4 节校验数据结构；返回问题列表，空数组表示通过 */
export function validatePoemsFile(data: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (!data || typeof data !== 'object') {
    return [{ poemId: '-', field: 'root', message: '数据不是对象' }]
  }
  const file = data as Partial<PoemsFile>
  if (typeof file.version !== 'number' || file.version < 1) {
    issues.push({ poemId: '-', field: 'version', message: 'version 应为 >=1 的数字' })
  }
  if (!Array.isArray(file.poems)) {
    return [...issues, { poemId: '-', field: 'poems', message: 'poems 不是数组' }]
  }

  const poemIds = new Set<string>()
  const lineIds = new Set<string>()
  const expectedSort = [...file.poems]
    .filter((p) => p && p.status !== false)
    .sort((a, b) => a.sort - b.sort)
    .map((_, i) => i + 1)

  file.poems.forEach((p, idx) => {
    const pid = typeof p?.id === 'string' ? p.id : `#${idx}`
    const add = (field: string, message: string) => issues.push({ poemId: pid, field, message })

    if (typeof p.id !== 'string' || !ID_PATTERN.test(p.id)) add('id', 'ID 非法')
    else if (poemIds.has(p.id)) add('id', 'ID 重复')
    else poemIds.add(p.id)

    if (typeof p.title !== 'string' || !p.title.trim()) add('title', '标题为空')
    if (typeof p.author !== 'string' || !p.author.trim()) add('author', '作者为空')
    if (typeof p.dynasty !== 'string' || !p.dynasty.trim()) add('dynasty', '朝代为空')
    if (!CATEGORIES.includes(p.category)) add('category', '分类不在枚举内')
    if (typeof p.content !== 'string' || !p.content.trim()) add('content', '全文为空')
    if (typeof p.explanation !== 'string' || !p.explanation.trim()) add('explanation', '解释为空')
    if (typeof p.status !== 'boolean') add('status', 'status 非布尔')
    if (typeof p.sort !== 'number' || !Number.isInteger(p.sort) || p.sort < 1) add('sort', 'sort 非法')
    if (typeof p.duration !== 'number' || !(p.duration > 0)) add('duration', 'duration 应 > 0')
    if (typeof p.cover !== 'string' || !COVER_PATTERN.test(p.cover)) add('cover', '封面路径非法')
    if (typeof p.fullAudio !== 'string' || !FULL_AUDIO_PATTERN.test(p.fullAudio)) add('fullAudio', '整首音频路径非法')

    if (!Array.isArray(p.lines) || p.lines.length === 0) {
      add('lines', 'lines 为空')
      return
    }
    const expectedLineSort = p.lines.map((_, i) => i + 1)
    p.lines.forEach((line, li) => {
      const lfield = `lines[${li}]`
      if (typeof line.lineId !== 'string' || !ID_PATTERN.test(line.lineId)) add(lfield + '.lineId', 'lineId 非法')
      else if (lineIds.has(line.lineId)) add(lfield + '.lineId', 'lineId 重复')
      else lineIds.add(line.lineId)
      if (typeof line.text !== 'string' || !line.text.trim()) add(lfield + '.text', '诗句为空')
      if (typeof line.pinyin !== 'string' || !line.pinyin.trim()) add(lfield + '.pinyin', '拼音为空')
      if (typeof line.illustration !== 'string' || !LINE_IMG_PATTERN.test(line.illustration)) add(lfield + '.illustration', '插画路径非法')
      if (typeof line.audio !== 'string' || !LINE_AUDIO_PATTERN.test(line.audio)) add(lfield + '.audio', '单句音频路径非法')
      if (line.sort !== expectedLineSort[li]) add(lfield + '.sort', 'sort 应从 1 连续')
    })
    if (p.lines.map((l) => l.sort).some((s, i) => s !== expectedLineSort[i])) add('lines.sort', '逐句顺序不连续')
  })

  const enabled = file.poems.filter((p) => p && p.status !== false).map((p) => p.sort).sort((a, b) => a - b)
  if (enabled.length !== expectedSort.length || enabled.some((s, i) => s !== expectedSort[i])) {
    issues.push({ poemId: '-', field: 'sort', message: '启用古诗 sort 应从 1 连续' })
  }
  return issues
}

/** 加载并校验正式数据；校验失败抛错（不静默填充占位） */
export function loadPoems(): Poem[] {
  const issues = validatePoemsFile(raw)
  if (issues.length > 0) {
    const detail = issues.map((i) => `${i.poemId}.${i.field}: ${i.message}`).join('; ')
    throw new Error(`诗词数据校验失败: ${detail}`)
  }
  const file = raw as PoemsFile
  return file.poems.filter((p) => p.status)
}

export const poems: Poem[] = loadPoems()
export const categories: PoemCategory[] = CATEGORIES

export function getPoemById(id: string): Poem | undefined {
  return poems.find((p) => p.id === id)
}

export function getPoemsByCategory(category: PoemCategory | '全部'): Poem[] {
  return category === '全部' ? poems : poems.filter((p) => p.category === category)
}
