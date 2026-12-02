/*
 * 贝林厄姆外脚背骗门将 —— 竖屏 1080×1920 原片（自带口播 + 贴纸），一刀不剪、贴纸不动，只叠加动效 / 音效 / 字幕。
 * 原片镜头：0–2.67 进球近景开场；2.67–33.13 高机位（6.97 / 20.57 / 29.0 原片自带推镜跳变）；33.13–36.27 门将背后机位；36.27–40.5 贝林起脚 → 摇到球门。
 * v2：16.6s 处插入 3.6s 镜头内战术板（画面 + 口播一起暂停：voice48.wav 在 16.6 插入 3.6s 静音），之后原片照常接上。
 * 字幕 / 进度条 / 图元都按原片时间写，16.6 之后统一顺延 BD。
 * 名字卡锚点 = 逐帧 CSRT 跟踪的头顶（平滑），出现时段避开原片贴纸（黄圈 / 红箭头 / 问号都在球员头顶附近）。
 */
export function buildScript(D) {
  const K = (a) => ({ keys: a });
  const HD = D.heads, FT = D.feet;
  const YEL = '#ffd54a';
  const card = (n, text, a, until, color = 'lime') => ({ type: 'namecard', anchor: K(HD[n]), dy: 18, text, at: a, until, color, size: 54 });
  const ring = (n, color, a, until, r = 26) => ({ type: 'footring', center: K(FT[n]), r, color, at: a, dur: 0.35, until });
  const stag = (x, y, text, a, color, o = {}) => ({ type: 'label', screen: [x, y], text, color, at: a, fixed: true, size: 50, ...o });
  const tagAt = (n, text, a, until, color, dy = 70) => ({ type: 'label', anchor: K(FT[n]), text, color, at: a, until, dx: 0, dy, size: 46, fixed: true, leader: false });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const SPLIT = 16.6, BD = 3.6;                       // 战术板插入点（原片秒）与时长
  const sh = (t) => (t >= SPLIT ? t + BD : t);        // 原片秒 → 成片秒
  // 图元按原片时间写，拆进前后两段 play：跨过插入点的图元在后段第一帧直接显示（不再弹一次、不发声）
  const part = (items, a, b) => items.filter((it) => (it.at ?? 0) < b && (it.until ?? 99) > a).map((it) => {
    const o = { ...it, at: (it.at ?? 0) - a }; if (it.until != null) o.until = it.until - a;
    if (o.at < 0) { o.at = 0; o.dur = 0.01; } return o; });
  // ---- 战术板：16.6 帧标定（K166：禁区线 + 弧顶 + 近端边线，残差小），球场米，球门在 -x ----
  const PL = D.K166.pl;

  return {
    brand: { name: 'NEO', tag: '战术拆解' },
    fps: 30, frameCount: 1215, srcW: 1080, srcH: 1920,
    fadeOut: 0, showSubtitles: true, subSize: 64, subY: 1690, ringFlat: 0.33, chromeH: 0, hideChrome: true,
    opener: {
      tag: '战术拆解 # TACTICAL BREAKDOWN',
      line1: '贝林厄姆一脚外脚背', line2: '凭什么说他比佩德里更强？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 300, scale: 1.25, out: 2.45,
    },
    progress: { from: 2.75, until: sh(40.3), yPx: 372, scale: 1.6, hide: [[sh(19.45), sh(20.6)]], steps: [
      { label: '库库雷利亚失误', at: 2.75 }, { label: '球落到贝林脚下', at: sh(24.77) }, { label: '外脚背骗门将', at: sh(33.13) },
    ] },
    slow: [],
    tracks: {},
    subtitles: D.vo.map((v) => ({ at: sh(v.start), end: sh(v.end), text: v.text })),
    segments: segs(),
  };

  function segs() {
    const ITEMS = [
          // ===== 2.7–7 库库雷利亚带球加速，对手大步流星逼近 =====
          card('cuc', '库库雷利亚', 4.25, 6.9, 'lime'),
          ring('cuc', 'lime', 4.3, 21.6),
          ring('opp', 'red', 4.5, 10.4),
          { type: 'link', a: K(FT.opp), b: K(FT.cuc), color: '#ffffff', at: 5.0, dur: 0.4, until: 7.3 },
          tagAt('opp', '大步流星 · 封堵路线', 5.2, 7.3, 'red'),
          // ===== 7.4–9.7 仓促处理，球趟大了 =====
          tagAt('cuc', '仓促处理 · 趟球过大', 8.0, 9.9, 'red'),
          // ===== 9.9–16.5 小乌龟夹在两名防守球员之间，传过去就被断 =====
          card('mbap', '小乌龟', 10.0, 12.5, 'lime'),
          ring('mbap', 'lime', 10.05, 16.4),
          ring('defL', 'red', 11.0, 14.9), ring('defR', 'red', 11.15, 14.9),
          { type: 'link', a: K(FT.defL), b: K(FT.mbap), color: 'red', at: 11.4, dur: 0.4, until: 14.9 },
          { type: 'link', a: K(FT.defR), b: K(FT.mbap), color: 'red', at: 11.55, dur: 0.4, until: 14.9 },
          tagAt('mbap', '孤身夹在两人之间', 11.8, 14.9, 'red', 75),
          card('mbap', '小乌龟', 14.55, 16.4, 'lime'),
          card('cuc', '库库雷利亚', 11.0, 13.8, 'lime'),
          stag(540, 1330, '此时传球 · 很容易被拦截', 14.0, 'red', { until: 16.6 }),
          // ===== 17.5–20.5 最简单的选择：另一侧的迪奥曼德 =====
          // 迪奥曼德 19.3 前在画面右边外（镜头摇过去才进画），先给方向提示
          stag(800, 640, '看另一侧 →', 17.9, 'lime', { until: 19.35 }),
          card('diom', '迪奥曼德', 19.4, 20.5, 'lime'),
          ring('diom', 'lime', 19.4, 20.5),
          { type: 'pass', points: [K(FT.cuc), K(FT.diom)], color: 'lime', at: 19.45, dur: 0.45, until: 20.5, arrow: true, bend: -0.15 },
          tagAt('diom', '最简单的选择', 19.6, 20.5, 'lime', 72),
          // ===== 20.6–24.6 紧逼下操之过急，传球失误 =====
          card('cuc', '库库雷利亚', 20.65, 23.5, 'red'),
          stag(540, 1330, '操之过急 · 传球失误', 22.1, 'red', { until: 24.7 }),
          // ===== 24.8–29 防守球员杀出解围，皮球落到贝林厄姆脚下 =====
          stag(540, 1330, '防守球员杀出解围', 24.8, YEL, { until: 26.2 }),
          ring('bell', 'lime', 26.35, 33.1, 28),
          tagAt('bell', '球落贝林脚下', 26.5, 28.95, 'lime', 72),
          // ===== 29–33 挑球调整到绝佳射门位 =====
          card('bell', '贝林厄姆', 29.1, 33.1, 'lime'),
          tagAt('bell', '挑球 · 调整到射门位', 29.7, 33.1, 'lime', 72),
          // ===== 33.13–36.27 门将预判近角 =====
          card('gk', '门将', 33.3, 36.2, 'red'),
          { type: 'footring', center: px(34.0, 630, 1090), r: 80, color: 'red', at: 33.35, dur: 0.35, until: 36.2 },
          stag(300, 860, '预判近角', 34.2, 'red', { until: 36.2, size: 44 }),
          stag(300, 1260, '远角 · 露出来了', 35.0, 'lime', { until: 36.2, size: 44 }),
          // ===== 36.27–40.5 外脚背打远角，彻底骗过门将 =====
          stag(640, 640, '外脚背 · 打远角', 36.45, 'lime', { until: 38.9, size: 46 }),
          { type: 'burst', center: px(37.4, 550, 1092), at: 37.4, dur: 0.8, until: 38.2, color: 'lime' },
          stag(540, 700, '彻底骗过门将', 39.05, 'red', { until: 40.45, size: 48 }),
    ];
    const V = [[0, 540, 960, 1.0]];
    const TOP = { x: -23.5, y: 5, elev: 64, dist: 55, width: 27 };
    return [
      { type: 'play', dur: SPLIT, from: 0, to: SPLIT, view: V, occlude: false, items: part(ITEMS, 0, SPLIT) },
      // ===== 战术板（16.6 帧，画面 + 口播暂停 3.6s）：传小乌龟必被断 / 传迪奥曼德最简单 =====
      {
        type: 'board', dur: BD, image: 'frames/f00499.jpg', clock: '传球选择', camera: D.K166.camera, inShot: true,
        timing: { fadeIn: 0.45, rise: 0.8, hold: 1.9, back: 0.45 }, view: V, figScale: 0.85, underlay: 0.32,
        path: [[0, 'photo'], [BD, 'photo']],   // 机位不动，立牌小人直接站在实拍球员脚下
        players: [
          { id: 'cuc', p: PL.cuc, team: 'home', tag: '库库雷利亚', hl: true, hlAt: 0.5, face: [-1, -0.5] },
          { id: 'mbap', p: PL.mbap, team: 'home', tag: '小乌龟', face: [-1, 0] },
          { id: 'diom', p: PL.diom, team: 'home', tag: '迪奥曼德', hl: true, hlAt: 2.15, face: [-1, 0] },
          { id: 'opp', p: PL.opp, team: 'away', face: [-1, 0] },
          { id: 'defL', p: PL.defL, team: 'away', face: [1, 0] },
          { id: 'defR', p: PL.defR, team: 'away', face: [1, 0] },
          { id: 'def3', p: PL.def3, team: 'away', face: [-1, 0] },
        ],
        ballMove: [[0, ...PL.ball], [BD, ...PL.ball]],
        items: [
          { type: 'footring', center: 'cuc', r: 0.9, color: 'lime', at: 0.5, dur: 0.3 },
          { type: 'pass', points: [PL.ball, PL.mbap], color: 'red', at: 1.0, dur: 0.45 },
          { type: 'zone', points: Array.from({ length: 24 }, (_, i) => [PL.mbap[0] + 4 * Math.cos(i / 24 * 2 * Math.PI), PL.mbap[1] + 4 * Math.sin(i / 24 * 2 * Math.PI)]), color: 'red', fill: 0.22, at: 1.15, dur: 0.35 },
          { type: 'cross', pos: [PL.ball[0] + (PL.mbap[0] - PL.ball[0]) * 0.55, PL.ball[1] + (PL.mbap[1] - PL.ball[1]) * 0.55], at: 1.45, dur: 0.3 },
          { type: 'label', anchor: [PL.mbap[0], PL.mbap[1] + 4], text: '夹在两人之间 · 必被拦截', color: 'red', at: 1.5, dy: -90, dx: 0, fixed: true, size: 40 },
          { type: 'footring', center: 'diom', r: 0.9, color: 'lime', at: 2.15, dur: 0.3 },
          { type: 'pass', points: [PL.ball, PL.diom], color: 'lime', at: 2.2, dur: 0.55, arrow: true, bend: 0.12 },
          { type: 'label', anchor: [PL.diom[0], PL.diom[1] - 2], text: '最简单的选择 · 身边没人', color: 'lime', at: 2.5, dy: 120, dx: -150, fixed: true, size: 40 },
        ],
      },
      { type: 'play', dur: 40.5 - SPLIT, from: SPLIT, to: 40.5, view: V, occlude: false, items: part(ITEMS, SPLIT, 40.5) },
    ];
  }
}
