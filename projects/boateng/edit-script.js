/*
 * 博阿滕“世界名画”（2015 欧冠半决赛 巴萨 3–0 拜仁，梅西晃倒博阿滕挑射诺伊尔）—— 4:3，口播 43.07s + 0.3s 空拍 + 0.45s 尾拍
 * 素材（原视频秒，1920×1080，25fps→30fps 抽帧）：现场远景 0–7.5（3.0 博阿滕倒地 → 5.6 挑射 → 6.4 入网）；7.5–13.4 看台 / 庆祝；
 *   13.5–19.5 侧后方回放（14.3 梅西接球、身后大片空当）；19.5–25.2 侧面 / 球门后回放（23.65 挑射、24.4 13 号门线扑空）；
 *   25.2–30.5 背后侧方特写（26.3 晃内切 → 27.0 外拨 → 27.8 博阿滕倒地）+ 门线侧方（29.8 皮球越过 13 号 → 30.3 入网）。
 * 结构按用户分镜（参考）：名画 1.0x → 前因慢放 + 镜头内战术板（2.0 帧，K20 残差 0.10）→ 背后特写慢放（外拨后 0.3s 空拍、VIP 草皮观赛席）
 *   → 诺伊尔（球门后正面 → 门线侧方）→ 入网定格 + 三行复盘卡。不补帧（长期规则），慢放用原片帧拉长；定格 1 处。
 * 身份（球衣号码）：17 博阿滕、5 贝纳蒂亚、1 诺伊尔、13 拉菲尼亚（文案只说“门线救驾的队友”）、10 梅西。
 */
