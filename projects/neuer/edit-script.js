/*
 * 诺伊尔两连扑（拜仁 vs 罗马 2014-11-05）—— 重做版，4:3，口播 49.2s
 * 结构：开场近景（片头标题） → 战术分析全部用远景（慢放 + 2 个推拉定格 + 2 个黑屏战术板） → 结尾换近景机位回放（无标注）
 * 远景 3.87–9.6s：画面跟踪 'wall'；球员脚下位置逐帧跟踪（D.feet）。坐标 = 当时画面像素。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (arr) => ({ keys: arr });
  const G = K(F.gerv), D13 = K(F.d13), N = K(F.neuer), NA = K(F.nainA), NB = K(F.nainB), NN = K(F.nain);
  // 黑屏战术板：远景 6.1 帧标定（K61.json）+ 画面跟踪 'wall' 换算到 5.9 / 7.8 的机位
  const KCAM59 = [-9.4423, 52.3612, 7.6434, -57.465, -5.7795, 4872.4772, 0.0022];
  const KCAM78 = [-9.4423, 52.3612, 7.6434, -53.1421, -7.4562, 5614.7235, 0.006];
  const at = (k, t) => { const a = k.keys; let b = a[0]; for (const x of a) if (x[0] <= t) b = x; return { keys: [[b[0], b[1], b[2]]] }; };
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (center, color, a, extra = {}) => ({ type: 'footring', center, r: 34, color, at: a, dur: 0.35, ...extra });
  const route = (k, color, a, extra = {}, from = -1) => ({ type: 'trail', thin: true, keys: k.keys.filter((x) => x[0] >= from), color, at: a, dur: 0.3, ...extra });
  const wideView = [[0, 960, 600, 1.0]];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1526, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    chromeH: 178,   // 顶栏加高，黑条盖住右上角 UEFA 台标
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '为什么说诺伊尔不是门将', line2: '只能算后防线上的“清道夫”？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 3.6,
    },
    slow: [
      { dir: 'slowWW', start: 3.8, fps: 150, count: 877 },
      { dir: 'slowR1', start: 15.15, fps: 90, count: 84 },
      { dir: 'slowR3', start: 16.4, fps: 90, count: 170 },
      { dir: 'slowR2', start: 23.55, fps: 90, count: 167 },
    ],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start, text: v.text })),
    segments: [
      // ① 0–3.91 开场：近景，片头标题
      { type: 'play', dur: 3.91, from: 11.6, to: 15.15, view: [[0, 820, 540, 1.0], [3.91, 860, 540, 1.05]] },

      // ② 3.91–7.47 罗马反击、热尔维尼奥单刀（远景慢放，唯一转场）
      {
        type: 'play', dur: 3.56, from: 3.87, to: 4.9, wipe: true, track: 'wall', view: wideView,
        items: [
          ring(G, 'red', 0.1), route(G, 'red', 0.2),
          ring(D13, 'lime', 0.3), ring(N, 'lime', 0.5), ring(NA, 'red', 0.7),
          { type: 'label', anchor: G, text: '热尔维尼奥 · 单刀', color: 'red', at: 0.6, dy: -170, dx: -60 },
        ],
      },
      // ③ 7.47–9.19 突入禁区
      {
        type: 'play', dur: 1.72, from: 4.9, to: 5.4, track: 'wall', view: wideView,
        items: [
          ring(G, 'red', 0, { dur: 0.01 }), route(G, 'red', 0, { dur: 0.01 }, 4.3), ring(N, 'lime', 0, { dur: 0.01 }), ring(NA, 'red', 0, { dur: 0.01 }),
          { type: 'pass', thin: true, points: [G, at(N, 5.4)], color: 'red', arrow: false, at: 0.2, dur: 0.6 },
          { type: 'label', anchor: G, text: '突入禁区', color: 'red', at: 0.2, dy: -170, dx: -40 },
        ],
      },
      // ④ 9.19–12.36 定格①：诺伊尔第一反应，没有弃门出击（推近两人 → 移到诺伊尔 → 拉开）
      {
        type: 'freeze', dur: 3.17, src: 5.4, image: fkey(5.4), H: I3, clock: '两连扑', exit: true,
        view: [[0, 960, 600, 1.0], [0.9, 820, 600, 1.42], [1.9, 860, 570, 1.45], [3.17, 900, 610, 1.15]],
        items: [
          ring(at(N, 5.4), 'lime', 0.1), ring(at(G, 5.4), 'red', 0.2),
          { type: 'pass', thin: true, points: [at(G, 5.4), at(N, 5.4)], color: 'red', arrow: false, at: 0.3, dur: 0.5 },
          { type: 'label', anchor: at(N, 5.4), text: '诺伊尔 · 没有弃门出击', at: 0.6, dy: -170, dx: 80 },
        ],
      },
      // ⑤ 12.36–14.0 守在近角，保持封堵角度（远景慢放）
      {
        type: 'play', dur: 1.64, from: 5.4, to: 5.9, warm: true, track: 'wall', view: wideView,
        items: [
          ring(N, 'lime', 0.05), route(N, 'lime', 0.1, {}, 5.4), ring(G, 'red', 0.05), route(G, 'red', 0.1, {}, 5.0),
          { type: 'pass', thin: true, points: [G, N], color: 'red', arrow: false, at: 0.2, dur: 0.4 },
        ],
      },
      // 14.0–16.5 黑屏战术板①（远景 5.9 同机位长出 → 俯视）：射门角度三角，诺伊尔站在角度中间
      {
        type: 'board', style: 'dots', dur: 2.5, image: fkey(5.9), clock: '封堵角度', camera: KCAM59,
        timing: { fadeIn: 0.35, rise: 0.7, hold: 0.9, back: 0.55 },
        top: { x: -47, y: 4, h: 55, zoom: 0.45 },
        view: [[0, 960, 600, 1.0], [0.35, 960, 600, 1.0], [1.05, 960, 540, 1.0], [1.95, 960, 540, 1.0], [2.5, 960, 600, 1.0]],
        players: [
          ...[[-43.4, 19.4], [-46.0, 13.5], [-45.3, 11.8], [-45.0, 8.3], [-45.7, 6.1], [-42.2, 11.1], [-44.3, -0.7]].map((p) => ({ p, team: 'home' })),
          { p: [-51.0, 4.1], team: 'home', num: 1 },
          ...[[-44.1, 22.2], [-43.3, 7.0], [-42.5, -7.5]].map((p) => ({ p, team: 'away' })),
          { p: [-48.3, 10.3], team: 'away', num: 27 },
          { p: [-31.2, 14.3], team: 'away', num: 4 },
        ],
        items: [
          { type: 'zone', points: [[-48.3, 10.3], [-52.5, 3.66], [-52.5, -3.66]], color: 'red', fill: 0.18, at: 1.05, dur: 0.35 },
          { type: 'footring', center: [-51.0, 4.1], r: 1.0, color: 'lime', at: 1.15, dur: 0.3 },
          { type: 'label', anchor: [-51.0, 4.1], text: '诺伊尔 · 封住射门角度', at: 1.3, dy: -120, dx: 60 },
        ],
      },
      // ⑦ 16.5–20.11 推射 → 诺伊尔倒地用腿挡出（远景慢放，同一镜头）
      {
        type: 'play', dur: 3.61, from: 5.9, to: 6.8, warm: true, track: 'wall', view: wideView,
        shots: [{ kick: 6.4, block: 6.5 }],
        items: [
          ring(N, 'lime', 0.05), route(N, 'lime', 0.1, {}, 5.9), ring(G, 'red', 0.05, { until: 2.6 }),
          { type: 'label', anchor: G, text: '热尔维尼奥 · 起脚推射', color: 'red', at: 0.6, dy: -170, dx: -80, until: 2.0 },
          { type: 'label', anchor: N, text: '迅速倒地 · 用腿挡出', at: 2.4, dy: -170, dx: 100 },
        ],
      },
      // ⑧a 20.11–21.9 纳因戈兰高速跟进（远景慢放）
      {
        type: 'play', dur: 1.79, from: 6.8, to: 7.8, track: 'wall', view: wideView,
        items: [
          ring(N, 'lime', 0, { dur: 0.01 }),
          ring(NN, 'red', 0.3), route(NN, 'red', 0.4, {}, 6.9),
          { type: 'label', anchor: NN, text: '纳因戈兰 · 高速跟进', color: 'red', at: 0.6, dy: -170, dx: -60 },
        ],
      },
      // 21.9–24.3 黑屏战术板②（远景 7.8 同机位长出 → 俯视）：大半个球门空着
      {
        type: 'board', style: 'dots', dur: 2.4, image: fkey(7.8), clock: '空门', camera: KCAM78,
        timing: { fadeIn: 0.35, rise: 0.7, hold: 0.8, back: 0.55 },
        top: { x: -44, y: 4, h: 55, zoom: 0.42 },
        view: [[0, 960, 600, 1.0], [0.35, 960, 600, 1.0], [1.05, 960, 540, 1.0], [1.85, 960, 540, 1.0], [2.4, 960, 600, 1.0]],
        players: [
          ...[[-42.0, 17.4], [-50.5, 6.8], [-48.7, 6.2], [-45.2, 10.8], [-48.1, 2.0], [-45.2, 4.5]].map((p) => ({ p, team: 'home' })),
          { p: [-51.4, 4.8], team: 'home', num: 1 },
          ...[[-41.9, 20.9], [-56.2, 4.4], [-45.8, 1.8], [-43.2, -1.3]].map((p) => ({ p, team: 'away' })),
          { p: [-32.5, 11.8], team: 'away', num: 4 },
        ],
        items: [
          { type: 'zone', points: [[-32.5, 11.8], [-52.5, 3.66], [-52.5, -3.66]], color: 'red', fill: 0.18, at: 1.05, dur: 0.35 },
          { type: 'footring', center: [-51.4, 4.8], r: 1.0, color: 'lime', at: 1.15, dur: 0.3 },
          { type: 'label', anchor: [-52.5, -1.5], text: '大半个球门 · 空着', color: 'red', at: 1.3, dy: -110, dx: 120 },
        ],
      },
      // ⑧b 24.3–25.1 迎球怒射前（远景慢放）
      {
        type: 'play', dur: 0.8, from: 7.8, to: 8.1, track: 'wall', view: wideView,
        items: [ring(N, 'lime', 0, { dur: 0.01 }), ring(NB, 'red', 0, { dur: 0.01 })],
      },
      // ⑨ 25.1–29.31 定格②：一般门将需要起身调整（推近诺伊尔 → 移到纳因戈兰 → 拉开看射门线）
      {
        type: 'freeze', dur: 4.21, src: 8.1, image: fkey(8.1), H: I3, clock: '两连扑', exit: true,
        view: [[0, 960, 600, 1.0], [1.0, 560, 600, 1.42], [2.0, 560, 600, 1.42], [3.1, 1280, 700, 1.32], [4.21, 960, 640, 1.06]],
        items: [
          ring(at(N, 8.1), 'lime', 0.1),
          { type: 'label', anchor: at(N, 8.1), text: '一般门将 · 需要起身调整', at: 0.9, dy: -250, dx: 60, until: 2.25, fixed: true },
          ring(at(NB, 8.1), 'red', 2.2),
          { type: 'pass', thin: true, points: [at(NB, 8.1), at(N, 8.1)], color: 'red', at: 2.6, dur: 0.6 },
        ],
      },
      // ⑩ 29.31–33.95 二次起跳（远景慢放，起跳瞬间停顿）
      {
        type: 'play', dur: 4.64, track: 'wall', warm: true, view: wideView,
        ramp: [[0, 8.1], [4.04, 8.86], [4.64, 8.86]], hold: { at: 4.04 },
        shots: [{ kick: 8.25, block: 8.85 }],
        items: [
          ring(N, 'lime', 0.05), route(N, 'lime', 0.1, {}, 8.1), ring(NB, 'red', 0.05, { until: 2.6 }),
          { type: 'pass', thin: true, points: [at(NB, 8.25), at(N, 8.85)], color: 'red', at: 0.8, dur: 1.2 },
          { type: 'label', anchor: N, text: '像弹簧 · 二次起跳', at: 2.0, dy: -170, dx: 100 },
        ],
      },
      // ⑪ 33.95–37.38 用身体封出底线（远景慢放）
      {
        type: 'play', dur: 3.43, from: 8.86, to: 9.6, track: 'wall', view: wideView,
        shots: [{ block: 8.9 }],
        items: [
          ring(N, 'lime', 0, { dur: 0.01, until: 1.8 }), route(N, 'lime', 0.1, { until: 1.8 }, 8.86),
          { type: 'label', anchor: at(N, 9.2), text: '身体封堵 · 挡出底线', at: 0.4, dy: -170, dx: 100 },
        ],
      },

      // ⑫ 37.38–49.2 结尾升华：换近景机位回放，不加标注
      { type: 'play', dur: 3.2, from: 15.2, to: 18.2, shots: [{ kick: 16.95, block: 17.25 }], view: [[0, 960, 600, 1.0]] },
      { type: 'play', dur: 2.0, from: 23.6, to: 25.4, view: [[0, 1200, 540, 1.0]] },
      { type: 'play', dur: 3.6, from: 29.0, to: 32.4, shots: [{ kick: 31.95 }], view: [[0, 1000, 540, 1.0]] },
      { type: 'play', dur: 3.02, from: 32.6, to: 35.4, shots: [{ block: 33.35 }], view: [[0, 900, 540, 1.0]] },
    ],
  };
}
