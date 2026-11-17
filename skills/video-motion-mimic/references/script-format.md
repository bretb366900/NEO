# edit-script.js 字段说明

`export function buildScript(D)`，`D` 是项目的 `data.json`（`tracks`、你放进去的标定 `K1`/`K2`、口播时间 `vo` 等）。返回：

```js
{
  brand: { name: 'NEO', tag: '定格推演' },
  fps: 30, frameCount: 1653, srcW: 1920, srcH: 1080,   // frameCount 来自 prepare.sh 输出
  fadeOut: 0.35, showSubtitles: false,
  chromeH: 0,            // 顶栏高度，默认 0（用户要求不做黑边）；labelAvoid: false 关闭胶囊自动避让
  slow: [{ dir: 'slow1', start: 10.0, fps: 90, count: 244 }],  // slowmo.sh 生成的插帧
  tracks: D.tracks,
  subtitles: D.vo.map((v) => ({ at: v.start, text: v.text })), // 仅作参考
  segments: [ ... ],                                           // 依次播放，dur 之和 = 口播时长
}
```

## 开场标题 opener（可选）
```js
opener: {
  tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
  line1: '别以为拜仁遇到密集防守', line2: '只会下底传中？',
  at: 0.0, line1At: 0.06, line2At: 0.3,
  top: 740, left: 56, scale: 0.78,        // 位置/大小按画面空位调整（1080 高基准）
  // en: 已取消（片头不打英文）
  // en: { text: "Twice, Bayern broke it open, and saw straight through Atlético's wall.", at: 2.68, cps: 26 },
  out: 5.2,                                 // 开始淡出的时间（成片秒）
}
```
段落还可以用 `clip: { dir: 'cframes', count, fps }` 引用另一段补充素材的帧（先把它抽帧到项目里的该目录）。

## 段落

### play（原片）
| 字段 | 说明 |
| --- | --- |
| `dur` | 成片里占的秒数 |
| `from` / `to` | 原视频起止秒（匀速）；或用 `ramp: [[局部秒, 原视频秒], ...]` 变速（慢放） |
| `view` | 取景关键帧 `[[局部秒, 中心x, 中心y, 缩放]]`，坐标是原图像素，缩放 1 = 铺满 |
| `track` | 跟踪名（data.json 里的 tracks 键），有它图元才能贴地、`'kane'` 这类 id 才能跟人 |
| `items` | 图元（同下），点位可以写跟踪球员 id 字符串 |
| `shots` | `[{kick, net?, block?}]` 原视频秒：起脚踢球声、进网声、扑救闷响 |
| `cutFlash` | 已废弃（现为硬切，无效果） |
| `wipe` | 段首使用细荧光绿斜线揭开式转场（全片只用一次），`wipeDur` 默认 0.55s |
| `whipIn` / `whipOut` | 段首从放大模糊拉回 / 段尾急推模糊（秒），两段相接即“甩镜”转场 |
| `hold` | `{ at }` 段内秒之后冻结悬念：停住、闪白、去色压暗（配合 `ramp` 让原片时间停住） |
| `blackOut` | 段尾硬黑屏（不推荐，用 hold 代替） |
| `warm` | 从定格恢复时画面回暖 |

慢放：`ramp` 斜率 < 0.85 时右上角自动显示“慢放 x×”；慢放区间必须有插帧（`slow`）。

### freeze（定格）
| 字段 | 说明 |
| --- | --- |
| `image` | 帧路径，如 `` `frames/f${String(Math.round(t*30)+1).padStart(5,'0')}.jpg` `` |
| `H` | 该帧的单应矩阵：标定帧用 `K.H`；跟踪段中间帧用 `tracks[name].H[k]` |
| `clock` | 右上角显示的比赛时间（看记分牌） |
| `view` | 推拉关键帧，同上 |
| `exit` | 结束前淡出线条 |
| `items` | 图元 |

