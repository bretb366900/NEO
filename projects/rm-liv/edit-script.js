/*
 * 皇马 vs 利物浦（2014-10-22）C罗传切破门，4:3，口播 59.84s
 * 机位：主机位远景 0–20.6s 一镜到底（画面跟踪 'w'，坐标 = 各时刻画面像素 keys）
 *       低机位回放 27.4–39.1（结尾用）、近景射门回放 39.13–43.4（结尾用）
 * 规则：分析只用远景；慢镜头贴脚光圈 + 传球路线；定格有推拉 / 平移；结尾近景完整回放；片头无英文无音效；无口播字幕。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const P = (t, x, y) => ({ keys: [[t, x, y]] });
  const at = (k, t) => { const a = k.keys; let b = a[0]; for (const x of a) if (x[0] <= t) b = x; return P(b[0], b[1], b[2]); };
  const MOD = K(F.modric), C1 = K(F.cr1), C2 = K(F.cr2), BZ = K(F.benz), C3 = K(F.cr3), JR = K(F.james), C4 = K(F.cr4), SK = K(F.def1);
  const PEPE = K([[8.8, 1850, 520], [9.6, 1690, 520], [10.0, 1640, 505]]);
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const ring = (c, color, a, x = {}) => ({ type: 'footring', center: c, r: 34, color, at: a, dur: 0.35, ...x });
  const route = (k, color, a, from, x = {}) => ({ type: 'trail', thin: true, keys: k.keys.filter((p) => p[0] >= from), color, at: a, dur: 0.3, ...x });
  const pass = (a, b, at_, dur = 0.6, x = {}) => ({ type: 'pass', thin: true, points: [a, b], color: 'lime', at: at_, dur, ...x });
  const label = (anchor, text, a, color = 'lime', x = {}) => ({ type: 'label', anchor, text, color, at: a, dy: -160, dx: 60, ...x });
  const W = [[0, 960, 560, 1.0]];
  const KCAM = [2.28676, 42.69708, 14.89923, -22.23062, -4.96103, 3454.37367, 0.01537];   // 11.2s 远景标定机位（K112）

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1727, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '别总说C罗', line2: '只会站桩吃饼！',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 690, scale: 0.78, out: 5.5,
    },
    slow: [
      { dir: 'slowW1', start: 4.5, fps: 90, count: 175 },
      { dir: 'slowW2', start: 11.0, fps: 90, count: 353 },
      { dir: 'slowW3', start: 15.0, fps: 90, count: 346 },
    ],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start, end: v.end, text: v.text })),
    segments: [
      // 0–5.83 片头：低机位回放（C罗在人群中持球），不剧透进球
      { type: 'play', dur: 5.83, from: 28.0, to: 33.83, view: [[0, 960, 540, 1.0], [5.83, 960, 540, 1.05]] },

      // 5.83–10.64 主机位：魔笛持球推进，C罗回撤（唯一转场）
      {
        type: 'play', dur: 4.81, from: 4.6, to: 6.2, wipe: true, track: 'w', view: W,
        items: [
          ring(MOD, 'lime', 0.3, { until: 4.6 }), route(MOD, 'lime', 0.4, 5.2, { until: 4.6 }),
          label(MOD, '魔笛 · 持球推进', 0.6, 'lime', { until: 4.6 }),
        ],
      },
      // 10.64–11.68 魔笛直传C罗
      {
        type: 'play', dur: 1.04, from: 6.2, to: 6.75, track: 'w', view: W,
        items: [pass(at(MOD, 5.9), at(C1, 7.0), 0.05, 0.6), label(at(C1, 7.0), '魔笛 · 直传', 0.2, 'lime', { dx: -40 })],
      },
      // 11.68–13.54 C罗回撤接应，回做佩佩
      {
        type: 'play', dur: 1.86, from: 6.75, to: 8.55, track: 'w', view: W,
        items: [
          ring(C1, 'lime', 0.0), route(C1, 'lime', 0.05, 7.0),
          label(C1, 'C罗 · 回撤接应', 0.1),
          pass(at(C1, 8.1), at(PEPE, 9.4), 1.25, 0.5),
        ],
      },
      // 13.54–16.22 佩佩把球交回C罗
      {
        type: 'play', dur: 2.68, from: 8.55, to: 11.2, track: 'w', view: [[0, 960, 560, 1.0], [2.68, 1100, 560, 1.0]],
        items: [
          ring(PEPE, 'lime', 0.0, { until: 1.6 }), label(PEPE, '佩佩 · 回做', 0.1, 'lime', { dx: -120, until: 1.6 }),
          pass(at(PEPE, 9.8), at(C2, 11.2), 1.3, 0.8),
        ],
      },
      // 16.22–18.0 定格：两次撞墙 —— 推近C罗，两条撞墙路线
      {
        type: 'freeze', dur: 1.78, src: 11.2, image: fkey(11.2), track: 'w', clock: '撞墙配合',
        view: [[0, 1100, 560, 1.0], [0.8, 1150, 560, 1.3], [1.78, 1150, 560, 1.33]],
        items: [
          ring(P(11.2, 1196, 672), 'lime', 0.1),
          pass(at(C1, 8.1), at(PEPE, 9.4), 0.3, 0.4), pass(at(PEPE, 9.8), at(C2, 11.2), 0.6, 0.4),
          label(P(11.2, 1196, 672), '连续两次 · 撞墙', 0.8),
        ],
      },
      // 18.0–21.9 黑屏战术板：同机位从定格长出 → 升到俯视看全局 → 降回原机位淡回画面
      {
        type: 'board', style: 'dots', dur: 3.9, image: fkey(11.2), clock: '全局', camera: KCAM,
        timing: { fadeIn: 0.45, rise: 0.9, hold: 1.65, back: 0.9 },
        top: { x: -21, y: -1, h: 78, zoom: 0.5 },
        view: [[0, 1150, 560, 1.33], [0.45, 1100, 560, 1.18], [1.35, 960, 540, 1.0], [3.0, 960, 540, 1.0], [3.9, 960, 560, 1.0]],
        players: [
          ...[[-26.0, -10.8], [-26.4, -3.8], [-26.2, 1.3], [-21.5, 11.9], [-20.7, -14.2], [-18.3, -4.2], [-10.1, 6.1]].map((p) => ({ p, team: 'away' })),
          ...[[-21.8, -9.6], [-20.9, 17.3], [-20.5, 2.0], [-12.1, -10.5], [-6.5, 7.9], [-6.4, -0.8]].map((p) => ({ p, team: 'home' })),
          { p: [-15.8, -0.4], team: 'home', num: 7 },
        ],
        items: [
          { type: 'run', thin: true, points: [[-20.7, -14.2], [-26.0, -10.8], [-26.4, -3.8], [-26.2, 1.3], [-21.5, 11.9]], color: 'red', arrow: false, at: 1.0, dur: 0.5 },
          { type: 'zone', points: [[-25, -9], [-17, -9], [-17, 9], [-25, 9]], color: 'lime', fill: 0.12, at: 1.4, dur: 0.5 },
          { type: 'footring', center: [-18.3, -4.2], r: 1.4, color: 'red', at: 1.5, dur: 0.35 },
          { type: 'label', anchor: [-15.8, -0.4], text: 'C罗回撤 · 防守人贴身跟出', at: 1.7, dy: -190, dx: 160 },
          { type: 'label', anchor: [-21, 9], text: '两条线之间 · 空当', color: 'lime', at: 2.1, dy: 90, dx: 0 },
        ],
      },
      // 21.9–23.30 防线松动，提速
      {
        type: 'play', dur: 1.4, from: 11.2, to: 12.05, warm: true, track: 'w', view: W,
        items: [ring(C2, 'lime', 0.05), route(C2, 'lime', 0.1, 11.2), label(C2, '提速开始', 0.3)],
      },
      // 23.30–28.28 C罗分给本泽马，本泽马不停球回敲
      {
        type: 'play', dur: 4.98, from: 12.05, to: 13.6, track: 'w', view: W,
        items: [
          ring(C2, 'lime', 0, { dur: 0.01 }), route(C2, 'lime', 0, 11.2, { dur: 0.01 }),
          pass(at(C2, 12.1), at(BZ, 12.45), 0.2, 0.7), ring(BZ, 'lime', 0.6, { until: 4.0 }),
          label(BZ, '本泽马 · 不停球回敲', 1.6, 'lime', { dx: -80, until: 4.2 }),
          pass(at(BZ, 12.7), at(C2, 13.25), 2.6, 0.9),
        ],
      },
      // 28.28–31.1 C罗传完不降速，极速前插
      {
        type: 'play', dur: 2.82, from: 13.6, to: 14.4, warm: true, track: 'w', view: W,
        items: [ring(C3, 'lime', 0.05), route(C3, 'lime', 0.1, 13.6), label(C3, '传完不降速', 0.4)],
      },
      // 31.1–34.97 定格：甩开第一层盯防 —— 推近C罗 → 平移到身后的防守球员
      {
        type: 'freeze', dur: 3.87, src: 14.4, image: fkey(14.4), track: 'w', clock: '传切配合', exit: true,
        view: [[0, 960, 560, 1.0], [0.9, 1250, 600, 1.35], [2.2, 1250, 600, 1.35], [3.87, 1150, 600, 1.4]],
        items: [
          ring(at(C3, 14.4), 'lime', 0.1),
          route(C3, 'lime', 0.3, 13.6, { keys: C3.keys.filter((p) => p[0] >= 13.6 && p[0] <= 14.4) }),
          label(at(C3, 14.4), '第二次传切 · 极速跑动', 0.8),
          ring(P(14.6, 1170, 618), 'red', 2.0), ring(P(14.6, 1094, 501), 'red', 2.1),
          label(P(14.6, 1170, 618), '第一层盯防 · 被甩开', 2.4, 'red', { dx: -100, dy: 120 }),
        ],
      },
      // 34.97–37.51 高速推进中过渡给弧顶J罗
      {
        type: 'play', dur: 2.54, from: 14.4, to: 15.7, warm: true, track: 'w', view: W,
        items: [pass(at(C3, 14.5), at(JR, 15.65), 0.4, 1.0), ring(JR, 'lime', 1.2), label(JR, 'J罗 · 弧顶接球', 1.4)],
      },
      // 37.51–40.45 定格：利物浦后卫的两难 —— 推近J罗 → 平移到前插的C罗
      {
        type: 'freeze', dur: 2.94, src: 15.7, image: fkey(15.7), track: 'w', clock: '两难困境', exit: true,
        view: [[0, 960, 560, 1.0], [0.8, 1350, 560, 1.32], [1.7, 1100, 560, 1.28], [2.94, 1060, 560, 1.3]],
        items: [
          ring(at(JR, 15.7), 'lime', 0.1),
          ring(P(15.7, 1140, 586), 'red', 0.4), ring(P(15.7, 1280, 653), 'red', 0.5),
          label(P(15.7, 1140, 586), '上抢J罗？还是跟C罗？', 0.8, 'red', { dx: -60 }),
          ring(P(15.7, 844, 663), 'lime', 1.6), // 本泽马
        ],
      },
      // 40.45–43.36 J罗不射门，过顶挑传
      {
        type: 'play', dur: 2.91, from: 15.7, to: 16.6, warm: true, track: 'w', view: W,
        items: [
          ring(JR, 'lime', 0, { dur: 0.01, until: 1.2 }), ring(C4, 'lime', 1.2),
          pass(at(JR, 16.0), at(C4, 17.0), 1.0, 1.4, { bend: -0.25 }),
          label(at(JR, 16.0), '过顶挑传', 1.1, 'lime', { dx: 80 }),
        ],
      },
      // 43.36–45.65 C罗像幽灵般杀入禁区
      {
        type: 'play', dur: 2.29, from: 16.6, to: 17.0, track: 'w', view: [[0, 960, 560, 1.0], [2.29, 900, 520, 1.08]],
        items: [ring(C4, 'lime', 0, { dur: 0.01 }), route(C4, 'lime', 0.05, 16.4), label(C4, 'C罗 · 杀入禁区', 0.3)],
      },
      // 45.65–47.30 定格：身旁猛烈对抗 + 下坠皮球 —— 推近C罗与斯科特尔
      {
        type: 'freeze', dur: 1.65, src: 17.0, image: fkey(17.0), track: 'w', clock: '一击致命',
        view: [[0, 900, 520, 1.08], [0.8, 950, 470, 1.42], [1.65, 950, 470, 1.45]],
        items: [
          ring(at(C4, 17.0), 'lime', 0.05), ring(at(SK, 17.0), 'red', 0.15),
          label(at(SK, 17.0), '贴身对抗', 0.3, 'red', { dx: -80 }),
        ],
      },
      // 47.30–52.57 慢放：右脚迎球垫射 → 同一远景镜头播到球进网
      {
        type: 'play', dur: 5.27, track: 'w', warm: true, view: [[0, 950, 470, 1.45], [5.27, 900, 500, 1.1]],
        ramp: [[0, 17.0], [3.0, 17.55], [5.27, 18.85]],
        shots: [{ kick: 17.3, net: 17.85 }],
        items: [
          ring(C4, 'lime', 0, { dur: 0.01, until: 1.2 }),
          label(at(C4, 17.05), '右脚垫射 · 一击致命', 0.3, 'lime', { until: 2.6 }),
        ],
      },

      // 52.57–59.84 结尾：低机位 + 近景回放，完整播放，不加标注
      { type: 'play', dur: 4.6, from: 34.5, to: 39.1, shots: [{ kick: 37.6, net: 38.6 }], view: [[0, 960, 540, 1.0]] },
      { type: 'play', dur: 2.67, from: 39.13, to: 41.8, shots: [{ kick: 39.2, net: 40.4 }], view: [[0, 960, 540, 1.0]] },
    ],
  };
}
