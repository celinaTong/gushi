/**
 * 媒体核心校验逻辑（T023 / AUDIO_SPEC 4.0、DATA_SPEC 3.0）
 * 纯 JS，不依赖 ffmpeg：直接解析 WebP / MP3 文件头并校验实测分句时序。
 * 供 CLI（scripts/validate-media.mjs）与自动化测试（tests/media.test.ts）共用。
 */

const WEBP_BITRATE_MPEG1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]

/** 解析 WebP 文件头，返回尺寸与是否合法 */
export function parseWebpHeader(bytes) {
  if (!bytes || bytes.length < 30) return { ok: false, error: '文件过短，不足 WebP 头' }
  const riff = String.fromCharCode(...bytes.slice(0, 4))
  const webp = String.fromCharCode(...bytes.slice(8, 12))
  if (riff !== 'RIFF' || webp !== 'WEBP') return { ok: false, error: '不是有效的 RIFF/WEBP 文件' }
  const chunk = String.fromCharCode(...bytes.slice(12, 16))
  let width = 0
  let height = 0
  if (chunk === 'VP8X') {
    width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16))
    height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16))
  } else if (chunk === 'VP8 ') {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) {
      return { ok: false, error: 'VP8 同步码错误' }
    }
    width = (bytes[26] | (bytes[27] << 8)) & 0x3fff
    height = (bytes[28] | (bytes[29] << 8)) & 0x3fff
  } else if (chunk === 'VP8L') {
    const b = (bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24)) >>> 0
    width = (b & 0x3fff) + 1
    height = ((b >>> 14) & 0x3fff) + 1
  } else {
    return { ok: false, error: `未知 WebP 块: ${chunk}` }
  }
  return { ok: true, width, height, chunk: chunk.trim() }
}

/** 解析首个 MPEG 音频帧头，返回采样率、比特率、声道等 */
export function parseMp3Header(bytes) {
  if (!bytes || bytes.length < 4) return { ok: false, error: '文件过短' }
  // 跳过可能的 ID3v2 标签
  let start = 0
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    const size = ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14) | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f)
    start = 10 + size
  }
  for (let i = start; i <= bytes.length - 4; i++) {
    if (bytes[i] !== 0xff || (bytes[i + 1] & 0xe0) !== 0xe0) continue
    const h = [bytes[i], bytes[i + 1], bytes[i + 2], bytes[i + 3]]
    const versionBits = (h[1] >> 3) & 0x03
    const layerBits = (h[1] >> 1) & 0x03
    const bitrateIndex = (h[2] >> 4) & 0x0f
    const sampleRateIndex = (h[2] >> 2) & 0x03
    const channelMode = (h[3] >> 6) & 0x03
    const version = { 0: 'MPEG2.5', 2: 'MPEG2', 3: 'MPEG1' }[versionBits]
    const layer = { 1: 'Layer3', 2: 'Layer2', 3: 'Layer1' }[layerBits]
    if (!version || !layer) continue
    const sampleRates = version === 'MPEG1' ? [44100, 48000, 32000]
      : version === 'MPEG2' ? [22050, 24000, 16000] : [11025, 12000, 8000]
    const sampleRate = sampleRates[sampleRateIndex]
    if (!sampleRate) continue
    const bitrateKbps = version === 'MPEG1' && layer === 'Layer3'
      ? WEBP_BITRATE_MPEG1_L3[bitrateIndex]
      : null
    return {
      ok: true,
      version,
      layer,
      sampleRate,
      bitrateKbps,
      channels: channelMode === 3 ? 1 : 2,
      channelMode: ['stereo', 'joint-stereo', 'dual', 'mono'][channelMode],
    }
  }
  return { ok: false, error: '未找到 MPEG 帧同步' }
}

/** 按 AUDIO_SPEC 4.0 校验 MP3 合规性：44.1kHz / 128kbps / 单声道 / Layer3 */
export function checkMp3Compliance(header) {
  if (!header.ok) return { ok: false, issues: [header.error] }
  const issues = []
  if (header.sampleRate !== 44100) issues.push(`采样率 ${header.sampleRate}Hz，应为 44100Hz`)
  if (header.bitrateKbps !== 128) issues.push(`比特率 ${header.bitrateKbps ?? '未知'}kbps，应为 128kbps`)
  if (header.channels !== 1) issues.push(`声道 ${header.channels}，应为单声道`)
  if (header.layer !== 'Layer3') issues.push(`层 ${header.layer}，应为 Layer3`)
  return { ok: issues.length === 0, issues }
}

/** 校验实测分句时序表：数量、顺序、边界、不重叠（禁止平均句长估算的占位） */
export function validateTiming(poems, timingTable) {
  const issues = []
  for (const poem of poems) {
    const t = timingTable[poem.id]
    if (!t || !Array.isArray(t.lines)) {
      issues.push({ poemId: poem.id, message: '缺少实测分句时序' })
      continue
    }
    if (t.lines.length !== poem.lines.length) {
      issues.push({ poemId: poem.id, message: `时序句数 ${t.lines.length} 与诗句数 ${poem.lines.length} 不一致` })
      continue
    }
    const duration = typeof t.durationSec === 'number' ? t.durationSec : poem.duration
    for (let i = 0; i < t.lines.length; i++) {
      const seg = t.lines[i]
      const expectedId = poem.lines[i].lineId
      if (seg.lineId !== expectedId) {
        issues.push({ poemId: poem.id, message: `第 ${i + 1} 段 lineId ${seg.lineId} 应为 ${expectedId}` })
      }
      if (!(seg.startSec >= 0 && seg.endSec > seg.startSec && seg.endSec <= duration + 0.5)) {
        issues.push({ poemId: poem.id, message: `${seg.lineId} 时间区间非法 [${seg.startSec}, ${seg.endSec}]` })
      }
      if (i > 0 && seg.startSec < t.lines[i - 1].endSec) {
        issues.push({ poemId: poem.id, message: `${seg.lineId} 与前一句时序重叠` })
      }
    }
  }
  return issues
}

/** 生成 12 首诗应包含的全部媒体文件路径清单 */
export function buildMediaInventory(poems) {
  const items = []
  for (const poem of poems) {
    items.push({ poemId: poem.id, kind: 'cover', path: poem.cover, lineId: null })
    items.push({ poemId: poem.id, kind: 'fullAudio', path: poem.fullAudio, lineId: null })
    for (const line of poem.lines) {
      items.push({ poemId: poem.id, kind: 'illustration', path: line.illustration, lineId: line.lineId })
      items.push({ poemId: poem.id, kind: 'lineAudio', path: line.audio, lineId: line.lineId })
    }
  }
  return items
}
