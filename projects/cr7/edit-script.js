/*
 * C罗单车虚晃 vs 马蒂普（2014 欧冠 沙尔克04 v 皇马），4:3，口播 64.06s，带口播字幕
 * 机位：A 主机位远景 16.93–24.4 / B 高机位远景回放 24.4–31.8 / C 侧面远景回放 31.8–39.2
 *       近景：39.2–46.0、46.0–54.0、54.0–63.5（片头 + 结尾用）
 * 战术分析只用远景（A/B/C），光圈 / 路线贴脚；近景放片头和结尾，不加标注。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const CA = K(F.crA), MA_ = K(F.maA), CB = K(F.crB), MB = K(F.maB), CC = K(F.crC), MC = K(F.maC);
  const at = (k, t) => { const a = k.keys; let b = a[0]; for (const x of a) if (x[0] <= t) b = x; return { keys: [[b[0], b[1], b[2]]] }; };
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const route = (k, color, a, from, x = {}) => ({ type: 'trail', thin: true, keys: k.keys.filter((p) => p[0] >= from), color, at: a, dur: 0.3, ...x });
  const label = (anchor, text, a, color = 'lime', x = {}) => ({ type: 'label', anchor, text, color, at: a, dy: -170, dx: 60, ...x });
  const off = (k, t, dx, dy) => { const p = at(k, t).keys[0]; return { keys: [[p[0], p[1] + dx, p[2] + dy]] }; };
  const V = [[0, 960, 540, 1.0]];
  // 黑屏战术板：主机位 21.7 的标定机位（KA 标定 + 画面跟踪换算），球员位置 = 球场米
  const KCAM = [-33.8661, 76.1199, 20.2123, -41.9868, 1.8425, 7029.8153, 0.008];
  const CR = [-35.4, 10.5], MA = [-37.1, 10.0];
  const KCAM1 = [-33.8661, 76.1199, 20.2123, -33.3988, -2.8946, 5160.8003, 0.0003];   // 主机位 19.8
  const CR1 = [-27.2, 10.4], MA1 = [-31.5, 7.4];
  const VA = [[0, 1180, 540, 1.0]];   // 主机位：C罗和马蒂普在画面偏右，4:3 取景右移

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 2480, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '居然有人说C罗踩单车', line2: '全是花架子？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 180, scale: 0.78, out: 4.8,
    },
    slow: [
      { dir: 'slowA', start: 19.0, fps: 90, count: 425 },
      { dir: 'slowB', start: 27.5, fps: 90, count: 384 },
      { dir: 'slowC', start: 36.0, fps: 90, count: 227 },
    ],
    tracks: D.tracks,
    chromeH: 178,   // 顶栏加高，黑条盖住右上角 UEFA 台标
    subtitles: D.vo.map((v) => ({ at: v.start, end: v.end, text: v.text })),
    segments: [
      // 0–5.14 片头：近景（C罗持球，不剧透）
      { type: 'play', dur: 5.14, from: 55.9, to: 61.04, view: [[0, 960, 540, 1.0], [5.14, 960, 540, 1.05]] },

      // 5.14–6.94 主机位远景：禁区一对一（唯一转场）
      {
        type: 'play', dur: 1.8, from: 19.0, to: 19.8, wipe: true, track: 'tA', view: VA,
        items: [
          ring(CA, 'lime', 0.9, 34), ring(MA_, 'red', 1.05, 34),
          label(CA, 'C罗 · 禁区一对一', 1.15, 'lime', { dx: 40 }),
        ],
      },
      // 6.94–9.74 黑屏战术板①（主机位 19.8 同机位长出 → 俯视看全局）：孤立的一对一，身后没有补防
      {
        type: 'board', dur: 2.8, image: fkey(19.8), clock: '一对一', camera: KCAM1,
        timing: { fadeIn: 0.35, rise: 0.75, hold: 1.1, back: 0.6 },
        top: { x: -34, y: 2.5, h: 62, zoom: 0.34 },
        view: [[0, 1180, 540, 1.0], [0.35, 1180, 540, 1.0], [1.1, 960, 540, 1.0], [2.2, 960, 540, 1.0], [2.8, 1180, 540, 1.0]],
        players: [
          ...[[-35.7, -8.1], [-25.2, -13.5]].map((p) => ({ p, team: 'home' })),
          { p: CR1, team: 'home', num: 7 },
          ...[[-33.9, -3.8], [-24.7, -10.0], [-23.2, -7.1], [-18.5, -19.0]].map((p) => ({ p, team: 'away' })),
          { p: MA1, team: 'away', num: 32 },
        ],
        items: [
          { type: 'pass', thin: true, points: [CR1, MA1], color: 'lime', arrow: false, at: 1.1, dur: 0.3 },
          { type: 'zone', points: [[-33.2, 3.5], [-47, 3.5], [-47, 16], [-33.2, 16]], color: 'lime', fill: 0.12, at: 1.2, dur: 0.4 },
          { type: 'label', anchor: [-40, 12], text: '身后空当 · 无人补防', color: 'lime', at: 1.35, dy: 0, dx: 0 },
          { type: 'measure', a: MA1, b: [-33.9, -3.8], color: 'red', at: 1.6, dur: 0.3 },
          { type: 'label', anchor: [-32.7, 1.8], text: '最近队友 · 11米外', color: 'red', at: 1.75, dy: -10, dx: 270 },
        ],
      },
      // 9.74–10.46 降回后同一帧继续：没有用速度硬吃
      {
        type: 'play', dur: 0.72, from: 19.8, to: 20.15, warm: true, track: 'tA', view: VA,
        items: [
          ring(CA, 'lime', 0.02, 34, { dur: 0.15 }), ring(MA_, 'red', 0.02, 34, { dur: 0.15 }),
          label(CA, '不靠速度硬吃', 0.1, 'lime', { dur: 0.25 }),
        ],
      },
      // 10.46–14.29 高机位：连续单车 + 跨步虚晃
      {
        type: 'play', dur: 3.83, from: 27.5, to: 28.6, track: 'tB', view: V,
        items: [
          ring(CB, 'lime', 0.4, 38), ring(MB, 'red', 0.5, 38), route(CB, 'lime', 0.6, 27.8),
          label(CB, '连续单车 · 跨步虚晃', 1.0),
        ],
      },
      // 14.29–17.88 定格：不是为了秀脚法（取 28.6：C罗在画面中部，推近后不顶到顶栏）
      {
        type: 'freeze', dur: 3.59, src: 28.6, image: fkey(28.6), H: I3, clock: '单车虚晃', exit: true,
        // 镜头（推拉）：推近 C罗 → 平移到马蒂普 → 拉开看两人
        view: [[0, 960, 540, 1.0], [0.9, 1060, 430, 1.42], [2.2, 1180, 420, 1.42], [3.59, 1120, 470, 1.12]],
        items: [
          ring(at(CB, 28.6), 'lime', 0.1, 38), ring(at(MB, 28.6), 'red', 0.2, 38),
          { type: 'pass', thin: true, points: [at(CB, 28.6), at(MB, 28.6)], color: 'lime', arrow: false, at: 0.4, dur: 0.4 },
          label(at(CB, 28.6), '不是秀脚法', 0.6, 'lime', { dy: -260, dx: -40 }),
        ],
      },
      // 17.88–22.55 侧面远景：最后一下向右虚晃，右肩下砸，重心极低
      {
        type: 'play', dur: 4.67, from: 36.0, to: 37.4, warm: true, track: 'tC', view: V,
        items: [
          ring(CC, 'lime', 1.0, 45), ring(MC, 'red', 1.1, 45), route(CC, 'lime', 1.2, 36.3),
          label(CC, '向右虚晃 · 右肩下砸', 1.4),
          label(MC, '重心极低', 3.2, 'red', { dx: 80, dy: -200 }),
        ],
      },
      // 22.55–26.5 定格（主机位）：真实目的——制造向强侧突破的假象
      {
        type: 'freeze', dur: 3.95, src: 21.6, image: fkey(21.6), H: I3, clock: '单车虚晃', exit: true,
        // 镜头：推近 C罗（假象箭头）→ 平移到马蒂普 → 略拉开
        view: [[0, 1180, 540, 1.0], [1.0, 1480, 690, 1.45], [1.8, 1480, 690, 1.45], [2.5, 1380, 700, 1.45], [3.95, 1360, 620, 1.12]],
        items: [
          ring(at(CA, 21.6), 'lime', 0.1, 34), ring(at(MA_, 21.6), 'red', 0.2, 34),
          { type: 'run', thin: true, points: [at(CA, 21.6), off(CA, 21.6, 170, -70)], color: 'lime', at: 0.6, dur: 0.6 },
          label(off(CA, 21.6, 170, -70), '假象 · 向右突破', 1.0, 'lime', { dy: -60 }),
          label(at(MA_, 21.6), '威慑 · 右脚', 2.0, 'red', { dx: -80, dy: -200 }),
        ],
      },
      // 26.5–29.64 高机位：锁死防守球员重心
      {
        type: 'play', dur: 3.14, from: 28.4, to: 29.4, warm: true, track: 'tB', view: V,
        items: [
          ring(CB, 'lime', 0, 38, { dur: 0.01 }), ring(MB, 'red', 0, 38, { dur: 0.01 }), route(MB, 'red', 0.3, 28.4),
          label(MB, '重心被锁死', 0.8, 'red', { dx: 80 }),
        ],
      },
      // 29.64–33.24 黑屏战术板（主机位 21.7 同机位长出 → 升到俯视讲两条路 → 降回淡回画面）：选择题
      {
        type: 'board', dur: 3.6, image: fkey(21.7), clock: '选择题', camera: KCAM,
        timing: { fadeIn: 0.4, rise: 0.85, hold: 1.6, back: 0.75 },
        top: { x: -42, y: 2.8, h: 62, zoom: 0.38 },
        view: [[0, 1180, 540, 1.0], [0.4, 1180, 540, 1.0], [1.25, 960, 540, 1.0], [2.85, 960, 540, 1.0], [3.6, 1180, 540, 1.0]],
        players: [
          ...[[-34.7, -5.7], [-39.3, -4.9]].map((p) => ({ p, team: 'home' })),
          { p: CR, team: 'home', num: 7 },
          ...[[-35.1, -1.8], [-38.1, 4.6], [-49.9, 3.2]].map((p) => ({ p, team: 'away' })),
          { p: MA, team: 'away', num: 32 },
        ],
        items: [
          { type: 'footring', center: MA, r: 1.1, color: 'red', at: 1.25, dur: 0.3 },
          { type: 'pass', thin: true, points: [CR, [-52.5, -2.0]], color: 'lime', at: 1.35, dur: 0.4 },
          { type: 'label', anchor: [-46, 3], text: '不交重心 · 右脚爆射', color: 'lime', at: 1.55, dy: -60, dx: 0 },
          { type: 'run', thin: true, points: [CR, [-38.2, 10.4], [-40.4, 11.4]], color: 'lime', at: 1.9, dur: 0.4 },
          { type: 'label', anchor: [-40.4, 11.4], text: '交出重心 · 左脚摆脱', color: 'lime', at: 2.1, dy: 80, dx: -40 },
        ],
      },
      // 33.24–36.71 主机位：右脚的威慑，随时可以直接爆射
      {
        type: 'play', dur: 3.47, from: 20.5, to: 21.6, warm: true, track: 'tA', view: VA,
        items: [
          ring(CA, 'lime', 0.05, 34), ring(MA_, 'red', 0.1, 34),
          { type: 'pass', thin: true, points: [CA, { keys: [[21.0, 30, 330]] }], color: 'lime', at: 0.5, dur: 0.7 },
          label(CA, '黄金右脚 · 随时爆射', 0.8),
        ],
      },
      // 36.71–38.11 定格（主机位）：马蒂普交出重心 —— 推近
      {
        type: 'freeze', dur: 1.4, src: 21.75, image: fkey(21.75), H: I3, clock: '单车虚晃',
        view: [[0, 1180, 540, 1.0], [1.0, 1400, 700, 1.45], [1.4, 1400, 700, 1.47]],
        items: [
          ring(at(MA_, 21.75), 'red', 0.1, 34), ring(at(CA, 21.75), 'lime', 0.2, 34),
          label(at(MA_, 21.75), '马蒂普 · 交出重心', 0.5, 'red', { dx: -300, dy: -60, fixed: true }),
        ],
      },
      // 38.11–39.5 同一瞬间切到高机位定格（机位切换），从近推到更近
      {
        type: 'freeze', dur: 1.39, src: 29.1, image: fkey(29.1), H: I3, clock: '换个角度', exit: true,
        view: [[0, 1000, 420, 1.3], [0.6, 1000, 400, 1.45], [1.39, 980, 470, 1.15]],
        items: [
          ring(at(MB, 29.1), 'red', 0.05, 38), ring(at(CB, 29.1), 'lime', 0.1, 38),
          route(MB, 'red', 0.2, 28.6, { keys: MB.keys.filter((p) => p[0] >= 28.6 && p[0] <= 29.1) }),
          label(at(MB, 29.1), '重心交出去了', 0.3, 'red', { dx: 80, dy: -290 }),
        ],
      },
      // 39.5–43.48 主机位：屈膝蹬地，左脚拨球摆脱
      {
        type: 'play', dur: 3.98, from: 21.6, to: 22.6, warm: true, track: 'tA', view: VA,
        items: [
          ring(CA, 'lime', 0, 34, { dur: 0.01 }), ring(MA_, 'red', 0, 34, { dur: 0.01 }), route(CA, 'lime', 0.1, 21.6),
          label(CA, '屈膝蹬地 · 左脚拨球摆脱', 0.8, 'lime', { dx: 60, dy: 130, fixed: true }),
        ],
      },
      // 43.48–52.64 高机位：刹不住车 → 逆足左脚致命一击，同一镜头播到球进网
      {
        type: 'play', dur: 9.16, track: 'tB', warm: true, view: V,
        ramp: [[0, 29.0], [5.5, 30.1], [9.16, 31.75]],
        shots: [{ kick: 29.95, net: 31.1 }],
        items: [
          ring(MB, 'red', 0.1, 38, { until: 5.3 }), ring(CB, 'lime', 0.1, 38, { until: 5.3 }), route(CB, 'lime', 0.2, 29.0, { until: 5.3 }),
          label(MB, '膝盖脚踝 · 刹不住车', 1.0, 'red', { dx: 80, until: 3.6 }),
          label(CB, '逆足左脚 · 致命一击', 3.8, 'lime', { until: 5.3 }),
        ],
      },

      // 52.64–64.06 结尾：近景机位，完整播放，不加标注
      { type: 'play', dur: 5.2, from: 39.2, to: 44.4, shots: [{ kick: 43.2, net: 43.95 }], view: [[0, 960, 540, 1.0]] },
      { type: 'play', dur: 6.22, from: 46.9, to: 53.12, shots: [{ kick: 51.75, net: 52.5 }], view: [[0, 960, 540, 1.0]] },
    ],
  };
}
