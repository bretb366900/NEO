/*
 * 普约尔“刹车失灵”？（2006 世界杯 1/8 决赛 西班牙 1–3 法国，齐达内补时破门）—— 4:3，口播 41.6s + 0.3s 空拍 + 1.5s 尾拍
 * 素材（原视频秒，1920×1080，25fps→30fps 抽帧）：现场远景 0–4.2 / 5.17–18.77（普约尔压过半场 → 6.7 丢球 → 狂追 → 16.3 齐达内内扣 → 17.3 破门）；
 *   4.2–5.17 普约尔持球近景；18.8–25 齐达内近景；25–33.7 高机位回放；33.7–40.2 反向低机位回放（REVERSE ANGLE：刹车 / 内扣 / 偷近角 / 普约尔背影）。
 * 结构按用户给的思路：原速引入 → 高位全景 + 镜头内战术板（16.0 帧，K160 残差 0.03）→ 反向慢放（刹车、内扣、0.3s 空拍、惯性箭头）→ 卡西视角（远角预期 vs 近角实际）→ 定格普约尔背影 + 侧边复盘卡。
 * 不补帧（用户长期规则），慢放用原片帧拉长；定格 1 处。身份：5 号普约尔、10 号齐达内、1 号卡西利亚斯、18 号法布雷加斯（球衣确认）。
 */
