/*
 * 阿尔瓦雷斯“单刀被门将不出击玩成死局”（马竞 v 巴萨）—— 1:1（1080×1080），口播 50.1s（整体延后 0.4s）
 * 素材（原视频秒）：A 反击远景 2.4–16.7；B 追拍远景 16.73–32.67（25.3–28.0 为原片自带定格 + 标签）；近景回放 32.67–38.43；C 远景回放 38.43–44.57
 * 原片的箭头 / 虚线贴纸保留；球员头顶英文标签按用户要求保留；“90 SECONDS” 水印按用户要求保留（frames/ 即原帧）。
 * 标定：B 镜头 25.0 帧（K25，禁区线 + 小禁区线，残差 0.11）用于战术板。身份：科克 / 马丁按口播和原片箭头推断，请核对。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ring = (c, color, a, r = 38, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, ...o });
  const V = [[0, 540, 540, 1.0]];
  // 跟踪点偏高（落在膝盖 / 腰）：按时间分段下移到脚底（像素，线性插值）
  const lerpT = (tab, t) => { if (t <= tab[0][0]) return tab[0][1]; for (let i = 0; i < tab.length - 1; i++) { const [a, va] = tab[i], [b, vb] = tab[i + 1]; if (t <= b) return va + (vb - va) * (t - a) / (b - a); } return tab[tab.length - 1][1]; };
  const down = (keys, tab) => keys.map(([t, x, y]) => [t, x, y + lerpT(tab, t)]);
  const ALT = [[9.5, 14], [10.9, 16], [13, 14], [14.5, 9], [15.5, 9], [16.6, 15], [17, 16], [19.5, 14], [21, 16], [22.5, 14], [23.5, 14], [24.5, 26], [27, 22], [27.9, 16], [28.15, 5], [28.6, 20], [32.6, 20]];
  const GKT = [[23, 27], [27, 27], [29, 22], [29.5, 12], [30, 2], [32.6, 0]];
  const AL = K(down(F.alv, ALT)), ALC = K(F.alvC), GK = K(down(F.gk, GKT)), CB1 = K(F.cub1), CB2 = K(F.cub2), MT = K(F.mart), BALL = K(F.ball);
  const tail = (a, x = {}) => ({ type: 'balltail', keys: BALL.keys, at: a, dur: 0.01, ...x });
  // 线性映射：原视频秒 → 段内秒
  const L = (from, to, dur, src) => (src - from) * dur / (to - from);
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b)).slice(1);

  // ---- 战术板：B 镜头 25.0 帧机位（K25），球场米，球门在 -x ----
  const KC = D.K25.camera, Hm = D.K25.H;
  const inv3 = (m) => {
    const [[a, b, c], [d, e, f], [g, h, i]] = m;
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
  };
  const Hi = inv3(Hm);
  const M = (x, y) => { const X = Hi[0][0] * x + Hi[0][1] * y + Hi[0][2], Y = Hi[1][0] * x + Hi[1][1] * y + Hi[1][2], Z = Hi[2][0] * x + Hi[2][1] * y + Hi[2][2]; return [+(X / Z).toFixed(2), +(Y / Z).toFixed(2)]; };
  const al0 = M(880, 668), gk0 = M(338, 652), ball0 = M(828, 670);
  const al1 = [al0[0] - 7.5, al0[1] - 0.6], al2 = [al0[0] - 11.5, al0[1] - 3.4];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1338, srcW: 1080, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '单刀球强行给自己上难度', line2: '阿尔瓦雷斯这波操作你看懂了吗？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78, out: 4.0,
    },
    slow: [],   // 不补帧：慢放直接用原片帧拉长
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.start + 0.4, end: v.end + 0.4, text: v.text })),
    segments: [
      // 0–4.2 片头：近景回放（带球 → 门将倒地），慢放
      { type: 'play', dur: 4.2, from: 33.2, to: 36.0, view: [[0, 540, 540, 1.0], [4.2, 540, 540, 1.04]] },

      // ===== 战术解说 =====
      // 4.2–8.6 反击开始，原片箭头 / 虚线（科克的过顶直塞）
      { type: 'play', dur: 4.4, from: 2.6, to: 8.0, wipe: true, view: V, shots: [{ kick: 3.4 }] },
      // 8.6–17.0 慢放：往左路分球 → 球碰巴萨球员变线 → 到阿尔瓦雷斯脚下（光圈跟脚）
      {
        type: 'play', dur: 8.4, from: 9.0, to: 16.5, view: V, shots: [{ kick: 10.4 }, { kick: 14.8 }],
        items: [ring(AL, 'lime', L(9.0, 16.5, 8.4, 9.5), 38)],
      },
      // 17.0–23.4 慢放：全速插入禁区，门将本该出击 —— 光圈 + 门将光圈
      {
        type: 'play', dur: 6.4, from: 18.0, to: 25.2, view: V, shots: [{ kick: 19.6 }],
        items: [
          ring(AL, 'lime', 0, 38, { dur: 0.01 }),
          ring(GK, 'red', L(18.0, 25.2, 6.4, 24.0), 38),
        ],
      },
      // 23.4–28.2 战术板（镜头内切换，25.0 帧）：门将钉在小禁区边缘 → 阿尔瓦雷斯发现不吃晃，往右强突
      {
        type: 'board', dur: 4.8, image: fkey(25.0), clock: '门将不出击', camera: KC, inShot: true,
        timing: { fadeIn: 0.5, back: 0.5 }, path: [[0, 'photo'], [4.8, 'photo']], view: V, figScale: 0.62, underlay: 0.32,
        players: [
          { id: 'alv', p: al0, team: 'home', tag: '阿尔瓦雷斯', hl: true, hlAt: 0.4, face: [-1, 0],
            move: [[1.4, ...al0], [2.4, ...al1], [3.4, ...al2]] },
          { id: 'gk', p: gk0, team: 'away', tag: '巴萨门将', hl: true, hlAt: 0.9, face: [1, 0.2] },
        ],
        ballMove: [[0, ...ball0], [1.4, ...ball0], [2.4, al1[0] - 0.8, al1[1] + 0.1], [3.4, al2[0] - 0.8, al2[1] + 0.1], [4.8, al2[0] - 0.8, al2[1] + 0.1]],
        items: [
          { type: 'footring', center: 'alv', r: 0.9, color: 'lime', at: 0.4, dur: 0.3 },
          { type: 'label', anchor: gk0, text: '门将 · 钉在小禁区边缘', color: 'red', at: 1.0, until: 2.8, dy: 130, dx: 0, fixed: true },
          { type: 'pass', thin: true, points: [al0, al1], color: 'lime', at: 1.6, dur: 0.5 },
          { type: 'pass', thin: true, points: [al1, al2], color: 'lime', at: 2.6, dur: 0.5, arrow: true, bend: 0.2 },
          { type: 'label', anchor: al1, text: '不吃晃 · 往右强突', color: 'lime', at: 2.9, until: 4.4, dy: -130, dx: 0, fixed: true },
        ],
      },
      // 28.2–30.5 慢放：阿尔瓦雷斯往右突破，门将倒地（原片 28.0 起继续）
      {
        type: 'play', dur: 2.3, from: 28.0, to: 29.6, warm: true, view: V, shots: [{ block: 29.4 }],
        items: [tail(0), ring(AL, 'lime', 0, 38, { dur: 0.01 }), ring(GK, 'red', 1.0, 38)],
      },
      // 30.5–33.1 慢放 0.5x：门将手臂舒展，指尖碰到皮球
      {
        type: 'play', dur: 2.6, from: 29.6, to: 30.9, warm: true, view: V,
        items: [tail(0), ring(AL, 'lime', 0, 38, { dur: 0.01 }), ring(GK, 'red', 0, 38, { dur: 0.01 })],
      },
      // 33.1–35.1 定格（近景 34.6）：就这一碰
      {
        type: 'freeze', dur: 2.0, src: 34.6, image: fkey(34.6), H: I3, clock: '指尖一碰', exit: true,
        view: [[0, 540, 540, 1.0], [0.5, 600, 640, 1.5], [1.4, 600, 640, 1.5], [2.0, 540, 540, 1.0]],
        items: [tag(34.6, 880, 340, '指尖 · 轻轻一碰', 0.5, 'red', { fixed: true })],
      },
      // 35.1–36.8 近景回放：带球步频被打乱
      { type: 'play', dur: 1.7, from: 35.0, to: 36.7, view: V },
      // 36.8–40.2 近景慢放（约 0.5x）：落地重心抽空，踉踉跄跄差点倒地
      { type: 'play', dur: 3.4, from: 36.7, to: 38.4, view: V },
      // 40.2–46.4 远景回放：连滚带爬控球，库巴西回位封角度，马丁掐传球线（原片箭头保留）
      {
        type: 'play', dur: 6.2, from: 38.43, to: 44.57, view: V, shots: [{ kick: 43.7 }],
        items: [
          ring(ALC, 'lime', 0, 38, { until: 3.0 }),
          ring(CB2, 'red', L(38.43, 44.57, 6.2, 41.2), 38),
          ring(MT, 'red', L(38.43, 44.57, 6.2, 43.85), 38),
        ],
      },
      // ===== 战术解说结束 =====
      // 46.4–50.5 完整回放：追拍远景（不加标注）
      { type: 'play', dur: 4.13, from: 28.0, to: 32.1, view: V },
    ],
  };
}
