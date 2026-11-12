/*
 * 范佩西鱼跃头球（2014 世界杯 西班牙 v 荷兰）—— 4:3，口播 36.2s（整体延后 0.4s，成片 36.6s），素材 1280×720
 * 素材（原视频秒）：近景 2.0–4.8；主机位远景 4.8–12.7（布林德长传 ≈5.0，头球 ≈9.85，标定 K9 @9.0）；庆祝 12.7–18.3；
 *                  高机位回放 18.4–23.4（头球 ≈21.3）；近景跟拍 23.6–28.8（头球 ≈24.9，入网 ≈28.0）
 * 战术分析只用远景；战术板镜头内切换（9.0 帧）+ 动态推演“防守方以为的剧本”；慢放只做图形动效，胶囊只在定格 / 战术板。
 */
export function buildScript(D) {
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r = 22, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const trail = (k, color, a, x = {}) => ({ type: 'trail', thin: true, keys: k.keys, color, at: a, dur: 0.3, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const V = [[0, 640, 360, 1.0]];
  // 主机位（像素关键帧）
  const RM = K([[8.0, 528, 350], [8.6, 659, 400], [9.0, 765, 412], [9.4, 765, 400], [9.8, 745, 385]]);
  const SM = K([[9.0, 840, 415], [9.4, 862, 405], [9.8, 838, 402]]);
  const GM = K([[9.0, 385, 385], [9.4, 470, 385], [9.8, 484, 385]]);
  // 高机位回放
  const RH = K([[20.3, 468, 345], [20.7, 468, 343], [21.1, 488, 355], [21.4, 505, 345]]);
  const SH = K([[20.3, 535, 332], [20.7, 537, 338], [21.1, 555, 350], [21.4, 563, 355]]);
  const GH = K([[20.3, 143, 360], [20.7, 200, 355], [21.1, 260, 360], [21.4, 295, 355]]);
  // 战术板：9.0 帧标定机位（K9.json），球场米，球门在 x = -52.5
  const KC = [0.0903, 79.0246, 19.1668, -38.958, -8.3452, 2538.6153, 0.0038];
  const RVP = [-31.2, -1.6], RAM = [-28.6, -2.2], GK = [-45.7, -0.4];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1403, srcW: 1280, srcH: 720,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    chromeH: 190,   // 盖住右上角 FIFA TV 台标
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '卡西和拉莫斯', line2: '到底是怎么被算计的？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 2.2,
    },
    slow: [
      { dir: 'slowM', start: 8.9, fps: 90, count: 112 },
      { dir: 'slowH', start: 20.2, fps: 90, count: 149 },
    ],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–2.4 片头：范佩西近景（不剧透）
      { type: 'play', dur: 2.4, from: 2.2, to: 4.6, view: [[0, 640, 360, 1.0], [2.4, 640, 360, 1.04]] },

      // 2.4–7.2 主机位远景：布林德后场长传（唯一转场）—— 长传弧线 + 范佩西光圈
      {
        type: 'play', dur: 4.8, from: 4.9, to: 9.0, wipe: true, track: 'tWb', view: V,
        items: [
          ring(px(5.0, 307, 622), 'lime', 0.15, 22, { until: 1.6 }),
          { type: 'pass', thin: true, points: [px(5.0, 307, 622), px(9.0, 740, 380)], bend: -0.22, color: 'lime', at: 0.5, dur: 1.6 },
          ring(RM, 'lime', 3.5), trail(RM, 'lime', 3.7),
        ],
      },
      // 7.2–14.0 定格（9.0）：替拉莫斯和卡西想想 —— 推近拉莫斯 → 平移到卡西 → 拉开
      {
        type: 'freeze', dur: 6.8, src: 9.0, image: fkey(9.0), H: I3, clock: '换位思考', exit: true,
        view: [[0, 640, 360, 1.0], [1.0, 800, 400, 1.4], [2.6, 800, 400, 1.4], [3.6, 470, 390, 1.4], [5.6, 470, 390, 1.4], [6.8, 620, 390, 1.12]],
        items: [
          ring(px(9.0, 765, 412), 'lime', 0.2), ring(px(9.0, 840, 415), 'red', 0.4), ring(px(9.0, 385, 385), 'red', 3.3),
          tag(9.0, 890, 320, '拉莫斯 · 拼命回追', 2.3, 'red'),
          { type: 'run', thin: true, points: [px(9.0, 385, 385), px(9.0, 470, 388)], color: 'red', at: 3.6, dur: 0.5 },
          tag(9.0, 470, 300, '卡西 · 出击一半卡住', 3.8, 'red'),
        ],
      },
      // 14.0–19.5 战术板（镜头内切换 + 动态推演）：防守方以为的剧本 —— 减速卸球 → 拉莫斯关门 → 卡西角度卡死
      {
        type: 'board', dur: 5.5, image: fkey(9.0), clock: '防守剧本', camera: KC, inShot: true,
        timing: { fadeIn: 0.6, back: 0.6 }, path: [[0, 'photo'], [5.5, 'photo']], view: V, figScale: 0.95,
        players: [
          { id: 'rvp', p: RVP, team: 'home', tag: '范佩西', hl: true, hlAt: 0.7, face: [-1, 0],
            move: [[1.0, ...RVP], [2.0, -34.2, -1.5], [4.7, -34.2, -1.5], [4.9, ...RVP, 'reset']] },
          { p: [-24.7, 11.5], team: 'home', face: [-1, 0] },
          { id: 'ramos', p: RAM, team: 'away', tag: '拉莫斯', hl: true, hlAt: 2.4, face: [-1, 0],
            move: [[2.5, ...RAM], [3.5, -33.4, -1.9], [4.7, -33.4, -1.9], [4.9, ...RAM, 'reset']] },
          { id: 'gk', p: GK, team: 'away', tag: '卡西', hl: true, hlAt: 4.0, face: [1, 0] },
          ...[[-27.5, -10.7], [-26.8, 11.7], [-19.7, 8.1], [-21.0, 20.6], [-11.6, 23.6]].map((p) => ({ p, team: 'away', face: [-1, 0] })),
        ],
        ballMove: [[0, -24, -5], [0.9, -24, -5], [2.0, -34.6, -1.3], [4.7, -34.6, -1.3], [4.9, -24, -5]],
        items: [
          { type: 'footring', center: 'rvp', r: 0.8, color: 'lime', at: 0.7, dur: 0.3 },
          { type: 'label', anchor: [-34.2, -1.5], text: '以为 · 减速腾空卸球', color: 'lime', at: 1.2, dy: -170, dx: 40, until: 3.3 },
          { type: 'label', anchor: [-33.4, -1.9], text: '拉莫斯 · 关门', color: 'red', at: 3.4, dy: -170, dx: 120, until: 4.7 },
          { type: 'zone', points: [[-34.2, -1.5], [-52.5, 3.66], [-52.5, -3.66]], color: 'red', fill: 0.18, at: 4.0, dur: 0.3, until: 4.75 },
          { type: 'label', anchor: GK, text: '卡西 · 角度卡死', color: 'red', at: 4.15, dy: 110, dx: 0, until: 4.75 },
        ],
      },
      // 19.5–23.3 高机位慢放：防守逻辑完美，但天才不按套路 —— 三人光圈 + 范佩西不减速的轨迹
      {
        type: 'play', dur: 3.8, from: 20.2, to: 21.3, warm: true, track: 'tHb', view: V,
        items: [
          ring(RH, 'lime', 0.1), trail(RH, 'lime', 0.3), ring(SH, 'red', 0.3), ring(GH, 'red', 0.5),
          { type: 'pass', thin: true, points: [px(20.5, 468, 344), px(20.5, 200, 356)], color: 'red', arrow: false, at: 1.0, dur: 0.5, until: 2.6 },
          { type: 'pass', thin: true, points: [px(21.2, 495, 350), px(21.2, 330, 300), px(21.2, 100, 330)], bend: 0.3, color: 'lime', at: 2.7, dur: 0.6 },
        ],
      },
      // 23.3–26.4 主机位慢放：余光扫到卡西进退两难，压根不减速
      {
        type: 'play', dur: 3.1, from: 8.9, to: 9.8, warm: true, track: 'tW', view: V,
        items: [
          ring(RM, 'lime', 0.05), trail(RM, 'lime', 0.2), ring(GM, 'red', 0.4),
          { type: 'run', thin: true, points: [px(9.4, 470, 385), px(9.4, 560, 388)], color: 'red', at: 0.9, dur: 0.4 },
          { type: 'run', thin: true, points: [px(9.4, 470, 385), px(9.4, 400, 383)], color: 'red', at: 1.1, dur: 0.4 },
          { type: 'pass', thin: true, points: [px(9.6, 755, 392), px(9.6, 640, 380)], color: 'lime', at: 2.0, dur: 0.5 },
        ],
      },
      // 26.4–28.0 定格（9.83）：送分题硬改超纲题
      {
        type: 'freeze', dur: 1.6, src: 9.83, image: fkey(9.83), H: I3, clock: '超纲题', exit: true,
        view: [[0, 640, 360, 1.0], [0.6, 640, 380, 1.3], [1.6, 600, 370, 1.18]],
        items: [
          { type: 'pass', thin: true, points: [px(9.83, 735, 372), px(9.83, 480, 290), px(9.83, 215, 345)], bend: 0.35, color: 'lime', at: 0.2, dur: 0.5 },
          tag(9.83, 760, 300, '不停球 · 鱼跃头球吊射', 0.4, 'lime'),
        ],
      },
      // 28.0–33.3 近景跟拍：鱼雷一样砸出去 → 头球吊射 → 卡西没伸手 → 进网（同一镜头）
      { type: 'play', dur: 5.3, from: 23.7, to: 28.4, shots: [{ kick: 24.9, net: 28.0 }], view: V },
      // 33.3–36.6 结尾：庆祝，冲向场边教练
      { type: 'play', dur: 3.3, from: 15.8, to: 18.3, view: V },
    ],
  };
}
