# 音频规范（AUDIO_SPEC）

> 主写：C（总负责人代行）｜会审：B（提供制作标准、实测时长与分句时序事实）、A｜批准：总负责人
> 接口版本：`AUDIO-1.0`｜对应任务：T004｜对应 PRD：第 4.3 节；AC-006—AC-009
> 状态：阶段一契约草案，待 A/B 会审与总负责人批准作为正式接口基线。

---

## 1. 唯一服务与状态机

`src/services/AudioService.ts` 定义 `AudioServiceContract`，`src/types/audio.ts` 定义状态类型。全应用仅此一个播放控制入口与状态源，A 的页面与组件只订阅其快照、只调用其方法；不得另建第二套 AudioService 或本地播放状态副本。

```ts
type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error'
type PlayMode = 'none' | 'full' | 'line'

interface AudioSnapshot {
  state: PlaybackState
  mode: PlayMode
  poemId: string | null
  activeLineId: string | null   // 当前高亮句
  currentTimeSec: number
  durationSec: number
  loop: boolean
  error: AudioError | null
}

interface AudioServiceContract {
  subscribe(listener): () => void
  getSnapshot(): AudioSnapshot
  playFull(poemId, fullAudio, timing): Promise<void>
  playLine(poemId, lineId, audio): Promise<void>
  pause(): void
  resume(): Promise<void>
  stop(): void
  setLoop(loop: boolean): void
  retry(): Promise<void>
  dispose(): void
}
```

状态转换：

- `idle` --playFull/playLine(用户触发)--> `loading` --> `playing`；失败 --> `error`（提供 `retry()`）。
- `playing` --pause--> `paused` --resume--> `playing`。
- 播放自然结束或 `stop()` --> `idle`（若 `loop=true` 则重头播放，`playing`）；`activeLineId` 清空。
- 任意时刻仅有一个 HTMLAudioElement 在播放。

---

## 2. 播放互斥与边界规则（PRD 4.3.4）

1. 所有播放必须由用户交互触发，遵守浏览器自动播放策略；被拒绝时转 `error`（`AUTOPLAY_BLOCKED`），提示用户重试，不静默失败。
2. 点击新诗句先停止旧播放；点击整首先停止单句；切换页面、离开详情页调用 `stop()` 释放旧播放。
3. 切模式/切诗/切页后，迟到的旧异步事件（`load`/`ended`/`timeupdate`）不得覆盖新播放状态：以单调递增的请求序号校验归属，丢弃过期事件。
4. 暂停继续、结束复位、单句循环、整首循环按状态机执行；加载失败有明确重试入口。

---

## 3. 整首逐句高亮时序（D0-DEC-005，禁止估算）

整首播放时，当前高亮句由**实测分句时序**推导，禁止用「平均句长」或假定等分估算：

```ts
interface LineTiming {
  lineId: string
  startSec: number // 该句在整首音频中的起始秒
  endSec: number   // 该句在整首音频中的结束秒
}
interface FullAudioTiming {
  poemId: string
  durationSec: number
  lines: LineTiming[]
}
type TimingTable = Record<string, FullAudioTiming>
```

- 时序数据由 B 依据整首 MP3 的**实测波形/听审**确定，作为正式资源的一部分交付（建议与音频同目录或 `src/data/audio-timing.json`），C 提供加载与校验逻辑；具体存放路径在 T012/T021 由 C、B 确认后登记。
- `timeupdate` 时以 `currentTimeSec` 命中唯一 `[startSec, endSec)` 区间设置 `activeLineId`；句间停顿保持上一句高亮或清空，由 A 与总负责人确定统一呈现并写入 UI_SPEC。
- 整首开头报幕（诗名、朝代、作者）时段 `currentTimeSec` 小于第一句 `startSec`，未命中任何诗句区间，`activeLineId` 保持 `null`，不高亮诗句。
- 单句模式 `activeLineId` 恒为所播 `lineId`。
- 校验：`lines` 按诗句顺序、`startSec < endSec`、区间不重叠、末句 `endSec <= durationSec`；不满足时报资源校验失败，不以估算兜底。

---

## 4. 音频制作标准（B 执行，逐文件人工听审）

|项目|标准|
|---|---|
|格式|MP3|
|采样率|44.1kHz|
|比特率|128kbps|
|声道|单声道|
|语言|标准普通话，语速适合幼儿|
|背景音乐|默认无|
|音色|统一、自然、温柔|
|整首|开头先朗读诗名、朝代、作者（报幕），停顿约 0.8—1.2 秒后再按诗句顺序朗读正文；句间停顿约 0.8—1.2 秒|
|单句|只朗读当前诗句，不含诗名和作者|

逐文件人工听审并登记审阅人与结论，保留来源与合法使用证明；生成或转码成功不等于听审通过（见 `AGENT_CONTENT.md` 与 `agents.md` 第 7 节）。

---

## 5. 资源路径与错误处理

路径遵循 `DATA_SPEC.md` 第 3 节：`/audio/<poemId>/full.mp3`、`/audio/<poemId>/<lineId>.mp3`。音频按需加载，不一次性预载全部文件。错误码：`LOAD_FAILED`、`PLAY_FAILED`、`AUTOPLAY_BLOCKED`、`RESOURCE_MISSING`、`UNKNOWN`；A 依据 `AudioSnapshot.error` 呈现重试提示。
