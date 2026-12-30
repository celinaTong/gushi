# T012 / 古诗 JSON 数据集成 — 工作报告

- 执行人：总负责人（代行 C 角色，B 提供正式数据）｜审核人：总负责人
- 时间：2026-12-30 14:17 +08:00｜状态：REVIEW → DONE
- 交付物：`src/services/poems.ts`（加载 `src/data/poems.json`，按 DATA_SPEC 4 节全量校验，按启用状态与排序过滤，提供 `getPoemById`/`getPoemsByCategory`）
- 校验规则：ID 唯一与格式、sort 连续、路径模板、分类枚举、duration>0、字段非空、逐句顺序；校验失败抛错不静默填充
- 自测：`tests/poems.test.ts` 5 项（12 首校验通过、ID 与 PRD 一致、48 句与路径、分类筛选、损坏数据检出）全部通过
- 证据：`tests/poems.test.ts`、本文件
