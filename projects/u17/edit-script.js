/*
 * U17 世界杯 中国 2:4 塞尔维亚 —— 4:3（1440×1080，1920×1080 素材按高度铺满），口播 + 0.4s 前置；
 * 3 个镜头内战术板（18' 漏人 / 42' 邝兆镭 / 76' 万项），战术板期间口播不停；尾拍约 0.5s。
 * 素材：0–3.47 球员通道；3.47 中国球迷；6.27 塞尔维亚球迷；8.57 第15分钟进球（直播）；13.37 10号庆祝；15.17 塞尔维亚球迷；
 *   16.93 15分钟进球回放；22.37 第18分钟进球（直播）；28.77 庆祝；31.47 18分钟高机位回放；38.27 第34分钟反击进球；43.2 侧面回放；
 *   48.63 门将隔网近景；51.37 第42分钟邝兆镭进球（直播）；59.03 邝兆镭近景；61.73 地面机位回放；69.47 塞尔维亚第4球；77.6 门将近景；
 *   78.23 第76分钟万项世界波；84.37 万项近景；88.4 伤停补时围攻；100.23 门将神扑；104.67 替补席庆祝；107.57 跪地；113.07 终场比分；117.6 球迷。
 * 人名卡 = 逐帧 CSRT 头顶跟踪（平滑），光圈 = 逐帧脚底；远景标注挂在画面跟踪（track_pixels）上，跟着镜头走。
 */
