# T015 / 音频播放功能开发 — 工作报告

- 执行人：总负责人（代行 C 角色）｜审核人：总负责人
- 时间：2026-12-30 14:17 +08:00｜状态：REVIEW → DONE
- 交付物：`src/services/audio.ts`（唯一 audioService 单例，实现 AUDIO_SPEC 1.0）、`src/composables/useAudio.ts`、`src/services/timing.ts` + `src/data/audio-timing.json`（实测时序表，当前空待 T021 填充）
- 行为：用户触发、单 Audio 实例互斥、请求序号过滤过期异步事件、暂停继续、结束复位、整首/单句循环、加载失败重试、实测分句时序命中高亮（句间停顿保持上一句）、切页停止
- 说明：整首高亮依赖 T021 实测时序，禁止平均句长估算；当前时序表为空，整首播放暂不逐句高亮，单句播放高亮所播句；音频文件属阶段三
- 自测：`tests/audio.test.ts` 5 项（状态机/高亮/互斥/暂停结束/循环/错误重试）全部通过
- 证据：`tests/audio.test.ts`、本文件
