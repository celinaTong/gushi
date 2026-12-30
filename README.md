# 诗词小乐园

面向 3 岁儿童及家长的古诗启蒙 Web APP，手机优先，兼容平板与 PC。首期 12 首古诗，通过逐句插画、普通话朗读和简单操作，让孩子看、听、模仿，自然熟悉古诗。产品核心价值是「让孩子喜欢古诗，而不是完成古诗考试」。

- 产品定义：[PRD.md](PRD.md)
- 任务清单：[TASKS.md](TASKS.md)
- 团队协作规范：[agents.md](agents.md)
- 管理说明：[AGENT_MANAGER.md](AGENT_MANAGER.md)

## 技术栈

纯前端架构，第一版不设后端、数据库、账号、云同步、AI、广告或支付。

|领域|选型|
|---|---|
|框架|Vue 3、TypeScript|
|构建|Vite|
|路由 / 状态|Vue Router、Pinia|
|数据与存储|JSON、LocalStorage|
|媒体|MP3、WebP、HTML5 Audio|
|部署|Nginx、Docker、HTTPS（配置见下方状态）|

## 当前进度

已完成 **阶段一：基础建设**、**阶段二：页面与核心功能**，并产出阶段三媒体、阶段四集成与阶段五 PWA/部署/测试的全部工程成果。按需求方决策（D0-DEC-009）**先不上线，人工听审/校对/授权推迟到上线前**，当前阶段三—五停在 REVIEW，六阶段门禁在上线前统一复核。详见 [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md) 与 [docs/PROJECT_LOG.md](docs/PROJECT_LOG.md)。

|阶段|状态|
|---|---|
|一：基础建设（T001—T006）|已完成，门禁通过|
|二：页面与核心功能（T007—T015，含 B 的 T016—T018）|已完成，门禁通过|
|三：内容与媒体（T019—T023）|REVIEW：120 项正式媒体与实测时序齐备、机器校验通过；真人听审/插画校对/音频授权挂起至上线前|
|四：系统集成（T024—T029）|REVIEW：正式数据/音频服务/资源集成与实测高亮验证通过|
|五：PWA、部署与测试（T030—T036）|REVIEW：PWA 与离线缓存、Docker/Nginx/HTTPS 配置、31 项测试与兼容/性能实测完成|
|六：最终验收与发布（T037—T040）|待上线授权后启动|

已确立的接口与规范基线：[DATA_SPEC.md](docs/DATA_SPEC.md)（`DATA-1.0`）、[AUDIO_SPEC.md](docs/AUDIO_SPEC.md)（`AUDIO-1.0`）、[LEARNING_SPEC.md](docs/LEARNING_SPEC.md)（`LEARN-1.0`）、[UI_SPEC.md](docs/UI_SPEC.md)。唯一运行服务：`src/services/audio.ts`（AudioService）、`src/stores/learning.ts`（LearningStore）；`src/services/AudioService.ts` 与 `src/stores/LearningStore.ts` 为对应契约定义。12 首正式数据已就位于 `src/data/poems.json`；整首逐句高亮实测时序表 `src/data/audio-timing.json` 已填充。

## 快速开始

需要 Node.js（已在 Node 26 验证）与 npm。

```bash
npm install       # 安装依赖
npm run dev       # 启动开发服务器
npm run typecheck # 类型检查（vue-tsc --noEmit）
npm run build     # 类型检查 + 生产构建，产物在 dist/
npm run preview   # 本地预览生产构建
```

已实测 `npm install`、`npm run dev`（三路由 HTTP 200）、`npm run typecheck`、`npm run build`、`npm run test`（31 项测试，覆盖数据校验、学习状态持久化/恢复/迁移、音频状态机、媒体格式与时序、PWA 与部署配置集成）、`npm run validate:media`（120/120 通过）全部通过。兼容性与性能实测见 [docs/reports/T034/report.md](docs/reports/T034/report.md)。

运行 `npm run validate:media` 校验 120 个媒体文件的存在性、WebP 尺寸、MP3（44.1kHz/128kbps/单声道）合规性与实测分句时序；清单、来源与授权边界见 `docs/reports/T023/media-manifest.md`。机器校验不替代人工听审，听审与授权证据须由真人在上线前填写（D0-DEC-009）。

## 目录结构

|路径|责任与用途|
|---|---|
|`src/views/`、`src/components/`、`src/styles/`|页面、公共视觉组件及样式（T007—T010、T027—T028）|
|`src/types/`|共享类型：`poem.ts`、`audio.ts`、`learning.ts`|
|`src/router/`|路由（T011）|
|`src/services/`|唯一 AudioService（T004 契约 / T015 实现）|
|`src/stores/`|唯一 LearningStore（T005 契约 / T014 实现）|
|`src/data/poems.json`|正式诗词数据（T012，由内容角色产出）|
|`public/images/`、`public/audio/`|正式插画与音频资源（T019—T022、T026）|
|`tests/`|自动化测试（T014、T034 等）|
|`docs/`|接口规范、验收矩阵、项目日志与 `docs/reports/<任务编号>/` 证据|
|`agents/`、`agents.md`、`PRD.md`、`TASKS.md`、`AGENT_MANAGER.md`|需求、任务与协作基线文档|

资源访问统一使用相对 public 根的路径，例如 `/images/<poemId>/cover.webp`、`/images/<poemId>/<lineId>.webp`、`/audio/<poemId>/full.mp3`、`/audio/<poemId>/<lineId>.mp3`；诗/句 ID 为稳定小写 ASCII 标识，以 [DATA_SPEC.md](docs/DATA_SPEC.md) 为准。

## 部署说明

Docker、Nginx 与 HTTPS 部署配置已就绪（T032、T033），详见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)。**当前未上线**（D0-DEC-009），本地镜像构建与容器路由/缓存头已实测通过，但不将本地构建视作线上部署；正式发布（T040）需需求方授权并具备目标环境与访问权限，且上线前须完成人工听审/插画校对/音频授权。

```bash
docker compose up -d --build   # 构建并启动 Nginx 容器（HTTP）
```

- `nginx.conf` 配置 SPA 路由回退（`try_files $uri $uri/ /index.html;`）、缓存版本策略与 gzip；`nginx.https.conf` 为 HTTPS 模板（80→443 跳转、TLS、HSTS）。
- PWA：`public/manifest.json` + `public/sw.js`（应用壳预缓存、离线回退、版本化更新）；生产构建自动注册 Service Worker。
- HTTPS 证书申请与回滚步骤见 `docs/DEPLOYMENT.md`。

## 隐私

不要求登录，不收集儿童身份、语音或精确地理位置，不上传本地学习记录，不接入广告追踪或未经批准的第三方统计 SDK；使用 HTTPS。详见 [PRD.md](PRD.md) 第 9.3 节。

## Git

- 默认分支：`main`
- 远程仓库：`git@github.com:celinaTong/gushi.git`
- 提交说明包含任务编号与变更目的；阶段保留可运行版本。
