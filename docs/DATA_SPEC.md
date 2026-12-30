# 数据规范（DATA_SPEC）

> 主写：C（总负责人代行）｜会审：A、B｜批准：总负责人
> 接口版本：`DATA-1.0`｜对应任务：T003｜对应 PRD：第 5、6 节；AC-002—AC-005
> 状态：阶段一契约草案，待 A/B 会审与总负责人批准作为正式接口基线；T003—T005 未审核通过前不得开展正式接口集成。

---

## 1. 类型定义

源文件：`src/types/poem.ts`。字段严格对齐 PRD 6.1，不自行添加产品能力。

```ts
export type PoemCategory = '春天' | '夏天' | '自然' | '山水'

export interface PoemLine {
  lineId: string        // 诗句唯一编号
  text: string          // 诗句原文
  pinyin: string        // 拼音
  illustration: string  // 插画路径
  audio: string         // 单句音频路径
  sort: number          // 顺序（从 1 起，连续）
}

export interface Poem {
  id: string            // 古诗唯一编号
  title: string         // 古诗名称
  author: string        // 作者
  dynasty: string       // 朝代
  category: PoemCategory // 分类
  cover: string         // 封面图片路径
  content: string       // 古诗全文
  explanation: string   // 儿童版解释
  fullAudio: string     // 整首音频路径
  duration: number      // 整首音频时长（秒）
  sort: number          // 排序（从 1 起，连续）
  status: boolean       // 是否启用
  lines: PoemLine[]     // 诗句集合（按 sort 升序）
}

export interface PoemsFile {
  version: number       // 数据文件版本，初值 1
  poems: Poem[]
}
```

正式数据文件：`src/data/poems.json`，结构对应 `PoemsFile`。启用状态 `status` 为 `false` 的古诗不在列表展示。

---

## 2. 稳定 ID 清单（T003 确认，B 不自行改号）

ID 使用稳定小写 ASCII 标识，不随标题修改；路径与 ID 一一对应。诗句编号规则为 `<poemId>-l<序号>`（序号从 1 起，按实际诗句数，不假定每首四句）。

|sort|id|title|author|category|
|---|---|---|---|---|
|1|`chunxiao`|春晓|孟浩然|春天|
|2|`yongliu`|咏柳|贺知章|春天|
|3|`cunju`|村居|高鼎|春天|
|4|`xiaochi`|小池|杨万里|夏天|
|5|`chishang`|池上|白居易|夏天|
|6|`xiaochujingcisi`|晓出净慈寺送林子方|杨万里|夏天|
|7|`yonge`|咏鹅|骆宾王|自然|
|8|`jingyesi`|静夜思|李白|自然|
|9|`minnonger`|悯农（二）|李绅|自然|
|10|`shanxing`|山行|杜牧|山水|
|11|`wanglushanpubu`|望庐山瀑布|李白|山水|
|12|`jiangxue`|江雪|柳宗元|山水|

分类取值固定为 `春天`、`夏天`、`自然`、`山水`（与 PRD 5.1 一致），前端分类筛选按此枚举。

---

## 3. 资源访问路径约定（D0-DEC-004）

统一相对 public 根的访问地址；不得写磁盘路径或 `/public/`：

|资源|路径模板|示例|
|---|---|---|
|封面|`/images/<poemId>/cover.webp`|`/images/chunxiao/cover.webp`|
|逐句插画|`/images/<poemId>/<lineId>.webp`|`/images/chunxiao/chunxiao-l1.webp`|
|整首音频|`/audio/<poemId>/full.mp3`|`/audio/chunxiao/full.mp3`|
|单句音频|`/audio/<poemId>/<lineId>.mp3`|`/audio/chunxiao/chunxiao-l1.mp3`|

逐句插画与逐句音频数量按 `lines` 实际长度确定，不为凑四句截断或拼接。整首高亮所需分句时序由 `AUDIO_SPEC.md` 统一定义，不在本契约中以平均句长估算。

---

## 4. 校验规则（供 C 在 T012/T023/T026 实现）

1. `poems` 中 `id`、`lineId` 全局唯一，符合 `^[a-z0-9-]+$`。
2. `sort` 从 1 起连续；`lines` 按 `sort` 升序；`status` 为布尔值。
3. 所有 `cover`、`illustration`、`fullAudio`、`audio` 字段非空且符合第 3 节路径模板。
4. `duration > 0`；`text`、`pinyin`、`content`、`explanation` 非空。
5. 启用古诗数量为 12（PRD 首期清单）；分类取值属于 `PoemCategory` 枚举。
6. 校验失败时记录具体诗 ID / 字段，不静默跳过，不自动填充占位数据。

---

## 5. 变更管理

字段增删改、ID 变更或路径模板调整须登记原因、调用方（A/B/C）、数据与资源兼容影响、迁移与验证方法，经 A/B 会审、总负责人批准后更新本契约并同步实现与自测；不得擅自修改接口。
