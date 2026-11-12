/*
 * 布斯克茨“停球”助攻梅西（2011 欧冠半决赛 皇马 v 巴萨）—— 4:3，口播 44.35s（整体延后 0.4s，成片 44.75s）
 * 素材（原视频秒）：主机位远景 0.43–14.67（梅西 → 布斯克茨 ≈4.5，布斯克茨踩停 ≈5.0，梅西接球起速 ≈5.6，
 *   过阿韦洛亚 / 迪亚拉 7.2–8.7，射门 ≈11.2）；近景跟拍 14.8–20.6；球门后 21–23；高机位回放 23.2–34；近景射门入网 34–39.8
 * 战术解说一镜到底：3.8–39.4 全部在主机位远景同一个镜头里（慢放 + 定格 + 镜头内切换战术板）；开场和最后一句才换角度。
 * 标定：远景 10.2 帧（K102）+ 画面跟踪换算到 6.6 帧做战术板。身份（迪亚拉 / 阿韦洛亚）按口播和跑位推断，请核对。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r = 95, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const trail = (k, color, a, from = -1, x = {}) => ({ type: 'trail', thin: true, keys: k.keys.filter((p) => p[0] >= from), color, at: a, dur: 0.3, ...x });
  const pass = (a1, b1, a, x = {}) => ({ type: 'pass', thin: true, points: [a1, b1], color: 'lime', at: a, dur: 0.4, ...x });
  const run = (pts, color, a, x = {}) => ({ type: 'run', thin: true, points: pts, color, at: a, dur: 0.45, ...x });
  const zone = (pts, color, a, x = {}) => ({ type: 'zone', points: pts, color, fill: 0.12, at: a, dur: 0.4, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, ...o });   // 自动避让，不挡球员
  const V = [[0, 960, 540, 1.0]];
  const VW = [[0, 960, 520, 1.0]];
  const MS = K(F.messiK), BS = K(F.busiK), D10 = K(F.d10K), RR = K(F.rK);   // 梅西 / 布斯克茨 / 迪亚拉(10 号) / 右侧上抢的后卫（逐帧跟踪）
  // 皮球关键帧（像素，原视频秒）：带球时在脚前，传球 / 踩停按画面
  const BALL = K([[2.0, 160, 640], [3.0, 256, 652], [3.6, 270, 690], [4.2, 275, 677], [4.45, 300, 640], [4.8, 575, 537], [5.0, 606, 525], [5.4, 606, 525],
    [5.7, 640, 500], [6.0, 520, 450], [6.6, 880, 425], [7.2, 1144, 416], [7.8, 1262, 390], [8.4, 1342, 394], [9.0, 1356, 414], [9.6, 1150, 470], [10.2, 1210, 470], [10.8, 1300, 470]]);
  const tail = (a, x = {}) => ({ type: 'balltail', keys: BALL.keys, at: a, dur: 0.01, ...x });
  // 战术板：远景 6.6 帧机位（K102 标定 + 画面跟踪换算，拟合误差 2px），球场米，进攻方向 +x
  const KC = [10.0397, 40.6465, 10.3324, 21.5758, -1.5028, 5687.9624, 0.0297];
  const ME = [21.8, -6.3], BU = [20.0, -6.8], AR = [21.6, -9.9], DI = [29.7, -10.8];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1199, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.33,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '布斯克茨这脚“停球”', line2: '凭什么是史上最嚣张助攻？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 3.6,
    },
    slow: [{ dir: 'slowM', start: 1.5, fps: 90, count: 922 }],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–3.8 片头：高机位回放（梅西带球，不到射门）
      { type: 'play', dur: 3.8, from: 23.3, to: 27.1, view: [[0, 960, 540, 1.0], [3.8, 960, 540, 1.04]] },

      // ===== 战术解说：以下全部是主机位远景同一镜头 =====
      // 3.8–7.9 慢放（唯一转场）：皇马合围 —— 梅西光圈 + 三名白衣合围箭头 → 梅西把球交给布斯克茨
      {
        type: 'play', dur: 4.1, from: 2.0, to: 4.6, wipe: true, track: 'tMb', view: [[0, 700, 520, 1.0], [4.1, 760, 520, 1.0]],
        shots: [{ kick: 4.5 }],
        items: [
          tail(0), ring(MS, 'lime', 0.3, 95, { until: 3.7 }), trail(MS, 'lime', 0.5, 2.0, { until: 3.7 }),
          run([px(3.6, 360, 300), px(3.6, 300, 520)], 'red', 1.2), run([px(3.6, 570, 630), px(3.6, 380, 650)], 'red', 1.4), run([px(3.6, 765, 780), px(3.6, 520, 720)], 'red', 1.6),
          zone([px(3.6, 140, 520), px(3.6, 600, 520), px(3.6, 640, 760), px(3.6, 120, 760)], 'red', 2.0, { until: 3.9 }),
          ring(BS, 'lime', 3.0), pass(px(4.4, 290, 600), px(4.6, 600, 520), 3.4),
        ],
      },
      // 7.9–10.4 慢放：布斯克茨不分边不回传，把球踩死，顺势往旁边一撤
      {
        type: 'play', dur: 2.5, from: 4.6, to: 5.4, warm: true, track: 'tMb', view: [[0, 760, 520, 1.0]],
        shots: [{ kick: 5.0 }],
        items: [
          tail(0), ring(BS, 'lime', 0, 95, { dur: 0.01 }), trail(BS, 'lime', 0.3, 4.8),
          run([px(5.2, 640, 510), px(5.2, 760, 470)], 'lime', 1.5),
        ],
      },
      // 10.4–13.0 定格（5.4）：踩死原地 → 撤开看戏（推近布斯克茨 → 平移到球 → 拉开）
      {
        type: 'freeze', dur: 2.6, src: 5.4, image: fkey(5.4), H: I3, clock: '踩死原地', exit: true,
        view: [[0, 760, 520, 1.0], [0.7, 640, 520, 1.4], [1.6, 520, 540, 1.4], [2.6, 760, 520, 1.0]],
        items: [
          ring(px(5.4, 630, 514), 'lime', 0.1),
          tag(5.4, 760, 380, '布斯克茨 · 把球踩死', 0.3, 'lime'),
          run([px(5.4, 640, 510), px(5.4, 800, 460)], 'lime', 0.9),
          tag(5.4, 900, 420, '撤开 · 像局外人看戏', 1.1, 'lime'),
          ring(px(5.4, 301, 568), 'lime', 1.5),
        ],
      },
      // 13.0–15.2 慢放：看似随意的停顿 —— 梅西插上接球，前方虚线起速空间
      {
        type: 'play', dur: 2.2, from: 5.4, to: 6.6, warm: true, track: 'tMb', view: [[0, 760, 520, 1.0], [2.2, 960, 520, 1.0]],
        items: [
          tail(0), ring(MS, 'lime', 0.05), trail(MS, 'lime', 0.2, 5.4), ring(BS, 'lime', 0.05, 30, { until: 1.6 }),
          zone([px(6.0, 640, 400), px(6.0, 1100, 340), px(6.0, 1160, 480), px(6.0, 700, 520)], 'lime', 0.8),
          pass(px(6.2, 600, 440), px(6.2, 1060, 400), 1.2, { bend: 0.2 }),
        ],
      },
      // 15.2–21.6 战术板（镜头内切换 + 动态推演，6.6 帧）：迪亚拉 / 阿韦洛亚落位关门 → 梅西小步连续触球穿过
      {
        type: 'board', dur: 6.4, image: fkey(6.6), clock: '关门绞杀', camera: KC, inShot: true,
        timing: { fadeIn: 0.6, back: 0.6 }, path: [[0, 'photo'], [6.4, 'photo']], view: VW, figScale: 0.5, underlay: 0.32,
        players: [
          { id: 'messi', p: ME, team: 'home', tag: '梅西', hl: true, hlAt: 0.7, face: [1, 0.2],
            move: [[3.2, ...ME], [3.6, 23.0, -5.6], [4.0, 24.3, -5.0], [4.4, 25.6, -4.4], [4.8, 27.2, -3.6], [5.4, 27.2, -3.6], [5.7, ...ME, 'reset']] },
          { p: BU, team: 'home', tag: '布斯克茨', face: [1, 0.1] },
          { id: 'arb', p: AR, team: 'away', tag: '阿韦洛亚', hl: true, hlAt: 1.0, face: [1, 0.3],
            move: [[1.0, ...AR], [2.0, 23.3, -7.9], [5.4, 23.3, -7.9], [5.7, ...AR, 'reset']] },
          { id: 'dia', p: DI, team: 'away', tag: '迪亚拉', hl: true, hlAt: 1.1, face: [-1, 0.2],
            move: [[1.1, ...DI], [2.2, 26.4, -5.6], [4.0, 26.4, -5.6], [4.3, 25.4, -4.9], [5.4, 25.4, -4.9], [5.7, ...DI, 'reset']] },
          ...[[30.1, -3.9], [29.3, -19.1]].map((p) => ({ p, team: 'away', face: [-1, 0] })),
        ],
        ballMove: [[0, 22.1, -5.9], [3.2, 22.1, -5.9], [3.5, 23.4, -5.4], [3.9, 24.7, -4.8], [4.3, 26.0, -4.2], [4.7, 27.6, -3.4], [5.4, 27.6, -3.4], [5.7, 22.1, -5.9]],
        items: [
          { type: 'footring', center: 'messi', r: 0.8, color: 'lime', at: 0.7, dur: 0.3 },
          { type: 'label', anchor: [24.8, -7.4], text: '迪亚拉 · 阿韦洛亚 提前落位', color: 'red', at: 1.3, dy: 150, dx: 0, until: 2.6 },
          { type: 'zone', points: [[23.3, -7.9], [26.4, -5.6], [26.0, -3.6], [23.0, -5.0]], color: 'red', fill: 0.2, at: 2.2, dur: 0.3, until: 3.4 },
          { type: 'label', anchor: [25, -5.5], text: '重心下沉 · 关门绞杀', color: 'red', at: 2.3, dy: 110, dx: 40, until: 3.3 },
          { type: 'label', anchor: 'messi', text: '极小步幅 · 连续触球', color: 'lime', at: 3.6, dy: 150, dx: 60, until: 5.5 },
        ],
      },
      // 21.6–25.8 慢放（回到同一镜头）：梅西步频撕裂防守 —— 光圈 + 轨迹 + 两名防守者光圈
      {
        type: 'play', dur: 4.2, from: 6.6, to: 7.8, warm: true, track: 'tMb', view: VW,
        items: [
          tail(0), ring(MS, 'lime', 0, 95, { dur: 0.01 }), trail(MS, 'lime', 0.2, 6.6),
          ring(D10, 'red', 0.4), ring(RR, 'red', 0.6),
          run([px(7.4, 1450, 340), px(7.4, 1300, 380)], 'red', 2.8),
        ],
      },
      // 25.8–28.4 定格（7.8）：节奏差 —— 迪亚拉伸脚上抢踏空（推近迪亚拉 → 平移到球 → 拉开）
      {
        type: 'freeze', dur: 2.6, src: 7.8, image: fkey(7.8), H: I3, clock: '节奏差', exit: true,
        view: [[0, 960, 520, 1.0], [0.7, 1260, 420, 1.4], [1.5, 1200, 420, 1.4], [2.6, 960, 520, 1.0]],
        items: [
          ring(px(7.8, 1216, 376), 'lime', 0.1), ring(px(7.8, 1346, 279), 'red', 0.2),
          run([px(7.8, 1346, 279), px(7.8, 1290, 330)], 'red', 0.5),
          tag(7.8, 1420, 250, '迪亚拉 · 伸脚踏空', 0.7, 'red'),
          tag(7.8, 1100, 300, '节奏差 · 球已经走了', 1.4, 'lime'),
        ],
      },
      // 28.4–31.6 慢放：踏空皮球运行的节拍 —— 梅西光圈 + 球路
      {
        type: 'play', dur: 3.2, from: 7.8, to: 8.7, warm: true, track: 'tMb', view: VW,
        items: [
          tail(0), ring(MS, 'lime', 0, 95, { dur: 0.01 }), trail(MS, 'lime', 0.1, 7.8),
          ring(RR, 'red', 0.2, 95, { until: 2.0 }), ring(D10, 'red', 0.3, 95, { until: 2.4 }),
          pass(px(8.0, 1262, 390), px(8.6, 1500, 420), 1.0, { arrow: true }),
        ],
      },
      // 31.6–34.4 定格（8.7）：阿韦洛亚来不及调整朝向，视线被隔绝
      {
        type: 'freeze', dur: 2.8, src: 8.7, image: fkey(8.7), H: I3, clock: '视线隔绝', exit: true,
        view: [[0, 960, 520, 1.0], [0.8, 1250, 380, 1.4], [1.7, 1300, 380, 1.4], [2.8, 960, 520, 1.0]],
        items: [
          ring(px(8.7, 1255, 390), 'lime', 0.1), ring(px(8.7, 1390, 392), 'red', 0.2),
          run([px(8.7, 1120, 360), px(8.7, 1410, 408)], 'red', 0.5),
          tag(8.7, 1450, 230, '阿韦洛亚 · 来不及转身', 0.6, 'red'),
          tag(8.7, 1060, 250, '视线 · 被身体隔绝', 1.5, 'lime'),
        ],
      },
      // 34.4–39.4 慢放：身前是轰然崩塌的皇马铁闸 —— 梅西光圈 + 轨迹，前方空当 → 射门
      {
        type: 'play', dur: 5.0, from: 8.7, to: 10.4, warm: true, track: 'tMb', view: VW,
        items: [
          tail(0), ring(MS, 'lime', 0, 95, { dur: 0.01 }), trail(MS, 'lime', 0.1, 8.7),
          zone([px(9.6, 1150, 440), px(9.6, 1700, 380), px(9.6, 1800, 560), px(9.6, 1200, 600)], 'lime', 1.6),
          pass(px(10.0, 1150, 470), px(10.3, 1500, 300), 3.6, { bend: 0.15 }),
        ],
      },
      // ===== 战术解说结束 =====
      // 39.4–44.75 结尾：近景射门 → 入网（同一镜头），不加标注
      { type: 'play', dur: 5.35, from: 34.1, to: 39.45, shots: [{ kick: 35.25, net: 38.2 }], view: V },
      // 44.75–58.85 口播结束后：完整原镜头（主机位远景，正常速度，从拿球一直到进网），无标注，配现场氛围声
      { type: 'play', dur: 14.1, from: 0.5, to: 14.6, view: [[0, 700, 540, 1.0], [4.5, 720, 540, 1.0], [7.0, 900, 540, 1.0], [10.0, 1050, 540, 1.0], [14.1, 1100, 540, 1.0]], shots: [{ kick: 4.5 }, { kick: 5.0 }, { kick: 11.1, net: 12.4 }] },
    ],
  };
}
