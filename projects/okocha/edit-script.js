/*
 * 奥科查戏耍卡恩（1993 法兰克福 v 卡尔斯鲁厄）—— 4:3，口播 37.17s（整体延后 0.4s，成片 37.6s）
 * 素材已裁掉两侧红黑边（1440×1080）。原视频秒：远景 13.2–25.4（标定 K158 @15.8）；球门后高位慢镜头回放 33.5–50.6
 *（第一扣 ≈34.4，第二扣 ≈38.5，后卫倒成一团 ≈42，起脚 ≈49.0，入网 ≈50.3）；卡恩趴地 69.4–71.7；庆祝 0–2.2。
 * 用户要求：这条去掉顶部黑边（素材没有水印），品牌字和状态标签保留。
 */
export function buildScript(D) {
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r = 42, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const trail = (k, color, a, x = {}) => ({ type: 'trail', thin: true, keys: k.keys, color, at: a, dur: 0.3, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const V = [[0, 720, 540, 1.0]];
  // 远景（用户核对：靠近卡恩的红衣是队友，后面跟上来拿球的才是奥科查）
  const OW = K([[14.6, 269, 781], [14.9, 256, 781], [15.2, 206, 775], [15.5, 200, 775], [15.8, 231, 775]]);
  const KW = K([[14.6, 588, 731], [14.9, 500, 744], [15.2, 438, 750], [15.5, 394, 756], [15.8, 356, 744]]);
  // 球门后回放机位（从奥科查一对一卡恩开始）
  const OR = K([[34.8, 469, 590], [35.2, 349, 623], [35.6, 283, 612], [36.0, 349, 612], [36.3, 392, 601], [37.1, 389, 522], [37.8, 378, 558], [38.5, 218, 623]]);
  const KR = K([[34.8, 523, 667], [35.2, 490, 667], [35.6, 567, 656], [36.0, 698, 645], [36.3, 741, 634], [37.1, 713, 540], [37.8, 774, 576], [38.5, 589, 645]]);
  // 战术板：远景 15.8 帧标定机位（K158），球场米，球门在 x = 52.5
  const KC = [4.7715, 71.0253, 9.0911, 53.6447, -8.8352, 8545.8312, -0.0057];
  const OKO = [39.1, 7.0], KAHN = [41.0, 5.6];
  const OW2 = K(D.feet.okoW);   // 远景逐帧跟踪奥科查（15.8–18.0）
  const KW2 = K([[15.8, 356, 744], [16.0, 330, 700], [16.33, 300, 712]]);

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 2659, srcW: 1440, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.22,
    chromeH: 0,   // 用户要求：去掉顶部黑边，品牌字和状态标签保留
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '单刀面对卡恩', line2: '他居然有闲心跳桑巴？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 800, scale: 0.78, out: 3.0,
    },
    slow: [{ dir: 'slowW2', start: 14.5, fps: 90, count: 119 }, { dir: 'slowW3', start: 15.7, fps: 90, count: 472 }],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–3.2 片头：远景单刀（不剧透）
      { type: 'play', dur: 3.2, from: 13.27, to: 15.4, view: V },
      // 3.2–6.2 定格（15.2，奥科查持球面对卡恩）：换做正常前锋 → 迎球怒射（假设）
      {
        type: 'freeze', dur: 3.0, src: 15.2, image: fkey(15.2), H: I3, clock: '正常剧本', exit: true,
        view: [[0, 720, 540, 1.0], [0.9, 420, 700, 1.35], [1.9, 700, 660, 1.3], [3.0, 640, 620, 1.1]],
        items: [
          ring(px(15.2, 206, 775), 'lime', 0.15),
          { type: 'pass', thin: true, points: [px(15.2, 240, 762), px(15.2, 950, 615)], color: 'lime', at: 0.9, dur: 0.5 },
          tag(15.2, 640, 470, '正常前锋 · 迎球怒射', 1.1, 'lime'),
        ],
      },
      // 6.2–9.6 远景慢放（唯一转场）：门神带着杀气冲向奥科查 —— 卡恩光圈 + 出击轨迹
      {
        type: 'play', dur: 3.4, from: 14.55, to: 15.8, wipe: true, warm: true, track: 'tWb', view: V,
        items: [
          ring(OW, 'lime', 0.3), ring(KW, 'red', 0.5), trail(KW, 'red', 0.7),
          { type: 'pass', thin: true, points: [px(14.6, 900, 640), px(14.9, 520, 740)], color: 'red', at: 1.4, dur: 0.6 },
        ],
      },
      // 9.6–14.7 战术板（镜头内切换 + 动态推演，15.8 帧）：卡恩冲出来 → 重心下沉 → 封死射门角度 → 射门被挡
      {
        type: 'board', dur: 5.1, image: fkey(15.8), clock: '门神剧本', camera: KC, inShot: true,
        timing: { fadeIn: 0.6, back: 0.6 }, path: [[0, 'photo'], [5.1, 'photo']], view: V, figScale: 0.95,
        players: [
          { id: 'oko', p: OKO, team: 'home', tag: '奥科查', hl: true, hlAt: 0.7, face: [1, -0.4] },
          { p: [46.0, 12.3], team: 'home', face: [-1, 0] },
          { id: 'kahn', p: KAHN, team: 'away', tag: '卡恩', hl: true, hlAt: 0.7, face: [-1, 0.4],
            move: [[0.65, ...KAHN], [0.85, 46.5, 2.6, 'reset'], [1.6, ...KAHN]] },
          { p: [42.3, 0.1], team: 'away', face: [-1, 0] }, { p: [49.4, 1.4], team: 'away', face: [-1, 0] },
        ],
        ballMove: [[0, 39.7, 6.9], [3.3, 39.7, 6.9], [3.7, 40.8, 5.8], [4.3, 40.8, 5.8], [4.5, 39.7, 6.9]],
        items: [
          { type: 'footring', center: 'kahn', r: 0.8, color: 'red', at: 0.7, dur: 0.3 },
          { type: 'label', anchor: KAHN, text: '卡恩 · 冲出来 重心下沉', color: 'red', at: 0.9, dy: -190, dx: 160, until: 1.7 },
          { type: 'zone', points: [OKO, [52.5, 3.66], [52.5, -3.66]], color: 'red', fill: 0.2, at: 1.6, dur: 0.35, until: 4.4 },
          { type: 'label', anchor: [47.5, 2.5], text: '射门角度 · 全部封死', color: 'red', at: 1.9, dy: -150, dx: 40, until: 3.4 },
          { type: 'label', anchor: KAHN, text: '防守逻辑 · 堪称完美', color: 'red', at: 3.6, dy: -190, dx: 160, until: 4.4 },
        ],
      },
      // 14.7–21.5 回到同一镜头继续慢放（战术解说一镜到底）：不急着起脚 → 脚尖一扣 → 卡恩重心交出去
      {
        type: 'play', dur: 6.8, from: 15.8, to: 17.9, warm: true, track: 'tW2', view: V,
        items: [
          ring(OW2, 'lime', 0.05, 42, { until: 5.4 }), ring(KW2, 'red', 0.05, 42, { until: 1.6 }),
          { type: 'run', thin: true, points: [px(16.0, 330, 700), px(16.33, 230, 715)], color: 'red', at: 1.0, dur: 0.5, until: 2.4 },
        ],
      },
      // 21.5–23.6 同一镜头：卡恩刚想倒地，补防后卫冲上来
      { type: 'play', dur: 2.1, from: 17.9, to: 19.3, warm: true, view: V },
      // 23.6–25.6 定格（同一镜头 19.3）：又一记克鲁伊夫转身，补防后卫被晃倒
      {
        type: 'freeze', dur: 2.0, src: 19.3, image: fkey(19.3), H: I3, clock: '再晃一次', exit: true,
        view: [[0, 720, 540, 1.0], [0.7, 480, 700, 1.35], [1.4, 560, 690, 1.35], [2.0, 600, 640, 1.12]],
        items: [
          ring(px(19.3, 440, 780), 'lime', 0.1), ring(px(19.3, 560, 748), 'red', 0.2),
          { type: 'pass', thin: true, points: [px(19.3, 450, 790), px(19.3, 400, 850), px(19.3, 340, 800)], bend: 0.4, color: 'lime', at: 0.3, dur: 0.5 },
          tag(19.3, 420, 560, '克鲁伊夫转身 · 再晃一次', 0.4, 'lime'),
          tag(19.3, 760, 640, '补防后卫 · 被晃倒', 1.1, 'red'),
        ],
      },
      // 25.6–28.2 同一镜头：后卫集体摔成一团
      { type: 'play', dur: 2.6, from: 19.3, to: 21.0, warm: true, view: V },
      // 28.2–33.5 回放继续（同一镜头播到入网）：卡恩连滚带爬，皮球滑进空门
      { type: 'play', dur: 5.3, from: 42.7, to: 50.5, shots: [{ kick: 49.0, net: 50.3 }], view: V },
      // 33.5–37.6 结尾：卡恩趴在草皮上 → 奥科查庆祝
      { type: 'play', dur: 2.1, from: 69.5, to: 71.6, view: V },
      { type: 'play', dur: 2.0, from: 0.2, to: 2.2, view: V },
    ],
  };
}
