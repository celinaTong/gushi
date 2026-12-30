/**
 * 阶段五核心功能与部署配置集成测试（T034）
 * 覆盖：数据/资源/时序闭环、PWA manifest 与 SW 策略、Nginx 路由回退与缓存策略。
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(process.cwd())
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8')
const poems = JSON.parse(read('src/data/poems.json')).poems
const timing = JSON.parse(read('src/data/audio-timing.json'))

describe('T034 核心业务闭环', () => {
  it('12 首 48 句路径与资源一一对应且符合 DATA_SPEC', () => {
    expect(poems).toHaveLength(12)
    let lines = 0
    for (const p of poems) {
      expect(p.cover).toBe(`/images/${p.id}/cover.webp`)
      expect(p.fullAudio).toBe(`/audio/${p.id}/full.mp3`)
      expect(fs.existsSync(path.join(root, 'public', p.cover))).toBe(true)
      expect(fs.existsSync(path.join(root, 'public', p.fullAudio))).toBe(true)
      for (const l of p.lines) {
        lines++
        expect(l.illustration).toBe(`/images/${p.id}/${l.lineId}.webp`)
        expect(l.audio).toBe(`/audio/${p.id}/${l.lineId}.mp3`)
        expect(fs.existsSync(path.join(root, 'public', l.illustration))).toBe(true)
        expect(fs.existsSync(path.join(root, 'public', l.audio))).toBe(true)
      }
    }
    expect(lines).toBe(48)
  })

  it('整首实测时序与逐句数据、时长完全对齐', () => {
    for (const p of poems) {
      const t = timing[p.id]
      expect(t).toBeDefined()
      expect(t.poemId).toBe(p.id)
      expect(t.lines).toHaveLength(p.lines.length)
      expect(Math.abs(t.durationSec - p.duration)).toBeLessThanOrEqual(1)
      for (let i = 0; i < t.lines.length; i++) {
        expect(t.lines[i].lineId).toBe(p.lines[i].lineId)
        expect(t.lines[i].startSec).toBeLessThan(t.lines[i].endSec)
        expect(t.lines[i].endSec).toBeLessThanOrEqual(t.durationSec + 0.5)
        if (i > 0) expect(t.lines[i].startSec).toBeGreaterThanOrEqual(t.lines[i - 1].endSec)
      }
    }
  })
})

describe('T030 / T031 PWA 基础与离线策略', () => {
  it('manifest 字段齐全且包含标准图标', () => {
    const m = JSON.parse(read('public/manifest.json'))
    expect(m.name).toBe('诗词小乐园')
    expect(m.start_url).toBe('/')
    expect(m.display).toBe('standalone')
    expect(m.theme_color).toBe('#F7E9D0')
    const sizes = m.icons.map((i: { sizes: string }) => i.sizes)
    expect(sizes).toContain('192x192')
    expect(sizes).toContain('512x512')
    for (const icon of m.icons) {
      expect(fs.existsSync(path.join(root, 'public', icon.src))).toBe(true)
    }
  })

  it('index.html 声明 manifest 与图标', () => {
    const html = read('index.html')
    expect(html).toContain('rel="manifest"')
    expect(html).toContain('apple-touch-icon')
    expect(html).toContain('theme-color')
  })

  it('Service Worker 具备版本化缓存、应用壳预缓存与 SPA 离线回退', () => {
    const sw = read('public/sw.js')
    expect(sw).toContain('CACHE_VERSION')
    expect(sw).toContain('cache.addAll(APP_SHELL)')
    expect(sw).toContain("caches.match('/index.html')")
    expect(sw).toContain('skipWaiting')
    expect(sw).toContain('clients.claim')
  })

  it('生产入口注册 Service Worker 且仅在生产启用', () => {
    const main = read('src/main.ts')
    expect(main).toContain('import.meta.env.PROD')
    expect(main).toContain("navigator.serviceWorker.register('/sw.js')")
  })
})

describe('T032 / T033 部署配置', () => {
  it('Dockerfile 为多阶段构建并托管 dist', () => {
    const df = read('Dockerfile')
    expect(df).toContain('AS build')
    expect(df).toContain('AS runtime')
    expect(df).toContain('npm run build')
    expect(df).toContain('nginx:alpine')
    expect(df).toContain('/usr/share/nginx/html')
  })

  it('Nginx 配置含 SPA 路由回退与 SW/HTML 不缓存策略', () => {
    const conf = read('nginx.conf')
    expect(conf).toContain('try_files $uri $uri/ /index.html;')
    expect(conf).toContain('location = /sw.js')
    expect(conf).toContain('no-cache, no-store, must-revalidate')
    expect(conf).toContain('immutable')
  })

  it('HTTPS 模板含 301 跳转与 TLS 配置', () => {
    const conf = read('nginx.https.conf')
    expect(conf).toContain('listen 443 ssl http2')
    expect(conf).toContain('return 301 https://')
    expect(conf).toContain('Strict-Transport-Security')
    expect(conf).toContain('ssl_certificate')
  })

  it('部署文档覆盖构建、缓存更新与上线前门禁', () => {
    const doc = read('docs/DEPLOYMENT.md')
    expect(doc).toContain('docker compose up -d --build')
    expect(doc).toContain('CACHE_VERSION')
    expect(doc).toContain('D0-DEC-009')
  })
})
