# 学习状态规范（LEARNING_SPEC）

> 主写：C（总负责人代行）｜会审：A、B｜批准：总负责人
> 接口版本：`LEARN-1.0`｜对应任务：T005｜对应 PRD：第 4.4、6.2 节；AC-010—AC-013
> 状态：阶段一契约草案，待 A/B 会审与总负责人批准作为正式接口基线。

---

## 1. 唯一状态源与数据模型

`src/stores/LearningStore.ts` 定义 `LearningStoreContract`，`src/types/learning.ts` 定义类型。全应用仅此一个学习状态源（Pinia 实现由 T014 提供），页面不得自建收藏/已学习/最近学习的本地副本。

```ts
type PoemLearnStatus = 'unstarted' | 'learning' | 'learned'
interface RecentEntry { poemId: string; visitedAt: number }
interface LearningRecord {
  version: number
  favorites: string[]
  learned: string[]
  recent: RecentEntry[]
  poemStatus: Record<string, PoemLearnStatus>
}
```

LocalStorage 存储键：`gushi.learning.record`（单一键，避免多键不一致）。

---

## 2. 学习状态规则（PRD 4.4.3）

|状态|触发条件|
|---|---|
|`unstarted` 未学习|从未打开过该古诗|
|`learning` 学习中|进入过该古诗学习页面（markVisited）|
|`learned` 已学习|用户主动点击「已学习」按钮（markLearned）|

**红线**：播放过音频不代表掌握，不得自动判定为 `learned`；只有 `markLearned()` 能将状态置为 `learned` 并加入 `learned` 集合。进入详情页调用 `markVisited()`：记录 `recent`，仅在状态为 `unstarted` 时升为 `learning`，不覆盖 `learned`。

`recent` 按 `visitedAt` 降序，同一诗去重保留最新一次，T014 可设上限（建议 20 条）。收藏由 `toggleFavorite()` 独立维护，与学习状态解耦。

---

## 3. LocalStorage 异常恢复与版本迁移（PRD 6.2、9.4）

初始化流程 `init()` 返回 `StorageResult`，页面据 `degraded` 给出温和提示但不得崩溃：

1. **读取失败 / 存储不可用**（隐私模式、配额满、被禁用）：回退到内存态空记录，设 `degraded=true`，本次会话功能可用，不抛未捕获异常。
2. **JSON 损坏或结构校验失败**：不静默清空有效记录。先尝试从备份键 `gushi.learning.record.bak` 恢复；备份也无效时重置为空记录并标记 `recoveredFromCorruption=true`，提示用户学习记录已重置；每次成功写入前将上一份有效值写入备份键。
3. **字段校验**：`favorites`/`learned` 去重且仅保留合法诗 ID；`poemStatus` 值限定三种枚举；`recent` 过滤无效时间戳并去重排序；未知字段安全忽略。
4. **版本升级**：当前 `version = 1`。若存储 `version < 1` 或缺失，按迁移函数逐级补齐字段并保留已有有效数据，记录 `migratedFromVersion`；若 `version` 高于当前版本（未来版本数据），不强行覆盖，进入只读保护并记录告警，避免破坏新版本数据。
5. **写入**：状态变更后持久化；写入失败转内存态并标记 `degraded`，不影响页面继续运行。

---

## 4. 契约方法与测试要求

```ts
interface LearningStoreContract {
  readonly record: LearningRecord
  readonly initResult: StorageResult
  init(): StorageResult
  toggleFavorite(poemId: string): void
  isFavorite(poemId: string): boolean
  markVisited(poemId: string): void
  markLearned(poemId: string): void
  getStatus(poemId: string): PoemLearnStatus
  getRecentPoemIds(limit?: number): string[]
}
```

T014 须以自动化测试覆盖：收藏切换、刷新恢复、播放不触发已学习、手动标记已学习、最近学习排序去重、LocalStorage 损坏恢复、存储不可用降级、版本迁移；测试证据放 `docs/reports/T014/`。
