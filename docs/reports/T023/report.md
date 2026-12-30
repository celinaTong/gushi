# T023 / 媒体资源校验体系 — 工作报告

- 执行人：总负责人（代行 B / C 角色）｜审核人：总负责人
- 报告时间：2026-12-30 15:35 +08:00｜当前状态：BLOCKED（120 项媒体全部就绪且机器校验通过；音频人工听审与再分发/商用授权、插画人工校对待需求方安排，故不自行验收）
- 背景：用户决策「先只搭建媒体校验与清单体系」，后指定从 GitHub 项目获取音频、并程序化生成插画

## 完成内容 / 交付物

1. `scripts/media-core.mjs`：纯 JS 媒体校验核心，不依赖 ffmpeg
   - `parseWebpHeader`：解析 WebP（VP8/VP8L/VP8X）尺寸与合法性
   - `parseMp3Header` + `checkMp3Compliance`：解析 MPEG 帧头，核对 44.1kHz / 128kbps / 单声道 / Layer3
   - `validateTiming`：校验实测分句时序的数量、顺序、边界、不重叠（禁止平均句长估算占位）
   - `buildMediaInventory`：按 DATA_SPEC 路径生成 120 项媒体清单
2. `scripts/validate-media.mjs` + `npm run validate:media`：扫描 `public/` 实际文件，逐项校验缺件、格式与时序，输出完整日志 `docs/reports/T023/media-check.log`，存在问题以退出码 1 结束（可作阶段四集成门禁）
3. `tests/media.test.ts`：5 项单元测试（WebP 解析、MP3 合规/不合规检出、120 项清单、时序合法性与重叠/越界检出）
4. 模板：`docs/reports/T023/media-manifest.template.md`（媒体清单与授权证据）、`docs/reports/T023/listening-review.template.md`（人工听审/内容校对/实测时序记录）

## 自测命令 / 环境 / 结果

- `npm run test`：21/21 通过（含 media.test.ts 5 项）
- `npm run typecheck`：通过
- `npm run validate:media`：正确检出 120 项缺件、0 项格式问题、12 首缺少实测时序，退出码 1（符合当前「正式资源未就绪」的真实状态）

## 音频到位更新（2026-12-30 15:20 +08:00）

- 来源：用户指定 GitHub 仓库 `xiaowen-pm/Ancient-Chinese-Poems-for-Primary-School`，Release `assets-audio` / `audio-04.zip`（童声无背景音乐），详见 `docs/reports/T023/media-manifest.md`。
- 交付：12 整首 + 48 单句 = 60 个 MP3（44.1kHz/128kbps/单声道），整首按 1.0 秒句间停顿重拼、去除开头报幕；实测分句时序写入 `src/data/audio-timing.json`，`poems.json` 的 `duration` 同步为实测值。
- 校验：`npm run validate:media` 检出 60 项已存在、0 格式问题、0 时序问题；`npm run test` 21/21、`npm run typecheck` 通过。
- 听审/授权：音频来源版权声明为「版权归原录制方所有，仅供学习使用，请勿商用」，**无再分发/商用授权证明**，且**尚未逐文件真人听审**；按规范不得视为验收通过。

## 插画到位更新（2026-12-30 15:35 +08:00）

- 来源与方式：用户选择程序化绘制（不耗积分）；按每句诗意手工配置 SVG 场景，统一儿童绘本水彩风格、800×600 WebP、不嵌入诗文、逐句对应，经 sharp 栅格化。
- 交付：12 封面 + 48 逐句 = 60 张 WebP（约 484KB），全部经 SVG 属性合法性校验与边缘黑块检测，抽样目视检查无异常。
- 明细与授权登记见 `docs/reports/T023/media-manifest.md` 第 3—4 节。

## 缺件与阻塞（如实登记，不以占位冒充交付）

- 缺件：0 项（120 项媒体文件齐全，`npm run validate:media` 通过）。
- 阻塞原因：规范硬性要求逐文件真人听审/校对、真实审阅人与合法授权证明，不得由 AI 伪造；音频来源为非商用学习用途，公开发布/商用需另行取得授权。
- 影响：AC-005/006/007/009 的「人工听审/校对与合法授权」部分未满足，阶段三「内容与媒体」门禁尚未通过（机器校验部分已通过）。
- 已尝试措施：通过 npm 获取 ffmpeg/sharp；从 GitHub Release 下载童声音频并按波形切分转码；程序化生成统一风格插画并完成机器校验。
- 需要支持（需求方决策）：逐文件人工听审/插画校对责任人、音频再分发/商用授权；或接受当前媒体「待人工听审校对/待授权」的非正式状态。

## 下一步

素材到位后：按一首诗为完整单元填入清单与听审记录 → `npm run validate:media` 校验通过 → 录入实测分句时序 → 进入阶段四 T024—T026 集成。
