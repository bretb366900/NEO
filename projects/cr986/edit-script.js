/*
 * C罗生涯第 986 球（吉达国民 v 利雅得胜利）—— 4:3，口播 33.25s（整体延后 0.4s）
 * 素材（原视频秒，1920×1080，50fps→30fps 抽帧）：现场远景 0–17（后场出球 → 11.6 阿坦加纳被捅断跪地 → 12.5 C罗不停球推射 → 12.95 入网）；
 *   17–22.5 C罗庆祝；28.7–42.5 高机位回放；42.8–46.7 近景（阿坦加纳跪地、C罗起脚、门迪扑救）；47.6–57 低机位回放。
 * 战术解说（4.2–25.6）全部在现场远景同一个镜头（原视频 3.0–13.25 连续）。不做定格；战术板一块（11.6 帧，K116 标定残差 0.08）。
 * 身份：C罗 #7（球衣号码确认）；阿坦加纳 #6（近景球衣名确认）；哈巴里 = 捅断的黄衣球员（按文案）；门迪 = 吉达国民门将。
 * 注意：按画面，球被捅断时 C罗已经站在禁区线内侧（文案“明明能顺一步进禁区”与画面不完全一致，已告知用户）。
 */
export function buildScript(D) {
  const F = D.feet, B = D.B;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });
  const rng = (arr, a, b) => arr.filter((p) => p[0] >= a && p[0] <= b);
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const ring = (c, color, a, r = 30, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const name = (arr, text, a, h, color, x = {}) => ({ type: 'namecard', anchor: HEAD(arr, h), dy: 4, text, at: a, until: a + 0.95, color, ...x });
  const spot = (c, a, x = {}) => ({ type: 'spotlight', center: c, r: 55, at: a, until: a + 0.95, ...x });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const wedge = (p0, p1, a, x = {}) => ({ type: 'wedge', points: [p0, p1], at: a, dur: 0.5, w: 20, ...x });
  const link = (A, Bb, a, x = {}) => ({ type: 'link', a: A, b: Bb, at: a, dur: 0.4, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 70, ...x });
  const zone = (pts, color, a, x = {}) => ({ type: 'zone', points: pts, color, fill: 0.16, at: a, dur: 0.45, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const CR = K(F.cr), HAB = K(F.hab), ATA = K(F.ata), GK = K(F.gk), CBL = K(F.cbL), CBR = K(F.cbR), BALL = K(F.ball);
  const tail = (a, x = {}) => ({ type: 'balltail', keys: F.ball, at: a, dur: 0.01, ...x });
  const V = [[0, 960, 540, 1.0]];
  const H_ = 72, H_C = 70;   // 远景球员身高（像素）：人名卡在头顶正上方
  const off = (p, dx, dy) => [+(p[0] + dx).toFixed(2), +(p[1] + dy).toFixed(2)];

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 2362, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '后场玩火跪地看戏', line2: '第986球谁是头号战犯？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.0,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–4.2 开场：近景（阿坦加纳跪地、C罗起脚），不做动效
      { type: 'play', dur: 4.2, from: 42.8, to: 44.6, view: [[0, 960, 540, 1.0], [4.2, 960, 540, 1.05]] },

      // ===== 战术解说：现场远景同一镜头 =====
      // 4.2–7.7 后场出球，双中卫拉开，中路空当（原速）
      {
        type: 'play', dur: 3.5, from: 3.0, to: 6.5, wipe: true, track: 'L', view: [[0, 760, 560, 1.0], [3.5, 700, 560, 1.05]],
        items: [
          ring(CBL, 'red', 0.8), name(F.cbL, '中卫', 0.8, H_, 'red', { until: 2.2 }),
          ring(CBR, 'red', 1.0), name(F.cbR, '中卫', 1.0, H_, 'red', { until: 2.2 }),
          link(CBL, CBR, 1.6, { until: 3.45 }),
          zone([px(6.0, 300, 610), px(6.0, 640, 575), px(6.0, 760, 690), px(6.0, 360, 730)], 'lime', 2.0, { until: 3.45 }),
          tag(6.0, 560, 800, '中路 · 空当', 2.2, 'lime', { until: 3.4 }),
        ],
      },
      // 7.7–12.1 阿坦加纳弧顶前接球，身旁没压力（0.72×）
      {
        type: 'play', dur: 4.4, from: 6.5, to: 9.65, track: 'L', view: [[0, 900, 580, 1.0], [0.6, 1050, 600, 1.05], [4.4, 1120, 600, 1.12]],
        items: [
          spot(ATA, 0.6), name(F.ata, '阿坦加纳', 0.6, H_, 'red'), ring(ATA, 'red', 1.45),
          zone([PT(F.ata, 9.4), px(9.4, 1250, 520), px(9.4, 1560, 560), px(9.4, 1560, 700), px(9.4, 1250, 700)].slice(1), 'lime', 2.5, { until: 4.35 }),
          tag(9.4, 1400, 760, '身旁 · 没压力', 2.6, 'lime', { until: 4.3 }),
        ],
      },
      // 12.1–13.7 犹豫瞬间，被哈巴里一脚捅断（0.72×）
      {
        type: 'play', dur: 1.6, from: 9.65, to: 10.8, warm: true, track: 'L', view: [[0, 1120, 600, 1.12], [1.6, 1060, 590, 1.15]],
        items: [
          ring(ATA, 'red', 0, 30, { dur: 0.01 }), tail(0),
          name(rng(F.hab, 9.6, 10.9), '哈巴里', 0.1, H_, 'lime'), ring(HAB, 'lime', 0.2),
          link(HAB, ATA, 0.5, { until: 1.5 }),
          burst(PT(F.ball, 10.8), 1.45),
        ],
      },
      // 13.7–15.4 当场跪地成了背景板（0.47×）
      {
        type: 'play', dur: 1.7, from: 10.8, to: 11.6, warm: true, track: 'L', view: [[0, 1060, 590, 1.15], [1.7, 860, 580, 1.15]],
        items: [
          tail(0), ring(ATA, 'red', 0, 30, { dur: 0.01 }), pulse(PT(F.ata, 11.6), 1.0, { color: 'red', r: 60 }),
          tag(11.6, 960, 680, '跪地 · 背景板', 1.0, 'red'),
        ],
      },
      // 15.4–19.3 战术板（11.6 帧）：盯紧 C罗 —— 溜达走位 / 防线视线全在球上 / 真空地带
      {
        type: 'board', dur: 3.9, image: fkey(11.6), clock: '盯紧C罗', camera: D.K116.camera, inShot: true,
        timing: { fadeIn: 0.45, back: 0.45 }, path: [[0, 'photo'], [3.9, 'photo']], view: [[0, 820, 540, 1.0]], figScale: 0.55, underlay: 0.32,
        players: [
          { id: 'cr', p: B.cr, team: 'home', tag: 'C罗', hl: true, hlAt: 0.3, face: [1, 0], ghost: B.crPath.slice(0, 5), ghostAt: 1.0 },
          { id: 'hab', p: B.hab, team: 'home', tag: '哈巴里', face: [-1, 0] },
          { id: 'ata', p: B.ata, team: 'away', tag: '阿坦加纳', face: [-1, 0] },
          { id: 'gk', p: B.gk, team: 'away', tag: '门迪', face: [1, 0] },
          ...B.green.map((p) => ({ p, team: 'away', face: [1, -0.2] })),
          ...B.yellow.map((p) => ({ p, team: 'home', face: [-1, 0] })),
        ],
        ballMove: [[0, ...B.ball], [3.9, ...B.ball]],
        items: [
          { type: 'footring', center: 'cr', r: 0.9, color: 'lime', at: 0.3, dur: 0.3 },
          { type: 'run', thin: true, points: B.crPath, color: 'lime', at: 1.0, dur: 0.6, curve: true },
          { type: 'label', anchor: off(B.cr, 6, 2), text: '溜达走位', color: 'lime', at: 1.2, until: 2.2, dy: 120, dx: 0, fixed: true },
          { type: 'fan', apex: B.green[0], a: off(B.ball, 0, -2.5), b: off(B.ball, 0, 2.5), color: 'red', at: 2.1, dur: 0.35, until: 3.4 },
          { type: 'fan', apex: B.green[3], a: off(B.ball, -2.5, 0), b: off(B.ball, 2.5, 0), color: 'red', at: 2.2, dur: 0.35, until: 3.4 },
          { type: 'label', anchor: off(B.ball, 2, -5), text: '防线视线全在球上', color: 'red', at: 2.3, until: 3.4, dy: -140, dx: 0, fixed: true },
          { type: 'zone', points: [off(B.cr, -2.5, -4.5), off(B.cr, 2, -4.5), off(B.cr, 2, 1.5), off(B.cr, -2.5, 1.5)], color: 'lime', fill: 0.2, at: 2.9, dur: 0.35 },
          { type: 'label', anchor: off(B.cr, 0, -6), text: '真空地带', color: 'lime', at: 3.0, dy: -120, dx: 0, fixed: true },
        ],
      },
      // 19.3–25.6 球一断切进真空地带 → 不停球 → 右脚贴地推远角（≈0.27×，同一时刻接回）
      {
        type: 'play', ramp: [[0, 11.6], [2.0, 12.15], [4.2, 12.5], [6.3, 13.25]], from: 11.6, to: 13.25, dur: 6.3, warm: true, track: 'L',
        view: [[0, 820, 540, 1.0], [1.0, 700, 560, 1.15], [4.2, 520, 520, 1.25], [6.3, 480, 500, 1.2]], shots: [{ kick: 12.5, net: 12.95 }],
        items: [
          tail(0, { until: 4.2 }),
          name(rng(F.cr, 11.5, 12.6), 'C罗', 0.05, H_C, 'lime'), ring(CR, 'lime', 0.15, 30, { until: 4.6 }),
          wedge(PT(F.cr, 11.6), PT(F.cr, 12.3), 0.6, { until: 2.1 }),
          zone([px(12.0, 300, 500), px(12.0, 520, 485), px(12.0, 560, 600), px(12.0, 320, 620)], 'lime', 0.8, { until: 2.6 }),
          tag(12.15, 520, 680, '停一下？', 2.2, 'red', { until: 3.3 }),
          tag(12.4, 520, 680, '不停球 · 直接推', 3.35, 'lime', { until: 4.5 }),
          burst(PT(F.ball, 12.47), 4.15, { color: 'lime' }),
          { type: 'fan', apex: PT(F.cr, 12.5), a: px(11.6, 6, 388), b: px(11.6, -185, 439), color: 'lime', at: 4.2, dur: 0.4, until: 5.5 },
          name(rng(F.gk, 12.3, 13.3), '门迪', 4.3, 60, 'red'), ring(GK, 'red', 4.3),
          pulse(px(12.95, 60, 410), 5.15, { r: 90 }),
        ],
      },
      // ===== 战术解说结束 =====
      // 25.6–28.4 近景回放：半拍时间差 → 门迪来不及（原速）
      {
        type: 'play', dur: 2.8, from: 43.0, to: 45.8, view: V, shots: [{ kick: 43.45, net: 45.2 }],
        items: [{ type: 'namecard', anchor: K([[44.4, 1540, 660], [44.6, 1270, 650], [45.0, 870, 790], [45.3, 610, 850]]), text: '门迪', at: 1.3, until: 2.5, color: 'red', dy: 4 }],
      },
      // 28.4–37.8 低机位回放（完整）：断球 → C罗不停球推射 → 门迪扑救 → 皮球入网（转播慢镜，原速播放）
      { type: 'play', dur: 9.4, from: 47.6, to: 57.0, view: V, shots: [{ kick: 50.35, net: 54.9 }] },
    ],
  };
}
