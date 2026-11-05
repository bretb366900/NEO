# Tactic Board Motion · 足球战术板动效引擎

用纯 Canvas 2D（零依赖）复刻“战术板深度解析”类短视频的动效：3D 透视球场、镜头推拉、发光传球线、流动虚线跑位、空间区域、包围圈、出球线路封锁、胶囊标签、小地图视野框、关键词高亮字幕。

动画用一份 **JS 数据脚本** 描述，改数据就能做出新的战术解析视频；可以在浏览器里预览/导出 WebM，也可以离线逐帧渲染成 MP4。

![preview](docs/preview.gif)

> 自带的示例是 2018 世界杯比利时 3:2 日本第 94 分钟的那次 9 秒反击（库尔图瓦 → 德布劳内 → 穆尼耶 → 卢卡库漏球 → 沙德利破门）。

## 快速开始

```bash
git clone <your-repo-url> tactic-board-motion
cd tactic-board-motion
npx http-server -c-1 .     # 任意静态服务器都可以（ES Module 不能用 file:// 打开）
```

打开 `http://localhost:8080`：

- `空格` 播放/暂停，`← / →` 快退/快进 1 秒，点击下方的场景胶囊可跳转
- 右下角可切换画幅：4:3 / 16:9 / 4:5 / 9:16
- “导出 WebM” 会从头录制到结束并自动下载

### 离线渲染 MP4（逐帧，帧率稳定）

需要 Node 18+ 和系统里的 `ffmpeg`：

```bash
npm install
npx playwright install chromium
npm run render                                   # → out/tactic-board.mp4 (1440x1080, 30fps)
node scripts/render.mjs --size 1080x1920 --fps 60 --out out/vertical.mp4
node scripts/render.mjs --still 26               # 导出第 26 秒的单帧 PNG
```

## 动效清单（对照原视频）

| 效果 | 实现 |
| --- | --- |
| 3D 透视球场 + 修剪条纹 | `Camera`：目标点 + 距离 + 俯仰角的透视投影，所有线条都在地面坐标系里画 |
| 镜头推拉 / 跟随 | 场景切换时镜头自动 ease 过渡；`cameraFrames` 支持场景内关键帧；带轻微“呼吸”漂移 |
| 球员位置连续过渡 | 场景之间同一球员自动补间；`players` 支持关键帧跑动 |
| 发光传球线 | `pass`：双层描边（模糊光晕 + 实线核心），沿路径逐渐“画出”，带箭头和节点环 |
| 流动虚线跑位 | `run`：虚线 `lineDashOffset` 随时间流动，可直线 / 曲线 / 弧线 |
| 空间区域 | `zone`：虚线框 + 半透明填充，从中心展开 |
| 包围圈 | `ring`：地面虚线圆，扫掠出现、缓慢旋转，可收缩 |
| 出球线路被封锁 | `lane`：蓝色虚线 + 延时弹出的红色 X |
| 高亮光圈 | 场景 `focus`（绿）/ `halo`（红）：呼吸脉冲光圈 |
| 波纹 | `ripple`：地面扩散圈 |
| 胶囊标签 | `label`：“名字 · 动作” 双色文字、引线、回弹出现 |
| 小地图 | 右上角俯视图，实时显示球员、传球与当前镜头视野梯形 |
| 字幕 | `[[关键词]]` 自动高亮为荧光绿，淡入上浮 |
| 转场 | 上一场景的图元淡出；`flash` 闪白；`dim: 'all'` 全员变暗回看 |

## 写自己的脚本

所有内容都在 [`src/demo-script.js`](src/demo-script.js)。坐标系：球场 105×68 米，原点在中圈，`x` 向右、`y` 向镜头方向（近端为正）。

```js
export const script = {
  brand: { name: 'Tactic Lab', tag: '战术板深度解析' },
  roster: {
    b7: { team: 'home', num: 7, pos: [35, 5] },   // home = 荧光绿 + 号码
    j10: { team: 'away', pos: [21, 2] },           // away = 红色
  },
  scenes: [
    {
      dur: 4.4,                                     // 场景时长（秒）
      camera: { x: 10, y: 0, dist: 62, tilt: 52 },  // 看向哪里、多远、俯仰角
      subtitle: '德布劳内随即[[持球推进]]',
      ball: 'b7',                                   // 球在谁脚下；或 { from, to, at, dur } 传球
      focus: ['b7'],                                // 高亮光圈
      players: { b7: [[0, 33, 3], [3.6, 14, 1]] },  // [时间, x, y] 关键帧；或直接 [x, y]
      items: [
        { type: 'pass', points: [[33, 3], [14, 1]], at: 0.3, dur: 3.3 },
        { type: 'label', anchor: 'b7', text: '持球 · 德布劳内', at: 1.1, dy: 44 },
      ],
    },
  ],
};
```

### 场景字段

| 字段 | 说明 |
| --- | --- |
| `dur` | 时长（秒） |
| `camera` | `{ x, y, dist, tilt, yaw? }`；`camDur` 控制过渡时长（默认 1.2s） |
| `cameraFrames` | 场景内镜头关键帧 `[[t, x, y, dist, tilt, yaw], ...]` |
| `subtitle` | 字符串，或 `[{ at, text }]` 分句 |
| `players` | `{ id: [x, y] }` 或 `{ id: [[t, x, y], ...] }`；未列出的球员保持原位 |
| `morph` | 球员从上一场景位置补间的时长（默认 0.9s） |
| `ball` | 球员 id，或 `{ from?, to, at, dur }` |
| `focus` / `halo` | 绿色 / 红色呼吸光圈的球员 id |
| `dim` | 变暗的球员 id 数组，或 `'all'`（配合 `bright` 白名单） |
| `flash` | `{ at, dur, color? }` 闪光转场 |
| `keepPrev` | 不淡出上一场景的图元（用于逐步叠加的回看镜头） |
| `items` | 图元数组，见下表 |

### 图元（`items`）

所有图元都有 `at`（出现时间）、`dur`（出现动画时长）、`until`（可选，开始淡出的时间）。坐标点可以写 `[x, y]`，也可以写球员 id（会跟随该球员移动，并自动避开圆点）。

| type | 参数 |
| --- | --- |
| `pass` | `points`、`curve`（Catmull-Rom 曲线）、`bend`（弧度）、`arrow`、`nodes`、`color` |
| `run` | 同上，虚线流动；`width` |
| `zone` | `points`（多边形）、`fill`、`color` |
| `ring` | `center`、`r`、`shrink`、`fill`、`color`（默认红） |
| `ripple` | `center`、`r`、`color` |
| `lane` | `from`、`to`、`block`（X 出现的延时）、`blockAt`（X 在线上的位置 0–1） |
| `cross` | `pos` |
| `label` | `anchor`、`text`（用 ` · ` 分成双色）、`dx`/`dy`（屏幕偏移）、`color`、`solid`、`size`、`leader` |

颜色可写 `lime` / `red` / `blue` / `white` 或任意 CSS 颜色，主题色在 `src/engine.js` 的 `THEME` 中修改。

## 项目结构

```
index.html            预览播放器
src/engine.js         动效引擎（摄像机、绘制、图元、小地图、字幕）
src/demo-script.js    示例脚本（比利时 vs 日本反击）
src/main.js           播放控制、画幅切换、WebM 录制、逐帧渲染接口
src/style.css         播放器样式
scripts/render.mjs    Playwright + ffmpeg 离线渲染 MP4/PNG
```

## License

MIT
