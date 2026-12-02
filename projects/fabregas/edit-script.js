/*
 * 法布雷加斯“第三人接应 + 两次扫视 + 一脚直塞”（埃弗顿 v 切尔西 2014/15）—— 4:3，口播 54.08s（整体延后 0.4s）
 * 素材（原视频秒，1440×1080）：0–3.13 开场（远景 + 近景）；3.13–21.93 原作者带标注的版本（不用）；21.93–32.7 同一回合干净版（全部动效用它）。
 * 定格位置照原作者：干净版 23.15（点名）/ 26.12（第三人接应点）/ 27.38（扫视①）/ 28.15（扫视②）/ 29.18（接球抬头）。
 * 回合：7 号 → 22 号持球 → 4 号法布雷加斯（第三人）接球 → 直塞右侧前插的队友（素材到队友接球冲向禁区为止）。
 * 标定：干净版 28.15 帧（K2815，中线 + 中圈，残差 0.04）做战术板。身份：4 号法布雷加斯、22 号威廉按球衣号码，前插队友未知，请核对。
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
  const ring = (c, color, a, r = 42, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const wedge = (p0, p1, a, x = {}) => ({ type: 'wedge', points: [p0, p1], at: a, dur: 0.5, ...x });
  const link = (A, B, a, x = {}) => ({ type: 'link', a: A, b: B, at: a, dur: 0.4, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 100, ...x });
  const fan = (apex, a, b, t, x = {}) => ({ type: 'fan', apex, a, b, color: 'lime', at: t, dur: 0.45, ...x });
  const run = (pts, color, a, x = {}) => ({ type: 'run', thin: true, points: pts, color, at: a, dur: 0.45, ...x });
  const zone = (pts, color, a, x = {}) => ({ type: 'zone', points: pts, color, fill: 0.16, at: a, dur: 0.4, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const FAB = K(F.fab), RUN = K(F.run), WIL = K(F.wil);
  const V = [[0, 720, 540, 1.0]];
  const freeze = (src, dur, clock, view, items) => ({ type: 'freeze', dur, src, image: fkey(src), H: I3, clock, exit: true, view, items });
  const push = (cx, cy, z, d) => [[0, 720, 540, 1.0], [0.45, cx, cy, z], [d - 0.4, cx, cy, z], [d, 720, 540, 1.0]];

  // 战术板（28.15 帧）：像素 → 球场米
  const inv3 = (m) => { const [[a, b, c], [d, e, f], [g, h, i]] = m; const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]]; };
  const Hi = inv3(D.K2815.H);
  const M = (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; };
  const bF = M(820, 717), bW = M(1150, 630), bBall = M(1130, 693);
  const bE1 = M(1010, 555), bE2 = M(785, 425), bE3 = M(495, 528);
  const bEo = [[200, 322], [405, 212], [55, 880]].map((q) => M(...q));
  const bCo = [[255, 480], [240, 220]].map((q) => M(...q));
  const bRunA = M(1430, 330), bRunB = [bRunA[0] + 9, bRunA[1] - 4];
  const off = (p, dx, dy) => [+(p[0] + dx).toFixed(2), +(p[1] + dy).toFixed(2)];

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 981, srcW: 1440, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '想送出更多助攻？', line2: '看法布雷加斯这一脚',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.4,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–6.5 开场：只放画面，不做动效
      { type: 'play', dur: 6.5, from: 0.0, to: 3.1, view: V },

      // ===== 动效跟踪（干净版，同一镜头）=====
      {
        type: 'play', dur: 2.2, from: 22.07, to: 23.15, wipe: true, track: 'C', view: V,
        items: [
          { type: 'spotlight', center: FAB, r: 80, at: 0.15, until: 1.1 },
          { type: 'namecard', anchor: HEAD(F.fab, 112), dy: 4, text: '法布雷加斯', at: 0.1, until: 1.0, color: 'red' },
          ring(FAB, 'lime', 0.95),
        ],
      },
      // 定格①（23.15）：点名 + 往外拉
      freeze(23.15, 1.7, '往外拉开', push(520, 760, 1.35, 1.7), [
        ring(PT(F.fab, 23.15), 'lime', 0.1),
        run([PT(F.fab, 23.15), px(23.15, 470, 800)], 'lime', 0.4),
        tag(23.15, 700, 960, '拉开 · 让出出球线', 0.6),
      ]),
      {
        type: 'play', dur: 2.8, from: 23.15, to: 26.12, warm: true, track: 'C', view: V,
        items: [ring(FAB, 'lime', 0, 42, { dur: 0.01 }), wedge(PT(F.fab, 24.6), PT(F.fab, 26.12), 1.4, { until: 2.75 })],
      },
      // 定格②（26.12）：收回半步，站到第三人接应点
      freeze(26.12, 3.0, '第三人', push(700, 620, 1.3, 3.0), [
        ring(PT(F.fab, 26.12), 'lime', 0.1),
        ring(px(26.12, 530, 520), 'lime', 0.3, 34),
        run([PT(F.fab, 26.12), px(26.12, 800, 722)], 'lime', 0.6),
        zone([px(26.12, 740, 650), px(26.12, 900, 650), px(26.12, 920, 760), px(26.12, 730, 760)], 'lime', 1.0),
        tag(26.12, 1040, 880, '第三人接应点', 1.2),
      ]),
      { type: 'play', dur: 1.3, from: 26.12, to: 27.38, warm: true, track: 'C', view: V, items: [ring(FAB, 'lime', 0, 42, { dur: 0.01 })] },
      // 定格③（27.38）：扫视①
      freeze(27.38, 0.8, '扫视 ①', push(900, 640, 1.25, 0.8), [
        ring(PT(F.fab, 27.38), 'lime', 0.05), fan(PT(F.fab, 27.38), px(27.38, 1180, 520), px(27.38, 1260, 690), 0.1),
      ]),
      { type: 'play', dur: 0.8, from: 27.38, to: 28.15, warm: true, track: 'C', view: V, items: [ring(FAB, 'lime', 0, 42, { dur: 0.01 })] },
      // 定格④（28.15）：扫视②
      freeze(28.15, 1.2, '扫视 ②', push(900, 640, 1.25, 1.2), [
        ring(PT(F.fab, 28.15), 'lime', 0.05), fan(PT(F.fab, 28.15), px(28.15, 1180, 800), px(28.15, 1220, 600), 0.1),
        ring(px(28.15, 1150, 630), 'lime', 0.3, 36),
      ]),
      {
        type: 'play', dur: 1.0, from: 28.15, to: 29.18, warm: true, track: 'C', view: V,
        items: [ring(FAB, 'lime', 0, 42, { dur: 0.01 }), run([PT(F.wil, 28.4), PT(F.fab, 29.0)], 'lime', 0.1, { until: 0.95 })],
      },
      // 定格⑤（29.18）：接球抬头，右侧队友前插
      freeze(29.18, 2.9, '抬头一眼', push(1000, 560, 1.2, 2.9), [
        ring(PT(F.fab, 29.18), 'lime', 0.05),
        fan(PT(F.fab, 29.18), px(29.18, 1380, 300), px(29.18, 1430, 560), 0.3),
        run([px(29.18, 1250, 470), px(29.18, 1425, 330)], 'lime', 1.0),
        tag(29.18, 1180, 260, '队友前插', 1.1),
      ]),
      // 一脚直塞
      {
        type: 'play', dur: 3.7, from: 29.18, to: 32.6, warm: true, track: 'C', view: V, shots: [{ kick: 29.9 }],
        items: [
          ring(FAB, 'lime', 0, 42, { dur: 0.01, until: 1.0 }), burst(PT(F.fab, 29.9), 0.75, { color: 'lime' }),
          run([PT(F.fab, 29.9), PT(F.run, 31.4)], 'lime', 0.8, { until: 2.6 }),
          ring(RUN, 'lime', 0.85), pulse(RUN, 0.9, { r: 80 }), wedge(PT(F.run, 31.0), PT(F.run, 32.0), 1.8),
        ],
      },

      // ===== 战术分析：镜头内战术板（28.15）=====
      {
        type: 'board', dur: 8.0, image: fkey(28.15), clock: '拆解', camera: D.K2815.camera, inShot: true,
        timing: { fadeIn: 0.45, back: 0.45 }, path: [[0, 'photo'], [8.0, 'photo']], view: V, figScale: 0.62, underlay: 0.32,
        players: [
          { id: 'f', p: bF, team: 'home', tag: '法布雷加斯', hl: true, hlAt: 0.4, face: [1, 0.2] },
          { id: 'w', p: bW, team: 'home', tag: '威廉', face: [-1, 0.3] },
          { id: 'e1', p: bE1, team: 'away', face: [1, -0.2] }, { id: 'e2', p: bE2, team: 'away', face: [1, 0.5] }, { id: 'e3', p: bE3, team: 'away', face: [1, 0.2] },
          ...bEo.map((p) => ({ p, team: 'away', face: [1, 0] })), ...bCo.map((p) => ({ p, team: 'home', face: [1, 0] })),
        ],
        ballMove: [[0, ...bBall], [1.0, ...bBall], [1.6, ...off(bF, 0.6, 0.3)], [8.0, ...off(bF, 0.6, 0.3)]],
        items: [
          { type: 'run', thin: true, points: [bBall, off(bF, 0.6, 0.3)], color: 'lime', at: 0.9, dur: 0.5 },
          { type: 'zone', points: [off(bF, -1.6, -1.6), off(bF, 1.8, -1.6), off(bF, 1.8, 1.8), off(bF, -1.6, 1.8)], color: 'lime', fill: 0.18, at: 1.0, dur: 0.4 },
          { type: 'label', anchor: off(bF, 0, 2.5), text: '第三人位置', color: 'lime', at: 1.1, until: 2.9, dy: 120, dx: 0, fixed: true },
          { type: 'fan', apex: bE1, a: off(bW, -1.2, -1.5), b: off(bW, 1.5, 1.2), color: 'red', at: 2.6, dur: 0.4, until: 4.6 },
          { type: 'fan', apex: bE2, a: off(bW, -1.5, -1.0), b: off(bW, 1.0, 1.5), color: 'red', at: 2.75, dur: 0.4, until: 4.6 },
          { type: 'label', anchor: off(bE2, 2, -2), text: '视线都在持球人身上', color: 'red', at: 2.9, until: 4.5, dy: -140, dx: 0, fixed: true },
          { type: 'link', a: bE1, b: bF, color: 'red', at: 4.4, dur: 0.4, until: 5.9 },
          { type: 'link', a: bE3, b: bF, color: 'red', at: 4.5, dur: 0.4, until: 5.9 },
          { type: 'label', anchor: off(bF, -3, 3), text: '没人能第一时间扑上来', color: 'red', at: 4.6, until: 5.9, dy: 130, dx: 0, fixed: true },
          { type: 'fan', apex: bF, a: off(bF, 9, -6), b: off(bF, 10, 1), color: 'lime', at: 6.0, dur: 0.35, until: 6.7 },
          { type: 'fan', apex: bF, a: off(bF, 10, -2), b: off(bF, 9, 6), color: 'lime', at: 6.7, dur: 0.35, until: 7.4 },
          { type: 'run', thin: true, points: [bRunA, bRunB], color: 'lime', at: 6.4, dur: 0.4 },
          { type: 'pass', thin: true, points: [off(bF, 0.6, 0.3), bRunB], color: 'lime', at: 7.0, dur: 0.45, arrow: true, bend: 0.1 },
        ],
      },
      // 回到画面：接球即传，防线来不及回收（0.36×）
      {
        type: 'play', dur: 7.55, from: 28.15, to: 30.9, warm: true, track: 'C', view: V, shots: [{ kick: 29.9 }],
        items: [
          ring(FAB, 'lime', 0, 42, { dur: 0.01, until: 5.6 }),
          pulse(FAB, 2.8, { r: 80 }),
          burst(PT(F.fab, 29.9), 4.8, { color: 'lime' }),
          run([PT(F.fab, 29.9), PT(F.run, 30.85)], 'lime', 4.85),
          run([px(29.75, 925, 600), px(29.75, 1100, 520)], 'red', 5.3),
          ring(RUN, 'lime', 5.6),
        ],
      },
      // ===== 总结 =====
      {
        type: 'lesson', dur: 11.05, title: ['法布雷加斯的助攻：', '决策速度'], tag: '本期复盘  ·  LESSON',
        info: '埃弗顿 vs 切尔西 · 2014/15',
        clips: [
          { at: 0, from: 23.15, to: 27.0, speed: 0.6, cx: 640, cy: 700, zoom: 1.3 },
          { at: 5.0, from: 27.0, to: 29.2, speed: 0.5, cx: 860, cy: 680, zoom: 1.3 },
          { at: 6.1, from: 29.0, to: 31.4, speed: 0.5, cx: 1000, cy: 600, zoom: 1.15 },
        ],
        cards: [
          { at: 3.6, title: '跑到第三人位置', sub: '站进对手视线外', lines: ['先拉开，再收回半步', '接球时没人扑上来'] },
          { at: 4.9, title: '接球前先看', sub: '两次扫视', lines: ['空当提前看清', '下一脚早有答案'] },
          { at: 5.7, title: '看到空当就出球', sub: '决策速度', lines: ['接球即传', '防线来不及回收'] },
        ],
      },
    ],
  };
}
