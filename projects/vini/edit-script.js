/*
 * 维尼修斯帽子戏法（巴西 v 新加坡）—— 4:3，口播 85.96s（整体延后 0.4s）
 * 素材（原视频秒，1920×1080）：第一球 17.35–21.4（7 号带球杀进禁区挑射）；第二球 34.15–42.4（8 号队友中场推进，门将出击，7 号右侧插上晃开门将推空门）；
 *   第三球 60.7–64.9（7 号反插进禁区，队友射门被扑，7 号补射）；庆祝 22.6–25.3 / 43.6–46 / 66.3–70.8。
 * 节奏按 Foot Studio 参考：不做定格；慢放约 0.25–0.45× ↔ 镜头内战术板（每球一块）↔ 同一时刻接回；结尾总结卡；字幕由用户自己做。
 * 标定：K198（第一球 19.8）、K396（第二球 39.6）、K633（第三球 63.3），残差 0.05–0.07。身份：7 号维尼修斯（按球衣号码），8 号队友。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });
  const HEAD = (arr, dy) => K(arr.map(([t, x, y]) => [t, x, y - dy]));
  const ring = (c, color, a, r = 40, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const wedge = (p0, p1, a, x = {}) => ({ type: 'wedge', points: [p0, p1], at: a, dur: 0.5, ...x });
  const link = (A, B, a, x = {}) => ({ type: 'link', a: A, b: B, at: a, dur: 0.4, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 110, ...x });
  const spot = (c, a, x = {}) => ({ type: 'spotlight', center: c, r: 80, at: a, until: a + 0.95, ...x });
  const name = (arr, text, a, h, x = {}) => ({ type: 'namecard', anchor: HEAD(arr, h), dy: 4, text, at: a, until: a + 0.9, color: 'red', ...x });   // h = 球员身高（像素），名字卡居中放在头顶上方
  const run = (pts, color, a, x = {}) => ({ type: 'run', thin: true, points: pts, color, at: a, dur: 0.45, ...x });
  const zone = (pts, color, a, x = {}) => ({ type: 'zone', points: pts, color, fill: 0.14, at: a, dur: 0.45, ...x });
  const ramp = (r) => ({ ramp: r, from: r[0][1], to: r[r.length - 1][1], dur: r[r.length - 1][0] });
  const V1 = K(F.v1), GK1 = K(F.gk1), M8 = K(F.m8), D8 = K(F.d8), V2 = K(F.v2), GK2 = K(F.gk2), V3 = K(F.v3), GK3 = K(F.gk3), SH3 = K(F.sh3);
  const V = [[0, 960, 540, 1.0]];
  const VZ = (cx, cy, z) => [[0, cx, cy, z]];

  // 战术板：像素 → 球场米
  const inv3 = (m) => { const [[a, b, c], [d, e, f], [g, h, i]] = m; const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]]; };
  const mk = (Kc) => { const Hi = inv3(Kc.H); return (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; }; };
  const M1 = mk(D.K198), M2 = mk(D.K396), M3 = mk(D.K633);
  const toward = (a, b, k) => [+(a[0] + (b[0] - a[0]) * k).toFixed(2), +(a[1] + (b[1] - a[1]) * k).toFixed(2)];
  const pl = (p, team, x = {}) => ({ p, team, face: [-1, 0], ...x });
  const POST1 = [-52.5, -3.66], POST2 = [-52.5, 3.66];

  // 第一球战术板（19.8）
  const b1v = M1(1260, 627), b1gk = M1(320, 500), b1ball = M1(1087, 611);
  const b1r = [[1267, 547], [1393, 493], [1460, 573], [1513, 800], [1773, 533], [1840, 440]].map((q) => M1(...q));
  const b1y = [[1633, 720], [1480, 460], [1627, 427], [1827, 480]].map((q) => M1(...q));
  const b1slow = [b1v[0] - 1.2, b1v[1]];
  // 第二球战术板（39.6）
  const b2m8 = M2(1067, 600), b2d = M2(1013, 587), b2gk = M2(387, 600), b2ball = M2(1020, 587), b2v = M2(1900, 800), b2r2 = M2(1907, 673);
  const b2press = [b2m8[0] - 1.2, b2m8[1] - 0.2];
  // 第三球战术板（63.3）
  const b3v = M3(987, 627), b3sh = M3(960, 453), b3ball = M3(884, 484), b3gk = M3(520, 540);
  const b3r = [[1253, 527], [1280, 660], [1340, 760], [1413, 607], [1620, 507]].map((q) => M3(...q));
  const b3y = [[1533, 587], [1633, 653], [1720, 920]].map((q) => M3(...q));

  const board = (o) => ({ type: 'board', inShot: true, timing: { fadeIn: 0.45, back: 0.45 }, path: [[0, 'photo'], [o.dur, 'photo']], view: V, figScale: 0.62, underlay: 0.32, ...o });

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 5072, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '维尼修斯帽子戏法', line2: '给新加坡防线上的残酷一课',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.2,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–4.6 开头：只放画面（第一球后庆祝），不做动效
      { type: 'play', dur: 4.6, from: 22.6, to: 25.2, view: V },

      // ===== 第一球：7 号带球杀进禁区 → 挑射 =====
      {
        type: 'play', wipe: true, track: 'G1', view: VZ(1060, 560, 1.2), ...ramp([[0, 17.35], [2.5, 18.25], [8.7, 19.8]]),
        items: [
          spot(V1, 2.6), name(F.v1, '维尼修斯', 2.6, 82), ring(V1, 'lime', 3.4), pulse(V1, 3.4, { r: 80 }),
          ring(GK1, 'red', 3.5), link(GK1, V1, 3.7),
          zone([px(19.8, 360, 520), px(19.8, 1150, 560), px(19.8, 1180, 680), px(19.8, 380, 600)], 'lime', 5.0, { until: 8.5 }),
          wedge(PT(F.v1, 19.2), PT(F.v1, 19.8), 6.6, { until: 8.6 }),
        ],
      },
      // 13.3–18.6 战术板（19.8）：常规选择——减速调整推射；后卫狂奔逼近、贴身封堵
      board({
        dur: 5.3, image: fkey(19.8), clock: '常规选择', camera: D.K198.camera,
        players: [
          { id: 'v', p: b1v, team: 'home', tag: '维尼修斯', hl: true, hlAt: 0.4, face: [-1, 0], move: [[0.9, ...b1v], [2.0, ...b1slow]], ghost: [b1v], ghostAt: 2.0 },
          { id: 'gk', p: b1gk, team: 'away', tag: '门将', hl: true, hlAt: 0.6, face: [1, 0] },
          ...b1r.slice(0, 3).map((p, i) => pl(p, 'away', { id: 'r' + i, move: [[2.6, ...p], [3.8, ...toward(p, b1slow, 0.72)]] })),
          ...b1r.slice(3).map((p) => pl(p, 'away')),
          ...b1y.map((p) => pl(p, 'home')),
        ],
        ballMove: [[0, ...b1ball], [0.9, ...b1ball], [2.0, b1ball[0] - 1.2, b1ball[1]], [5.3, b1ball[0] - 1.2, b1ball[1]]],
        items: [
          { type: 'footring', center: 'v', r: 0.9, color: 'lime', at: 0.4, dur: 0.3 },
          { type: 'fan', apex: b1slow, a: POST1, b: POST2, color: 'lime', at: 1.3, dur: 0.6, until: 2.6 },
          { type: 'label', anchor: [b1v[0] - 3, b1v[1] + 3], text: '减速调整 · 推射', color: 'lime', at: 1.0, until: 2.7, dy: 120, dx: 0, fixed: true },
          ...b1r.slice(0, 3).map((p, i) => ({ type: 'run', thin: true, points: [p, toward(p, b1slow, 0.72)], color: 'red', at: 2.7 + i * 0.1, dur: 0.45 })),
          { type: 'zone', points: [[b1slow[0] - 2, b1slow[1] - 2.5], [b1slow[0] + 2.5, b1slow[1] - 3], [b1slow[0] + 3, b1slow[1] + 2], [b1slow[0] - 1.5, b1slow[1] + 2.5]], color: 'red', fill: 0.2, at: 3.6, dur: 0.4 },
          { type: 'label', anchor: [b1slow[0] + 2, b1slow[1] - 4], text: '后卫逼近 · 贴身封堵', color: 'red', at: 3.4, until: 5.0, dy: -150, dx: 0, fixed: true },
        ],
      }),
      // 18.6–24.6 慢放：完全不降速 → 门将压低重心 → 挑射破网
      {
        type: 'play', warm: true, track: 'G1', view: VZ(900, 560, 1.15), ...ramp([[0, 19.8], [2.8, 20.55], [4.4, 21.0], [6.0, 21.4]]),
        shots: [{ kick: 20.55, net: 21.0 }],
        items: [
          ring(V1, 'lime', 0, 40, { dur: 0.01, until: 4.6 }), wedge(PT(F.v1, 19.8), PT(F.v1, 20.4), 1.1, { until: 2.7 }),
          ring(GK1, 'red', 2.2), pulse(GK1, 2.4, { color: 'red', r: 70 }),
          burst(px(20.55, 1150, 600), 2.8, { color: 'lime' }),
          burst(px(21.0, 700, 470), 4.4), pulse(px(21.0, 700, 480), 4.4, { r: 120 }),
        ],
      },

      // ===== 第二球：8 号推进，后卫退缩；门将出击，7 号右侧插上晃开门将 =====
      {
        type: 'play', track: 'G2', view: VZ(1060, 560, 1.15), ...ramp([[0, 34.15], [6.55, 39.6]]),
        items: [
          ring(K(F.m8.filter((p) => p[0] <= 35.2)), 'lime', 0.3, 40, { until: 1.25 }), name(F.m8.filter((p) => p[0] <= 35.2), '队友', 0.3, 178, { color: 'lime' }),
          ring(K(F.m8.filter((p) => p[0] >= 36.1)), 'lime', 2.4),
          ring(D8, 'red', 3.2, 40, { until: 6.3 }), link(D8, M8, 3.5, { until: 6.3 }),
          run([PT(F.d8, 38.4), px(38.4, 1380, 530)], 'red', 5.0, { until: 6.4 }),
          wedge(PT(F.m8, 37.6), PT(F.m8, 39.2), 5.2, { until: 6.5 }),
        ],
      },
      // 31.4–34.3 战术板（39.6）：最好的选择——稳住重心上前逼抢
      board({
        dur: 2.9, image: fkey(39.6), clock: '最好的选择', camera: D.K396.camera,
        players: [
          { id: 'm8', p: b2m8, team: 'home', tag: '队友', hl: true, hlAt: 0.35, face: [-1, 0] },
          { id: 'd', p: b2d, team: 'away', tag: '后卫', hl: true, hlAt: 0.5, face: [1, 0], move: [[0.8, ...b2d], [1.5, ...b2press]] },
          { id: 'gk', p: b2gk, team: 'away', face: [1, 0] },
          { id: 'v', p: b2v, team: 'home', tag: '维尼修斯', hl: true, hlAt: 1.8, face: [-1, 0] },
          pl(b2r2, 'away'),
        ],
        ballMove: [[0, ...b2ball], [2.9, ...b2ball]],
        items: [
          { type: 'run', thin: true, points: [b2d, b2press], color: 'red', at: 0.8, dur: 0.4 },
          { type: 'label', anchor: [b2press[0] - 1, b2press[1] - 4], text: '稳住重心 · 上前逼抢', color: 'red', at: 0.9, until: 2.5, dy: -140, dx: 0, fixed: true },
          { type: 'run', thin: true, points: [b2v, [b2v[0] - 6, b2v[1] - 2]], color: 'lime', at: 1.9, dur: 0.5 },
        ],
      }),
      // 34.3–41.25 慢放：后卫退让 → 门将冲出来 → 7 号右侧插上 → 变向晃开门将 → 推射空门
      {
        type: 'play', warm: true, track: 'G2', view: VZ(1100, 560, 1.12), ...ramp([[0, 39.6], [2.8, 40.75], [4.25, 41.3], [6.95, 42.4]]),
        shots: [{ kick: 41.95, net: 42.25 }],
        items: [
          ring(GK2, 'red', 2.6), pulse(GK2, 2.7, { color: 'red', r: 80 }),
          spot(V2, 4.15), name(F.v2, '维尼修斯', 4.15, 160), ring(V2, 'lime', 4.9),
          wedge(PT(F.v2, 41.3), PT(F.v2, 41.9), 5.3, { until: 6.4 }),
          burst(px(41.95, 1060, 640), 6.1, { color: 'lime' }), pulse(px(42.25, 640, 560), 6.6, { r: 110 }),
        ],
      },

      // ===== 第三球：由守转攻，7 号 V 字反插进左侧肋部；队友射门被扑，7 号补射 =====
      {
        type: 'play', track: 'G3', view: VZ(900, 560, 1.1), ...ramp([[0, 60.7], [5.85, 63.3]]),
        items: [
          ring(V3, 'lime', 0.4, 40, { until: 1.3 }), ring(K(F.v3.filter((p) => p[0] >= 62.0)), 'lime', 3.0),
          run([PT(F.v3, 62.0), PT(F.v3, 62.6), PT(F.v3, 63.2)], 'lime', 3.4, { until: 5.7, curve: true }),
          zone([px(63.2, 860, 560), px(63.2, 1120, 560), px(63.2, 1150, 680), px(63.2, 830, 690)], 'lime', 4.6),
        ],
      },
      // 47.1–50.4 战术板（63.3）：视野盲区 / 后卫回防补位
      board({
        dur: 3.3, image: fkey(63.3), clock: '反插盲区', camera: D.K633.camera,
        players: [
          { id: 'v', p: b3v, team: 'home', tag: '维尼修斯', hl: true, hlAt: 0.35, face: [-1, 0] },
          { id: 'sh', p: b3sh, team: 'home', tag: '队友', face: [-1, 0] },
          { id: 'gk', p: b3gk, team: 'away', face: [1, 0] },
          ...b3r.slice(0, 2).map((p, i) => pl(p, 'away', { id: 'r' + i, move: [[1.8, ...p], [2.7, ...toward(p, b3v, 0.45)]] })),
          ...b3r.slice(2).map((p) => pl(p, 'away')),
          ...b3y.map((p) => pl(p, 'home')),
        ],
        ballMove: [[0, ...b3ball], [3.3, ...b3ball]],
        items: [
          { type: 'footring', center: 'v', r: 0.9, color: 'lime', at: 0.35, dur: 0.3 },
          { type: 'zone', points: [[b3v[0] - 2, b3v[1] - 2.5], [b3v[0] + 2.5, b3v[1] - 2.5], [b3v[0] + 2.5, b3v[1] + 2.5], [b3v[0] - 2, b3v[1] + 2.5]], color: 'lime', fill: 0.18, at: 0.6, dur: 0.4 },
          { type: 'label', anchor: [b3v[0], b3v[1] + 3], text: '视野盲区', color: 'lime', at: 0.8, until: 2.0, dy: 110, dx: 0, fixed: true },
          ...b3r.slice(0, 2).map((p, i) => ({ type: 'run', thin: true, points: [p, toward(p, b3v, 0.45)], color: 'red', at: 1.9 + i * 0.1, dur: 0.4 })),
          { type: 'label', anchor: [b3r[0][0] + 2, b3r[0][1] - 3], text: '回防补位 · 来不及', color: 'red', at: 2.1, until: 3.1, dy: -130, dx: 0, fixed: true },
        ],
      }),
      // 50.4–55.7 慢放：还没等贴身 → 队友射门被扑 → 7 号第一时间补射
      {
        type: 'play', warm: true, track: 'G3', view: VZ(860, 560, 1.15), ...ramp([[0, 63.3], [2.2, 63.8], [3.4, 64.45], [5.3, 64.9]]),
        shots: [{ kick: 63.65 }, { kick: 64.45, net: 64.75 }],
        items: [
          ring(V3, 'lime', 0, 40, { dur: 0.01 }), link(K(F.v3.filter((p) => p[0] >= 63.2).map(([t, x, y]) => [t, x + 230, y - 60])), V3, 1.0, { until: 2.6 }),
          burst(PT(F.sh3, 63.65), 1.4), ring(GK3, 'red', 1.7), pulse(GK3, 2.0, { color: 'red', r: 70 }),
          burst(PT(F.v3, 64.45), 3.4, { color: 'lime' }), pulse(px(64.75, 760, 520), 4.2, { r: 110 }),
        ],
      },

      // ===== 回看三次进攻 =====
      { type: 'play', dur: 4.1, from: 43.6, to: 45.6, view: V },
      { type: 'play', dur: 4.4, from: 66.3, to: 70.7, view: V },
      // 64.4–77.5 总结卡
      {
        type: 'lesson', dur: 13.1, title: ['维尼修斯帽子戏法：', '三种终结'], tag: '本期复盘  ·  LESSON',
        info: '巴西 vs 新加坡',
        clips: [
          { at: 0, from: 19.8, to: 21.3, speed: 0.5, cx: 1000, cy: 560, zoom: 1.4 },
          { at: 5.8, from: 40.4, to: 42.4, speed: 0.5, cx: 1150, cy: 600, zoom: 1.35 },
          { at: 9.6, from: 62.6, to: 64.9, speed: 0.5, cx: 900, cy: 580, zoom: 1.3 },
        ],
        cards: [
          { at: 2.0, title: '门将重心下压', sub: '挑射终结', lines: ['不降速', '脚腕一抖挑过门将'] },
          { at: 5.8, title: '防线退缩', sub: '无球插上', lines: ['队友推进吸走防守', '从右侧插进空当'] },
          { at: 9.6, title: '反插盲区', sub: '比硬突更致命', lines: ['由守转攻 V 字反插', '第一时间补射'] },
        ],
      },
      // 77.5–86.4 结尾：三个进球原速回放（不加动效）
      { type: 'play', dur: 4.15, from: 17.35, to: 21.5, view: V, shots: [{ kick: 20.55, net: 21.0 }] },
      { type: 'play', dur: 2.8, from: 39.6, to: 42.4, view: V, shots: [{ kick: 41.95, net: 42.25 }] },
      { type: 'play', dur: 2.35, from: 63.0, to: 65.35, view: V, shots: [{ kick: 64.45, net: 64.75 }] },
    ],
  };
}
