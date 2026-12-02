/*
 * 迪马利亚世界波（2018 世界杯 1/8 决赛 法国 v 阿根廷）—（口播里说“梅西横传”，画面核对传球的是 7 号巴内加，标注按画面）— 4:3，口播 45.2s + 0.4s 前置 + 0.45s 尾拍
 * 素材 16.9s：A 主机位远景 0–6.03（2.0 梅西横传 → 3.2 迪马利亚弧顶外接球 → 4.6 起脚 → 5.6 入网；5.4–6.0 镜头摇过来 6 号博格巴站在原地）；
 *   6.03–8.57 球迷（不用）；8.57–11.73 庆祝（不用）；D 球门后反向 11.73–16.9（12.65 起脚、5 号乌姆蒂蒂扑出、15 号 + 5 号挡住洛里视线、15.6 洛里指尖差一点）。
 * 镜头只换 1 次：A（开场一个镜头 → 回看 → 镜头内战术板 → 慢放）→ D（乌姆蒂蒂、洛里 → 定格复盘）。不补帧；人名卡全部按实测头顶放、关键帧跟着人走。
 * 身份：11 迪马利亚、10 姆巴佩（用户指定名字卡“小乌龟”）、5 乌姆蒂蒂、1 洛里（球衣号码确认）。注意：起脚前弧顶附近的法国球员号码看不清，博格巴只在镜头摇过来后（5.4s 起）标注。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const WHITE = '#ffffff', YEL = '#ffd54a', DRED = '#b3261e';
  const ring = (c, color, a, r = 30, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const card = (anchor, text, a, until, color = 'lime') => ({ type: 'namecard', anchor, dy: 2, text, at: a, until, color });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const stag = (x, y, text, a, color, o = {}) => ({ type: 'label', screen: [x, y], text, color, at: a, fixed: true, ...o });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 80, ...x });
  const DM = K(F.dm), PG = K(F.pogba), MB = K(F.mb);
  const V = [[0, 720, 540, 1.0]];
  // 迪马利亚身边 10 米空当（3.2 帧像素，贴地椭圆）
  const circ = (cx, cy, rx, ry, t) => Array.from({ length: 24 }, (_, i) => px(t, cx + rx * Math.cos(i / 24 * 2 * Math.PI), cy + ry * Math.sin(i / 24 * 2 * Math.PI)));

  // 战术板（A 3.2 帧，K32）
  const inv3 = (m) => { const [[a, b, c], [d, e, f], [g, h, i]] = m; const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]]; };
  const Hi = inv3(D.K32.H);
  const M = (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; };
  const bD = M(1212, 646), bBall = M(1158, 640), bM10 = M(846, 868);
  const bFr = [[574, 484], [366, 556], [246, 604], [228, 694], [120, 766], [408, 1066]].map((q) => M(...q));
  const bAr = [[1248, 856], [1258, 508], [636, 526], [234, 574], [258, 880]].map((q) => M(...q));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const near = [bM10, bFr[0]].map((p) => ({ p, d: dist(p, bD) }));
  const off = (p, dx, dy) => [+(p[0] + dx).toFixed(2), +(p[1] + dy).toFixed(2)];
  const ringPts = Array.from({ length: 28 }, (_, i) => off(bD, 10 * Math.cos(i / 28 * 2 * Math.PI), 10 * Math.sin(i / 28 * 2 * Math.PI)));

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 507, srcW: 1440, srcH: 1080,
    fadeOut: 0, showSubtitles: true, subSize: 40, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '迪马利亚世界波', line2: '是法国中场铺的红毯',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 5.4,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.os, end: v.oe, text: v.text })),
    segments: [
      // ===== 开场：一个镜头（主机位：弧顶外接球 → 世界波入网）=====
      { type: 'play', dur: 5.9, from: 3.0, to: 6.0, track: 'TA', view: V, shots: [{ kick: 4.6, net: 5.65 }] },
      // ===== 主机位回看：梅西横传到弧顶外，方圆十米没人（0.48×）=====
      {
        type: 'play', dur: 6.6, from: 0.0, to: 3.2, wipe: true, track: 'TA', view: V, shots: [{ kick: 2.0 }],
        items: [
          card(K([[1.4, 595, 690], [1.7, 640, 705], [2.0, 660, 710]]), '巴内加', 2.4, 4.3, 'lime'),
          ring(K([[1.4, 600, 830], [1.7, 640, 840], [2.0, 640, 845], [2.2, 650, 845]]), 'lime', 2.45, 30, { until: 4.6 }),
          { type: 'pass', thin: true, points: [px(2.0, 660, 835), px(3.2, 1158, 640)], color: 'lime', at: 4.15, dur: 1.2, until: 6.5 },
          stag(720, 860, '7号巴内加横传 · 弧顶外', 4.2, 'lime', { until: 5.9 }),
          card(HEAD(F.dm, 105), '迪马利亚', 5.75, 6.55, 'lime'), ring(DM, 'lime', 5.8, 30),
          { type: 'zone', points: circ(1212, 646, 210, 95, 3.2), color: 'lime', fill: 0.16, at: 4.8, dur: 0.45, until: 6.55 },
          stag(900, 780, '方圆十米 · 没有人', 5.0, YEL, { until: 6.55 }),
        ],
      },
      // ===== 镜头内战术板（3.2 帧）：弧顶无人上抢 =====
      {
        type: 'board', dur: 5.4, image: fkey(3.2), clock: '弧顶无人上抢', camera: D.K32.camera, inShot: true,
        timing: { fadeIn: 0.45, back: 0.45 }, path: [[0, 'photo'], [5.4, 'photo']], view: V, figScale: 0.55, underlay: 0.32,
        players: [
          { id: 'dm', p: bD, team: 'home', tag: '迪马利亚', hl: true, hlAt: 0.4, face: [-1, 0] },
          { id: 'm10', p: bM10, team: 'away', tag: '小乌龟', hl: true, hlAt: 0.3, face: [0, -1] }, { id: 'f0', p: bFr[0], team: 'away', face: [1, 0.3] },
          ...bFr.slice(1).map((p) => ({ p, team: 'away', face: [1, 0] })), ...bAr.map((p) => ({ p, team: 'home', face: [-1, 0] })),
        ],
        ballMove: [[0, ...bBall], [5.4, ...bBall]],
        items: [
          { type: 'footring', center: 'dm', r: 0.9, color: 'lime', at: 0.4, dur: 0.3 },
          { type: 'zone', points: ringPts, color: 'lime', fill: 0.16, at: 0.7, dur: 0.45 },
          { type: 'label', anchor: off(bD, 0, -11), text: '方圆十米 · 零压迫', color: 'lime', at: 0.9, dy: -60, dx: 0, fixed: true },
          ...near.map((n, i) => ({ type: 'link', a: n.p, b: bD, color: WHITE, at: 1.8 + i * 0.2, dur: 0.4 })),
          ...near.map((n, i) => ({ type: 'label', anchor: [(n.p[0] + bD[0]) / 2, (n.p[1] + bD[1]) / 2], text: `${Math.round(n.d)} 米`, color: 'red', at: 2.0 + i * 0.2, dy: 0, dx: 0, fixed: true })),
          stag(720, 150, '没人上抢 · 只管眼神护送', 3.0, 'red'),
        ],
      },
      // ===== 主机位慢放：停球、摆腿、轰死角（3.2→6.0），镜头摇过来 6 号博格巴还站在原地 =====
      {
        type: 'play', ramp: [[0, 3.2], [7.1, 4.6], [10.4, 6.0]], from: 3.2, to: 6.0, dur: 10.4, warm: true, track: 'TA', view: V, shots: [{ kick: 4.6, net: 5.65 }],
        items: [
          ring(DM, 'lime', 0, 30, { dur: 0.01, until: 7.6 }),
          card(HEAD(F.mb, 140), '小乌龟', 3.7, 5.5, 'red'), ring(MB, 'red', 3.75, 32, { until: 8.0 }),
          { type: 'link', a: MB, b: DM, color: WHITE, at: 4.0, dur: 0.4, until: 7.0 },
          { type: 'zone', points: circ(1212, 646, 210, 95, 3.2), color: 'lime', fill: 0.12, at: 0.1, dur: 0.3, until: 2.6 },
          stag(700, 440, '假装扑两步 · 就能打乱节奏', 0.9, YEL, { until: 3.6 }),
          stag(820, 440, '停球 · 摆腿 · 轰死角', 5.6, 'lime', { until: 7.6 }),
          burst(PT(F.dm, 4.6), 7.1, { color: 'lime' }),
          tag(4.3, 805, 690, '站桩看球', 5.9, 'red', { until: 8.0 }),
          stag(720, 900, '说白了 · 就是懒', 8.5, 'red'),
        ],
      },
      // ===== 球门后反向（唯一一次换机位）：乌姆蒂蒂救火慢半拍 → 洛里视线被挡、指尖差一点 =====
      {
        type: 'play', ramp: [[0, 12.0], [4.5, 12.62], [11.36, 15.6]], from: 12.0, to: 15.6, dur: 11.36, view: V, occlude: false, shots: [{ kick: 12.65 }],
        items: [
          card(K([[12.0, 1085, 130], [12.1, 1070, 130], [12.45, 960, 150], [12.62, 920, 210]]), '乌姆蒂蒂', 0.3, 3.4, 'red'),
          stag(760, 900, '急忙救火 · 慢半拍不赖他', 1.2, 'lime', { until: 4.5 }),
          card(K([[12.45, 480, 345], [12.62, 555, 362], [12.9, 600, 365], [13.3, 650, 335]]), '洛里', 4.7, 7.2, 'lime'),
          { type: 'fan', apex: px(12.65, 560, 470), a: px(12.65, 760, 500), b: px(12.65, 820, 900), color: 'red', at: 5.0, dur: 0.4, until: 7.4 },
          stag(860, 140, '两个大活人 · 挡死视线', 5.2, 'red', { until: 7.4 }),
          { type: 'mark', center: K([[15.3, 1050, 400], [15.45, 990, 390], [15.6, 920, 380]]), r: 55, color: 'red', at: 10.15, dur: 0.25 },
          stag(560, 180, '差一个指尖', 10.25, 'red'),
        ],
      },
      // ===== 定格 + 复盘卡 =====
      {
        type: 'freeze', dur: 5.61, src: 15.6, image: fkey(15.6), H: I3, clock: '复盘', exit: false,
        view: [[0, 720, 540, 1.0], [5.61, 730, 545, 1.03]],
        items: [
          { type: 'sidecards', at: 0.15, slide: 0.2, gap: 0.6, side: 'left', y: 110, w: 560, bg: 'rgba(28,30,32,0.78)', border: 'rgba(255,255,255,0.75)', borderW: 1, rows: [
            { k: '小乌龟', v: '站桩不扑，背七成', color: 'red' },
            { k: '其余队友', v: '背三成', dim: true },
            { k: '你评评理', v: '这锅分得冤不冤？', dim: true },
          ] },
        ],
      },
    ],
  };
}
