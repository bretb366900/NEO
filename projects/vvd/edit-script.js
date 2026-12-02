/*
 * 范戴克“背手防守”到底冤不冤（曼联 v 利物浦）—— 4:3（1440×1080，素材 1920×1080 按高度铺满），口播 + 0.4s 前置，15.9s 处插 0.25s 停顿，尾拍 0.45s
 * 素材：W 远景 35.73–47.03（39.8 埃兰加底线倒三角 → 40.6 桑乔点球点附近接球 → 41.6 米尔纳滑铲 → 43.3 射门 → 44.0 进球 → 44.4–46.6 米尔纳跪地摊手）
 *       C 近景回放 53.83–62.17（55.2 米尔纳滑铲 → 56.4–57.6 范戴克背手站位 → 59.6 桑乔晃 → 61.6 阿利松倒地）
 * 镜头只换 2 次：C（开场）→ W（撞墙 / 镜头内战术板 / 滑铲 / 跪地）→ C（范戴克 / 阿利松 / 定格复盘）。不补帧。
 * 动效音效全开（用户要求）。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const WHITE = '#ffffff', YEL = '#ffd54a', DRED = '#b3261e';
  const ring = (c, color, a, r = 30, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  // 名字卡锚点 = 逐帧跟踪的头顶（CSRT + 平滑），dy 再往上留空，卡片在头顶上方、不压头
  const card = (anchor, text, a, until, color = 'lime', dy = 16) => ({ type: 'namecard', anchor, dy, text, at: a, until, color });
  const HD = D.heads, FD = D.feetD;
  const stag = (x, y, text, a, color, o = {}) => ({ type: 'label', screen: [x, y], text, color, at: a, fixed: true, ...o });
  const L = (from, to, dur, src) => (src - from) * dur / (to - from);
  // 开场 / 循环尾帧的大字提问（at 为负 = 第一帧就完整显示，循环时首尾一致）
  const Q = (until) => ({ type: 'label', screen: [720, 180], text: '怂，还是神？', color: '#ffd54a', at: -1, until, size: 56, fixed: true });
  // 字幕关键词变色：人名绿、关键动作 / 锅数红
  const GREEN = ['范戴克', '米尔纳', '桑乔', '埃兰加', '阿利松', '阿诺德'];
  const RED = ['背手防守', '滑冰式铲球', '铲出屏幕', '摊手发火', '已经铲空', '盲目上抢', '防送点', '一步过穿', '吃晃', '七成', '三成', '冤不冤'];
  const HL = (t) => { RED.forEach((w) => { t = t.split(w).join(`{{${w}}}`); }); GREEN.forEach((w) => { t = t.split(w).join(`[[${w}]]`); }); return t; };

  // ---- 远景 41.0 帧标定（K410）：像素 ↔ 球场米（球门在 +x，y 负 = 远端 = 曼联左路 / 阿诺德一侧）----
  const Hm = D.K410.H;
  const inv3 = (m) => { const [[a, b, c], [d, e, f], [g, h, i]] = m; const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]]; };
  const Hi = inv3(Hm);
  const M = (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; };
  const P = (x, y) => { const X = Hm[0][0] * x + Hm[0][1] * y + Hm[0][2], Y = Hm[1][0] * x + Hm[1][1] * y + Hm[1][2], Z = Hm[2][0] * x + Hm[2][1] * y + Hm[2][2]; return [X / Z, Y / Z]; };
  const bSan = M(715, 528), bMil = M(690, 456), bVvd = M(1027, 466), bAli = M(1172, 444), bRas = M(968, 618), bEla = M(690, 342);
  const bOth = [M(1284, 452), M(570, 740), M(462, 380)];
  const trent = [[44, -20.16], [52.5, -20.16], [52.5, -8.5], [44, -8.5]];
  const cut0 = [bEla[0] - 0.6, bEla[1] + 1.2];
  const dx = bSan[0] - cut0[0], dy = bSan[1] - cut0[1], dl = Math.hypot(dx, dy), nx = -dy / dl * 1.8, ny = dx / dl * 1.8;
  const lane = [[cut0[0] + nx, cut0[1] + ny], [bSan[0] + nx, bSan[1] + ny], [bSan[0] - nx, bSan[1] - ny], [cut0[0] - nx, cut0[1] - ny]];
  const trentPx = trent.map(([x, y]) => px(41.0, ...P(x, y)));

  const SAN = K(FD.san), MIL = K(FD.mil), ELA = K(FD.ela), VVC = K(FD.vvd);   // 脚下光圈：逐帧（头顶跟踪 + 实测脚底偏移，平滑）
  const V = [[0, 960, 540, 1.0]], VC = [[0, 1234, 540, 1.05]];   // 近景推 1.05、视图贴右，把左上记分牌整个裁掉

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 4424, srcW: 1920, srcH: 1080,
    fadeOut: 0, showSubtitles: true, subSize: 40, ringFlat: 0.33, chromeH: 0, hideChrome: true,
    opener: {
      tag: '背锅鉴定所 · 第1期',
      line1: '范戴克背手防守', line2: '看完你就知道谁该背锅',
      at: 0.9, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.6,
    },
    // 顶部进度条：观众知道还剩几段（提升完播）
    progress: { from: 5.0, until: 37.3, y: 22, steps: [{ label: '右路漏人', at: 5.0 }, { label: '米尔纳滑铲', at: 12.9 }, { label: '范戴克背手', at: 20.6 }] },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.os, end: v.oe, text: HL(v.text) })),
    segments: [
      // ===== 0–5.0 开场：一个近景镜头（桑乔拿球 → 米尔纳滑铲 → 范戴克背手站着不扑）=====
      {
        type: 'play', dur: 5.0, from: 56.25, to: 61.25, track: 'C',
        // 从范戴克整个人进画面的 56.25 开始（55.8–56.2 他被原画面右边缘裁掉）
        view: [[0, 1234, 540, 1.05], [5.0, 1234, 540, 1.05]],   // 视图贴右（再往左会露出左上记分牌）
        items: [
          Q(1.9),
          ring(VVC, 'lime', 0.05, 100, { until: 1.4 }),
          card(K(HD.vvd), '范戴克', 0.08, 1.7, 'lime'),
        ],
      },
      // ===== 5.0–9.9 远景：曼联左路撞墙 → 阿诺德防区被打穿 → 埃兰加底线倒三角 =====
      {
        type: 'play', dur: 4.9, from: 36.1, to: 41.0, wipe: true, track: 'W', view: V,
        items: [
          { type: 'zone', points: trentPx, color: 'red', fill: 0.2, at: 1.9, dur: 0.45, until: 4.85 },
          stag(560, 230, '阿诺德防区 · 清晨的马路', 2.05, YEL, { until: 4.85 }),
          card(K(HD.ela), '埃兰加', L(36.1, 41.0, 4.9, 39.25), 4.85, 'lime'),
          ring(ELA, 'lime', L(36.1, 41.0, 4.9, 39.3), 26, { until: 4.6 }),
          { type: 'pass', thin: true, points: [px(39.8, 612, 350), px(40.75, 716, 522)], color: 'lime', at: L(36.1, 41.0, 4.9, 39.75), dur: 0.9, arrow: true },
          card(K(HD.san), '桑乔', L(36.1, 41.0, 4.9, 40.6), 4.9, 'lime'),
          ring(SAN, 'lime', L(36.1, 41.0, 4.9, 40.6), 30),
        ],
      },
      // ===== 9.9–12.9 镜头内战术板（41.0 帧）：右路被打穿，大马路直通点球点（低音 1）=====
      {
        type: 'board', dur: 3.0, image: fkey(41.0), clock: '右路被打穿', camera: D.K410.camera, inShot: true,
        timing: { fadeIn: 0.4, back: 0.4 }, path: [[0, 'photo'], [3.0, 'photo']], view: V, figScale: 0.55, underlay: 0.32,
        players: [
          { id: 'san', p: bSan, team: 'home', tag: '桑乔', hl: true, hlAt: 0.9, face: [1, 0] },
          { id: 'ela', p: bEla, team: 'home', tag: '埃兰加', face: [-1, 0.5] },
          { id: 'ras', p: bRas, team: 'home', face: [1, 0] },
          { id: 'mil', p: bMil, team: 'away', tag: '米尔纳', hl: true, hlAt: 2.2, face: [-1, 0.6] },
          { id: 'vvd', p: bVvd, team: 'away', tag: '范戴克', face: [-1, 0] },
          { id: 'ali', p: bAli, team: 'away', tag: '阿利松', face: [-1, 0] },
          ...bOth.map((p) => ({ p, team: 'away', face: [-1, 0] })),
        ],
        ballMove: [[0, bSan[0] + 0.5, bSan[1]], [3.0, bSan[0] + 0.5, bSan[1]]],
        items: [
          { type: 'zone', points: trent, color: 'red', fill: 0.22, at: 0.3, dur: 0.4 },
          { type: 'label', anchor: [48.5, -15], text: '阿诺德防区 · 彻底打穿', color: 'red', at: 0.45, dy: -70, dx: 0, fixed: true },
          { type: 'zone', points: lane, color: 'lime', fill: 0.2, at: 0.8, dur: 0.45 },
          { type: 'pass', thin: true, points: [cut0, bSan], color: 'lime', at: 0.85, dur: 0.5, arrow: true },
          { type: 'footring', center: 'san', r: 0.9, color: 'lime', at: 0.9, dur: 0.3 },
          { type: 'label', anchor: [bSan[0], bSan[1] + 3], text: '大马路直通点球点', color: 'lime', at: 1.2, dy: 70, dx: 0, fixed: true },
          { type: 'footring', center: 'mil', r: 0.9, color: 'red', at: 2.2, dur: 0.3 },
        ],
      },
      // ===== 12.9–16.3 远景慢放：米尔纳滑冰式铲空气 =====
      {
        type: 'play', dur: 3.4, from: 41.0, to: 42.4, warm: true, track: 'W', view: V,
        items: [
          ring(SAN, 'lime', 0, 30, { dur: 0.01, until: 3.4 }),
          card(K(HD.mil), '米尔纳', 0.05, 3.4, 'red'),
          ring(MIL, 'red', 0.1, 30),
          stag(720, 230, '滑冰式铲空气 · 自杀离场', 1.15, YEL, { until: 3.4 }),
        ],
      },
      // ===== 16.3–20.6 远景：射门 → 进球 → 米尔纳跪地冲队友摊手（推近）=====
      {
        type: 'play', dur: 4.3, from: 42.4, to: 46.6, track: 'W',
        view: [[0, 960, 540, 1.0], [1.7, 960, 540, 1.0], [2.5, 780, 580, 1.4], [4.3, 780, 580, 1.42]],
        items: [
          ring(MIL, 'red', 0, 30, { dur: 0.01 }),
          card(K(HD.mil), '米尔纳', 0, 4.3, 'red'),
          stag(720, 250, '自己铲空 · 还好意思吼队友？', 1.95, YEL, { until: 4.3 }),
        ],
      },
      // ===== 20.6–26.0 近景回放：米尔纳滑铲 → 镜头摇到范戴克（被裁的几帧快速带过）→ 慢放背手站位 =====
      {
        type: 'play', dur: 5.4, ramp: [[0, 55.35], [0.9, 55.8], [1.3, 56.25], [5.4, 57.2]], from: 55.35, to: 57.2, wipe: true, track: 'C', view: VC,
        items: [
          ring(VVC, 'lime', 1.3, 100),
          card(K(HD.vvd), '范戴克', 1.32, 5.4, 'lime'),
          stag(720, 170, '老干部背手视察', 1.4, YEL, { until: 4.1 }),
        ],
      },
      // ===== 26.0–33.3 定格（57.2）：队友已经铲空 → 换你站这儿你敢扑吗 → 手藏背后防送点 → 猛扑被过穿 =====
      {
        type: 'freeze', dur: 7.3, src: 57.2, image: 'frames/r57_2.jpg',   // 用户修复的定格图
        H: I3, clock: '最后一道中卫', exit: false, occlude: false,
        // 定格不干放：铲空（全景）→ 提问（微推）→ 推近到背后的手 → 拉回画箭头
        view: [[0, 1234, 540, 1.05], [1.8, 1234, 540, 1.05], [2.6, 1300, 520, 1.15], [3.55, 1300, 520, 1.15], [4.05, 1387, 560, 1.35], [4.95, 1387, 560, 1.35], [5.35, 1234, 540, 1.05], [7.3, 1234, 545, 1.07]],
        items: [
          { type: 'mark', center: px(57.2, 1250, 835), r: 140, color: 'red', at: 0.1, dur: 0.25, until: 1.8 },
          stag(560, 640, '队友 · 已经铲空', 0.2, 'red', { until: 1.8 }),
          { type: 'label', screen: [720, 190], text: '换你站这儿，你敢扑吗？', color: YEL, at: 1.86, until: 4.4, size: 40, fixed: true },
          { type: 'mark', center: px(57.2, 1715, 520), r: 70, color: 'red', at: 3.85, dur: 0.25 },
          { type: 'label', anchor: px(57.2, 1715, 520), text: '防手球送点', color: 'red', at: 3.95, dy: -150, dx: -60, fixed: true },
          { type: 'run', points: [px(57.2, 1580, 850), px(57.2, 1180, 800), px(57.2, 760, 860)], color: '#d0221a', at: 5.4, dur: 0.5, arrow: true, width: 14 },
          { type: 'label', screen: [720, 190], text: '猛扑 = 直接被过穿', color: DRED, at: 5.55, size: 36, fixed: true },
        ],
      },
      // ===== 33.3–37.41 近景继续：桑乔晃开 → 阿利松吃晃倒地 =====
      {
        type: 'play', dur: 4.11, ramp: [[0, 57.2], [1.7, 60.6], [4.11, 62.07]], from: 57.2, to: 62.07, track: 'C', view: VC,
        items: [
          stag(700, 170, '阿利松 · 第一下假动作已骗丢重心', 0.9, YEL),
          card(K(HD.ali), '阿利松', 3.2, 4.11, 'lime'),
          { type: 'mark', center: px(61.75, 1770, 690), r: 110, color: 'lime', at: 3.25, dur: 0.25 },
        ],
      },
      // ===== 37.41–43.75 复盘定格：用修复好的 57.2（桑乔带球 / 米尔纳铲空躺地 / 范戴克背手，三人同框），背景去色压暗、三人提亮，锅数直接标在人身上 =====
      {
        type: 'freeze', dur: 6.34, src: 57.2, image: 'frames/r57_2.jpg', H: I3, clock: '复盘', exit: false, occlude: false,
        view: [[0, 1234, 540, 1.05], [6.34, 1250, 556, 1.12]],
        items: [
          { type: 'focus', at: 0, dur: 0.45, dim: 0.62, desat: 0.85, spots: [
            { center: px(57.2, 690, 620), rx: 175, ry: 310 },
            { center: px(57.2, 905, 862), rx: 105, ry: 55 },     // 米尔纳伸手 / 头（避开前景达洛特）
            { center: px(57.2, 1410, 820), rx: 215, ry: 85 },    // 米尔纳躺地的腿
            { center: px(57.2, 1610, 585), rx: 200, ry: 335 },
          ] },
          stag(720, 100, '背锅鉴定结果', 0.1, 'lime', { size: 30 }),
          { type: 'namecard', anchor: px(57.2, 1420, 772), dy: 16, text: '米尔纳 · 背锅七成', color: 'red', at: 0.05, size: 34 },
          stag(380, 210, '右路漏人 · 背锅三成', 1.72, 'red', { size: 30 }),
          { type: 'namecard', anchor: px(57.2, 1512, 282), dy: 16, text: '范戴克 · 冤不冤？', color: 'lime', at: 3.32, size: 34 },
          // 投票按钮：放大、实心、画面中间（压在已压暗的达洛特身上，不挡三个当事人）
          stag(565, 500, '评论区站队', 3.95, '#ffffff', { size: 30 }),
          { type: 'label', screen: [395, 610], text: '冤 扣1', color: '#c6ff2e', solid: true, at: 4.1, size: 62, fixed: true },
          { type: 'label', screen: [735, 610], text: '不冤 扣2', color: '#ff4a3d', solid: true, at: 4.25, size: 62, fixed: true },
        ],
      },
      // ===== 43.75–44.06 循环尾帧：回到开场第一帧（同一帧 + 同一句提问），自动重播时无缝接上 =====
      { type: 'freeze', dur: 0.31, src: 56.25, image: fkey(56.25), H: I3, clock: '', exit: false, view: VC, items: [Q(1)] },
    ],
  };
}
