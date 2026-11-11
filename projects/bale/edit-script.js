/*
 * 贝尔长途奔袭破门（2010 欧冠 国际米兰 v 热刺）—— 4:3，口播 50.64s
 * 机位：高机位远景 16.93–25.53（tH）/ 侧面远景 25.53–33.53（tB，标定 KB @25.6）/ 主机位 33.53–45.63（tM）
 *       近景：46.2–50.8（跟拍 + 入网，结尾）/ 50.8–58.4（侧面 + 门后，片头取 51.0–53.6，不剧透）
 * 战术分析只用远景；1 个立牌小人战术板（空间压迫）；近景放片头和结尾，不加标注。
 * 球员：贝尔（3 号，主角，绿）；麦孔（13）、萨内蒂（4，袖标）、萨穆埃尔（25）—— 对手，红。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const BB = K(F.baleB), ZB = K(F.zanB), MB = K(F.maiB), SB = K(F.samB);
  const BH = K(F.baleH), MH = K(F.maiH), BM = K(F.baleM), ZM = K(F.zanM), SM = K(F.samM);
  const at = (k, t) => { const a = k.keys; let b = a[0]; for (const x of a) if (x[0] <= t + 1e-6) b = x; return { keys: [[b[0], b[1], b[2]]] }; };
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const route = (k, color, a, from, x = {}) => ({ type: 'trail', thin: true, keys: k.keys.filter((p) => p[0] >= from), color, at: a, dur: 0.3, ...x });
  const label = (anchor, text, a, color = 'lime', x = {}) => ({ type: 'label', anchor, text, color, at: a, dy: -200, dx: 60, ...x });
  const V = [[0, 960, 540, 1.0]];
  const VB = [[0, 960, 470, 1.0]];
  // 战术板：侧面远景 25.6 帧标定机位（KB.json），球员位置 = 标定换算的球场米（进攻方向 +x，远侧边线 y = -34）
  const KCAM = [1.038, 90.752, 18.270, -5.852, -16.649, 15000, -0.0046];
  const BALE = [-8.1, -25.3], MAI = [-2.7, -24.1], ZAN = [-7.3, -20.9];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1748, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    chromeH: 178,   // 顶栏加高，盖住右上角 UEFA 台标
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '你以为顶级边路过人', line2: '还得靠节奏变化？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 170, scale: 0.78, out: 2.4,
    },
    slow: [
      { dir: 'slowH', start: 17.2, fps: 90, count: 191 },
      { dir: 'slowB', start: 25.55, fps: 90, count: 577 },
      { dir: 'slowM', start: 38.3, fps: 90, count: 240 },
    ],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start, end: v.end, text: v.text })),
    segments: [
      // 0–2.62 片头：近景侧面跟拍（起脚前，不剧透）
      { type: 'play', dur: 2.62, from: 51.0, to: 53.62, view: [[0, 960, 540, 1.0], [2.62, 960, 540, 1.04]] },

      // 2.62–7.55 高机位远景：后场拿球，一路推进（正常速度，唯一转场）
      { type: 'play', dur: 4.93, from: 16.95, to: 21.88, wipe: true, view: V },

      // 7.55–11.55 黑屏战术板（立牌小人）：侧面远景 25.6 同机位长出 → 斜俯视看身前半场空当 → 点出对位的麦孔 → 降回
      {
        type: 'board', dur: 4.0, image: fkey(25.6), clock: '空间压迫', camera: KCAM,
        timing: { fadeIn: 0.4, back: 0.7 },
        path: [[0, 'photo'], [0.4, 'photo'], [1.3, { x: 6, y: -20, elev: 58, azim: 25, dist: 70, width: 58 }],
               [2.5, { x: 5, y: -20, elev: 56, azim: 20, dist: 70, width: 56 }], [3.3, { x: -3, y: -23, elev: 45, azim: 10, dist: 45, width: 30 }], [4.0, 'photo']],
        view: [[0, 960, 470, 1.0], [0.4, 960, 470, 1.0], [1.3, 960, 540, 1.0], [3.3, 960, 540, 1.0], [4.0, 960, 470, 1.0]],
        players: [
          { p: BALE, team: 'home', tag: '贝尔', hl: true, hlAt: 1.1, stride: 0.5, face: [1, 0] },
          { p: [-11.1, -15.5], team: 'home', face: [1, -0.2] }, { p: [-9.2, -8.3], team: 'home', face: [1, 0] },
          { p: MAI, team: 'away', tag: '麦孔', hl: true, hlAt: 2.6, face: [-1, 0] },
          { p: ZAN, team: 'away', face: [1, 0] }, { p: [-7.9, -6.8], team: 'away', face: [1, 0] }, { p: [-11.0, -6.3], team: 'away', face: [1, 0] },
        ],
        items: [
          { type: 'footring', center: BALE, r: 0.9, color: 'lime', at: 1.1, dur: 0.3 },
          { type: 'zone', points: [[-1, -33.5], [32, -33.5], [32, -12], [-1, -12]], color: 'lime', fill: 0.13, at: 1.3, dur: 0.4 },
          { type: 'run', thin: true, points: [BALE, [6, -27], [22, -27.5]], color: 'lime', at: 1.45, dur: 0.5 },
          { type: 'label', anchor: [16, -22], text: '身前 · 半个球场的空当', color: 'lime', at: 1.6, dy: 0, dx: 0 },
          { type: 'footring', center: MAI, r: 0.9, color: 'red', at: 2.6, dur: 0.3 },
          { type: 'label', anchor: MAI, text: '麦孔 · 世一卫', color: 'red', at: 2.75, dy: -150, dx: 60 },
        ],
      },

      // 11.55–13.66 侧面远景慢放：对位麦孔（“这可是当时的世一卫”）
      {
        type: 'play', dur: 2.11, from: 25.6, to: 26.25, warm: true, track: 'tB', view: VB,
        items: [
          ring(BB, 'lime', 0.05, 42), route(BB, 'lime', 0.1, 25.6), ring(MB, 'red', 0.1, 42),
          label(MB, '麦孔 · 世一卫', 0.25, 'red', { dx: 40 }),
        ],
      },
      // 13.66–16.20 定格（高机位 17.45）：麦孔第一时间想卡住内线 —— 推近麦孔 → 平移到贝尔 → 拉开
      {
        type: 'freeze', dur: 2.54, src: 17.45, image: fkey(17.45), H: I3, clock: '对位麦孔', exit: true,
        view: [[0, 960, 540, 1.0], [0.8, 1150, 700, 1.4], [1.6, 1060, 640, 1.42], [2.54, 1060, 600, 1.12]],
        items: [
          ring(at(MH, 17.45), 'red', 0.1, 36), ring(at(BH, 17.45), 'lime', 0.2, 36),
          { type: 'run', thin: true, points: [at(MH, 17.45), px(17.45, 960, 860)], color: 'red', at: 0.4, dur: 0.5 },
          label(at(MH, 17.45), '麦孔 · 想卡内线', 0.6, 'red', { dx: 120, dy: -120 }),
          { type: 'run', thin: true, points: [at(BH, 17.45), px(17.45, 1330, 760), px(17.45, 1500, 560)], color: 'lime', at: 1.4, dur: 0.6 },
          label(px(17.45, 1450, 600), '贝尔 · 走外圈', 1.7, 'lime', { dx: 0, dy: -60 }),
        ],
      },
      // 16.20–20.43 侧面远景慢放：步频突破极限，从外圈超车
      {
        type: 'play', dur: 4.23, from: 25.95, to: 27.25, warm: true, track: 'tB', view: VB,
        items: [
          ring(BB, 'lime', 0.05, 42), route(BB, 'lime', 0.1, 25.95), ring(MB, 'red', 0.05, 42, { until: 1.05 }), ring(ZB, 'red', 0.6, 42),
          label(BB, '高频步点 · 突破极限', 0.5, 'lime', { until: 2.6 }),
          label(BB, '外圈超车', 2.9, 'lime'),
        ],
      },
      // 20.43–22.95 定格（换回高机位 17.75）：细品麦孔这个转身
      {
        type: 'freeze', dur: 2.52, src: 17.75, image: fkey(17.75), H: I3, clock: '细品转身', exit: true,
        view: [[0, 960, 540, 1.0], [0.8, 1130, 620, 1.42], [1.7, 1060, 600, 1.42], [2.52, 1040, 560, 1.12]],
        items: [
          ring(at(MH, 17.75), 'red', 0.1, 36), ring(at(BH, 17.75), 'lime', 0.15, 36),
          label(at(MH, 17.75), '麦孔 · 转身慢半拍', 0.4, 'red', { dx: 140, dy: -150 }),
          label(at(BH, 17.75), '贝尔 · 起速', 1.3, 'lime', { dx: -120, dy: -160 }),
        ],
      },
      // 22.95–28.18 高机位慢放：防守硬直 → 伸手拽不到 → 身后吃尾气
      {
        type: 'play', dur: 5.23, from: 17.72, to: 19.3, warm: true, track: 'tH', view: V,
        items: [
          ring(BH, 'lime', 0.05, 36), route(BH, 'lime', 0.1, 17.72), ring(MH, 'red', 0.05, 36, { until: 2.1 }),
          label(MH, '防守硬直', 0.3, 'red', { dx: 80, until: 2.0 }),
          label(BH, '甩开 · 吃尾气', 3.0, 'lime'),
        ],
      },
      // 28.18–32.32 侧面远景慢放：中路回追的萨内蒂 → 试图封堵的萨穆埃尔
      {
        type: 'play', dur: 4.14, from: 28.8, to: 30.45, warm: true, track: 'tB', view: VB,
        items: [
          ring(BB, 'lime', 0.05, 42), route(BB, 'lime', 0.1, 28.6), ring(ZB, 'red', 0.05, 42), route(ZB, 'red', 0.1, 28.6),
          label(ZB, '萨内蒂 · 内线回追', 0.2, 'red', { dx: -60, until: 2.8 }),
          ring(SB, 'red', 3.0, 42),
          label(SB, '萨穆埃尔 · 封堵', 3.1, 'red', { dx: -40 }),
        ],
      },
      // 32.32–37.06 侧面远景慢放：物理降维打击，全成了木桩（萨穆埃尔倒地扑空）
      {
        type: 'play', dur: 4.74, from: 30.45, to: 31.9, track: 'tB', view: VB,
        items: [
          ring(BB, 'lime', 0, 42, { dur: 0.01 }), route(BB, 'lime', 0, 29.8, { dur: 0.01 }),
          ring(ZB, 'red', 0, 42, { dur: 0.01 }), ring(SB, 'red', 0, 42, { dur: 0.01 }),
          label(ZB, '萨内蒂 · 追不上', 0.5, 'red', { dx: -40, until: 2.9 }),
          label(SB, '萨穆埃尔 · 倒地扑空', 3.4, 'red', { dx: 60 }),
        ],
      },
      // 37.06–39.70 定格（主机位 38.4）：没有变向、没有假动作 —— 推近贝尔 → 平移到萨内蒂 → 拉开
      {
        type: 'freeze', dur: 2.64, src: 38.4, image: fkey(38.4), H: I3, clock: '零变向', exit: true,
        view: [[0, 960, 540, 1.0], [0.8, 820, 560, 1.12], [1.7, 1120, 560, 1.12], [2.64, 980, 540, 1.04]],
        items: [
          ring(at(BM, 38.4), 'lime', 0.1, 60), ring(at(ZM, 38.4), 'red', 0.2, 60),
          { type: 'pass', thin: true, points: [at(BM, 38.4), px(38.4, 120, 960)], color: 'lime', at: 0.4, dur: 0.5 },
          label(px(38.4, 330, 560), '一条直线 · 零变向', 0.6, 'lime', { dx: 0, dy: 0, fixed: true }),
          label(px(38.4, 1560, 330), '萨内蒂 · 只能追', 1.5, 'red', { dx: 0, dy: 0, fixed: true }),
        ],
      },
      // 39.70–46.29 主机位：一路冲进禁区 → 推射远角，同一镜头播到球进网
      {
        type: 'play', dur: 6.59, track: 'tM', warm: true, view: V,
        ramp: [[0, 38.4], [4.3, 40.8], [6.59, 42.2]],
        shots: [{ kick: 40.8, net: 41.3 }],
        items: [
          ring(BM, 'lime', 0.05, 60, { until: 4.2 }), route(BM, 'lime', 0.1, 38.4, { until: 4.2 }), ring(ZM, 'red', 0.05, 60, { until: 1.3 }),
          ring(SM, 'red', 3.0, 60, { until: 4.2 }),
          label(BM, '梅阿查 · 一个人的舞台', 0.8, 'lime', { dx: 60, dy: -280, until: 2.9 }),
          label(SM, '萨穆埃尔 · 倒地', 3.1, 'red', { dx: -60, until: 4.0 }),
          label(px(41.0, 1300, 520), '推射远角 · 冷静', 4.3, 'lime', { dx: 0, dy: 0 }),
        ],
      },

      // 46.29–50.64 结尾：近景跟拍，完整播放到球进网，不加标注
      { type: 'play', dur: 4.35, from: 46.3, to: 50.65, shots: [{ kick: 48.8, net: 50.3 }], view: [[0, 960, 540, 1.0]] },
    ],
  };
}