export function buildScript(D) {
  const F = D.feet, B = D.B;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });
  const rng = (arr, a, b) => arr.filter((p) => p[0] >= a && p[0] <= b);
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const ring = (c, color, a, r = 30, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const name = (arr, text, a, h, color, x = {}) => ({ type: 'namecard', anchor: HEAD(arr, h), dy: 4, text, at: a, until: a + 1.0, color, ...x });
  const spot = (c, a, r = 55, x = {}) => ({ type: 'spotlight', center: c, r, at: a, until: a + 0.95, ...x });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const wedge = (p0, p1, a, x = {}) => ({ type: 'wedge', points: [p0, p1], at: a, dur: 0.5, ...x });
  const link = (A, Bb, a, x = {}) => ({ type: 'link', a: A, b: Bb, at: a, dur: 0.4, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 80, ...x });
  const zone = (pts, color, a, x = {}) => ({ type: 'zone', points: pts, color, fill: 0.16, at: a, dur: 0.45, ...x });
  const run = (pts, color, a, x = {}) => ({ type: 'run', thin: true, points: pts, color, at: a, dur: 0.45, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const PUA = K(F.puA), PUB = K(F.puB), RPU = K(F.rPu), RZI = K(F.rZi), RCA = K(F.rCa), RCE = K(F.rCe);
  const tail = (a, x = {}) => ({ type: 'balltail', keys: F.rBall, at: a, dur: 0.01, ...x });
  const V = [[0, 960, 540, 1.0]];
  const off = (p, dx, dy) => [+(p[0] + dx).toFixed(2), +(p[1] + dy).toFixed(2)];

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 1208, srcW: 1920, srcH: 1080,
    fadeOut: 0, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '别再笑普约尔刹车失灵', line2: '这球真挺冤枉他的',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 3.6,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.os, end: v.oe, text: v.text })),
    segments: [
      // ===== 0–10.9 原速实况引入：普约尔压过半场 → 丢球 → 狂追 =====
      {
        type: 'play', dur: 2.15, from: 2.0, to: 4.15, track: 'L0', view: [[0, 1300, 560, 1.15], [2.15, 1350, 560, 1.15]],
        items: [spot(PUA, 0.25), name(F.puA, '普约尔', 0.25, 70, 'lime'), ring(PUA, 'lime', 1.1, 32)],
      },
      { type: 'play', dur: 0.95, from: 4.2, to: 5.15, view: V },   // 普约尔持球近景
      {
        type: 'play', dur: 7.8, from: 5.2, to: 13.0, wipe: true, track: 'L1', view: [[0, 1150, 560, 1.1], [3.0, 1100, 560, 1.1], [7.8, 900, 600, 1.05]],
        items: [
          ring(PUB, 'lime', 0.1, 32),
          burst(px(6.75, 1060, 640), 1.55),
          tag(6.9, 1060, 760, '丢球', 1.6, 'red', { until: 3.0 }),
          { type: 'trail', thin: true, keys: rng(F.puB, 6.9, 13.0), color: 'lime', at: 2.0, dur: 0.3 },
          wedge(PT(F.puB, 10.5), PT(F.puB, 12.0), 4.4, { until: 7.7, w: 18 }),
          tag(11.5, 900, 760, '回追 50 米', 4.6, 'lime', { until: 7.6 }),
        ],
      },
      // ===== 10.9–17.3 高位全景 + 镜头内战术板：整条防线没毛病 =====
      {
        type: 'play', dur: 3.0, from: 13.0, to: 16.0, track: 'L1', view: [[0, 900, 600, 1.05], [3.0, 860, 640, 1.0]],
        items: [ring(PUB, 'lime', 0, 32, { dur: 0.01 }), { type: 'trail', thin: true, keys: rng(F.puB, 9.0, 16.0), color: 'lime', at: 0, dur: 0.01 }],
      },
      {
        type: 'board', dur: 3.4, image: fkey(16.0), clock: '防线落位', camera: D.K160.camera, inShot: true,
        timing: { fadeIn: 0.4, back: 0.4 }, path: [[0, 'photo'], [3.4, 'photo']], view: [[0, 860, 640, 1.0]], figScale: 0.55, underlay: 0.32,
        players: [
          { id: 'pu', p: B.pu, team: 'home', tag: '普约尔', hl: true, hlAt: 0.3, face: [-1, 0.2] },
          { id: 'zi', p: B.zi, team: 'away', tag: '齐达内', face: [1, 0] },
          { id: 'rm', p: B.rmid, team: 'home', face: [1, -0.2] },
          { id: 'wm', p: B.wmid, team: 'away', face: [1, 0] },
          { id: 'gk', p: B.gk, team: 'home', tag: '卡西', face: [-1, 0] },
          { p: B.rl, team: 'home', face: [1, 0] }, { p: B.wl, team: 'away', face: [1, 0] },
        ],
        ballMove: [[0, ...B.ball], [3.4, ...B.ball]],
        items: [
          { type: 'footring', center: 'pu', r: 0.9, color: 'lime', at: 0.3, dur: 0.3 },
          { type: 'zone', points: [off(B.zi, -3, -6), off(B.zi, 6, -6), off(B.zi, 6, -1.6), off(B.zi, -3, -1.6)], color: 'lime', fill: 0.22, at: 0.5, dur: 0.4 },
          { type: 'label', anchor: off(B.zi, 1, -7.5), text: '外线 · 卡死', color: 'lime', at: 0.6, dy: -110, dx: 0, fixed: true },
          { type: 'link', a: B.rmid, b: B.wmid, color: 'lime', at: 1.3, dur: 0.4 },
          { type: 'link', a: B.rl, b: B.wl, color: 'lime', at: 1.4, dur: 0.4 },
          { type: 'label', anchor: off(B.rmid, -2, 3), text: '中路 · 有人', color: 'lime', at: 1.4, dy: 120, dx: 0, fixed: true },
          { type: 'zone', points: [[52.5, -3.66], [52.5, 3.66], [47.5, 3.66], [47.5, -3.66]], color: 'lime', fill: 0.22, at: 2.0, dur: 0.4 },
          { type: 'label', anchor: [49.5, 2], text: '门前 · 站好位', color: 'lime', at: 2.1, dy: 120, dx: 0, fixed: true },
        ],
      },
      // ===== 17.3–28.0 反向慢放：刹车 → 封外线 → 借惯性内扣 → 0.3s 空拍 → 普约尔滑出 =====
      {
        type: 'play', ramp: [[0, 33.8], [1.9, 34.6], [3.8, 35.0], [6.2, 35.45], [7.7, 35.8], [8.6, 36.0], [10.7, 36.6]], from: 33.8, to: 36.6, dur: 10.7,
        track: 'R', view: [[0, 960, 540, 1.0], [10.7, 900, 560, 1.05]], shots: [{ kick: 35.8 }],
        items: [
          tail(5.0, { until: 10.6 }),
          ring(RPU, 'lime', 1.6, 70, { until: 10.4 }),
          tag(34.9, 1480, 1010, '第一时间 · 踩死刹车', 1.9, 'lime', { until: 3.9 }),
          zone([px(35.2, 300, 860), px(35.2, 560, 860), px(35.2, 560, 1040), px(35.2, 300, 1040)], 'lime', 2.3, { until: 4.9 }),
          tag(35.2, 430, 1050, '外线 + 左脚 · 封死', 2.5, 'lime', { until: 4.8 }),
          { type: 'namecard', anchor: K([[35.0, 660, 525], [35.1, 668, 512], [35.25, 680, 495]]), dy: 2, text: '齐达内', at: 4.0, until: 5.0, color: 'red' }, ring(RZI, 'red', 4.0, 70, { until: 9.6 }),
          wedge(PT(F.rBall, 35.8), PT(F.rBall, 36.1), 7.2, { until: 8.6, w: 30 }),
          burst(PT(F.rBall, 35.8), 7.7, { color: 'lime' }),
          tag(35.9, 1050, 1010, '借惯性 · 往里一扣', 7.75, 'lime', { until: 9.2 }),
          run([PT(F.rPu, 35.95), PT(F.rPu, 36.7)], 'red', 8.4, { until: 10.6 }),
          tag(36.3, 520, 1010, '惯性 · 收不住', 9.0, 'red', { until: 10.6 }),
        ],
      },
      // ===== 28.0–37.5 卡西视角：远角预期（白虚线）vs 实际贴地近角（暗红实线）=====
      {
        type: 'play', ramp: [[0, 36.6], [6.6, 37.95], [7.7, 38.2], [8.8, 38.8], [9.5, 39.1]], from: 36.6, to: 39.1, dur: 9.5,
        warm: true, track: 'R', view: [[0, 900, 560, 1.05], [9.5, 760, 560, 1.08]], shots: [{ kick: 38.1, net: 38.75 }],
        items: [
          tail(0, { until: 9.4 }),
          spot(RCA, 0.15, 120), { type: 'namecard', anchor: K([[36.6, 1395, 532], [36.73, 1300, 532], [36.86, 1208, 532]]), dy: 2, text: '卡西', at: 0.15, until: 1.15, color: 'lime' }, ring(RCA, 'lime', 1.0, 70, { until: 8.9 }),
          { type: 'run', thin: true, dashed: true, points: [px(37.95, 940, 920), px(37.95, 1170, 885)], color: 'white', at: 1.7, dur: 0.6, until: 8.6 },
          tag(37.95, 1250, 1010, '预期 · 兜远角', 1.9, 'lime', { until: 6.6 }),
          ring(RCE, 'lime', 3.8, 70, { until: 8.4 }), { type: 'namecard', anchor: K([[37.4, 1790, 368], [37.6, 1650, 330]]), dy: 2, text: '队友', at: 3.8, until: 4.8, color: 'lime' },
          tag(37.95, 600, 1010, '卡西 · 防远角', 5.2, 'lime', { until: 6.8 }),
          burst(px(38.1, 930, 918), 7.3, { color: 'lime' }),
          { type: 'pass', points: [px(38.1, 925, 918), px(38.8, 440, 815)], color: '#b3261e', at: 7.35, dur: 0.6, arrow: true },
          tag(38.5, 560, 1010, '实际 · 偷近角', 8.0, 'red'),
          pulse(px(38.8, 440, 815), 8.6, { color: 'red', r: 90 }),
        ],
      },
      // ===== 37.5–43.3 普约尔背影 → 定格 + 侧边复盘卡 + 1.5s 尾拍 =====
      { type: 'play', dur: 2.5, from: 39.1, to: 40.2, warm: true, view: [[0, 760, 560, 1.08], [2.5, 960, 560, 1.0]] },
      {
        type: 'freeze', dur: 3.3, src: 40.2, image: fkey(40.2), H: I3, clock: '防线无责', exit: false,
        view: [[0, 960, 540, 1.0], [3.3, 900, 560, 1.08]],
        items: [
          { type: 'sidecards', at: 0.25, side: 'left', rows: [
            { k: '防守执行', v: '全员标准落位' },
            { k: '破局变量', v: '借惯性扣球 + 偷近角', color: 'red' },
            { k: '最终定性', v: '防线无责' },
          ] },
        ],
      },
    ],
  };
}
