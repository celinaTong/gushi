# 部署说明（DEPLOYMENT）

> 对应任务：T032（Docker / Nginx）、T033（HTTPS 部署文档）｜接口与验收：PRD 9.2、9.3、12.3；AC-015
> 本文件说明静态构建、容器部署与 HTTPS 配置。**当前为「不上线、人工介入推迟到上线前」状态（D0-DEC-009）**：以下配置已就绪但尚未执行正式发布，正式上线前还须完成人工听审/插画校对与音频授权确认。

## 1. 构建产物

```bash
npm ci
npm run build            # vue-tsc --noEmit && vite build，产物在 dist/
npm run validate:media   # 120 项媒体与实测时序校验，须通过
```

`dist/` 包含：`index.html`、`manifest.json`、`sw.js`、`assets/`（带内容哈希的 JS/CSS）、`images/`、`audio/`、`icons/`。SPA 使用 `createWebHistory`，部署时必须配置路由回退。

## 2. Docker 部署（T032）

已提供：`Dockerfile`（多阶段：node:20-alpine 构建 + nginx:1.27-alpine 托管）、`nginx.conf`、`docker-compose.yml`、`.dockerignore`。

```bash
# 方式一：Compose（默认映射宿主机 6100:80）
docker compose up -d --build

# 方式二：直接构建运行
docker build -t gushi-kids:latest .
docker run -d --name gushi-kids -p 6100:80 --restart unless-stopped gushi-kids:latest
```

访问 `http://<服务器 IP>:6100/`，应返回首页；`/poem/chunxiao`、`/mine` 刷新直达（由 `nginx.conf` 的 `try_files $uri $uri/ /index.html;` 保证）。

## 3. HTTPS 配置（T033）

`nginx.https.conf` 为 HTTPS 模板，将 `example.com` 替换为实际域名，并准备证书：

1. 使用 Certbot 申请 Let's Encrypt 证书：
   ```bash
   certbot certonly --webroot -w /var/www/certbot -d example.com
   ```
   将 `fullchain.pem`、`privkey.pem` 放到 `./certs/`。
2. 在 `docker-compose.yml` 中取消注释 `443:443` 端口、`./certs` 与 `./nginx.https.conf` 挂载，重启容器：
   ```bash
   docker compose up -d --build
   ```
3. 验证：`https://example.com/` 正常，HTTP 自动 301 跳转 HTTPS，响应头含 `Strict-Transport-Security`。

服务 Worker 与 PWA 安装要求 HTTPS（localhost 除外）；上线必须使用 HTTPS。

## 4. 缓存版本与更新策略

|路径|缓存策略|原因|
|---|---|---|
|`/sw.js`、`/index.html`、`/manifest.json`|`no-cache, no-store, must-revalidate`|保证版本更新及时生效|
|`/assets/*`（带哈希）|`public, max-age=31536000, immutable`|内容哈希变更即新 URL|
|`/images/*`、`/audio/*`、`/icons/*`|`public, max-age=86400`|媒体路径稳定，按天缓存|
|Service Worker 缓存名|CACHE_VERSION = `gushi-v1`|升级时递增版本号触发旧缓存清理；页面发 `SKIP_WAITING` 可立即激活新版本|

音频与插画按需加载，不一次性预取全部；离线基础访问由 Service Worker 预缓存应用壳 + 运行时按需缓存实现（见 `docs/reports/T030/`）。

## 5. 故障恢复与回滚

- **回滚**：部署前保留上一版本镜像标签（如 `gushi-kids:v1`），异常时 `docker run -d ... gushi-kids:v1` 或 `docker compose` 切回旧镜像并重启。
- **缓存旧资源**：若用户端命中旧 Service Worker，递增 `public/sw.js` 的 `CACHE_VERSION` 并重新构建发布，activate 阶段会清理旧缓存。
- **静态路由 404**：确认 `nginx.conf` 的 `try_files ... /index.html` 生效。
- **媒体缺失**：运行 `npm run validate:media` 定位缺件，图片/音频失败在页面有占位图与重试提示（AC-016）。

## 6. 上线前门禁（D0-DEC-009）

正式发布（T040）前须补齐并复核：
1. 音频逐文件真人听审、真实审阅人签名；音频再分发/商用授权证明（当前来源仅供学习非商用）。
2. 插画真人逐张校对画面与诗句对应。
3. 六阶段门禁与 PRD 逐项验收（T037），需求方确认最终验收。

本文件与 `Dockerfile`、`nginx.conf`、`nginx.https.conf`、`docker-compose.yml` 已创建；正式部署须在目标环境、访问权限与上线授权齐备后执行，不把本地构建当作线上部署。
