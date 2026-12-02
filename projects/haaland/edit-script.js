/*
 * 哈兰德飞踹（曼城 2–1 多特，2022/23 欧冠小组赛）：“多特防哈兰德拉胯？”—— 4:3，口播 40.19s + 0.4s 前置 + 0.25s 空拍 + 0.45s 尾拍
 * 素材（原视频秒，1440×1080 本身即 4:3，25fps→30fps）：现场远景 0–8（3.9 坎塞洛外脚背传中 → 5.6 飞踹 → 6.2 入网）；8–21.6 庆祝（删）；
 *   21.6–41.9 杂乱机位（删）；42–44.5 近端侧面（23 号埃姆雷·詹抬腿封堵晚了半拍、7 号坎塞洛传中）；45–58 中段回放（删）；
 *   58–64 侧面（60.85 凌空垫射 → 62.5 迈尔飞身指尖差一点）；64–69 高位俯视（禁区包夹 + 传中下落）；70–72.6 低机位正面（飞踹最高点 71.4）；73–81.6 走开 / 片尾（删）。
 * 结构按用户分镜（参考）：名场面 1.0x → 外围（远景 0.75x → 近景 0.47x）→ 高位慢放 + 镜头内战术板（65.8 帧，K658 残差 0.03）→ 正面慢放 0.4x（踹到最高点后 0.25s 空拍）
 *   → 侧面慢放 0.45x → 定格 62.6 + 三行复盘卡 → 0.45s 尾拍结束。不补帧（长期规则）。
 * 身份（球衣 / 用户分镜）：23 埃姆雷·詹、7 坎塞洛、4 施洛特贝克（身前卡位、短裤号 4）、13 格雷罗（后点）、33 迈尔、9 哈兰德。
 */
