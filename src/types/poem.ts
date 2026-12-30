/**
 * 古诗数据契约（PRD 第 6.1 节）
 * 字段与 PRD 保持一致，不自行添加产品能力。
 * ID 由 T003 统一确认，稳定小写 ASCII，不随标题修改。
 */

export type PoemCategory = '春天' | '夏天' | '自然' | '山水'

export interface PoemLine {
  lineId: string
  text: string
  pinyin: string
  illustration: string
  audio: string
  sort: number
}

export interface Poem {
  id: string
  title: string
  author: string
  dynasty: string
  category: PoemCategory
  cover: string
  content: string
  explanation: string
  fullAudio: string
  duration: number
  sort: number
  status: boolean
  lines: PoemLine[]
}

export interface PoemsFile {
  version: number
  poems: Poem[]
}
