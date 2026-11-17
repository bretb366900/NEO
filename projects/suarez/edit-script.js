/*
 * 苏亚雷斯 v 韩国（2010 世界杯 1/8 决赛）“内线一拨 + 兜射远角” —— 4:3，口播 42.15s（整体延后 0.4s）
 * 素材（原视频秒）：主机位远景 0–9.4（角球 ≈2.1，苏亚雷斯接球 ≈5.4–6.2，内线一拨 ≈7.5，起脚 ≈7.8，皮球飞向远角 8.0–8.6，门将扑救 8.5–8.9）；
 *   高位 / 球门后 / 近景回放：19.4–22.2（近景盘带）、34.7–36.6（球门后弧线）、37.4–38.6（近景起脚）、40–42.4（庆祝）。
 * 战术解说（护球 → 逼抢 → 角度 → 内线一拨 → 前扑）全部在远景同一个镜头里：慢放 + 定格 + 镜头内战术板；回放角度只在“兜射远角”之后换。
 * 标定：远景 7.0 帧（K7）+ 画面跟踪。身份（金正友 = 贴身逼抢的白衣 / 卡瓦尼 = 右侧蓝衣 / 前插 #14）按画面推断，请核对。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r = 30, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const trail = (k, color, a, from = -1, x = {}) => ({ type: 'trail', thin: true, keys: k.keys.filter((p) => p[0] >= from), color, at: a, dur: 0.3, ...x });
  const pass = (a1, b1, a, x = {}) => ({ type: 'pass', thin: true, points: [a1, b1], color: 'lime', at: a, dur: 0.4, ...x });
  const run = (pts, color, a, x = {}) => ({ type: 'run', thin: true, points: pts, color, at: a, dur: 0.45, ...x });
  const zone = (pts, color, a, x = {}) => ({ type: 'zone', points: pts, color, fill: 0.12, at: a, dur: 0.4, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, ...o });
  const V = [[0, 480, 272, 1.0]];
  const SU = K(F.suarez), KM = K(F.kim), CH = K(F.chaser), R14 = K(F.run14), GK = K(F.gk), CV = K(F.cav);
  const pt = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b)).slice(1);   // 某一秒的像素位置
  // 变速段 3.6–9.4：段内秒 → 原视频秒（2.0→3.7 约 1.1x，3.7→4.9 约 0.48x，4.9→6.2 约 0.72x）
  const RAMP = [[0, 2.0], [1.5, 3.7], [4.0, 4.9], [5.8, 6.2]];
  const LR = (src) => { for (let i = 0; i < RAMP.length - 1; i++) { const [a, sa] = RAMP[i], [b, sb] = RAMP[i + 1]; if (src <= sb) return a + (src - sa) * (b - a) / (sb - sa); } return RAMP[RAMP.length - 1][0]; };
  // 线性变速段：原视频秒 → 段内秒
  const L = (from, to, dur, src) => (src - from) * dur / (to - from);
  // 皮球关键帧（像素）：带球时在脚前
  const BALL = K(F.ball);
  const tail = (a, x = {}) => ({ type: 'balltail', keys: BALL.keys, at: a, dur: 0.01, ...x });

  // ---- 战术板：远景 7.0 帧机位（K7），球场米，苏亚雷斯一方向 -x 进攻 ----
  const KC = D.K7.camera;
  const Hm = D.K7.H;
  const inv3 = (m) => {
    const [[a, b, c], [d, e, f], [g, h, i]] = m;
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
  };
  const Hi = inv3(Hm);
  const M = (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; };
  const P = (arr, t) => M(...pt(arr, t));
  const su0 = P(F.suarez, 7.0), km0 = P(F.kim, 7.0), ch0 = P(F.chaser, 7.0), r140 = P(F.run14, 7.0), gk0 = P(F.gk, 7.0), cv0 = P(F.cav, 7.0), ball0 = M(703, 442);
  const white = [[485, 261], [547, 260], [559, 263], [591, 237], [627, 220], [520, 347], [540, 277]].map((p) => M(...p));
  const blue = [[505, 267], [523, 297], [573, 267], [725, 150]].map((p) => M(...p));
  const pushOut = (p, d) => [+(p[0] + d).toFixed(2), p[1]];   // 防线往外（+x，远离球门）
  const crowd = (dx, at0, at1) => white.map((p) => ({ p, team: 'away', face: [1, 0], move: dx ? [[at0, ...p], [at1, ...pushOut(p, dx)]] : undefined }));
  const crowdB = blue.map((p) => ({ p, team: 'home', face: [-1, 0] }));

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1289, srcW: 960, srcH: 544,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '禁区堆了8个人', line2: '苏牙怎么把韩国防线屠杀的？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 3.6,
    },
    slow: [],   // 不补帧：慢放直接用原片帧拉长
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–3.6 片头：近景回放（苏亚雷斯盘带）
      { type: 'play', dur: 3.6, from: 19.4, to: 22.2, view: [[0, 480, 272, 1.0], [3.6, 480, 272, 1.04]] },

      // ===== 战术解说：以下全部是主机位远景同一镜头（含战术板）=====
      // 3.6–9.4 角球开出 → 韩国抢到第一点解围 → 头球回苏亚雷斯脚下（变速慢放，对上口播；镜头往右拉，看清头球回传的人）
      {
        type: 'play', dur: 5.8, from: 2.0, to: 6.2, wipe: true, track: 'tB',
        ramp: RAMP,
        view: [[0, 480, 272, 1.0], [1.5, 480, 272, 1.0], [2.1, 575, 320, 1.25], [3.6, 575, 320, 1.25], [4.6, 540, 335, 1.3], [5.8, 480, 272, 1.0]],
        shots: [{ kick: 2.1 }],
        items: [ring(SU, 'lime', LR(4.45), 30), trail(SU, 'lime', LR(5.0), 5.0)],
      },
      // 8.6–10.5 定格（6.2）：常规思路 —— 先护住球
      {
        type: 'freeze', dur: 1.9, src: 6.2, image: fkey(6.2), H: I3, clock: '先护住球', exit: true,
        view: [[0, 480, 272, 1.0], [0.5, pt(F.suarez, 6.2)[0] - 20, pt(F.suarez, 6.2)[1] - 70, 1.8], [1.4, pt(F.suarez, 6.2)[0] - 20, pt(F.suarez, 6.2)[1] - 70, 1.8], [1.9, 480, 272, 1.0]],
        items: [
          ring(px(6.2, ...pt(F.suarez, 6.2)), 'lime', 0.1),
          tag(6.2, pt(F.suarez, 6.2)[0] + 120, pt(F.suarez, 6.2)[1] + 20, '常规 · 先护球', 0.5, 'lime', { fixed: true }),
        ],
      },
      // 10.5–13.5 慢放：韩国人一拥而上，苏亚雷斯被贴身
      {
        type: 'play', dur: 2.2, from: 6.2, to: 7.0, warm: true, track: 'tB', view: V,
        items: [
          tail(0), ring(SU, 'lime', 0, 30, { dur: 0.01 }), trail(SU, 'lime', 0.2, 6.2),
          ring(KM, 'red', L(6.2, 7.0, 2.2, 6.85), 30), ring(R14, 'lime', L(6.2, 7.0, 2.2, 6.85), 30),
        ],
      },
      // 13.5–17.1 战术板（镜头内切换，7.0 帧）：回传卡瓦尼 ✕ / 金正友贴身逼抢 / 门将指挥防线外推
      {
        type: 'board', dur: 3.6, image: fkey(7.0), clock: '外围出球 ✕', camera: KC, inShot: true,
        timing: { fadeIn: 0.5, back: 0.5 }, path: [[0, 'photo'], [3.6, 'photo']], view: V, figScale: 0.62, underlay: 0.32,
        players: [
          { id: 'su', p: su0, team: 'home', tag: '苏亚雷斯', hl: true, hlAt: 0.4, face: [-1, 0] },
          { id: 'kim', p: km0, team: 'away', tag: '金正友', hl: true, hlAt: 1.3, face: [-1, 0],
            move: [[1.3, ...km0], [2.0, ...M(646, 465)]] },
          { p: ch0, team: 'away', face: [-1, 0] },
          { p: r140, team: 'home', face: [-1, 0] },
          { id: 'cv', p: cv0, team: 'home', tag: '卡瓦尼', hl: true, hlAt: 0.7, face: [-1, 0] },
          { id: 'gk', p: gk0, team: 'away', tag: '郑成龙', hl: true, hlAt: 2.2, face: [1, 0],
            move: [[2.2, ...gk0], [3.0, ...pushOut(gk0, 1.2)]] },
          ...crowd(2.2, 2.2, 3.2), ...crowdB,
        ],
        ballMove: [[0, ...ball0], [3.6, ...ball0]],
        items: [
          { type: 'pass', thin: true, points: [su0, cv0], color: 'lime', at: 0.8, dur: 0.5, bend: 0.15 },
          { type: 'label', anchor: M(900, 330), text: '回传卡瓦尼 · 重新组织', color: 'lime', at: 1.0, until: 1.9, dy: 0, dx: 0, fixed: true },
          { type: 'run', thin: true, points: [km0, M(650, 466)], color: 'red', at: 1.3, dur: 0.4 },
          { type: 'label', anchor: M(800, 495), text: '金正友 · 贴身逼抢', color: 'red', at: 1.6, until: 2.7, dy: 0, dx: 0, fixed: true },
          { type: 'run', thin: true, points: [M(330, 280), M(400, 280)], color: 'red', at: 2.4, dur: 0.5 },
          { type: 'label', anchor: M(330, 390), text: '门将 · 指挥防线外推', color: 'red', at: 2.6, dy: 0, dx: 0, fixed: true },
        ],
      },
      // 17.1–18.7 慢放（回到同一镜头）：门将压出来，白衣贴上去
      {
        type: 'play', dur: 1.6, from: 7.0, to: 7.45, warm: true, track: 'tB2', view: V,
        items: [
          tail(0), ring(SU, 'lime', 0, 30, { dur: 0.01 }), ring(KM, 'red', 0.1, 30), ring(GK, 'red', 0.2, 30),
        ],
      },
      // 18.7–21.8 定格（7.45）：角度这么小，禁区里这么密（推近苏亚雷斯 → 平移到人堆 → 拉开）
      {
        type: 'freeze', dur: 3.1, src: 7.45, image: fkey(7.45), H: I3, clock: '禁区堆死', exit: true,
        view: [[0, 480, 272, 1.0], [0.6, 640, 400, 1.7], [1.3, 640, 400, 1.7], [2.0, 540, 300, 1.7], [3.1, 480, 272, 1.0]],
        items: [
          ring(px(7.45, ...pt(F.suarez, 7.45)), 'lime', 0.1),
          tag(7.45, 830, 400, '角度 · 极小', 0.5, 'lime', { fixed: true }),
          zone([px(7.45, 440, 215), px(7.45, 650, 215), px(7.45, 650, 300), px(7.45, 440, 300)], 'red', 1.5, { until: 3.0 }),
          tag(7.45, 740, 190, '禁区 · 8人堆死', 1.8, 'red', { fixed: true }),
        ],
      },
      // 21.8–23.1 慢放：苏亚雷斯没回传，右脚往内线一拨 → 起脚
      {
        type: 'play', dur: 1.3, from: 7.45, to: 7.8, warm: true, track: 'tB2', view: V,
        shots: [{ kick: 7.8 }],
        items: [tail(0), ring(SU, 'lime', 0, 30, { dur: 0.01 }), ring(KM, 'red', 0.1, 30), ring(R14, 'lime', 0.2, 30)],
      },
      // 23.1–25.6 定格（7.8）：前插的队友他根本不看 —— 兜射已出脚
      {
        type: 'freeze', dur: 2.5, src: 7.8, image: fkey(7.8), H: I3, clock: '无视前插', exit: true,
        view: [[0, 480, 272, 1.0], [0.5, 650, 410, 1.5], [1.5, 620, 420, 1.5], [2.5, 480, 272, 1.0]],
        items: [
          ring(px(7.8, ...pt(F.suarez, 7.8)), 'lime', 0.1),
          ring(px(7.8, ...pt(F.run14, 7.8)), 'lime', 0.5),
          tag(7.8, 780, 470, '前插队友 · 不看', 0.8, 'lime', { fixed: true }),
        ],
      },
      // 25.6–28.4 战术板：右脚内线轻轻一拨 —— 借力打力，晃开金正友重心
      {
        type: 'board', dur: 2.8, image: fkey(7.0), clock: '内线一拨', camera: KC, inShot: true,
        timing: { fadeIn: 0.4, back: 0.4 }, path: [[0, 'photo'], [2.8, 'photo']], view: V, figScale: 0.62, underlay: 0.32,
        players: [
          { id: 'su', p: su0, team: 'home', tag: '苏亚雷斯', hl: true, hlAt: 0.3, face: [-1, 0], ghost: [[su0[0] - 0.9, su0[1] - 1.8]], ghostAt: 1.5,
            move: [[0.8, ...su0], [1.5, su0[0] - 0.9, su0[1] - 1.8]] },
          { id: 'kim', p: km0, team: 'away', tag: '金正友', hl: true, hlAt: 0.6, face: [-1, 0],
            move: [[0.8, ...km0], [1.6, km0[0] - 2.4, km0[1] + 0.6]] },
          { p: ch0, team: 'away', face: [-1, 0], move: [[0.8, ...ch0], [1.6, ch0[0] - 2.0, ch0[1] + 0.3]] },
          { p: r140, team: 'home', face: [-1, 0] },
          { p: cv0, team: 'home', face: [-1, 0] },
          { p: gk0, team: 'away', face: [1, 0] },
          ...crowd(0), ...crowdB,
        ],
        ballMove: [[0, ...ball0], [0.8, ...ball0], [1.4, ball0[0] - 1.4, ball0[1] - 1.5], [2.8, ball0[0] - 1.4, ball0[1] - 1.5]],
        items: [
          { type: 'footring', center: 'su', r: 0.9, color: 'lime', at: 0.3, dur: 0.3 },
          { type: 'pass', thin: true, points: [ball0, [ball0[0] - 1.4, ball0[1] - 1.5]], color: 'lime', at: 0.9, dur: 0.4, arrow: true },
          { type: 'label', anchor: M(900, 330), text: '内线轻拨 · 借力', color: 'lime', at: 1.0, until: 2.4, dy: 0, dx: 0, fixed: true },
          { type: 'run', thin: true, points: [km0, [km0[0] - 2.4, km0[1] + 0.6]], color: 'red', at: 1.1, dur: 0.4 },
        ],
      },
      // 28.4–32.1 慢放：球飞向远角，金正友前扑落空，门将来不及 —— 光圈
      {
        type: 'play', dur: 3.7, from: 7.8, to: 8.9, warm: true, track: 'tB2', view: V,
        shots: [{ net: 8.75 }],
        items: [ring(KM, 'red', 0, 30, { dur: 0.01, until: 0.65 }), ring(GK, 'red', 1.5, 30)],
      },
      // ===== 战术解说结束，之后回放换角度 =====
      // 32.1–38.9 球门后回放（一个镜头）：兜射起脚 → 弧线飞向远角，禁区里全是人
      { type: 'play', dur: 6.8, from: 34.0, to: 36.6, shots: [{ net: 36.2 }], view: V },
      // 38.9–42.7 庆祝
      { type: 'play', dur: 3.8, from: 40.0, to: 42.4, view: V },
    ],
  };
}
