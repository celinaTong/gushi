import { describe, expect, it } from 'vitest'
// @ts-expect-error scripts 为纯 JS ESM，无类型声明
import { parseWebpHeader, parseMp3Header, checkMp3Compliance, validateTiming, buildMediaInventory } from '../scripts/media-core.mjs'
import raw from '../src/data/poems.json'
import type { Poem } from '../src/types/poem'

const poems = (raw as { poems: Poem[] }).poems

/** 构造一个最简 VP8L WebP 头（含合法尺寸） */
function makeWebp(width: number, height: number): Uint8Array {
  const b = new Uint8Array(30)
  b.set([0x52, 0x49, 0x46, 0x46], 0) // RIFF
  b.set([0x57, 0x45, 0x42, 0x50], 8) // WEBP
  b.set([0x56, 0x50, 0x38, 0x4c], 12) // VP8L
  const bits = ((height - 1) << 14) | (width - 1)
  b[21] = bits & 0xff
  b[22] = (bits >>> 8) & 0xff
  b[23] = (bits >>> 16) & 0xff
  b[24] = (bits >>> 24) & 0xff
  return b
}

/** 构造 MPEG1 Layer3 帧头：sampleRate / bitrateIndex / mono */
function makeMp3(sampleRateIndex = 0, bitrateIndex = 9, channelMode = 3): Uint8Array {
  // 0xFF FB 90 C4：MPEG1 Layer3, 128kbps, 44.1kHz, mono
  const b2 = (bitrateIndex << 4) | (sampleRateIndex << 2)
  const b3 = (channelMode << 6) | 0x04
  return new Uint8Array([0xff, 0xfb, b2, b3, 0, 0, 0, 0])
}

describe('媒体格式校验（T023 / AUDIO_SPEC 4.0）', () => {
  it('识别 WebP 尺寸并拒绝非 WebP 文件', () => {
    const r = parseWebpHeader(makeWebp(800, 600))
    expect(r.ok).toBe(true)
    expect(r.width).toBe(800)
    expect(r.height).toBe(600)
    expect(parseWebpHeader(new Uint8Array(40)).ok).toBe(false)
  })

  it('识别合规 MP3 帧头（44.1kHz/128kbps/单声道/Layer3）', () => {
    const h = parseMp3Header(makeMp3())
    expect(h.ok).toBe(true)
    expect(h.sampleRate).toBe(44100)
    expect(h.bitrateKbps).toBe(128)
    expect(h.channels).toBe(1)
    expect(checkMp3Compliance(h).ok).toBe(true)
  })

  it('检出非单声道 / 非 44.1kHz / 非 128kbps 的不合规 MP3', () => {
    const stereo = checkMp3Compliance(parseMp3Header(makeMp3(0, 9, 0)))
    expect(stereo.ok).toBe(false)
    expect(stereo.issues.some((s: string) => s.includes('单声道'))).toBe(true)
    const wrongRate = checkMp3Compliance(parseMp3Header(makeMp3(1, 9, 3)))
    expect(wrongRate.ok).toBe(false)
    const wrongBitrate = checkMp3Compliance(parseMp3Header(makeMp3(0, 5, 3)))
    expect(wrongBitrate.ok).toBe(false)
  })

  it('媒体清单按 DATA_SPEC 路径覆盖 12 封面 + 48 插画 + 12 整首音频 + 48 单句音频', () => {
    const inv = buildMediaInventory(poems)
    expect(inv.length).toBe(120)
    expect(inv.filter((i: { kind: string }) => i.kind === 'cover').length).toBe(12)
    expect(inv.filter((i: { kind: string }) => i.kind === 'illustration').length).toBe(48)
    expect(inv.filter((i: { kind: string }) => i.kind === 'fullAudio').length).toBe(12)
    expect(inv.filter((i: { kind: string }) => i.kind === 'lineAudio').length).toBe(48)
  })

  it('实测分句时序校验：合规通过、重叠/缺句/越界被检出', () => {
    const p = [poems[0]]
    const good = { chunxiao: {
      poemId: 'chunxiao', durationSec: 20,
      lines: [
        { lineId: 'chunxiao-l1', startSec: 0, endSec: 4 },
        { lineId: 'chunxiao-l2', startSec: 5, endSec: 9 },
        { lineId: 'chunxiao-l3', startSec: 10, endSec: 14 },
        { lineId: 'chunxiao-l4', startSec: 15, endSec: 19 },
      ],
    } }
    expect(validateTiming(p, good)).toEqual([])
    const overlap = structuredClone(good)
    overlap.chunxiao.lines[1].startSec = 3.5
    expect(validateTiming(p, overlap).length).toBeGreaterThan(0)
    expect(validateTiming(p, {}).length).toBe(1)
    const outOfRange = structuredClone(good)
    outOfRange.chunxiao.lines[3].endSec = 25
    expect(validateTiming(p, outOfRange).length).toBeGreaterThan(0)
  })
})