### board（黑屏战术板）
| 字段 | 说明 |
| --- | --- |
| `image` | 起止时对齐的定格帧（同机位淡入淡出） |
| `camera` | 该帧标定机位 `[cx,cy,cz,tx,ty,f,roll]`（calibrate.py 输出的 camera） |
| `top` | 俯视位置 `{x, y, h, zoom}` |
| `timing` | `{fadeIn, rise, hold, back}`：淡入 / 升到俯视 / 停留讲解 / 降回淡出 |
| `view` | 取景关键帧，开头接上一定格的取景，结尾接下一段 |
| `players` | `[{p:[x,y], team:'home'|'away', num?}]` 球场米 |
| `items` | 图元（球场米），不做球员遮挡 |
| `path` | 镜头关键帧（推荐）：`[[秒, 'photo' \| {x, y, elev, azim, dist, width}], ...]`。`'photo'` = 照片机位；`azim` 相对照片机位的方位（度），`width` = 画面横向覆盖米数。有 `path` 时 `timing` 只需 `{fadeIn, back}`（照片淡出 / 淡回） |
| `figure` | 球员画法：默认 `'pictogram'`（立牌小人，参考视频样式）；`'solid'` 立体小人；`style: 'dots'` = 旧圆点 |
| `players[]` | `{p:[x,y], team:'home'(主角方，绿)\|'away'(对手，红), tag?, hl?, hlAt?, stride?, ghost?:[[x,y]...], ghostAt?}`：`tag` 头顶小标签，`hl` 脚下地面柔光，`ghost` 残影 |
| `ball` | 球的位置 `[x, y]`（球场米） |
| `inShot` | `true` = 镜头内切换：机位不动，画面压暗、白线荧光描边、球员原地变小人；配 `path: [[0,'photo'],[dur,'photo']]` |
| `players[].move` / `ballMove` | 战术板动态推演：`[[板内秒, x, y, 'reset'?], ...]` 球场米，缓动移动；`players[].id` 可被图元引用（`center: 'fermin'`），球的 id 是 `'ball'` |
| `underlay` | 镜头内切换时底下保留的真实画面亮度（默认 0.32，0 = 纯黑） |
| `figScale` | 立牌小人大小（默认 1.25；镜头内切换约 0.95，与真人接近） |

## 图元 items（坐标：球场米，或跟踪球员 id，或关键帧）
坐标也可以写 `{ keys: [[原视频秒, 像素x, 像素y], ...] }`：该时刻画面里球员脚下像素，渲染时用本段跟踪（`track`）换算并插值，光圈 / 标签跟着球员走；`trail` 写 `keys` 时画出从第一个关键帧到当前的路线箭头。
共同字段：`at` 出现时间（段内秒）、`dur` 出现动画时长（`dur: 0.01` 表示“直接显示、不发音效”，用于复用上一段已画的线）、`until` 开始淡出时间。

| type | 关键字段 | 用途 |
| --- | --- | --- |
| `footring` | `center`, `r`(米≈1.0–1.3 / 像素≈90–100), `color`, `halo`(默认关) | 贴地细线光圈（参考样式）；脚本级 `ringFlat` 控制像素镜头的压扁比例 |
| `pass` | `points`, `curve`/`bend`, `arrow`, `nodes`, `thin` | 发光实线传球 |
| `run` | `points`, `color`, `width` | 流动虚线跑位 / 防守移动（红） |
| `trail` | `id`, `fromSrc` | 慢放中球员走过的轨迹 |
| `ballpass` | `from` | 跟着足球生长的传球线（需跟踪足球） |
| `zone` | `points`(多边形), `color`, `fill` | 区域 / 空间 |
| `ring` | `center`, `r`, `shrink`, `fill`, `color` | 包围圈 |
| `measure` | `a`, `b`, `color` | 两点测距双箭头 |
| `cross` | `pos` | 红叉（被破坏） |
| `ripple` | `center`, `r` | 扩散波纹 |
| `lane` | `from`, `to`, `block` | 被封锁的出球线路 |
| `balltail` | `keys`(球的像素关键帧), `len`(拖尾秒数，默认 0.32), `color` | 皮球尾巴：慢镜头里球身后的渐隐亮黄拖尾 |
| `label` | `anchor`, `text`(`A · B`), `dx`, `dy`, `color`, `leader`, `fixed` | 胶囊标签，`dy` 为屏幕像素（1080 高基准），负数在上；默认自动避让球员（`fixed: true` 锁定位置） |

