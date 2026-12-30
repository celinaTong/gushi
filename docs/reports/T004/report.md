# T004 / AudioService 接口定义 — 工作报告

- Agent / 执行人：总负责人（代行 C 角色）｜会审：总负责人代行 A、B 核对｜审核人：总负责人
- 报告时间：2026-12-30 13:58 +08:00｜当前状态：REVIEW → DONE
- 完成内容 / 交付物：`src/types/audio.ts`、`src/services/AudioService.ts`（AudioServiceContract、TimingTable）；`docs/AUDIO_SPEC.md`（接口版本 `AUDIO-1.0`）
- 接口变化：确立唯一播放控制契约，含状态机、互斥规则、实测分句时序（LineTiming/FullAudioTiming，禁止平均句长估算）、错误码
- 自测方式 / 结果：`npm run typecheck` 通过；对照 PRD 4.3.4/4.3.5 与 D0-DEC-005 核对一致
- 证据路径：`docs/AUDIO_SPEC.md`、`src/services/AudioService.ts`、本文件
- 未测试项：运行时播放互斥与高亮测试待 T015/T025（单元测试不能代替人工听审）
- 阻塞：无
