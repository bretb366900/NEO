/*
 * 巴萨 1–1 热刺（欧冠）：登贝莱 7' 破门 + 莫拉 85' 扳平 —— 4:3，口播 38.1s（整体延后 0.4s）
 * 按 Foot Studio 参考视频的节奏：不做定格；慢放 0.3–0.5× → 镜头内战术板（我们的设计）→ 同一时刻接回慢放；结尾总结卡；关键词变色字幕。
 * 战术解说（4.4–21.6）全部在现场转播机位同一个镜头里（原视频 18.6–24.9 连续）。
 * 标定：现场机位 20.6 帧（K206，禁区线 / 弧顶 / 小禁区线，残差 0.07）。身份按画面推断，请核对。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const ring = (c, color, a, r = 34, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const from = (arr, t0) => arr.filter((p) => p[0] >= t0);
  const DEM = K(F.demL), D1 = K(F.d1L), D2 = K(from(F.d2L, 21.8)), GK = K(F.gkL), TS = K(F.tsL);
  const HEAD = (arr, dy) => K(arr.map(([t, x, y]) => [t, x, y - dy]));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });          // 某人某一时刻的脚下像素（配合本段跟踪贴地）
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const wedge = (p0, p1, a, x = {}) => ({ type: 'wedge', points: [p0, p1], at: a, dur: 0.5, ...x });
  const link = (A, B, a, x = {}) => ({ type: 'link', a: A, b: B, at: a, dur: 0.4, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 110, ...x });
  const SP3 = K(F.sp3), C85 = K(F.c85), DEMO = K(F.dem);
  // 镜头跟随登贝莱（4:3 取景）
  const follow = (ramp, dur, zoom = 1.25, dy = -30) => {
    const out = [];
    const srcAt = (lt) => { for (let i = 0; i < ramp.length - 1; i++) { const [a, sa] = ramp[i], [b, sb] = ramp[i + 1]; if (lt <= b) return sa + (sb - sa) * (lt - a) / (b - a); } return ramp[ramp.length - 1][1]; };
    for (const t of [0, dur]) { const p = at(F.demL, srcAt(t)); out.push([+t.toFixed(2), Math.max(720 / zoom * 0 + 600, Math.min(1500, p[1] + 60)), Math.max(420, Math.min(760, p[2] + dy)), zoom]); }
    return out;
  };
  // 战术板（现场机位 20.6 帧）：像素 → 球场米
  const Hm = D.K206.H, KC = D.K206.camera;
  const inv3 = (m) => { const [[a, b, c], [d, e, f], [g, h, i]] = m; const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]]; };
  const Hi = inv3(Hm);
  const M = (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; };
  const P = (arr, t) => M(...at(arr, t).slice(1));
  const dem0 = P(F.demL, 20.6), d10 = P(F.d1L, 20.6), d20 = M(943, 672), gk0 = M(1893, 570), ball0 = M(1300, 673);
  const backW = [[667, 615], [807, 800]].map((q) => M(...q));
  const otherW = [[587, 495], [147, 720]].map((q) => M(...q));
  const barca = [[113, 675], [373, 540], [716, 540], [1036, 528], [711, 728]].map((q) => M(...q));
  const side = [dem0[0] + 4, Math.min(30, dem0[1] + 9)];          // 逼向边路的落点
  const d1hold = [d10[0] + 2.0, d10[1] + 1.0];                     // 后卫站住、往后撤一步
  const goalBack = (p) => [Math.min(p[0] + 7, 44), p[1] * 0.75];  // 回防方向

  // 字幕关键词：[[绿]] 有利 / {{红}} 危险、被破坏
  const HL = {
    '巴萨第7分钟就进球，': '巴萨第[[7分钟]]就进球，', '热刺凭什么还能把比分追回来？': '热刺凭什么还能把比分[[追回来]]？',
    '面前只有两名热刺后卫。': '面前只有[[两名]]热刺后卫。', '后卫该站住，': '后卫该[[站住]]，', '把他逼到边路，': '把他[[逼到边路]]，', '等队友回防。': '等队友[[回防]]。',
    '但第一名后卫选择了上前拦截，': '但第一名后卫选择了{{上前拦截}}，', '没有拦住，': '{{没有拦住}}，', '人倒在了地上。': '人{{倒在了地上}}。',
    '第二名后卫也慢了半拍。': '第二名后卫也{{慢了半拍}}。', '直接面对门将。': '直接[[面对门将]]。', '就把整条防线撕开了。': '就把整条防线{{撕开}}了。',
    '热刺没有乱。': '热刺[[没有乱]]。', '门前一阵混战，': '门前一阵{{混战}}，', '特尔施特根倒在地上，': '特尔施特根{{倒在地上}}，', '莫拉扳平了比分。': '莫拉[[扳平]]了比分。',
    '一场被一个滑倒改写开局，': '一场被一个{{滑倒}}改写开局，', '又被一次混战追平的比赛。': '又被一次{{混战}}追平的比赛。', '是巴萨那一脚太快，': '是巴萨那一脚[[太快]]，', '还是热刺那次防守太急？': '还是热刺那次防守{{太急}}？',
  };
  const V = [[0, 960, 540, 1.0]];
  const rB = [[0, 18.6], [1.0, 18.9], [4.6, 20.6]], rC = [[0, 20.6], [1.5, 21.6], [3.5, 22.7]];

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 2700, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '巴萨第7分钟就进球', line2: '热刺凭什么还能追回来？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.0,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: HL[v.text] || v.text })),
    segments: [
      // 0–4.4 片头：俯拍回放，登贝莱破门（0.41×）
      { type: 'play', dur: 4.4, from: 31.9, to: 33.7, track: 'tO', view: [[0, 760, 520, 1.15], [4.4, 700, 600, 1.25]], shots: [{ kick: 33.0 }],
        items: [ring(DEMO, 'lime', 0.2, 40, { until: 2.75 }), ring(px(32.9, 900, 610), 'red', 1.2, 40), burst(px(33.0, 496, 372), 2.69, { color: 'lime' }), pulse(px(33.0, 496, 372), 2.69, { r: 70 })] },

      // ===== 战术解说：现场机位同一镜头 =====
      // 4.4–9.0 慢放：登贝莱中场拿球（聚光 + 人名卡 → 光圈），两名热刺后卫
      {
        type: 'play', dur: 4.6, ramp: rB, from: 18.6, to: 20.6, wipe: true, track: 'tLb', view: follow(rB, 4.6),
        items: [
          { type: 'spotlight', center: DEM, r: 70, at: 1.0, until: 1.9 },
          { type: 'namecard', anchor: HEAD(F.demL, 38), dy: 6, text: '登贝莱', at: 1.0, until: 1.85, color: 'red' },
          ring(DEM, 'lime', 1.8), pulse(DEM, 1.8, { r: 80 }), ring(D1, 'red', 2.45), link(D1, DEM, 2.6, { until: 4.5 }),
          wedge(PT(F.demL, 19.9), PT(F.demL, 20.6), 3.4, { until: 4.5 }),
        ],
      },
      // 9.0–11.8 战术板（镜头内切换，20.6 帧）：按常理——站住、逼边路、等回防
      {
        type: 'board', dur: 2.8, image: fkey(20.6), clock: '按常理', camera: KC, inShot: true,
        timing: { fadeIn: 0.45, back: 0.45 }, path: [[0, 'photo'], [2.8, 'photo']], view: [[0, 960, 540, 1.0]], figScale: 0.6, underlay: 0.32,
        players: [
          { id: 'dem', p: dem0, team: 'home', tag: '登贝莱', hl: true, hlAt: 0.4, face: [1, 0.1] },
          { id: 'd1', p: d10, team: 'away', tag: '后卫①', hl: true, hlAt: 0.55, face: [-1, 0], move: [[0.8, ...d10], [1.4, ...d1hold]] },
          { id: 'd2', p: d20, team: 'away', tag: '后卫②', hl: true, hlAt: 0.6, face: [1, 0] },
          { p: gk0, team: 'away', face: [-1, 0] },
          ...backW.map((p) => ({ p, team: 'away', face: [1, 0], move: [[1.5, ...p], [2.2, ...goalBack(p)]] })),
          ...otherW.map((p) => ({ p, team: 'away', face: [1, 0] })),
          ...barca.map((p) => ({ p, team: 'home', face: [1, 0] })),
        ],
        ballMove: [[0, ...ball0], [2.8, ...ball0]],
        items: [
          { type: 'footring', center: 'dem', r: 0.9, color: 'lime', at: 0.4, dur: 0.3 },
          { type: 'run', thin: true, points: [d10, d1hold], color: 'red', at: 0.8, dur: 0.4 },
          { type: 'label', anchor: d1hold, text: '站住 · 不上抢', color: 'red', at: 0.9, until: 2.3, dy: -150, dx: 0, fixed: true },
          { type: 'run', thin: true, points: [dem0, side], color: 'red', at: 1.1, dur: 0.45, bend: 0.25 },
          { type: 'label', anchor: [(dem0[0] + side[0]) / 2, (dem0[1] + side[1]) / 2], text: '逼向边路', color: 'red', at: 1.3, until: 2.3, dy: 110, dx: 0, fixed: true },
          ...backW.map((p, i) => ({ type: 'run', thin: true, points: [p, goalBack(p)], color: 'red', at: 1.5 + i * 0.08, dur: 0.4 })),
          { type: 'label', anchor: goalBack(backW[0]), text: '等队友回防', color: 'red', at: 1.7, until: 2.35, dy: 120, dx: 0, fixed: true },
        ],
      },
      // 11.8–15.3 慢放（同一时刻接回）：第一名后卫上前拦截 → 没拦住 → 倒地
      {
        type: 'play', dur: 3.5, ramp: rC, from: 20.6, to: 22.7, warm: true, track: 'tLf', view: follow(rC, 3.5),
        items: [ring(DEM, 'lime', 0, 34, { dur: 0.01 }), ring(D1, 'red', 0.1), link(D1, DEM, 0.3, { until: 1.6 }),
          { type: 'run', thin: true, points: [PT(F.d1L, 21.4), PT(F.demL, 22.0)], color: 'red', at: 1.0, dur: 0.4, until: 2.2 },
          burst(PT(F.demL, 22.05), 2.25), wedge(PT(F.demL, 22.0), PT(F.demL, 22.7), 2.5)],
      },
      // 15.3–17.1 慢放 0.22×：第二名后卫慢了半拍
      {
        type: 'play', dur: 1.8, from: 22.7, to: 23.1, track: 'tLf', view: follow([[0, 22.7], [1.8, 23.1]], 1.8),
        items: [ring(DEM, 'lime', 0, 34, { dur: 0.01 }), ring(D2, 'red', 0.05), ring(D1, 'red', 0, 34, { dur: 0.01, until: 0.6 }), link(D2, DEM, 0.3), pulse(D2, 0.25, { color: 'red', r: 70 })],
      },
      // 17.1–19.2 慢放：一路带球，直面门将
      {
        type: 'play', dur: 2.1, from: 23.1, to: 23.7, track: 'tLf', view: follow([[0, 23.1], [2.1, 23.7]], 2.1), shots: [{ kick: 23.55 }],
        items: [ring(DEM, 'lime', 0, 34, { dur: 0.01 }), ring(GK, 'red', 0.3),
          { type: 'fan', apex: DEM, a: px(23.4, 1440, 558), b: px(23.4, 1624, 634), color: 'lime', at: 0.5, dur: 0.6, until: 1.6 },
          burst(PT(F.demL, 23.55), 1.6, { color: 'lime' })],
      },
      // 19.2–21.6 慢放 0.5×：皮球入网，防线被撕开
      { type: 'play', dur: 2.4, from: 23.7, to: 24.9, track: 'tLf', view: follow([[0, 23.7], [2.4, 24.9]], 2.4, 1.15), shots: [{ net: 24.2 }],
        items: [ring(DEM, 'lime', 0, 34, { dur: 0.01, until: 0.7 }), pulse(px(23.4, 1532, 596), 0.95, { r: 120 }), burst(px(23.4, 1500, 590), 0.95, { color: 'lime' })] },
      // ===== 战术解说结束 =====
      // 21.6–23.3 丢球之后热刺没有乱：热刺 3 号边路持球过人、传中（原速）
      { type: 'play', dur: 1.7, from: 41.3, to: 43.0, track: 'tR', view: V,
        items: [ring(SP3, 'lime', 0.05, 60), pulse(SP3, 0.1, { r: 120 })] },
      // 23.3–26.5 85'：热刺把球送进巴萨禁区
      { type: 'play', dur: 3.2, from: 69.0, to: 72.2, track: 't85b', view: V,
        items: [ring(C85, 'lime', 0.1, 36, { until: 1.6 }), wedge(PT(F.c85, 69.3), PT(F.c85, 69.9), 0.3, { until: 1.3 }),
          { type: 'run', thin: true, points: [px(70.6, 920, 465), px(70.6, 1420, 520)], color: 'lime', at: 1.6, dur: 0.5 },
          { type: 'run', thin: true, points: [px(70.6, 1096, 585), px(70.6, 1500, 600)], color: 'lime', at: 1.75, dur: 0.5 },
          { type: 'zone', points: [px(70.6, 1330, 470), px(70.6, 1700, 470), px(70.6, 1800, 620), px(70.6, 1380, 640)], color: 'lime', fill: 0.14, at: 2.0, dur: 0.5 }] },
      // 26.5–30.4 门前混战 → 特尔施特根倒地 → 皮球进门
      {
        type: 'play', dur: 3.9, from: 72.2, to: 76.1, track: 't85f', view: [[0, 1200, 560, 1.25], [3.9, 1250, 580, 1.3]], shots: [{ net: 74.6 }],
        items: [
          { type: 'namecard', anchor: HEAD(F.tsL, 45), dy: 6, text: '特尔施特根', at: 1.0, until: 1.9, color: 'red' },
          { type: 'spotlight', center: TS, r: 60, at: 1.0, until: 1.9 },
          ring(TS, 'red', 1.8),
          { type: 'zone', points: [px(72.6, 1100, 520), px(72.6, 1350, 500), px(72.6, 1380, 650), px(72.6, 1120, 670)], color: 'red', fill: 0.16, at: 0.2, dur: 0.5, until: 1.0 },
          burst(px(72.6, 1440, 556), 2.4), pulse(px(72.6, 1440, 556), 2.4, { color: 'red', r: 110 }),
        ],
      },
      // 30.4–31.6 莫拉扳平，热刺庆祝
      { type: 'play', dur: 1.2, from: 76.6, to: 77.8, view: V,
        items: [{ type: 'namecard', anchor: px(77.0, 1080, 330), text: '莫拉', at: 0.15, color: 'lime', dy: 0 }] },
      // 31.6–38.5 总结卡
      {
        type: 'lesson', dur: 6.93, title: ['巴萨 1-1 热刺：', '两次防守选择'], tag: '本期复盘  ·  LESSON',
        info: '巴塞罗那 vs 托特纳姆 · 欧冠小组赛',
        clips: [
          { at: 0, from: 21.6, to: 23.2, speed: 0.5, cx: 1350, cy: 690, zoom: 1.6 },
          { at: 1.7, from: 72.2, to: 75.4, speed: 0.6, cx: 1300, cy: 560, zoom: 1.5 },
          { at: 4.0, from: 31.9, to: 33.7, speed: 0.5, cx: 760, cy: 560, zoom: 1.2 },
        ],
        cards: [
          { at: 0.25, title: '一个滑倒', sub: "7' 登贝莱破门", lines: ['后卫上前拦截落空', '第二人慢了半拍'] },
          { at: 1.7, title: '一次混战', sub: "85' 莫拉扳平", lines: ['门前没能解围', '门将倒地被补射'] },
          { at: 4.0, title: '你怎么看', sub: '评论区见', lines: ['巴萨那一脚太快？', '热刺那次防守太急？'] },
        ],
      },
    ],
  };
}