## 新增图元
在 `lib/edit.js` 的 `EditBoard` 里加 `draw_<type>(it, p, et)`（`p` 为出现进度 0–1，`et` 为出现后经过的秒数），用 `this.cam.project(x, y)` 把球场米转为屏幕坐标；需要音效就在 `sfxEvents()` 的映射表里加一项。


## 参考视频「Foot Studio」学到的比赛画面效果（新增）
- `footring`（已换成新样式）：一圈细亮实线椭圆（线宽约 2.6）+ 圈内半透明填充（红圈更深）+ 外侧弧线：上下各两道平行弧、左右各一道小括号；圈心略低于脚；出现时外弧从 1.9R 收拢到 1.3R 并旋转。圈大小 `r` ≈ 球员身宽的 2–2.5 倍（宽景 r≈45–55，近景更大）。
- `spotlight`：`{type:'spotlight', center, r, at, until}`，整体压暗 + 脚下一团柔和亮光，用在**球员第一次被点名**时（约 0.9 秒），之后淡出接光圈。
- `namecard`：`{type:'namecard', anchor:<头顶像素关键帧>, text, at, until, color:'red'|'lime'}`，黑色圆角卡 + 白字 + 红三角指向头顶；和聚光同时出现，光圈出现时淡出。素材自带英文标签时不加。
- `zone` 的 `sweep:true`：矩形区域从 p0–p3 边向 p1–p2 边延伸，红色虚线边 + 淡填充（门将封堵 / 射门角度被压缩）；`wedge:true`：无描边的亮色楔形（门将伸手方向）。
- 这个视频的其他特点（尚未采用，等用户决定）：底部字幕关键词变色（绿 = 有利，红 = 危险 / 被破坏）、战术板右上角小地图、左上品牌条、结尾卡片。


## 新增（巴萨 v 热刺版引擎，参考 Foot Studio 全套动效）
图元（坐标同 footring：像素关键帧 `{keys:[[原视频秒,x,y]]}`，段落带 `track` 时自动贴地）：
- `burst`：`{type:'burst', center, at, color?:'lime'}` 触球爆点，球周围一圈放射短线（碰球、射门、进网）。
- `wedge`：`{type:'wedge', points:[from,to], at, w?, color?}` 方向楔形，脚下指向前进方向的半透明荧光楔形（推进、拨球方向）。
- `fan`：`{type:'fan', apex, a, b, at, color?}` 射门角度扇形，顶点在持球人，底边两根门柱；虚线边 + 斜纹（压缩射门角度 / 射门空间）。
- `link`：`{type:'link', a, b, at}` 牵制虚线，防守人与持球人之间流动的虚线（无箭头）。
- `pulse`：`{type:'pulse', center, r, at, color?}` 强调波纹，三道同心椭圆向外扩散（点名、进球、慢半拍）。
- `spotlight` / `namecard`：点名时先压暗聚光 + 人名卡（`img` 头像可选，用户目前不要头像）。
段落：
- `{type:'lesson', dur, title:[白字,绿字], tag, info, clips:[{at,from,to,speed,cx,cy,zoom}], cards:[{at,title,sub,lines:[]}]}` 结尾总结卡（左侧回放画面，右侧编号卡片依次亮起，底部 01/02/03 进度）。
字幕：`showSubtitles: true` 时 `[[绿]]` 有利、`{{红}}` 危险；用户目前自己做字幕，默认 false。
防抖：跟踪完先跑 `scripts/smooth_feet.py <项目> <名字...>`（去重复帧 + 平滑）；慢放取景只给起止两个关键帧（匀速），不要逐 0.3s 跟人。
