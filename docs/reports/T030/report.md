# T030—T031 / PWA 基础与离线缓存 — 工作报告

- 执行人：总负责人（顺序执行模式，代行 C 角色）｜审核人：总负责人
- 报告时间：2026-12-30 15:48 +08:00｜当前状态：REVIEW
- 对应 PRD：第 9.2 节、AC-015；风险 R-07

## 完成内容 / 交付物

|文件|用途|
|---|---|
|`public/manifest.json`|名称、短名、描述、lang=zh-CN、start_url=/、display=standalone、theme/background=#F7E9D0、192/512/512-maskable 图标|
|`public/icons/icon-192.png`、`icon-512.png`、`icon-maskable-512.png`、`apple-touch-icon.png`|统一绘本风格 PWA 图标（无文字），与插画配色一致|
|`public/sw.js`|版本化缓存 `gushi-v1`；安装预缓存应用壳；导航网络优先离线回退 `/index.html`；静态资源/媒体缓存优先按需缓存；activate 清理旧缓存；支持 `SKIP_WAITING`|
|`index.html`|声明 manifest、icon、apple-touch-icon、apple-mobile-web-app-capable、theme-color|
|`src/main.ts`|仅生产构建（`import.meta.env.PROD`）注册 `/sw.js`，不干扰开发态热更新|

## 自测方式 / 环境 / 结果

- `npm run build`：通过；`dist/` 含 manifest.json、sw.js、icons、index.html、assets、images、audio。
- Playwright/IDE 内置浏览器 + `npm run preview`（`127.0.0.1:4173`）：
  - `navigator.serviceWorker.getRegistration()`：`swRegistered=true`、`swActive=true`、`swController=true`。
  - 缓存 `gushi-v1` 含应用壳（`/`、`/index.html`、`/manifest.json`、4 个图标）及首屏按需缓存的封面图。
  - **离线验证**：`Network.emulateNetworkConditions(offline=true)` 下，`fetch('/images/chunxiao/cover.webp')` 返回 200（命中缓存）；导航 `/poem/jiangxue` 正常渲染「江雪」详情页（SPA 离线回退生效）。恢复网络后正常。
  - manifest 链接与 theme-color 读取正常；`display-mode: standalone` 为 false（浏览器普通标签页，符合预期）。
- `tests/integration.test.ts`：4 项 PWA/离线策略断言通过。

## 未测试项 / 未解决问题

- 真机添加到桌面（iOS Safari / Android Chrome / 微信）未实测，安装能力以浏览器实际支持为准（PRD 9.2）；需在目标真机复核 AC-015。
- 音频按需加载与离线播放：SW 策略为缓存优先、运行时按需缓存，未逐首离线播放实测。

## 下一步

上线前在真机复核 PWA 安装与离线播放；缓存版本升级时递增 `public/sw.js` 的 `CACHE_VERSION`。
