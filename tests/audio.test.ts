import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

class FakeAudio extends EventTarget {
  src = ''
  currentTime = 0
  duration = 20
  paused = true
  playCalls = 0
  play = vi.fn(async () => {
    this.paused = false
    this.playCalls += 1
  })
  pause = vi.fn(() => { this.paused = true })
  load = vi.fn()
  removeAttribute = vi.fn()
  fire(type: string) { this.dispatchEvent(new Event(type)) }
}

let lastAudio: FakeAudio

beforeEach(() => {
  vi.stubGlobal('Audio', class extends FakeAudio {
    constructor() {
      super()
      lastAudio = this
    }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// 动态导入以应用 stub 后的 Audio
async function freshService() {
  const mod = await import('../src/services/audio')
  return mod.createAudioService()
}

const timing = {
  poemId: 'chunxiao',
  durationSec: 20,
  lines: [
    { lineId: 'chunxiao-l1', startSec: 0, endSec: 5 },
    { lineId: 'chunxiao-l2', startSec: 6, endSec: 11 },
  ],
}

describe('AudioService 唯一播放状态机（AUDIO_SPEC）', () => {
  it('整首播放、实测时序高亮、句间停顿保持上一句', async () => {
    const svc = await freshService()
    await svc.playFull('chunxiao', '/audio/chunxiao/full.mp3', timing)
    expect(svc.getSnapshot().state).toBe('playing')
    expect(svc.getSnapshot().mode).toBe('full')
    lastAudio.currentTime = 2
    lastAudio.fire('timeupdate')
    expect(svc.getSnapshot().activeLineId).toBe('chunxiao-l1')
    lastAudio.currentTime = 5.5 // 句间停顿
    lastAudio.fire('timeupdate')
    expect(svc.getSnapshot().activeLineId).toBe('chunxiao-l1')
    lastAudio.currentTime = 8
    lastAudio.fire('timeupdate')
    expect(svc.getSnapshot().activeLineId).toBe('chunxiao-l2')
    svc.dispose()
  })

  it('播放互斥：切单句停止旧播放，单句高亮为所播句', async () => {
    const svc = await freshService()
    await svc.playFull('chunxiao', '/audio/chunxiao/full.mp3', timing)
    const first = lastAudio
    await svc.playLine('yongliu', 'yongliu-l3', '/audio/yongliu/yongliu-l3.mp3')
    expect(first.pause).toHaveBeenCalled()
    expect(svc.getSnapshot().mode).toBe('line')
    expect(svc.getSnapshot().activeLineId).toBe('yongliu-l3')
    svc.dispose()
  })

  it('暂停继续与结束复位', async () => {
    const svc = await freshService()
    await svc.playFull('chunxiao', '/audio/chunxiao/full.mp3', timing)
    svc.pause()
    expect(svc.getSnapshot().state).toBe('paused')
    await svc.resume()
    expect(svc.getSnapshot().state).toBe('playing')
    lastAudio.fire('ended')
    expect(svc.getSnapshot().state).toBe('idle')
    expect(svc.getSnapshot().activeLineId).toBeNull()
    svc.dispose()
  })

  it('循环播放：结束时重头播放而非复位', async () => {
    const svc = await freshService()
    svc.setLoop(true)
    await svc.playFull('chunxiao', '/audio/chunxiao/full.mp3', timing)
    lastAudio.fire('ended')
    expect(svc.getSnapshot().state).toBe('playing')
    expect(lastAudio.currentTime).toBe(0)
    svc.dispose()
  })

  it('加载失败转 error 并可重试', async () => {
    const svc = await freshService()
    await svc.playFull('chunxiao', '/audio/chunxiao/full.mp3', timing)
    lastAudio.fire('error')
    expect(svc.getSnapshot().state).toBe('error')
    expect(svc.getSnapshot().error?.code).toBe('LOAD_FAILED')
    await svc.retry()
    expect(svc.getSnapshot().state).toBe('playing')
    svc.dispose()
  })
})
