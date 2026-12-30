/**
 * 媒体资源校验 CLI（T023）
 * 用法：npm run validate:media
 * 读取 public/ 下实际文件，逐项校验缺件、WebP / MP3 合规与实测分句时序；
 * 缺件与不合规输出到控制台，存在问题时以退出码 1 结束（可作为阶段四集成门禁）。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseWebpHeader, parseMp3Header, checkMp3Compliance, validateTiming, buildMediaInventory } from './media-core.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const poems = JSON.parse(fs.readFileSync(path.join(root, 'src/data/poems.json'), 'utf8')).poems
const timingTable = JSON.parse(fs.readFileSync(path.join(root, 'src/data/audio-timing.json'), 'utf8'))
const publicDir = path.join(root, 'public')

const inventory = buildMediaInventory(poems)
const missing = []
const formatIssues = []
let checked = 0

for (const item of inventory) {
  const file = path.join(publicDir, item.path.replace(/^\//, ''))
  if (!fs.existsSync(file)) {
    missing.push(item)
    continue
  }
  checked++
  const bytes = fs.readFileSync(file)
  if (item.kind === 'cover' || item.kind === 'illustration') {
    const r = parseWebpHeader(bytes)
    if (!r.ok) formatIssues.push({ ...item, issues: [r.error] })
  } else {
    const h = parseMp3Header(bytes)
    const c = checkMp3Compliance(h)
    if (!c.ok) formatIssues.push({ ...item, issues: c.issues })
  }
}

const timingIssues = validateTiming(poems, timingTable)

console.log('=== 媒体资源校验（T023）===')
console.log(`应校验文件：${inventory.length}；已存在：${checked}；缺件：${missing.length}；格式问题：${formatIssues.length}；时序问题：${timingIssues.length}`)
if (missing.length) {
  console.log('\n[缺件] 前 10 项（完整清单见 docs/reports/T023/media-check.log）：')
  missing.slice(0, 10).forEach((m) => console.log(`  - ${m.kind} ${m.path}`))
  if (missing.length > 10) console.log(`  ... 另有 ${missing.length - 10} 项`)
}
if (formatIssues.length) {
  console.log('\n[格式问题]')
  formatIssues.slice(0, 10).forEach((f) => console.log(`  - ${f.path}: ${f.issues.join('; ')}`))
}
if (timingIssues.length) {
  console.log('\n[时序问题]')
  timingIssues.slice(0, 10).forEach((t) => console.log(`  - ${t.poemId}: ${t.message}`))
}

// 输出完整机器可读日志
const logDir = path.join(root, 'docs/reports/T023')
fs.mkdirSync(logDir, { recursive: true })
fs.writeFileSync(path.join(logDir, 'media-check.log'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  total: inventory.length,
  checked,
  missingCount: missing.length,
  formatIssueCount: formatIssues.length,
  timingIssueCount: timingIssues.length,
  missing,
  formatIssues,
  timingIssues,
}, null, 2))

const passed = missing.length === 0 && formatIssues.length === 0 && timingIssues.length === 0
console.log(`\n结论：${passed ? '通过' : '未通过（阶段三正式资源未就绪或存在不合规项）'}`)
process.exit(passed ? 0 : 1)