export function buildScript(D) {
  const F = D.feet, B = D.B;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });
  const rng = (arr, a, b) => arr.filter((p) => p[0] >= a && p[0] <= b);
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const ring = (c, color, a, r = 30, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const card = (anchor, text, a, until, color = 'lime') => ({ type: 'namecard', anchor, dy: 2, text, at: a, until, color });
  const spot = (c, a, r = 55, x = {}) => ({ type: 'spotlight', center: c, r, at: a, until: a + 0.95, ...x });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 80, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const BW = K(F.bW), MA = K(F.mA), BB = K(F.bB);
  const V = [[0, 960, 540, 1.0]];
  const off = (p, dx, dy) => [+(p[0] + dx).toFixed(2), +(p[1] + dy).toFixed(2)];
  const WHITE = '#ffffff';

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 991, srcW: 1920, srcH: 1080,
    fadeOut: 0, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '博阿滕躺地上的世界名画', line2: '这锅他撑死背三成',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 800, scale: 0.78, out: 3.8,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.os, end: v.oe, text: v.text })),
    segments: [
      // ===== 第 1 镜 0–6.9：名画（原速播完晃倒与挑射入网），白色脚底圈锁 17 号 =====
      {
        type: 'play', dur: 6.9, from: 0.0, to: 6.9, track: 'W', view: [[0, 1000, 560, 1.12], [3.0, 1050, 560, 1.12], [6.9, 760, 600, 1.05]],
        shots: [{ kick: 5.55, net: 6.4 }],
        items: [
          card(HEAD(F.bW, 72), '博阿滕', 0.9, 2.2, 'red'),
          ring(BW, WHITE, 1.0, 30, { until: 3.6 }),
          pulse(px(3.3, 1330, 515), 3.25, { color: 'red', r: 55 }),
        ],
      },
      // ===== 第 2 镜 6.9–11.5：前因（梅西禁区口拿球，身后大片空当），0.52× =====
      {
        type: 'play', dur: 4.6, from: 13.9, to: 16.3, wipe: true, track: 'A', view: [[0, 960, 560, 1.0], [4.6, 960, 600, 1.05]],
        items: [
          card(HEAD(F.mA, 385), '梅西', 1.75, 2.95, 'lime'),
          ring(MA, 'lime', 1.8, 50),
          tag(15.0, 1300, 900, '一对一', 2.2, 'lime', { until: 4.5 }),
        ],
      },
      // 11.5–16.2 战术板（2.0 高位全景帧）：身后空当 / 贝纳蒂亚回追距离 / 左脚内切威胁区 / 死堵内线、放右脚外线
      {
        type: 'board', dur: 4.7, image: fkey(2.0), clock: '为什么堵左脚', camera: D.K20.camera, inShot: true,
        timing: { fadeIn: 0.4, back: 0.4 }, path: [[0, 'photo'], [4.7, 'photo']], view: [[0, 900, 560, 1.0]], figScale: 0.55, underlay: 0.32,
        players: [
          { id: 'm', p: B.messi, team: 'home', tag: '梅西', hl: true, hlAt: 0.3, face: [-1, 0.3] },
          { id: 'bo', p: B.boa, team: 'away', tag: '博阿滕', hl: true, hlAt: 0.3, face: [1, -0.2] },
          { id: 'be', p: B.bena, team: 'away', tag: '贝纳蒂亚', face: [-1, -0.5] },
          { id: 'gk', p: B.gk, team: 'away', tag: '诺伊尔', face: [1, 0] },
          ...B.w.map((p) => ({ p, team: 'away', face: [-1, 0] })), ...B.b.map((p) => ({ p, team: 'home', face: [-1, 0] })),
        ],
        ballMove: [[0, ...B.ball], [4.7, ...B.ball]],
        items: [
          { type: 'zone', points: [[-38, -16], [-47.5, -16], [-47.5, -6.5], [-38, -6.5]], color: 'lime', fill: 0.14, at: 0.3, dur: 0.4 },
          { type: 'label', anchor: [-43, -11], text: '身后空得能跑马', color: 'lime', at: 0.45, until: 2.3, dy: 0, dx: 0, fixed: true },
          { type: 'link', a: B.bena, b: B.messi, color: 'red', at: 0.9, dur: 0.4, until: 2.3 },
          { type: 'label', anchor: off(B.bena, 1.5, 2.5), text: '贝纳蒂亚 · 回追不及', color: 'red', at: 1.0, until: 2.3, dy: 90, dx: 0, fixed: true },
          { type: 'fan', apex: B.messi, a: [-44, -7.5], b: [-40, -2], color: 'red', at: 2.1, dur: 0.4 },
          { type: 'label', anchor: [-40, -4], text: '3分钟前刚左脚破门', color: 'red', at: 2.25, dy: 90, dx: 0, fixed: true },
          { type: 'run', thin: true, points: [B.boa, off(B.boa, -1.2, 2.6)], color: WHITE, at: 3.2, dur: 0.35, arrow: false, width: 6 },
          { type: 'label', anchor: off(B.boa, -1, 3.5), text: '死堵内线', color: 'lime', at: 3.3, dy: 70, dx: 0, fixed: true },
          { type: 'run', thin: true, points: [B.messi, [-41, -16.2]], color: 'lime', at: 3.6, dur: 0.4 },
          { type: 'label', anchor: [-40, -16.5], text: '放右脚外线', color: 'lime', at: 3.75, dy: -90, dx: 0, fixed: true },
        ],
      },
      // ===== 第 3 镜 16.2–27.4：背后特写慢放 ≈0.3×（晃内切 → 外拨 → 0.3s 空拍 → VIP 草皮观赛席）=====
      {
        type: 'play', ramp: [[0, 25.2], [6.1, 27.0], [11.2, 28.45]], from: 25.2, to: 28.45, dur: 11.2, track: 'B',
        view: [[0, 960, 560, 1.0], [11.2, 1000, 600, 1.0]], shots: [{ kick: 27.0 }],
        items: [
          ring(BB, WHITE, 0.3, 70, { until: 9.6 }),
          { type: 'run', thin: true, points: [px(26.6, 690, 930), px(26.6, 960, 880)], color: WHITE, at: 3.7, dur: 0.35, until: 5.6, arrow: false, width: 6 },
          tag(26.6, 690, 1010, '急着关门 · 转得太满', 3.8, 'red', { until: 5.8 }),
          { type: 'run', thin: true, points: [px(27.0, 1004, 826), px(27.0, 560, 820)], color: 'lime', at: 6.0, dur: 0.35, until: 8.2 },
          burst(px(27.0, 1004, 826), 6.05, { color: 'lime' }),
          tag(27.8, 640, 760, 'VIP草皮观赛席', 8.6, 'lime'),
        ],
      },
      // ===== 第 4 镜 27.4–39.05：诺伊尔（球门后正面 0.26× → 门线侧方 0.34×）=====
      {
        type: 'play', ramp: [[0, 22.4], [4.0, 23.3], [5.4, 23.65], [9.2, 24.8]], from: 22.4, to: 24.8, dur: 9.2,
        view: V, shots: [{ kick: 23.65 }],
        items: [
          card(K([[23.85, 850, 535], [24.2, 860, 615], [24.4, 860, 635]]), '诺伊尔', 5.95, 7.4, 'red'),
          ring(K([[23.85, 860, 865], [24.2, 860, 825], [24.4, 860, 830]]), 'red', 5.95, 45, { until: 8.6 }),
          { type: 'zone', points: [px(23.55, 380, 640), px(23.55, 980, 640), px(23.55, 1020, 1000), px(23.55, 340, 1000)], color: WHITE, fill: 0.22, at: 4.6, dur: 0.3, until: 5.3 },
          tag(23.55, 680, 600, '常规前锋到此为止', 4.7, 'lime', { until: 5.3 }),
          { type: 'pass', points: [px(23.9, 640, 830), px(23.9, 940, 240)], bend: 0.3, color: '#b3261e', at: 5.6, dur: 0.5, until: 7.2 },
          tag(23.9, 1100, 200, '脚尖一抖 · 轻挑', 5.9, 'red', { until: 8.0 }),
        ],
      },
      {
        type: 'play', dur: 2.45, from: 29.0, to: 29.85, track: 'D', view: V,
        items: [
          card(K([[29.0, 430, 585], [29.2, 450, 590]]), '门线救驾', 0.1, 1.3, 'red'),
        ],
      },
      // ===== 第 5 镜 39.05–44.2：0.19× 落网 → 定格 30.3 + 三行复盘卡 → 0.45s 尾拍直接结束 =====
      { type: 'play', dur: 2.35, from: 29.85, to: 30.3, view: V, shots: [{ net: 30.2 }] },
      {
        type: 'freeze', dur: 2.8, src: 30.3, image: fkey(30.3), H: I3, clock: '复盘', exit: false,
        view: [[0, 960, 540, 1.0], [2.8, 980, 560, 1.04]],
        items: [
          { type: 'sidecards', at: 0.05, slide: 0.2, gap: 0.12, side: 'left', y: 150, bg: 'rgba(28,30,32,0.78)', border: 'rgba(255,255,255,0.75)', borderW: 1, rows: [
            { k: '防守思路', v: '堵左脚没毛病', dim: true },
            { k: '博阿滕', v: '背锅三成', dim: true },
            { k: '诺伊尔', v: '无责' },
          ] },
        ],
      },
    ],
  };
}
