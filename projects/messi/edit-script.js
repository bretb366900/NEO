/*
 * 梅西：明明知道他要干什么，身体却不受大脑控制 —— 4:3，口播 70.05s
 * 素材：开场近景 0.9–6.87；大巴黎（客场黄衣）近景跟拍 6.87–9.6 + 主机位远景 9.6–12.93（标定 KW @9.65）；
 *       对位路易斯 22.0–25.67（中近景）+ 反打 25.77–26.6；曼城：边路推进 32.0–36.87（中景，米尔纳 7 号）+ 底线穿裆 28.77–31.9（近景）；
 *       庆祝近景 49–59（结尾）。
 * 3 个进球各一个立牌小人战术板（3 × 3.5s = 15%）：大巴黎用标定机位；路易斯 / 米尔纳只有中近景，用示意机位 + 估计站位。
 */
export function buildScript(D) {
  // 口播整体延后 0.4s（voice48.wav 前面补静音，原始文件 voice48_orig.wav）：每个镜头先出、解说后到，不抢镜头
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const MP = K(F.messiP), D22 = K(F.d22P), MW = K(F.messiW), NW = K(F.mateW), MA = K(F.messiA), ML = K(F.milA), FE = K(F.ferA);
  const at = (k, t) => { const a = k.keys; let b = a[0]; for (const x of a) if (x[0] <= t + 1e-6) b = x; return { keys: [[b[0], b[1], b[2]]] }; };
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const route = (k, color, a, from, x = {}) => ({ type: 'trail', thin: true, keys: k.keys.filter((p) => p[0] >= from), color, at: a, dur: 0.3, ...x });
  const label = (anchor, text, a, color = 'lime', x = {}) => ({ type: 'label', anchor, text, color, at: a, dy: -200, dx: 60, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const V = [[0, 960, 540, 1.0]];
  // 战术板：大巴黎主机位 9.65 帧标定（KW.json），球员 = 标定换算的球场米（进攻方向 +x）
  const KCAM = [-0.0401, 75.6022, 20.0035, 29.795, -1.5112, 5488.9147, 0.0024];
  const MESSI = [30.6, -2.8], MATE = [33.1, -12.8];
  const BOX = [[29.9, -2.5], [29.0, -8.0], [27.3, -5.2], [31.9, -12.4]];
  // 路易斯 / 米尔纳两段只有中近景，无法标定：战术板用示意机位 + 按画面估计的相对站位（交付时注明）
  const CAM_L = [5.01, 40, 10, 5, 5, 4990, 0];
  const CAM_M = [28, -22, 10, 43, -27, 2565, 0];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1789, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    chromeH: 178,   // 顶栏加高，盖住右上角 UEFA 台标
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '防守最绝望的不是被生吃', line2: '而是身体不受大脑控制',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 5.6,
    },
    // 近景 / 中景慢放不补帧（补帧会花）：直接用原片帧拉长；只有远景 slowW 保留补帧
    slow: [
      { dir: 'slowP', start: 6.9, fps: 90, count: 236 },
      { dir: 'slowW', start: 9.62, fps: 90, count: 258 },
      { dir: 'slowL2', start: 22.0, fps: 150, count: 420 },   // 只用到 24.8；之后镜头快速横摇，补帧会拖影，用原片
      { dir: 'slowR2', start: 26.1, fps: 90, count: 121 },
      { dir: 'slowA', start: 32.0, fps: 90, count: 433 },
      // 穿裆 / 倒地段：人体快速翻滚补帧会糊，0.47 倍直接用原片（每帧约停两帧）
    ],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start, end: v.end, text: v.text })),
    segments: [
      // 0–6.49 片头：近景梅西 → 禁区内持球（不剧透）
      { type: 'play', dur: 2.7, from: 0.9, to: 3.5, view: [[0, 960, 540, 1.0], [2.7, 960, 540, 1.04]] },
      { type: 'play', dur: 3.79, from: 3.55, to: 6.85, view: V },

      // 6.49–9.32 大巴黎：弧顶拿球（唯一转场），正常速度看一遍
      { type: 'play', dur: 2.83, from: 6.9, to: 9.55, wipe: true, view: V },

      // 9.32–12.82 战术板①（立牌小人，标定机位）：防守盒子站得死死的 → 梅西往人堆里带
      {
        type: 'board', dur: 3.5, image: fkey(9.65), clock: '防守盒子', camera: KCAM,
        timing: { fadeIn: 0.4, back: 0.7 },
        path: [[0, 'photo'], [0.4, 'photo'], [1.15, { x: 31, y: -6, elev: 60, azim: -20, dist: 55, width: 30 }],
               [2.0, { x: 31, y: -6.5, elev: 58, azim: -26, dist: 55, width: 29 }], [2.8, { x: 32, y: -6, elev: 40, azim: -60, dist: 40, width: 22 }], [3.5, 'photo']],
        view: V,
        players: [
          { p: MESSI, team: 'home', tag: '梅西', hl: true, hlAt: 1.0, stride: 0.4, face: [1, -0.3] },
          { p: MATE, team: 'home', face: [1, 0] }, { p: [26.8, -6.0], team: 'home', face: [1, 0] }, { p: [34.2, 8.0], team: 'home', face: [1, 0] },
          ...BOX.map((p) => ({ p, team: 'away', face: [-1, 0] })),
          { p: [36.4, -8.0], team: 'away', face: [-1, 0] }, { p: [36.1, 0.8], team: 'away', face: [-1, 0] }, { p: [36.4, 6.6], team: 'away', face: [-1, 0] },
        ],
        items: [
          { type: 'footring', center: MESSI, r: 0.9, color: 'lime', at: 1.0, dur: 0.3 },
          { type: 'zone', points: [[27.3, -5.2], [29.0, -8.0], [31.9, -12.4], [31.2, -1.6], [29.9, -2.5]], color: 'red', fill: 0.16, at: 1.15, dur: 0.35 },
          { type: 'label', anchor: [29.5, -9.5], text: '防守盒子 · 站得死死的', color: 'red', at: 1.3, dy: -90, dx: 0 },
          { type: 'run', thin: true, points: [MESSI, [32.5, -6.5]], color: 'lime', at: 2.2, dur: 0.4 },
          { type: 'label', anchor: [32.5, -6.5], text: '不硬突 · 往人堆里带', color: 'lime', at: 2.4, dy: -110, dx: 40 },
        ],
      },

      // 12.82–19.85 近景跟拍慢放：主动往人堆里带，摆出单干架势，把防守重心吸过来
      {
        type: 'play', dur: 7.03, from: 6.9, to: 9.55, warm: true, track: 'tP', view: V,
        items: [
          ring(MP, 'lime', 0.6, 60, { until: 6.3 }), route(MP, 'lime', 0.7, 7.4, { until: 6.3 }), ring(D22, 'red', 0.8, 60),
          label(MP, '主动 · 往人堆里带', 2.9, 'lime', { until: 4.2 }),
          label(MP, '单干架势', 4.35, 'lime', { until: 5.2 }),
          { type: 'run', thin: true, points: [at(D22, 8.6), at(MP, 8.6)], color: 'red', at: 5.3, dur: 0.5 },
          label(D22, '防守重心 · 被吸过来', 5.4, 'red', { dx: 60 }),
        ],
      },
      // 19.85–22.02 主机位慢放：突然送出短传，再插上
      {
        type: 'play', dur: 2.17, from: 9.65, to: 10.3, warm: true, track: 'tW', view: V,
        items: [
          ring(MW, 'lime', 0.05, 30), ring(NW, 'lime', 0.15, 30),
          { type: 'pass', thin: true, points: [at(MW, 9.8), at(NW, 10.0)], color: 'lime', at: 0.6, dur: 0.4 },
          route(MW, 'lime', 1.0, 9.9),
          label(MW, '短传 · 再插上', 0.7, 'lime', { dx: -40, dy: 120 }),
        ],
      },
      // 22.02–24.62 定格（主机位 10.3）：防守盒子瞬间被撕裂 —— 推近 → 平移 → 拉开
      {
        type: 'freeze', dur: 2.6, src: 10.3, image: fkey(10.3), H: I3, clock: '撕裂盒子', exit: true,
        view: [[0, 960, 540, 1.0], [0.8, 860, 420, 1.35], [1.7, 980, 430, 1.35], [2.6, 960, 480, 1.1]],
        items: [
          ring(px(10.3, 790, 500), 'lime', 0.05, 30), ring(px(10.3, 830, 388), 'lime', 0.1, 30),
          { type: 'run', thin: true, points: [px(10.3, 790, 500), px(10.3, 1010, 470), px(10.3, 1250, 440)], color: 'lime', at: 0.5, dur: 0.5 },
          tag(10.3, 1180, 330, '盒子 · 瞬间撕裂', 0.7, 'lime'),
        ],
      },
      // 24.62–26.64 主机位：吃下盲区空间，同一镜头播到球进网
      {
        type: 'play', dur: 2.02, from: 10.3, to: 12.0, warm: true, view: V,
        shots: [{ kick: 11.25, net: 11.95 }],
        items: [tag(10.6, 1100, 300, '吃下 · 盲区空间', 0.2, 'lime', { until: 1.6 })],
      },

      // 26.64–28.46 对位路易斯（中近景，只用标签）
      {
        type: 'play', dur: 1.82, from: 22.0, to: 22.8, view: V,
        items: [tag(23.0, 700, 260, '对位 · 路易斯', 0.9, 'red')],
      },
      // 28.46–32.63 慢放：路易斯的转身 / 梅西零假动作
      {
        type: 'play', dur: 4.17, from: 22.8, to: 24.25, warm: true, view: V,
        items: [
          tag(23.2, 640, 230, '路易斯 · 转身', 0.2, 'red', { until: 1.8 }),
          tag(23.9, 1450, 230, '零假动作', 2.0, 'lime'),
        ],
      },
      // 32.63–36.13 战术板②（立牌小人，示意站位）：沉肩视线诱导 → 路易斯降速封堵 → 真正的提速变向
      {
        type: 'board', dur: 3.5, image: fkey(24.2), clock: '视线诱导', camera: CAM_L,
        timing: { fadeIn: 0.4, back: 0.7 },
        path: [[0, 'photo'], [0.4, 'photo'], [1.15, { x: 6, y: 5.5, elev: 62, azim: 0, dist: 40, width: 16 }],
               [2.0, { x: 6, y: 5.5, elev: 60, azim: -8, dist: 40, width: 15 }], [2.8, { x: 6.5, y: 4.8, elev: 34, azim: 90, dist: 30, width: 15 }], [3.5, 'photo']],
        view: V,
        players: [
          { p: [4, 6], team: 'home', tag: '梅西', hl: true, hlAt: 1.0, stride: 0.45, face: [1, 0.2], ghost: [[5.2, 4.6], [6.4, 3.6], [7.6, 3.0]], ghostAt: 2.25 },
          { p: [7, 5.2], team: 'away', tag: '路易斯', hl: true, hlAt: 1.1, face: [-1, 0.1] },
          { p: [11, 9], team: 'away', face: [-1, 0] }, { p: [0.5, 9], team: 'home', face: [1, 0] },
        ],
        items: [
          { type: 'footring', center: [4, 6], r: 0.8, color: 'lime', at: 1.0, dur: 0.3 },
          { type: 'footring', center: [7, 5.2], r: 0.8, color: 'red', at: 1.1, dur: 0.3 },
          { type: 'run', thin: true, points: [[4, 6], [6.5, 8.6]], color: 'lime', at: 1.25, dur: 0.35 },
          { type: 'label', anchor: [6.5, 8.6], text: '沉肩 · 假方向', color: 'lime', at: 1.4, dy: 40, dx: 0, until: 2.1 },
          { type: 'run', thin: true, points: [[7, 5.2], [6.7, 6.6]], color: 'red', at: 1.7, dur: 0.3 },
          { type: 'label', anchor: [7, 5.2], text: '路易斯 · 降速封堵', color: 'red', at: 1.8, dy: -150, dx: 110, until: 2.15 },
          { type: 'run', thin: true, points: [[4, 6], [6, 4.2], [9.5, 2.6]], color: 'lime', at: 2.2, dur: 0.35 },
          { type: 'label', anchor: [9.5, 2.6], text: '真方向 · 提速变向', color: 'lime', at: 2.35, dy: -120, dx: 0 },
        ],
      },
      // 36.13–37.70 慢放：路易斯吓得降速想封堵
      {
        type: 'play', dur: 1.57, from: 24.25, to: 24.8, warm: true, view: V,
        items: [tag(24.5, 520, 280, '降速 · 想封堵', 0.2, 'red')],
      },
      // 37.70–40.60 定格（24.8）：重心刚一落地
      {
        type: 'freeze', dur: 2.9, src: 24.8, image: fkey(24.8), H: I3, clock: '重心落地', exit: true,
        view: [[0, 960, 540, 1.0], [0.8, 520, 640, 1.3], [1.8, 820, 660, 1.3], [2.9, 900, 560, 1.08]],
        items: [
          ring(px(24.8, 380, 1030), 'red', 0.1, 80),
          tag(24.8, 420, 420, '路易斯 · 重心刚落地', 0.4, 'red'),
          { type: 'run', thin: true, points: [px(24.8, 1080, 990), px(24.8, 1500, 900)], color: 'lime', at: 1.6, dur: 0.5 },
          tag(24.8, 1470, 760, '梅西 · 准备提速', 1.8, 'lime'),
        ],
      },
      // 40.60–42.43 慢放：梅西瞬间提速变向
      {
        type: 'play', dur: 1.83, from: 24.8, to: 26.05, warm: true, view: V,
        items: [tag(25.1, 1300, 300, '瞬间 · 提速变向', 0.2, 'lime')],
      },
      // 42.43–45.25 反打慢放：这不就完了？直接被钉在原地
      {
        type: 'play', dur: 2.82, from: 26.13, to: 27.45, view: V,
        items: [tag(25.9, 560, 360, '路易斯 · 钉在原地', 0.6, 'red')],
      },

      // 45.25–47.85 曼城边路（中景）：最炸裂的瞬间，米尔纳回追
      {
        type: 'play', dur: 2.6, from: 33.0, to: 34.6, track: 'tA', view: V,
        items: [
          ring(MA, 'lime', 0.1, 70), route(MA, 'lime', 0.2, 33.0), ring(ML, 'red', 0.4, 70),
          label(ML, '米尔纳 · 想封外线', 1.4, 'red', { dx: 60, dy: -320 }),
        ],
      },
      // 47.85–49.85 定格（34.6）：推近米尔纳 → 平移到梅西 → 拉开
      {
        type: 'freeze', dur: 2.0, src: 34.6, image: fkey(34.6), H: I3, clock: '提前放铲', exit: true,
        view: [[0, 960, 540, 1.0], [0.6, 1350, 620, 1.3], [1.3, 1000, 640, 1.3], [2.0, 960, 560, 1.06]],
        items: [
          ring(at(ML, 34.6), 'red', 0.1, 70), ring(at(MA, 34.6), 'lime', 0.2, 70), ring(at(FE, 34.6), 'red', 0.3, 70),
          tag(34.6, 1500, 560, '米尔纳 · 提前放铲', 0.3, 'red'),
          tag(34.6, 860, 560, '梅西 · 夹缝中', 1.1, 'lime'),
        ],
      },
      // 49.85–53.35 战术板③（立牌小人，示意站位）：防守赌博 → 梅西看穿底牌，右脚一拨穿裆
      {
        type: 'board', dur: 3.5, image: fkey(34.6), clock: '防守赌博', camera: CAM_M,
        timing: { fadeIn: 0.4, back: 0.7 },
        path: [[0, 'photo'], [0.4, 'photo'], [1.15, { x: 44.5, y: -27.5, elev: 64, azim: 10, dist: 35, width: 15 }],
               [2.0, { x: 44.5, y: -27.5, elev: 62, azim: 4, dist: 35, width: 14 }], [2.8, { x: 45, y: -26.8, elev: 32, azim: -40, dist: 26, width: 13 }], [3.5, 'photo']],
        view: V,
        players: [
          { p: [42, -27], team: 'home', tag: '梅西', hl: true, hlAt: 1.0, stride: 0.45, face: [1, 0.1], ghost: [[43.4, -26.2], [44.8, -25.7], [46.2, -25.8]], ghostAt: 2.25 },
          { p: [44.5, -26.6], team: 'away', tag: '米尔纳', hl: true, hlAt: 1.1, face: [-1, -0.3] },
          { p: [40.3, -30.2], team: 'away', face: [1, 0.3] },
        ],
        ball: [43.4, -26.8],
        items: [
          { type: 'footring', center: [42, -27], r: 0.8, color: 'lime', at: 1.0, dur: 0.3 },
          { type: 'footring', center: [44.5, -26.6], r: 0.8, color: 'red', at: 1.1, dur: 0.3 },
          { type: 'run', thin: true, points: [[44.5, -26.6], [44.0, -29.6]], color: 'red', at: 1.25, dur: 0.35 },
          { type: 'label', anchor: [44.0, -29.6], text: '放铲赌博 · 封外线', color: 'red', at: 1.4, dy: -110, dx: 60, until: 2.15 },
          { type: 'pass', thin: true, points: [[43.4, -26.8], [44.5, -26.6], [47.2, -26.2]], color: 'lime', at: 2.2, dur: 0.35 },
          { type: 'label', anchor: [46.2, -25.8], text: '不减速 · 右脚穿裆', color: 'lime', at: 2.35, dy: -130, dx: 0 },
        ],
      },
      // 53.35–55.46 慢放：梅西不减速
      {
        type: 'play', dur: 3.52, from: 35.4, to: 36.85, warm: true, track: 'tA', view: V,
        items: [
          ring(MA, 'lime', 0.05, 70), route(MA, 'lime', 0.1, 35.4), ring(ML, 'red', 0.05, 70),
          label(MA, '看穿底牌 · 不减速', 0.4, 'lime', { dx: -60, dy: -320 }),
        ],
      },
      // 55.46–58.21 底线近景慢放：右脚轻轻一拨
      {
        type: 'play', dur: 1.34, from: 28.78, to: 29.45, view: V,
        items: [tag(29.1, 1480, 230, '右脚 · 轻轻一拨', 0.1, 'lime')],
      },
      // 58.21–61.21 定格（29.45）：极限穿裆
      {
        type: 'freeze', dur: 3.0, src: 29.45, image: fkey(29.45), H: I3, clock: '极限穿裆', exit: true,
        view: [[0, 960, 540, 1.0], [0.8, 560, 720, 1.3], [1.8, 760, 700, 1.3], [3.0, 900, 600, 1.06]],
        items: [
          { type: 'pass', thin: true, points: [px(29.45, 480, 800), px(29.45, 300, 900)], color: 'lime', at: 0.3, dur: 0.4 },
          tag(29.45, 640, 520, '极限 · 穿裆', 0.5, 'lime'),
          tag(29.45, 380, 600, '米尔纳 · 放铲', 1.5, 'red'),
        ],
      },
      // 61.21–66.40 慢放：大脑想刹车，惯性突破极限，劈叉滑出底线
      {
        type: 'play', dur: 5.19, from: 29.45, to: 31.9, warm: true, view: V,
        items: [
          tag(29.7, 1250, 300, '大脑想刹 · 身体刹不住', 0.4, 'red', { until: 1.6 }),
          tag(30.3, 1300, 300, '劈叉 · 滑出底线', 1.8, 'red', { until: 3.4 }),
        ],
      },

      // 66.40–70.05 结尾：梅西庆祝近景，不加标注
      { type: 'play', dur: 4.05, from: 53.6, to: 57.65, view: [[0, 960, 540, 1.0], [4.05, 960, 540, 1.05]] },
    ],
  };
}