export function buildScript(D) {
  const F = D.feet, B = D.B;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const WHITE = '#ffffff', YEL = '#ffd54a';
  const ring = (c, color, a, r = 34, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const name = (arr, text, a, h, color, x = {}) => ({ type: 'namecard', anchor: HEAD(arr, h), dy: 2, text, at: a, until: a + 1.1, color, ...x });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 80, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const stag = (x, y, text, a, color, o = {}) => ({ type: 'label', screen: [x, y], text, color, at: a, fixed: true, ...o });
  const CAN = K(F.can), CANC = K(F.cancelo), CANN = K(F.canN), S4 = K(F.s4), G13 = K(F.g13), HAL = K(F.hal), GK = K(F.gkSV);
  const V = [[0, 720, 540, 1.0]];
  const off = (p, dx, dy) => [+(p[0] + dx).toFixed(2), +(p[1] + dy).toFixed(2)];

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 2449, srcW: 1440, srcH: 1080,
    fadeOut: 0, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '多特防哈兰德拉胯？', line2: '哈宝踢的压根不是足球',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 800, scale: 0.78, out: 3.7,
    },
    slow: [],
    tracks: D.tracks,
    subtitles: D.vo.map((v) => ({ at: v.os, end: v.oe, text: v.text })),
    segments: [
      // ===== 第 1 镜 0–5.9：名场面原速（传中 → 飞踹 → 入网）=====
      { type: 'play', dur: 5.9, from: 0.5, to: 6.4, track: 'W', view: V, shots: [{ kick: 3.95 }, { kick: 5.55, net: 6.1 }],
        items: [pulse(px(6.0, 175, 445), 5.45, { r: 80 })] },
      // ===== 第 2 镜 5.9–14.4：外围两成锅（远景 0.75× → 近景 0.47×）=====
      {
        type: 'play', dur: 4.65, from: 0.3, to: 3.8, wipe: true, track: 'W', view: [[0, 760, 680, 1.25], [4.65, 820, 700, 1.25]],
        items: [
          name(F.can, '埃姆雷·詹', 0.95, 105, 'red'), ring(CAN, WHITE, 1.0, 34),
          name(F.cancelo, '坎塞洛', 2.8, 118, 'lime', { until: 3.9 }), ring(CANC, 'lime', 2.9, 34),
          { type: 'link', a: CAN, b: CANC, color: WHITE, at: 3.0, dur: 0.4 },
          tag(2.6, 1040, 980, '给了足足3秒思考人生', 3.1, YEL),
        ],
      },
      {
        type: 'play', dur: 3.85, from: 42.1, to: 43.9, view: V, shots: [{ kick: 43.35 }],
        items: [
          ring(CANN, WHITE, 0.05, 60, { until: 3.7 }),
          stag(560, 230, '上前封堵 · 慢了半拍', 1.0, 'red', { until: 3.0 }),
          burst(px(43.35, 1040, 880), 2.65, { color: 'lime' }),
          stag(1020, 960, '外脚背传中', 2.75, 'lime', { until: 3.8 }),
        ],
      },
      // ===== 第 3 镜 14.4–23.4：高位慢放 0.31× + 镜头内战术板 =====
      {
        type: 'play', dur: 5.6, from: 64.05, to: 65.8, track: 'H', view: [[0, 820, 380, 1.15], [5.6, 760, 400, 1.15]],
        items: [
          ring(S4, WHITE, 1.0, 34), ring(G13, WHITE, 1.2, 34),
          name(F.s4, '施洛特贝克', 2.45, 100, 'lime', { until: 3.35 }), name(F.g13, '格雷罗', 3.4, 100, 'lime', { until: 4.25 }),
          { type: 'link', a: S4, b: G13, color: WHITE, at: 3.2, dur: 0.4 },
          ring(HAL, 'red', 4.3, 34), name(F.hal, '哈兰德', 4.3, 100, 'red', { until: 5.4 }),
        ],
      },
      {
        type: 'board', dur: 3.4, image: fkey(65.8), clock: '禁区防线', camera: D.K658.camera, inShot: true,
        timing: { fadeIn: 0.4, back: 0.4 }, path: [[0, 'photo'], [3.4, 'photo']], view: [[0, 760, 400, 1.15]], figScale: 0.62, underlay: 0.32,
        players: [
          { id: 's4', p: B.s4, team: 'away', tag: '施洛特贝克', hl: true, hlAt: 0.3, face: [-1, 0] },
          { id: 'g13', p: B.g13, team: 'away', tag: '格雷罗', hl: true, hlAt: 0.35, face: [1, 0] },
          { id: 'hal', p: B.hal, team: 'home', tag: '哈兰德', face: [-1, -0.3] },
          { id: 'gk', p: B.gk, team: 'away', tag: '迈尔', face: [1, 0] },
          { p: B.stones, team: 'home', face: [-1, 0] }, { p: B.y1, team: 'away', face: [-1, 0] }, { p: B.y2, team: 'away', face: [-1, 0] },
        ],
        ballMove: [[0, -43.4, -12], [3.4, -43.4, -12]],
        items: [
          { type: 'zone', points: [off(B.g13, -1.2, -1.2), off(B.g13, 1.6, -1.2), off(B.s4, 1.6, 1.3), off(B.s4, -1.4, 1.3)], color: 'lime', fill: 0.22, at: 0.5, dur: 0.4 },
          { type: 'label', anchor: off(B.s4, 0, 3), text: '双人包夹 · 合规', color: 'lime', at: 0.7, dy: 110, dx: 0, fixed: true },
          { type: 'pass', points: [[-30, -26], off(B.hal, 0, -0.6)], bend: 0.55, color: WHITE, at: 1.6, dur: 0.6 },
          { type: 'label', anchor: [-38, -14], text: '常规头球高度超标', color: YEL, at: 2.0, dy: 0, dx: 0, fixed: true },
        ],
      },
      // ===== 第 4 镜 23.4–29.6：正面低机位慢放 0.4×（71.4 踹到最高点，口播此处 0.25s 空拍）=====
      {
        type: 'play', ramp: [[0, 70.0], [3.5, 71.4], [6.2, 72.5]], from: 70.0, to: 72.5, dur: 6.2, view: V, shots: [{ kick: 71.45 }],
        items: [
          { type: 'run', thin: true, points: [px(71.4, 1000, 530), px(71.4, 1400, 530)], color: WHITE, arrow: false, width: 5, at: 3.35, dur: 0.25, until: 4.4 },
          stag(1250, 490, '中卫头顶', 3.45, 'lime', { until: 4.4 }),
          { type: 'pulse', center: px(71.4, 920, 340), color: 'red', r: 26, at: 3.4, dur: 1.0, until: 4.4 },
          stag(760, 250, '鞋钉 · 两米多高', 3.5, 'red', { until: 4.4 }),
          stag(420, 900, '建议归类跆拳道', 3.9, YEL, { until: 6.15 }),
        ],
      },
      // ===== 第 5 镜 29.6–36.3：侧面慢放 0.45×（迈尔差半个指尖）→ 定格 62.6 + 复盘卡 =====
      {
        type: 'play', ramp: [[0, 59.3], [3.3, 60.85], [6.7, 62.6]], from: 59.3, to: 62.6, dur: 6.7, track: 'SV', view: V, shots: [{ kick: 60.85 }, { block: 62.5 }],
        items: [
          name(F.gkSV, '迈尔', 2.55, 360, 'red', { until: 3.4 }), ring(GK, 'red', 2.6, 44, { until: 5.6 }),
          burst(px(60.85, 620, 370), 3.3, { color: 'lime' }),
          { type: 'pass', points: [px(60.85, 620, 370), px(61.6, 1155, 255)], bend: 0.08, color: '#b3261e', at: 3.35, dur: 1.4, until: 5.2 },
          stag(720, 230, '小禁区线 · 凌空垫射', 3.6, 'lime', { until: 5.6 }),
          stag(1060, 980, '差半个指尖', 5.9, 'red'),
        ],
      },
      {
        type: 'freeze', dur: 4.73, src: 62.6, image: fkey(62.6), H: I3, clock: '复盘', exit: false,
        view: [[0, 720, 540, 1.0], [4.73, 740, 540, 1.04]],
        items: [
          { type: 'sidecards', at: 0.0, slide: 0.2, gap: 0.12, side: 'left', y: 120, w: 600, bg: 'rgba(28,30,32,0.78)', border: 'rgba(255,255,255,0.75)', borderW: 1, rows: [
            { k: '外围封堵', v: '埃姆雷·詹慢半拍，背两成', dim: true },
            { k: '禁区防线', v: '双人包夹 + 门将极限扑救', dim: true },
            { k: '最终定性', v: '外围背两成，禁区全无责', color: 'red' },
          ] },
        ],
      },
    ],
  };
}