export function buildScript(D) {
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const HD = D.heads, FT = D.feet;
  const YEL = '#ffd54a';
  const near = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...near(arr, t).slice(1)]] });
  const card = (n, text, a, until, color = 'lime') => ({ type: 'namecard', anchor: K(HD[n]), dy: 16, text, at: a, until, color });
  const ring = (n, color, a, until, r = 28) => ({ type: 'footring', center: K(FT[n]), r, color, at: a, dur: 0.35, until });
  const stag = (x, y, text, a, color, o = {}) => ({ type: 'label', screen: [x, y], text, color, at: a, fixed: true, size: 28, ...o });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const V = [[0, 960, 540, 1.0]], VR = [[0, 1200, 540, 1.0]];   // VR：视图贴右，藏住非当时比分
  const GREEN = ['邝兆镭', '万项', 'U17', '血性', '骨气'];
  const RED = ['2比4', '0比3', '1比4', '过顶球', '保护漏人', '兜射', '反击打穿', '惨案', '零封金身', '世界波', '神扑', '跪在草坪上', '鸿沟'];
  const HL = (t) => { RED.forEach((w) => { t = t.split(w).join(`{{${w}}}`); }); GREEN.forEach((w) => { t = t.split(w).join(`[[${w}]]`); }); return t; };

  // ---- 战术板：18 分钟进球前 26.3 帧（K263：球门线 + 小禁区线 + 禁区线，残差 0.08），球门在 +x ----
  const P = D.K263.pl;
  const ballP = [P.s16[0] - 0.6, P.s16[1] - 0.3];
  const circ = (c, r) => Array.from({ length: 24 }, (_, i) => [c[0] + r * Math.cos(i / 24 * 2 * Math.PI), c[1] + r * Math.sin(i / 24 * 2 * Math.PI)]);
  const mid = [(P.s16[0] + P.s18[0]) / 2, (P.s16[1] + P.s18[1]) / 2];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const Q = D.K546.pl, W = D.K814.pl;               // 42 分钟（球门在 -x）/ 76 分钟（球门在 +x）战术板站位
  const kTurn = [Q.kuang[0] - 2.4, Q.kuang[1] - 1.2];

  const play = (dur, from, to, o = {}) => ({ type: 'play', dur, from, to, view: V, ...o });

  return {
    brand: { name: 'NEO', tag: '比赛复盘' },
    fps: 30, frameCount: 3620, srcW: 1920, srcH: 1080,
    fadeOut: 0, showSubtitles: true, subSize: 40, ringFlat: 0.33, chromeH: 0, hideChrome: true,
    opener: {
      tag: 'U17世界杯 · 真实含金量',
      line1: '一场2:4的输球', line2: '凭什么让欧洲强队累到跪地？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 250, scale: 0.78, out: 3.8,   // 第一镜下方是终场比分条，标题放上面
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.os, end: v.oe, text: HL(v.text) })),
    segments: [
      // ===== 开场钩子：终场比分 → 跪地 → 替补席狂欢 =====
      play(1.6, 116.0, 117.55),
      play(2.3, 110.3, 112.2),
      play(2.7, 104.7, 107.4, { items: [stag(720, 230, '赢球的替补席 · 像拿了冠军', 0.35, YEL)] }),
      // ===== 不吹不黑：球员通道 → 两边看台 =====
      play(2.2, 0.4, 2.6, { wipe: true }),
      play(1.3, 3.6, 4.9, { items: [stag(720, 230, '中国 U17', 0.1, 'red')] }),
      play(1.3, 6.4, 7.7, { items: [stag(720, 230, '塞尔维亚 U17', 0.1, 'lime')] }),
      // ===== 先泼冷水：前 34 分钟 0:3 =====
      play(4.1, 33.0, 37.1, { view: VR, items: [
        stag(720, 230, '前34分钟', 1.3, 'red', { size: 36 }),
        stag(720, 330, '0 : 3', 1.9, 'red', { size: 56 }),
      ] }),
      play(1.75, 15.2, 16.95, { items: [stag(720, 230, '首次参赛 · 此前一球未丢', 0.2, 'lime')] }),
      play(3.75, 69.6, 73.35, { view: VR, track: 'T51', items: [stag(720, 230, '对手的节奏 · 撕碎防线', 1.5, 'red')] }),
      // ===== 第 15 分钟：过顶球打穿身后 =====
      play(2.65, 8.6, 11.25, { track: 'T15', items: [
        stag(720, 230, '第15分钟', 0.15, 'red'),
        stag(720, 320, '一脚过顶球 · 打穿身后', 0.9, 'red'),
      ] }),
      // ===== 第 18 分钟：禁区前沿保护漏人（镜头内战术板，口播不停）=====
      play(0.65, 25.65, 26.3, { track: 'T18', items: [stag(720, 230, '3分钟后', 0.05, 'red'), ring('s16', 'red', 0.1, 0.65)] }),
      {
        type: 'board', dur: 1.7, image: fkey(26.3), clock: '禁区前沿漏人', camera: D.K263.camera, inShot: true,
        timing: { fadeIn: 0.3, back: 0.3 }, path: [[0, 'photo'], [1.7, 'photo']], view: V, figScale: 0.55, underlay: 0.32,
        players: [
          { id: 's16', p: P.s16, team: 'away', tag: '无人盯', hl: true, hlAt: 0.3, face: [1, -0.3] },
          { id: 's18', p: P.s18, team: 'away', hl: true, hlAt: 0.4, face: [1, -0.3] },
          { id: 'y1', p: P.y1, team: 'home', face: [-1, 0.5] },
          { id: 'y2', p: P.y2, team: 'home', face: [-1, 0] },
          ...['b3', 'b19', 'b4'].map((k) => ({ p: P[k], team: 'away', face: [1, 0] })),
          ...['y3', 'y4', 'y5', 'y6', 'y7'].map((k) => ({ p: P[k], team: 'home', face: [-1, 0] })),
          { id: 'gk', p: P.gk, team: 'home', face: [-1, 0] },
        ],
        ballMove: [[0, ...ballP], [1.05, ...ballP], [1.45, 52.3, -2.6], [1.7, 52.3, -2.6]],
        items: [
          { type: 'zone', points: circ(mid, 4.2), color: 'red', fill: 0.2, at: 0.3, dur: 0.3 },
          { type: 'label', anchor: [mid[0], mid[1] + 4], text: '禁区前沿 · 两人无人盯', color: 'red', at: 0.4, dy: 90, dx: 0, fixed: true, size: 26 },
          { type: 'link', a: P.y1, b: P.s16, color: '#ffffff', at: 0.65, dur: 0.3 },
          { type: 'label', anchor: [(P.y1[0] + P.s16[0]) / 2, (P.y1[1] + P.s16[1]) / 2], text: `${Math.round(dist(P.y1, P.s16))} 米`, color: 'red', at: 0.8, dy: 0, dx: 0, fixed: true },
          { type: 'pass', points: [ballP, [52.3, -2.6]], color: 'red', at: 1.05, dur: 0.4, arrow: true, bend: -0.12 },
        ],
      },
      play(1.0, 26.3, 27.3, { track: 'T18', items: [ring('s16', 'red', 0, 1.0), stag(720, 230, '被对手轻松兜射', 0.05, 'red')] }),
      // ===== 第 34 分钟：反击再次打穿 =====
      play(2.6, 38.65, 41.25, { track: 'T34', items: [
        stag(720, 230, '第34分钟 · 反击', 0.05, 'red'),
        ring('sc34', 'red', 0.1, 1.7),
        stag(720, 320, '防线再次被打穿', 0.9, 'red'),
      ] }),
      // ===== 半小时不到 0:3，门将隔网的眼神 =====
      play(3.15, 48.65, 51.35, { items: [stag(720, 230, '半小时不到', 0.15, 'red'), stag(720, 330, '0 : 3', 0.35, 'red', { size: 56 })] }),
      play(3.0, 28.8, 31.45, { items: [stag(720, 230, '换作以前 · 准备关电视', 0.3, YEL)] }),
      // ===== 转折：从 0:3 开始 → 第 42 分钟 =====
      play(1.3, 4.95, 6.25, { wipe: true, items: [stag(720, 230, '意外 · 从0:3开始', 0.3, 'lime')] }),
      play(4.0, 51.4, 54.6, { track: 'T42L', items: [stag(720, 230, '第42分钟', 2.62, 'lime')] }),
      // 地面机位回放（0.81×）
      play(3.35, 61.75, 64.45, { track: 'T42R', items: [
        stag(720, 230, '大比分落后 · 没有散步 · 没有摆烂', 0.05, 'lime'),
        card('kuangR', '邝兆镭', 3.05, 3.35, 'lime'),
      ] }),
      // 战术板（直播远景 54.6 帧，K546）：禁区线附近被两人包夹，敢拿球、敢转身
      {
        type: 'board', dur: 2.0, image: fkey(54.6), clock: '邝兆镭', camera: D.K546.camera, inShot: true,
        timing: { fadeIn: 0.3, back: 0.3 }, path: [[0, 'photo'], [2.0, 'photo']], view: V, figScale: 0.55, underlay: 0.32,
        players: [
          { id: 'k', p: Q.kuang, team: 'home', tag: '邝兆镭', hl: true, hlAt: 0.25, face: [-1, -0.3] },
          { id: 'd1', p: Q.d1, team: 'away', face: [1, 0.4] }, { id: 'd2', p: Q.d2, team: 'away', face: [1, 0.6] },
          { p: Q.y2, team: 'home', face: [-1, 0] }, { p: Q.y3, team: 'home', face: [-1, 0] },
          { p: Q.d3, team: 'away', face: [-1, 0] }, { p: Q.d4, team: 'away', face: [-1, 0] },
          { p: Q.gk, team: 'away', face: [1, 0] },
        ],
        ballMove: [[0, ...Q.ball], [0.5, ...Q.ball], [0.8, Q.kuang[0] - 0.6, Q.kuang[1] - 0.2], [1.4, kTurn[0], kTurn[1] - 0.3], [1.75, -52.5, -1.5], [2.0, -52.5, -1.5]],
        items: [
          { type: 'footring', center: 'k', r: 0.9, color: 'lime', at: 0.25, dur: 0.3 },
          { type: 'link', a: Q.d1, b: Q.kuang, color: 'red', at: 0.35, dur: 0.3 },
          { type: 'link', a: Q.d2, b: Q.kuang, color: 'red', at: 0.45, dur: 0.3 },
          { type: 'label', anchor: [Q.kuang[0], Q.kuang[1] + 3], text: '两人包夹 · 敢拿球', color: 'lime', at: 0.55, dy: 90, dx: 0, fixed: true, size: 26 },
          { type: 'run', points: [Q.kuang, [Q.kuang[0] - 1.4, Q.kuang[1] + 0.8], kTurn], color: 'lime', at: 0.85, dur: 0.45, arrow: true },
          { type: 'label', anchor: kTurn, text: '敢转身', color: 'lime', at: 1.1, dy: -80, dx: 0, fixed: true, size: 26 },
          { type: 'pass', points: [kTurn, [-52.5, -1.5]], color: 'lime', at: 1.4, dur: 0.35, arrow: true },
        ],
      },
      play(4.1, 65.3, 69.4, { track: 'T42R', items: [
        card('kuangR', '邝兆镭', 0, 2.0, 'lime'),
        ring('kuangR', 'lime', 0, 2.0, 34),
        burst(PT(FT.kuangR, 66.75), 1.45, { color: 'lime' }),
        stag(720, 230, '一脚贴地斩', 0.35, 'lime', { until: 1.3 }),
        stag(720, 230, '打破零封金身', 1.35, 'red', { size: 36 }),
      ] }),
      // ===== 进球后：不庆祝，冲进球网捞球 =====
      play(3.4, 56.0, 59.0, { track: 'T42L', items: [
        card('kuangL', '邝兆镭', 0.3, 3.35, 'lime'),
        ring('kuangL', 'lime', 0.35, 3.35),
        stag(720, 230, '不庆祝 · 冲进球网捞球', 2.1, 'lime'),
      ] }),
      play(1.9, 59.1, 60.6, { items: [
        card('kuangCU', '邝兆镭', 0.05, 1.5, 'lime'),
        stag(720, 880, '大吼 · 招呼队友回去开球', 0.25, 'lime'),
      ] }),
      // ===== 下半场 1:4 → 第 76 分钟万项世界波（镜头内战术板，口播不停）=====
      play(1.6, 75.3, 76.9, { track: 'T51', items: [stag(720, 230, '1 : 4', 0.1, 'red', { size: 56 })] }),
      play(1.6, 79.8, 81.4, { track: 'T76', items: [
        stag(720, 230, '强度 · 依然没掉', 0.05, 'lime'),
        card('wan', '万项', 0.9, 1.6, 'lime'), ring('wan', 'lime', 0.95, 1.6),
      ] }),
      {
        type: 'board', dur: 2.0, image: fkey(81.4), clock: '万项', camera: D.K814.camera, inShot: true,
        timing: { fadeIn: 0.3, back: 0.3 }, path: [[0, 'photo'], [2.0, 'photo']], view: V, figScale: 0.55, underlay: 0.32,
        players: [
          { id: 'w', p: W.wan, team: 'home', tag: '万项', hl: true, hlAt: 0.25, face: [1, -0.3] },
          { id: 'd1', p: W.d1, team: 'away', face: [-1, 0.5] }, { p: W.d2, team: 'away', face: [-1, 0] },
          { p: W.d3, team: 'away', face: [-1, 0] }, { p: W.d4, team: 'away', face: [-1, 0] },
          { p: W.y2, team: 'home', face: [1, 0] }, { p: W.y3, team: 'home', face: [1, 0] },
          { p: W.gk, team: 'away', face: [-1, 0] },
        ],
        ballMove: [[0, W.wan[0] + 0.6, W.wan[1] - 0.2], [1.3, W.wan[0] + 0.6, W.wan[1] - 0.2], [1.7, 52.5, -2.6], [2.0, 52.5, -2.6]],
        items: [
          { type: 'footring', center: 'w', r: 0.9, color: 'lime', at: 0.25, dur: 0.3 },
          { type: 'zone', points: circ(W.wan, 3.5), color: 'lime', fill: 0.18, at: 0.35, dur: 0.3 },
          { type: 'link', a: W.d1, b: W.wan, color: '#ffffff', at: 0.6, dur: 0.3 },
          { type: 'label', anchor: [(W.d1[0] + W.wan[0]) / 2, (W.d1[1] + W.wan[1]) / 2], text: `${Math.round(dist(W.d1, W.wan))} 米`, color: 'red', at: 0.75, dy: 0, dx: 0, fixed: true },
          { type: 'label', anchor: [W.wan[0], W.wan[1] + 4], text: '禁区外接球 · 无人上抢', color: 'lime', at: 0.5, dy: 90, dx: 0, fixed: true, size: 26 },
          { type: 'pass', points: [W.wan, [52.5, -2.6]], color: 'red', at: 1.3, dur: 0.4, arrow: true, bend: -0.1 },
        ],
      },
      play(2.45, 81.4, 83.85, { track: 'T76', items: [
        card('wan', '万项', 0, 1.2, 'lime'), ring('wan', 'lime', 0, 1.2),
        burst(PT(FT.wan, 82.4), 1.0, { color: 'lime' }),
        stag(720, 230, '毫不犹豫 · 无解世界波', 0.25, 'red'),
      ] }),
      play(1.2, 77.6, 78.2, { items: [stag(720, 230, '门将 · 毫无反应', 0.05, 'red')] }),
      play(3.45, 84.4, 87.85, { items: [
        // 85.3–86.2 头顶贴近画面上沿，名字卡分两段出
        card('wanCU', '万项', 0.1, 0.8, 'lime'),
        card('wanCU', '万项', 1.95, 3.45, 'lime'),
        stag(720, 880, '挥手 · 别停下', 1.2, 'lime', { until: 2.9 }),
        stag(720, 880, '继续干！', 3.0, 'red', { size: 36 }),
      ] }),
      // ===== 伤停补时还在压着打 → 门将神扑 =====
      play(2.45, 96.5, 98.95, { wipe: true, items: [stag(720, 230, '伤停补时 · 还在压着打', 0.25, 'lime')] }),
      play(4.4, 100.3, 104.65, { track: 'TSV', items: [stag(720, 230, '逼出门将关键神扑', 2.6, 'red')] }),
      // ===== 终场：赢球的一方累到跪地 =====
      play(4.05, 107.7, 110.3, { items: [stag(720, 230, '赢球的一方 · 累到跪地', 1.5, 'red')] }),
      play(1.05, 112.2, 113.05),
      play(2.5, 113.1, 115.6, { items: [stag(720, 230, '2 : 4', 0.2, 'red', { size: 56 })] }),
      // ===== 差距：对抗 / 节奏 / 防守经验 =====
      play(4.85, 43.3, 48.15, { view: VR, items: [
        stag(330, 300, '对抗', 0.0, 'red', { size: 36 }),
        stag(720, 300, '节奏', 0.5, 'red', { size: 36 }),
        stag(1110, 300, '防守经验', 1.05, 'red', { size: 36 }),
        stag(720, 420, '肉眼可见的鸿沟', 3.1, YEL, { size: 40 }),
      ] }),
      // ===== 结尾（不定格）：邝兆镭怒吼慢放 → 球员通道 → 中国球迷 + 复盘卡 =====
      play(2.2, 60.6, 61.7, { items: [stag(720, 880, '久违的血性', 0.9, 'lime', { size: 36 })] }),
      play(1.0, 2.6, 3.45, { wipe: true }),
      play(3.7, 3.5, 6.25, { items: [
        { type: 'sidecards', at: 0.05, slide: 0.25, gap: 0.45, side: 'left', y: 110, w: 600, bg: 'rgba(28,30,32,0.8)', border: 'rgba(255,255,255,0.75)', borderW: 1, rows: [
          { k: '前34分钟', v: '被打穿 0:3', dim: true },
          { k: '邝兆镭 · 万项', v: '两脚破门 · 血性回来了' },
          { k: '输了比分 · 没输骨气', v: '你给打几分？', color: 'red' },
        ] },
        stag(720, 860, '评论区打分 · 满分10分', 1.2, YEL, { size: 36 }),
      ] }),
    ],
  };
}
