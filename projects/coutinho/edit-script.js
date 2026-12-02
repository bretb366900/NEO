/*
 * 库蒂尼奥零度角挑射德赫亚（2016 欧联 1/8 决赛 曼联 v 利物浦）—— 4:3，口播 41.0s + 0.4s 前置 + 0.25s 空拍 + 0.45s 尾拍
 * 用户反馈后重做：开场只用一个镜头；全片只换 2 次机位（主机位远景 → 高机位特写一镜到底 → 网后低机位定格），转场平顺；
 *   战术板用我们的镜头内战术板（主机位 4.0 帧，K40 残差 0.04）；袖子用屏幕正圆红圈；人名卡全部按实测头顶位置放；动效音效恢复。
 * 素材：A 主机位 0–7.83（0–4 带球 → 4.0 禁区角遇巴雷拉 → 6.3 挑射）；B 高机位特写 45.25–54.2（巴雷拉封堵 → 47.0 摸袖子 → 小跑 → 德赫亚出击 → 52.65 挑射）；
 *   C 网后低机位 29.2–32.1（31.0 入网 → 32.1 三人同框）。不补帧（长期规则）。
 * 身份：30 巴雷拉（球衣名 VARELA）、1 德赫亚、10 库蒂尼奥；十米外两名队友按位置标注。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });
  const rng = (arr, a, b) => arr.filter((p) => p[0] >= a && p[0] <= b);
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const WHITE = '#ffffff', YEL = '#ffd54a', DRED = '#b3261e';
  const ring = (c, color, a, r = 34, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const card = (anchor, text, a, until, color = 'lime') => ({ type: 'namecard', anchor, dy: 2, text, at: a, until, color });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const stag = (x, y, text, a, color, o = {}) => ({ type: 'label', screen: [x, y], text, color, at: a, fixed: true, ...o });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 80, ...x });
  const COU = K(F.cou), BAR = K(F.bar);
  const V = [[0, 720, 540, 1.0]];

  // 战术板（A 4.0 帧，K40）：像素 → 球场米
  const inv3 = (m) => { const [[a, b, c], [d, e, f], [g, h, i]] = m; const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]]; };
  const Hi = inv3(D.K40.H);
  const M = (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; };
  const bC = M(504, 732), bV = M(564, 702), bGK = M(154, 476), bBall = M(450, 712);
  const bT1 = M(654, 464), bT2 = M(684, 516);
  const bRed = [[854, 408], [1140, 630], [1278, 444]].map((q) => M(...q));
  const bLiv = [[876, 474], [1110, 488], [946, 360], [1368, 600]].map((q) => M(...q));
  const off = (p, dx, dy) => [+(p[0] + dx).toFixed(2), +(p[1] + dy).toFixed(2)];

  // B 高机位特写一镜到底：段内秒 → 原视频秒
  const RB = [[0, 45.25], [3.9, 46.3], [6.2, 46.9], [8.6, 47.25], [13.3, 51.2], [18.9, 52.65], [20.8, 54.0]];
  const BAR_B = [[45.25, 990, 1040], [45.8, 870, 1035], [46.2, 675, 1005], [46.6, 420, 985], [46.95, 260, 850], [47.1, 210, 860], [47.25, 390, 850]];
  const DG_G = [[51.6, 900, 1050], [52.2, 720, 1000], [52.8, 660, 920], [53.2, 560, 900]];

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 1981, srcW: 1440, srcH: 1080,
    fadeOut: 0, showSubtitles: true, subSize: 40, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '别光笑德赫亚', line2: '这球真离谱的压根不是门将',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.0,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.os, end: v.oe, text: v.text })),
    segments: [
      // ===== 开场：一个镜头（主机位，巴雷拉被过 → 零度角挑射入网）=====
      { type: 'play', dur: 4.6, from: 3.4, to: 7.8, track: 'TA', view: V, shots: [{ kick: 6.3, net: 6.9 }] },
      // ===== 主机位回看：一路带了 30 米（同一机位，斜线揭开）=====
      {
        type: 'play', dur: 4.8, from: 0.0, to: 4.0, wipe: true, track: 'TA', view: V,
        items: [
          card(HEAD(F.cou, 78), '库蒂尼奥', 0.5, 1.8, 'lime'), ring(COU, 'lime', 0.55, 32),
          { type: 'trail', thin: true, keys: F.cou.filter((p) => p[0] <= 4.0), color: 'lime', at: 1.8, dur: 0.3 },
          stag(900, 880, '一路带了30米 · 没人贴身', 2.6, YEL, { until: 4.75 }),
          card(HEAD(F.bar, 78), '巴雷拉', 3.6, 4.75, 'red'), ring(BAR, 'red', 3.6, 32),
        ],
      },
      // ===== 镜头内战术板（4.0 帧）=====
      {
        type: 'board', dur: 4.5, image: fkey(4.0), clock: '十米外观战', camera: D.K40.camera, inShot: true,
        timing: { fadeIn: 0.45, back: 0.45 }, path: [[0, 'photo'], [4.5, 'photo']], view: V, figScale: 0.6, underlay: 0.32,
        players: [
          { id: 'v', p: bV, team: 'away', tag: '巴雷拉 · 22岁', hl: true, hlAt: 0.4, face: [1, 0] },
          { id: 'c', p: bC, team: 'home', tag: '库蒂尼奥', hl: true, hlAt: 0.4, face: [-1, -0.3] },
          { id: 't1', p: bT1, team: 'away', face: [0, 1] }, { id: 't2', p: bT2, team: 'away', face: [0, 1] },
          { id: 'gk', p: bGK, team: 'away', tag: '德赫亚', face: [1, 0] },
          ...bRed.map((p) => ({ p, team: 'away', face: [-1, 0] })), ...bLiv.map((p) => ({ p, team: 'home', face: [-1, 0] })),
        ],
        ballMove: [[0, ...bBall], [4.5, ...bBall]],
        items: [
          { type: 'footring', center: 'v', r: 0.9, color: 'red', at: 0.4, dur: 0.3 },
          { type: 'zone', points: [off(bV, -3, -3), off(bV, 3, -3), off(bV, 3, 3), off(bV, -3, 3)], color: 'red', fill: 0.18, at: 0.8, dur: 0.4 },
          { type: 'label', anchor: off(bV, 0, 3.5), text: '禁区角 · 一人单防', color: 'red', at: 0.9, dy: 100, dx: 0, fixed: true },
          { type: 'link', a: bV, b: bT1, color: WHITE, at: 1.8, dur: 0.4 },
          { type: 'link', a: bV, b: bT2, color: WHITE, at: 1.95, dur: 0.4 },
          { type: 'footring', center: 't1', r: 0.8, color: 'red', at: 1.8, dur: 0.3 }, { type: 'footring', center: 't2', r: 0.8, color: 'red', at: 1.95, dur: 0.3 },
          { type: 'label', anchor: off(bT1, 0, -3), text: '十米外集体观战', color: 'red', at: 2.2, dy: -110, dx: 0, fixed: true },
          stag(720, 150, '半场前致命客场球', 0.6, 'lime'),
        ],
      },
      // ===== 主机位慢放：巴雷拉第一反应没错（死卡右脚内切）=====
      {
        type: 'play', dur: 2.7, from: 4.0, to: 4.6, warm: true, track: 'TA', view: V,
        items: [
          ring(BAR, 'red', 0, 32, { dur: 0.01 }),
          { type: 'fan', apex: PT(F.cou, 4.2), a: px(4.2, 760, 610), b: px(4.2, 700, 470), color: 'red', at: 0.3, dur: 0.4, until: 2.6 },
          tag(4.2, 760, 450, '内切 · 穿云箭威胁区', 0.5, 'red', { until: 2.6 }),
          { type: 'run', thin: true, points: [PT(F.bar, 4.2), px(4.2, 640, 640)], color: WHITE, arrow: false, width: 6, at: 1.2, dur: 0.3, until: 2.65 },
          tag(4.2, 560, 820, '死卡右脚内切', 1.3, 'lime', { until: 2.65 }),
        ],
      },
      // ===== 高机位特写一镜到底：卡位 → 摸到袖子不敢拉（0.25s 空拍）→ 一路小跑目送 → 德赫亚出击 → 零度角轻挑 =====
      {
        type: 'play', ramp: RB, from: 45.25, to: 54.0, dur: 20.8, view: V, shots: [{ kick: 52.65 }],
        items: [
          card(K([[45.25, 1050, 265], [45.8, 1005, 295], [46.2, 900, 280]]), '巴雷拉', 0.2, 2.6, 'red'),
          ring(K(BAR_B), 'red', 0.3, 70, { until: 8.9 }),
          stag(1060, 470, '死卡右脚 · 教科书', 1.8, 'lime', { until: 3.9 }),
          { type: 'mark', center: K([[46.95, 790, 370], [47.1, 760, 410], [47.25, 595, 520]]), r: 70, color: 'red', at: 6.25, dur: 0.3, until: 8.9 },
          stag(760, 140, '拉一把吃黄牌就救命了', 6.4, YEL, { until: 9.6 }),
          ring(K([[50.0, 200, 690], [50.4, 180, 700], [51.0, 120, 750]]), 'red', 11.2, 50, { until: 13.2 }),
          stag(250, 560, '散步VIP视角', 11.3, YEL, { until: 13.3 }),
          card(K([[51.0, 1120, 680], [51.5, 950, 560], [52.0, 780, 455]]), '德赫亚', 13.4, 15.2, 'red'),
          ring(K(DG_G), 'red', 14.0, 80, { until: 20.5 }),
          { type: 'zone', points: [px(52.2, 440, 700), px(52.2, 1320, 640), px(52.2, 1260, 1020), px(52.2, 500, 1060)], color: WHITE, fill: 0.2, at: 16.0, dur: 0.35, until: 18.9 },
          stag(860, 130, '近角地面 + 倒三角已封死', 16.2, 'lime', { until: 18.9 }),
          burst(px(52.65, 700, 830), 18.9, { color: 'lime' }),
          { type: 'pass', points: [px(52.65, 700, 830), px(53.2, 880, 200)], bend: 0.3, color: DRED, at: 18.95, dur: 0.6, until: 20.8 },
          stag(1080, 200, '零度角 · 轻挑', 19.1, 'red'),
        ],
      },
      // ===== 网后低机位：入网 → 定格三人同框 + 复盘卡 =====
      {
        type: 'play', ramp: [[0, 30.4], [1.4, 31.0], [1.9, 32.1]], from: 30.4, to: 32.1, dur: 1.9, view: V, occlude: false, shots: [{ net: 31.0 }],
        items: [pulse(px(31.0, 1300, 900), 1.35, { r: 90 })],
      },
      {
        type: 'freeze', dur: 2.77, src: 32.1, image: fkey(32.1), H: I3, clock: '复盘', exit: false,
        view: [[0, 720, 540, 1.0], [2.77, 730, 545, 1.02]],
        items: [
          { type: 'sidecards', at: 0.0, slide: 0.2, gap: 0.12, side: 'left', y: 110, w: 560, bg: 'rgba(28,30,32,0.78)', border: 'rgba(255,255,255,0.75)', borderW: 1, rows: [
            { k: '巴雷拉', v: '摸到袖子不敢拉，背六成', dim: true },
            { k: '看戏队友', v: '十米外站桩，背四成', dim: true },
            { k: '德赫亚', v: '完全没有责任', color: 'red' },
          ] },
        ],
      },
    ],
  };
}
