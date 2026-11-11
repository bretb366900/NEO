/*
 * 费尔明两脚跑位撕开马竞（马竞 v 巴萨）—— 4:3，口播 64.11s（整体延后 0.4s，voice48_orig.wav 为原始）
 * 素材（原视频秒）：扳平球 远景 109.4–118.1（射门 ≈115.35，入网 ≈115.8）/ 球门后机位 120.95–124.9 / 费尔明近景 118.6–120.9
 *                  反超球 远景 150.9–159.1（射门 ≈155.25）/ 近景跟拍 161.8–168.4（射门 ≈165.4，入网 ≈167.0）
 * 两个进球各一个立牌小人战术板（示意站位，按画面估计）；结尾慢放第二个进球（近景，无标注）。
 */
export function buildScript(D) {
  // 口播整体延后 0.4s：镜头先出、解说后到
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const V = [[0, 960, 540, 1.0]];
  const VW = [[0, 960, 500, 1.0]];
  const CAM = [20, 62, 22, 40, 0, 4200, 0];
  // 战术板（镜头内切换）：两帧都做了场地标定，球员位置 = 标定换算的球场米；镜头不动，原地压暗 → 白线亮起 → 球员变小人
  const KC1 = [1.4655, 78.0574, 20.3816, 46.6402, -11.837, 4644.8966, -0.0059];    // 扳平球 115.0（进攻 +x）
  const KC2 = [-0.6423, 79.8746, 20.6279, -45.5046, -8.6779, 5551.4004, -0.0087];  // 反超球 154.9（进攻 -x）
  const FIX = (d) => [[0, 'photo'], [d, 'photo']];
  // —— 慢镜头动效（参考视频）：持球人光圈交接 / 传球线 / 弧形箭头 / 虚线空间框 / 球门发光，慢放里不放胶囊 ——
  const K = (a) => ({ keys: a });
  const halo = (c, color, a, r, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, halo: true, ...x });
  const arc = (pts, a, bend, color = 'lime', x = {}) => ({ type: 'pass', thin: true, points: pts, bend, color, at: a, dur: 0.5, ...x });
  const pass = (a1, b1, a, x = {}) => ({ type: 'pass', thin: true, points: [a1, b1], color: 'lime', at: a, dur: 0.4, ...x });
  const box = (pts, a, color = 'lime', x = {}) => ({ type: 'zone', points: pts.map((p) => px(p[0], p[1], p[2])), color, fill: 0.1, at: a, dur: 0.4, ...x });
  const A1 = K([[111.4, 466, 572], [111.9, 385, 575], [112.4, 420, 575], [112.9, 480, 575], [113.4, 585, 600]]);
  const F1 = K([[113.6, 820, 635], [113.9, 835, 628], [114.2, 850, 625], [114.5, 840, 640], [114.8, 775, 670], [115.0, 725, 670], [115.2, 760, 682], [115.45, 790, 682]]);   // 费尔明（用户核对）
  const GOAL1 = [[115.45, 1370, 690], [115.45, 1640, 640], [115.45, 1640, 520], [115.45, 1370, 555]];
  const A2 = K([[153.6, 1336, 445], [154.1, 945, 495], [154.5, 840, 525], [154.9, 745, 545], [155.15, 735, 565], [155.4, 740, 580]]);   // 持球人直接起脚打门
  const GOAL2 = [[155.25, 420, 600], [155.25, 640, 560], [155.25, 640, 430], [155.25, 420, 470]];
   // 示意机位（战术板长出用），站位按画面估计

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 5867, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    chromeH: 205,   // 盖住左上记分牌和右上 LALIGA 台标
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '西蒙尼铁血大巴', line2: '被青训小孩捅成筛子？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.0,
    },
    slow: [
      { dir: 'slowA', start: 111.4, fps: 90, count: 440 },
      { dir: 'slowB', start: 150.9, fps: 90, count: 463 },
      { dir: 'slowC', start: 161.8, fps: 90, count: 526 },
    ],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–4.3 开场问句：第一个进球（球门后机位，射门入网）
      { type: 'play', dur: 4.3, from: 120.95, to: 124.9, shots: [{ kick: 121.9, net: 123.0 }], view: V },
      // 4.3–8.2 费尔明近景
      { type: 'play', dur: 2.6, from: 118.6, to: 120.9, view: V },
      { type: 'play', dur: 1.3, from: 149.45, to: 150.75, view: V },

      // 8.2–10.2 扳平球远景（唯一转场）
      { type: 'play', dur: 2.0, from: 109.5, to: 111.4, wipe: true, view: VW },
      // 10.2–15.9 慢放：防守盒子密不透风 → 交叉换位把注意力往外带
      {
        type: 'play', dur: 5.7, from: 111.4, to: 113.6, warm: true, track: 'tG1b', view: VW,
        items: [
          halo(A1, 'lime', 0.3, 34, { until: 5.2 }),
          { type: 'trail', thin: true, keys: A1.keys, color: 'lime', at: 0.6, dur: 0.3, until: 5.2 },
          box([[112.0, 900, 470], [112.0, 1300, 470], [112.0, 1360, 640], [112.0, 880, 650]], 1.2, 'red', { until: 3.6 }),
          arc([px(112.8, 470, 575), px(112.8, 700, 470), px(112.8, 980, 520)], 3.4, 0.25, 'lime'),
          ring(px(113.6, 820, 635), 'lime', 4.4, 30),
        ],
      },
      // 15.9–19.0 定格（113.6）：费尔明没有傻站着 —— 推近 → 平移 → 拉开
      {
        type: 'freeze', dur: 3.1, src: 113.6, image: fkey(113.6), H: I3, clock: '肋部前插', exit: true,
        view: [[0, 960, 500, 1.0], [0.9, 800, 560, 1.35], [1.9, 940, 540, 1.35], [3.1, 940, 520, 1.1]],
        items: [
          ring(px(113.6, 820, 635), 'lime', 0.1, 30), ring(px(113.6, 990, 610), 'red', 0.25, 30),
          tag(113.6, 760, 470, '费尔明 · 没在原地等球', 0.5, 'lime'),
          { type: 'run', thin: true, points: [px(113.6, 820, 635), px(113.6, 950, 640), px(113.6, 1120, 600)], color: 'lime', at: 1.4, dur: 0.5 },
          tag(113.6, 1150, 520, '中卫视野盲区', 1.7, 'red'),
        ],
      },
      // 19.0–22.4 慢放：像幽灵一样，肋部前插
      {
        type: 'play', dur: 3.4, from: 113.6, to: 115.0, warm: true, track: 'tG1', view: VW,
        items: [
          halo(F1, 'lime', 0.05, 34),
          { type: 'trail', thin: true, keys: F1.keys, color: 'lime', at: 0.2, dur: 0.3 },
          pass(px(113.6, 680, 610), px(113.85, 820, 628), 0.3),
          box([[114.2, 900, 600], [114.2, 1120, 580], [114.2, 1150, 690], [114.2, 920, 710]], 1.3, 'lime'),
          arc([px(114.3, 850, 630), px(114.3, 960, 610), px(114.3, 1080, 640)], 2.0, 0.2, 'lime'),
        ],
      },
                  // 22.4–27.4 战术板①（镜头内切换 + 动态推演）：假设一 中卫跟出去 → 身后空了；回放；假设二 不跟 → 费尔明接球直接打穿
      {
        type: 'board', dur: 5.0, image: fkey(115.0), clock: '送命题', camera: KC1, inShot: true,
        timing: { fadeIn: 0.6, back: 0.6 }, path: FIX(5.0), view: VW, figScale: 0.95,
        players: [
          { id: 'fermin', p: [36.8, -2.4], team: 'home', tag: '费尔明', hl: true, hlAt: 0.7, face: [1, 0.1],
            move: [[0.9, 36.8, -2.4], [1.9, 42.6, -1.2], [2.7, 42.6, -1.2], [3.0, 36.8, -2.4, 'reset'], [3.2, 36.8, -2.4], [4.0, 42.8, -1.0], [4.2, 42.8, -1.0], [4.4, 36.8, -2.4, 'reset']] },
          ...[[38.6, -15.9], [39.9, -11.1], [36.8, 8.1], [37.6, 16.6]].map((p) => ({ p, team: 'home', face: [1, 0] })),
          { id: 'cb', p: [39.4, -2.9], team: 'away', tag: '中卫', hl: true, hlAt: 1.0, face: [-1, 0],
            move: [[1.1, 39.4, -2.9], [1.9, 42.2, -2.4], [2.7, 42.2, -2.4], [3.0, 39.4, -2.9, 'reset']] },
          ...[[31.2, -10.2], [34.9, -10.1], [33.3, -1.7], [36.2, -3.6], [34.4, 2.5], [39.8, -7.8], [40.4, 3.8], [48.1, -1.5]].map((p) => ({ p, team: 'away', face: [-1, 0] })),
        ],
        ballMove: [[0, 35.4, -4.0], [3.3, 35.4, -4.0], [3.9, 42.4, -1.3], [4.2, 42.4, -1.3], [4.4, 35.4, -4.0]],
        items: [
          { type: 'footring', center: 'fermin', r: 0.8, color: 'lime', at: 0.7, dur: 0.3 },
          { type: 'label', anchor: [42.6, -1.2], text: '跟出去', color: 'red', at: 1.2, dy: -150, dx: 40, until: 2.7 },
          { type: 'zone', points: [[37.8, -5.2], [41, -5.2], [41, -0.6], [37.8, -0.6]], color: 'red', fill: 0.2, at: 1.9, dur: 0.3, until: 2.75 },
          { type: 'label', anchor: [39.4, -2.9], text: '身后 · 千疮百孔', color: 'red', at: 2.0, dy: 90, dx: -40, until: 2.75 },
          { type: 'label', anchor: [39.4, -2.9], text: '不跟', color: 'red', at: 3.2, dy: -150, dx: -60, until: 4.3 },
          { type: 'label', anchor: [42.8, -1.0], text: '舒服接球 · 直接打穿', color: 'lime', at: 3.8, dy: -140, dx: 80, until: 4.3 },
        ],
      },
      // 27.4–29.2 回到同一镜头继续慢放：跟不跟？
      {
        type: 'play', dur: 1.8, from: 115.0, to: 115.33, warm: true, track: 'tG1', view: VW,
        items: [halo(F1, 'lime', 0.0, 34, { dur: 0.01 }), { type: 'trail', thin: true, keys: F1.keys, color: 'lime', at: 0, dur: 0.01 }],
      },
      
      // 29.2–32.0 定格（115.33）：不跟？这不就完了 → 舒服接球
      {
        type: 'freeze', dur: 2.8, src: 115.33, image: fkey(115.33), H: I3, clock: '舒服接球', exit: true,
        view: [[0, 960, 500, 1.0], [0.8, 1000, 600, 1.3], [1.8, 1050, 600, 1.3], [2.8, 1000, 560, 1.12]],
        items: [tag(115.33, 1150, 420, '费尔明 · 舒服接球', 0.3, 'lime')],
      },
      // 33.6–35.6 慢放：抢在奥布拉克倒地前推射死角（同一镜头到入网）
      {
        type: 'play', dur: 3.6, from: 115.33, to: 116.3, warm: true, track: 'tG1', view: VW,
        shots: [{ kick: 115.38, net: 115.8 }],
        items: [
          halo(F1, 'lime', 0.0, 40, { dur: 0.01 }),
          pass(px(115.4, 790, 682), px(115.6, 1500, 610), 0.15, { arrow: true }),
          { type: 'zone', points: GOAL1.map((p) => px(...p)), color: 'lime', fill: 0.28, at: 0.5, dur: 0.3 },
        ],
      },

      // 35.6–40.5 反超球远景：下半场，空间阅读
      {
        type: 'play', dur: 4.9, from: 150.9, to: 153.6, track: 'tG2b', view: VW,
        items: [
          arc([px(152.5, 1640, 760), px(152.5, 1500, 560), px(152.5, 1250, 470)], 1.2, -0.25, 'lime'),
          box([[152.5, 300, 520], [152.5, 900, 520], [152.5, 820, 720], [152.5, 160, 720]], 2.8, 'red'),
        ],
      },
      // 40.5–44.1 慢放：弱侧推进，马竞整条防线往门前收缩
      {
        type: 'play', dur: 6.1, from: 153.6, to: 154.9, warm: true, track: 'tG2', view: VW,
        items: [
          halo(A2, 'lime', 0.1, 36),
          { type: 'trail', thin: true, keys: A2.keys, color: 'lime', at: 0.3, dur: 0.3 },
          ...[[154.0, 560, 610], [154.0, 760, 560], [154.0, 400, 700]].map((p, i) => ({ type: 'run', thin: true, points: [px(...p), px(p[0], p[1] - 160, p[2] + 10)], color: 'red', at: 1.0 + 0.2 * i, dur: 0.4 })),
          box([[154.6, 640, 560], [154.6, 860, 540], [154.6, 900, 640], [154.6, 660, 660]], 2.2, 'lime'),
        ],
      },
      
                  // 46.6–51.1 战术板②（镜头内切换 + 动态推演）：防线一起往门前缩，费尔明冲两步急停、退半步 → 身前真空 → 接球起脚
      {
        type: 'board', dur: 4.5, image: fkey(154.9), clock: '退半步', camera: KC2, inShot: true,
        timing: { fadeIn: 0.6, back: 0.6 }, path: FIX(4.5), view: VW, figScale: 0.95,
        players: [
          { id: 'fermin', p: [-46.7, -9.3], team: 'home', tag: '费尔明', hl: true, hlAt: 0.7, face: [-1, 0.2],
            move: [[0.8, -46.7, -9.3], [1.4, -49.0, -9.9], [1.6, -49.0, -9.9], [2.2, -46.4, -9.0], [3.6, -46.4, -9.0], [3.9, -46.7, -9.3, 'reset']] },
          ...[[-45.5, 0.8], [-44.1, -0.6], [-41.2, -26.1], [-36.3, -16.7], [-27.5, -1.3]].map((p) => ({ p, team: 'home', face: [-1, 0] })),
          ...[[-44.2, -11.4], [-39.8, -8.6], [-41.4, -0.2]].map((p, i) => ({ id: 'd' + i, p, team: 'away', face: [-1, 0],
            move: [[0.8, p[0], p[1]], [1.9, p[0] - 4.2, p[1] + (i === 0 ? 1.5 : 0)], [3.6, p[0] - 4.2, p[1] + (i === 0 ? 1.5 : 0)], [3.9, p[0], p[1], 'reset']] })),
          ...[[-49.3, -2.6], [-48.5, -5.9], [-44.4, -22.7], [-38.0, -20.8], [-31.2, -18.0]].map((p) => ({ p, team: 'away', face: [-1, 0] })),
        ],
        ballMove: [[0, -38.5, -17.5], [2.5, -38.5, -17.5], [3.0, -46.0, -8.8], [3.15, -46.0, -8.8], [3.5, -52.4, -2.0], [3.7, -52.4, -2.0], [3.9, -48.6, -7.5]],
        items: [
          { type: 'footring', center: 'fermin', r: 0.8, color: 'lime', at: 0.7, dur: 0.3 },
          { type: 'label', anchor: 'd2', text: '防线 · 往门前缩', color: 'red', at: 1.0, dy: 90, dx: 120, until: 2.3 },
          { type: 'zone', points: [[-48.6, -11.5], [-44.8, -11.5], [-44.8, -6.8], [-48.6, -6.8]], color: 'lime', fill: 0.18, at: 2.2, dur: 0.3, until: 3.7 },
          { type: 'label', anchor: 'fermin', text: '退半步 · 真空起脚区', color: 'lime', at: 2.3, dy: -170, dx: 60, until: 3.7 },
        ],
      },
      // 51.1–52.0 回到同一镜头继续
      {
        type: 'play', dur: 0.9, from: 154.9, to: 155.1, warm: true, track: 'tG2', view: VW,
        items: [halo(A2, 'lime', 0.0, 40, { dur: 0.01 })],
      },
      // 51.1–53.9 近景慢放：主动回撤要球
      {
        type: 'play', dur: 1.4, from: 161.8, to: 162.6, warm: true, view: V,
        items: [
          ring(px(162.3, 885, 935), 'lime', 0.4, 90),
          arc([px(162.6, 885, 935), px(162.6, 760, 860), px(162.6, 600, 960)], 1.2, 0.25, 'lime'),
        ],
      },
      // 53.9–56.4 定格（163.3）：给自己挤出真空起脚地带
      {
        type: 'freeze', dur: 3.0, src: 163.3, image: fkey(163.3), H: I3, clock: '真空地带', exit: true,
        view: [[0, 960, 540, 1.0], [0.9, 1250, 700, 1.3], [1.9, 1000, 760, 1.3], [3.0, 960, 640, 1.08]],
        items: [
          ring(px(163.3, 860, 960), 'lime', 0.2, 90),
          tag(163.3, 760, 430, '完全真空 · 起脚地带', 0.5, 'lime'),
        ],
      },
      // 56.4–59.3 远景慢放：队友球一到，不停球一剑封喉
      {
        type: 'play', dur: 2.9, from: 155.1, to: 156.0, warm: true, track: 'tG2', view: VW,
        shots: [{ kick: 155.25, net: 155.65 }],
        items: [
          halo(A2, 'lime', 0.0, 40, { dur: 0.01 }),
          pass(px(155.15, 735, 565), px(155.35, 520, 520), 0.25, { arrow: true }),
          { type: 'zone', points: GOAL2.map((p) => px(...p)), color: 'lime', fill: 0.28, at: 0.9, dur: 0.3 },
        ],
      },

      // 59.3–64.51 结尾：慢放第二个进球（近景跟拍，起脚到入网），不加标注
      { type: 'play', dur: 5.21, from: 164.2, to: 167.4, shots: [{ kick: 165.4, net: 167.0 }], view: V },
    ],
  };
}
