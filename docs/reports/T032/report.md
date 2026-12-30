# T032—T033 / Docker、Nginx 与 HTTPS 部署文档 — 工作报告

- 执行人：总负责人（顺序执行模式，代行 C 角色）｜审核人：总负责人
- 报告时间：2026-12-30 15:50 +08:00｜当前状态：REVIEW
- 对应 PRD：第 9.2、9.3、12.3 节；决策 D0-DEC-009

## 完成内容 / 交付物

|文件|用途|
|---|---|
|`Dockerfile`|多阶段构建：`node:22-alpine` 执行 `npm ci && npm run build`，`nginx:alpine` 托管 `dist/`|
|`nginx.conf`|HTTP 托管：SPA 路由回退、gzip、安全头、sw.js/index.html/manifest no-cache、/assets 长期缓存、images/audio/icons 按天缓存|
|`nginx.https.conf`|HTTPS 模板：80→443 强制 301、TLS 1.2/1.3、HSTS、同缓存策略|
|`docker-compose.yml`|容器编排，含 HTTPS 证书与配置挂载注释说明|
|`.dockerignore`|排除 node_modules/dist/.git/docs/tests 等|
|`docs/DEPLOYMENT.md`|构建、Docker 部署、Certbot HTTPS、缓存更新、故障恢复与回滚、上线前门禁|

## 自测方式 / 环境 / 结果

- Docker 29.10.2；因 Docker Hub 鉴权代理受限，`node:20-alpine`/`nginx:1.27-alpine` 无法拉取，改用本机已有官方镜像 `node:22-alpine`、`nginx:alpine`（均为通用官方镜像，保持配置可移植）。
- `docker build --pull=false -t gushi-kids:test .`：**构建成功**，镜像内 `npm ci`、`npm run build`（vue-tsc + vite build）通过。
- `docker compose config --quiet`：通过。
- 运行容器 `gushi-qa`（`-p 4321:80`），逐路由 HTTP 验证：`/`、`/poem/chunxiao`、`/mine`、`/manifest.json`、`/sw.js`、`/images/chunxiao/cover.webp`、`/audio/chunxiao/full.mp3` 均 **200**；`sw.js` 响应头 `no-cache, no-store, must-revalidate`，封面图 `public, max-age=86400`，缓存策略正确。
- `docker run nginx:alpine -c "nginx -t"`：HTTP 配置与 HTTPS 模板（挂载自签证书）语法均 **ok / successful**。
- 测试后已移除 `gushi-qa` 容器与临时证书目录。
- `tests/integration.test.ts`：4 项部署配置断言通过。

## 未测试项 / 未解决问题

- 未执行正式线上发布（按 D0-DEC-009 先不上线）；HTTPS 真实证书签发与公网访问待上线时验证。
- 本环境无独立 nginx 二进制，Nginx 语法通过容器 `nginx -t` 验证。

## 下一步

上线前按 `docs/DEPLOYMENT.md` 申请证书并复核六阶段门禁；正式发布（T040）需需求方授权与目标环境权限齐备。
