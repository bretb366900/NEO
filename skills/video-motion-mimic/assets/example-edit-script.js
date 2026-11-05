/*
 * 拜仁 vs 马竞：两次破解密集防守（4:3，口播 60.48s）—— v2 节奏规划：定格 ~20%，慢放 ~45%，正常速度 ~35%
 * 结尾升华：两个进球完整配合，不加标注。
 * 坐标：球场米，拜仁进攻左侧球门（x = −52.5）。球员位置取自跟踪数据（track / players）。
 * 口播时间（vo_timing.json）：
 *   0.22 别以为…  5.71 我们先看穆西亚拉  7.27 面对6人收缩防线  9.88 远射或起高球  12.30 被人墙破坏
 *   14.19 注意看凯恩  19.72 这一动  22.06 缝隙瞬间  23.54 穆西亚拉前插  25.99 推射
 *   27.61 这不是偶然  31.03 同样的密集防守  32.75 连续短传  35.09 无球跑动  37.52 拉扯
 *   40.19 一瞬诱导  41.58 防线距离拉大  44.82 包围圈松动  47.27 莱默尔插上  48.96 决定两次破门
 *   51.57 中路锁死  53.58 持球牵制  56.35 无球跑位  58.30 战术布局  → 60.1
 */
export function buildScript(D) {
  const CROSS = { dir: 'cframes', count: 350, fps: 30 };   // 补充素材：拜仁下底传中（cross.mp4）
  const T = D.tracks;
  // 某段跟踪在原视频时间 src 时某球员的位置
  const at = (name, id, src) => {
    const t = T[name], k = Math.round((src - t.t0) * t.fps);
    return t.players[id][Math.max(0, Math.min(t.players[id].length - 1, k))];
  };
  const H = (name, src) => T[name].H[Math.round((src - T[name].t0) * T[name].fps)];
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;

  // 定格 B（9.30s）：6 人收缩防线（检测 + 标定换算）
  const B = {
    kane: [-38.65, 0.82], musiala: [-43.68, 5.72],
    d: [[-42.92, -18.9], [-42.41, -15.81], [-40.18, -7.59], [-40.96, -5.92], [-40.29, 0.41], [-42.1, 4.93]],
  };
  const HB = H('r1b', 9.3);
  // 定格 D（11.55s）
  const s2 = 11.55;
  const F2 = { kane: at('r1', 'kane', s2), d14: at('r1', 'd14', s2), d2: at('r1', 'd2', s2), d11: at('r1', 'd11', s2) };
  const F1 = { d14: at('r1', 'd14', 10.0), d2: at('r1', 'd2', 10.0), d11: at('r1', 'd11', 10.0) };
  // 第二球
  const g3 = 43.6, g4 = 44.8;
  const F3 = Object.fromEntries(['laimer', 'w9', 'w19', 'w11'].map((id) => [id, at('r2', id, g3)]));
  const F4 = Object.fromEntries(['laimer', 'a6', 'a22'].map((id) => [id, at('r2', id, g4)]));
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const BOX = [[-52.5, -20.16], [-36, -20.16], [-36, 20.16], [-52.5, 20.16]];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1653, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false,
    // 开场标题：悬浮在画面上，口播说到“拜仁这两次破局”时划掉“下底传中”
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '别以为拜仁遇到密集防守', line2: '只会下底传中？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 600, scale: 0.78,
      en: { text: 'Twice, Bayern broke it open, and saw straight through Atlético\'s wall.', at: 2.68, cps: 26 },
      out: 5.75,
    },
    slow: [
      { dir: 'slow0', start: 7.0, fps: 90, count: 274 },
      { dir: 'slow1', start: 10.0, fps: 90, count: 244 },
      { dir: 'slow5', start: 12.7, fps: 90, count: 157 },
      { dir: 'slow4', start: 39.55, fps: 90, count: 473 },
      { dir: 'slow2', start: 44.8, fps: 90, count: 154 },
    ],
    tracks: T,
    subtitles: D.vo.map((v) => ({ at: v.start, text: v.text })),
    segments: [
      // ① 开场：真实传中 → 定格画线 → 反问大字砸下 → “下底传中”被划掉 → 两球预告（射门前黑屏）
      { type: 'play', dur: 1.3, from: 2.9, to: 4.2, clip: CROSS, view: [[0, 900, 520, 1.0], [1.3, 860, 430, 1.26]] },
      {
        type: 'freeze', dur: 1.6, image: 'cframes/f00127.jpg', H: D.KC, clock: '22:34',
        view: [[0, 860, 430, 1.26], [1.6, 860, 425, 1.3]],
        items: [
          { type: 'pass', points: [[38.6, -1.4], [51.4, -14.4]], bend: 0.18, color: 'red', at: 0.05, dur: 0.4 },
          { type: 'zone', points: [[36, -20.16], [52.5, -20.16], [52.5, 20.16], [36, 20.16]], color: 'red', fill: 0.08, at: 0.1, dur: 0.35 },
          ...[[45.05, -9.82], [42.67, 0.07], [49.64, -12.34], [41.49, -9.51]].map((p, i) => ({ type: 'footring', center: p, r: 1.0, color: 'red', at: 0.15 + i * 0.06, dur: 0.3 })),
        ],
        // （开场标题见 opener）
      },
      // 预告①：荧光绿斜切色块扫入
      { type: 'play', dur: 1.45, from: 19.6, to: 21.05, view: [[0, 960, 540, 1]] },
      // 预告②：色块扫入 → 起脚前冻结、闪白、去色压暗（悬念），不展示进球
      { type: 'play', dur: 1.36, ramp: [[0, 51.27], [1.06, 52.33], [1.36, 52.33]], hold: { at: 1.06 }, view: [[0, 1000, 540, 1], [1.06, 1000, 540, 1.04]] },

      // ===== 第一球 =====
      // A 5.71–9.93 推进（0.53×）：“我们先看穆西亚拉…6人收缩防线”，唯一转场（细斜线）
      {
        type: 'play', dur: 4.22, from: 7.07, to: 9.3, wipe: true, track: 'r1b',
        view: [[0, 960, 540, 1.0], [4.22, 1000, 500, 1.08]],
        items: [
          { type: 'zone', points: BOX, color: 'red', fill: 0.07, at: 1.7, dur: 0.6 },
          { type: 'label', anchor: [-45, -20.16], text: '禁区内 · 6人收缩', color: 'red', at: 2.1, dy: -40, leader: false },
        ],
      },
      // B 9.93–13.80 定格（假设推演）：远射 / 边路起高球 → 被人墙破坏
      {
        type: 'freeze', dur: 3.87, image: fkey(9.3), H: HB, clock: '53:18', exit: true,
        view: [[0, 1000, 500, 1.08], [3.87, 1010, 490, 1.12]],
        items: [
          { type: 'zone', points: BOX, color: 'red', fill: 0.07, at: 0, dur: 0.01 },
          ...B.d.map((p, i) => ({ type: 'footring', center: p, r: 1.0, color: 'red', at: 0.1 + i * 0.08, dur: 0.35 })),
          { type: 'run', points: [B.kane, [-52.5, -1.0]], at: 0.6, dur: 0.5, width: 4 },
          { type: 'label', anchor: [-45, -0.5], text: '强行远射', at: 0.8, dy: -60, dx: 20 },
          { type: 'run', points: [B.kane, [-40, -26], [-47, -31]], curve: true, at: 1.3, dur: 0.5, width: 4 },
          { type: 'run', points: [[-47, -31], [-47, -3]], bend: -0.25, at: 1.75, dur: 0.5, width: 4 },
          { type: 'label', anchor: [-47, -31], text: '边路起高球', at: 1.9, dy: -44, dx: -60 },
          { type: 'cross', pos: [-46.0, -0.7], at: 2.4 },
          { type: 'cross', pos: [-47, -14], at: 2.55 },
          { type: 'label', anchor: [-47, 4], text: '被人墙破坏', color: 'red', at: 2.7, dy: 70 },
        ],
      },
      // C 13.80–20.22 慢放（0.35×）：凯恩接球、横向盘带牵制，防守球员被吸过去（红箭头实时生长）
      {
        type: 'play', dur: 1.9, from: 9.3, to: 10.0, warm: true, track: 'r1b',
        view: [[0, 1010, 490, 1.12], [1.9, 1000, 500, 1.12]],
        items: [{ type: 'footring', center: 'kane', r: 1.3, at: 0.4, dur: 0.5 }],
      },
      {
        type: 'play', dur: 4.52, from: 10.0, to: 11.55, track: 'r1',
        view: [[0, 1000, 500, 1.12], [4.52, 920, 520, 1.12]],
        items: [
          { type: 'footring', center: 'kane', r: 1.3, at: 0, dur: 0.01 },
          { type: 'trail', id: 'kane', fromSrc: 10.0, at: 0.2, dur: 0.3, width: 3, arrow: true },
          { type: 'label', anchor: 'kane', text: '凯恩 · 横向盘带牵制', at: 0.5, dy: -150, dx: 40 },
          { type: 'trail', id: 'd14', fromSrc: 10.0, color: 'red', at: 2.4, dur: 0.3, width: 3, arrow: true },
          { type: 'trail', id: 'd2', fromSrc: 10.0, color: 'red', at: 2.55, dur: 0.3, width: 3, arrow: true },
          { type: 'trail', id: 'd11', fromSrc: 10.0, color: 'red', at: 2.7, dur: 0.3, width: 3, arrow: true },
        ],
      },
      // D 20.22–22.56 短定格（关键瞬间）：防守重心被吸走、出现缝隙
      {
        type: 'freeze', dur: 2.34, image: fkey(s2), H: H('r1', s2), clock: '53:20', exit: true,
        view: [[0, 920, 520, 1.12], [2.34, 900, 520, 1.18]],
        items: [
          { type: 'footring', center: F2.kane, r: 1.3, at: 0, dur: 0.01 },
          { type: 'run', color: 'red', points: [F1.d14, F2.d14], at: 0, dur: 0.01 },
          { type: 'run', color: 'red', points: [F1.d2, F2.d2], at: 0, dur: 0.01 },
          { type: 'run', color: 'red', points: [F1.d11, F2.d11], at: 0, dur: 0.01 },
          { type: 'ring', center: F2.kane, r: 6.5, color: 'red', fill: 0.06, at: 0.15, dur: 0.6 },
          { type: 'label', anchor: F2.kane, text: '防守重心被吸走', color: 'red', at: 0.4, dy: -165, dx: 60 },
          { type: 'zone', points: [[-38.5, 1.5], [-45, 1.5], [-45, 8.5], [-38.5, 8.5]], at: 1.0, dur: 0.4 },
          { type: 'label', anchor: [-41.5, 8.5], text: '缝隙', at: 1.2, dy: 60, leader: false },
        ],
      },
      // E 22.56–28.65 慢放 → 正常：穆西亚拉盲区前插，同一远景镜头播到球进网
      {
        type: 'play', dur: 6.09, warm: true, track: 'r1',
        ramp: [[0, 11.55], [2.4, 12.3], [3.9, 13.25], [6.09, 15.45]],
        view: [[0, 900, 520, 1.18], [6.09, 760, 540, 1.06]],
        shots: [{ kick: 12.85, net: 13.45 }],
        items: [
          { type: 'footring', center: 'musiala', r: 1.3, at: 0.05, dur: 0.5 },
          { type: 'trail', id: 'musiala', fromSrc: 11.55, at: 0.2, dur: 0.3, width: 3, arrow: true },
          { type: 'label', anchor: 'musiala', text: '穆西亚拉 · 盲区前插', at: 1.6, dy: -150, dx: -60 },
        ],
      },

      // ===== 第二球 =====
      // F 28.65–33.13 推进（0.49×）：“这不是偶然…同样的密集防守…没有盲目分边”
      {
        type: 'play', dur: 4.48, from: 39.62, to: 41.8, track: 'r2b',
        view: [[0, 1000, 540, 1.0], [4.48, 920, 540, 1.05]],
        items: [
          { type: 'zone', points: BOX, color: 'red', fill: 0.07, at: 2.75, dur: 0.6 },
          { type: 'label', anchor: [-45, -20.16], text: '同样的 · 密集防守', color: 'red', at: 2.9, dy: -40, leader: false },
        ],
      },
      // G 33.13–35.49 （0.76×）：禁区前沿短传渗透，传球线随球生长
      {
        type: 'play', dur: 2.36, from: 41.8, to: 43.6, track: 'r2b',
        view: [[0, 920, 540, 1.05], [2.36, 900, 540, 1.05]],
        items: [
          { type: 'zone', points: BOX, color: 'red', fill: 0.07, at: 0, dur: 0.01 },
          { type: 'pass', points: [D.pass2.w17_pass, D.pass2.laimer_recv], at: 0.05, dur: 1.5 },
          { type: 'label', anchor: D.pass2.laimer_recv, text: '禁区前沿 · 短传渗透', at: 0.9, dy: -140, dx: -40 },
        ],
      },
      // H1 35.49–36.89 短定格：圈出禁区内无球球员
      {
        type: 'freeze', dur: 1.4, image: fkey(g3), H: D.K2, clock: '73:36',
        view: [[0, 900, 540, 1.05], [1.4, 860, 580, 1.12]],
        items: [
          ...['w9', 'w19', 'w11'].map((id, i) => ({ type: 'footring', center: F3[id], r: 1.1, at: 0.1 + i * 0.12, dur: 0.35 })),
          { type: 'label', anchor: F3.w9, text: '禁区内 · 无球跑动', at: 0.5, dy: 80 },
        ],
      },
      // H2 36.89–40.41 慢放（0.34×）：无球跑动实时画出，防守球员被牵扯（红）
      {
        type: 'play', dur: 3.52, from: 43.6, to: 44.8, track: 'r2',
        view: [[0, 860, 580, 1.12], [3.52, 840, 580, 1.14]],
        items: [
          ...['w9', 'w19', 'w11'].map((id, i) => ({ type: 'footring', center: id, r: 1.1, at: 0, dur: 0.01 })),
          ...['w9', 'w19', 'w11'].map((id, i) => ({ type: 'trail', id, fromSrc: 43.6, at: 0.1 + i * 0.1, dur: 0.3, width: 3, arrow: true })),
          ...['a6', 'a17'].map((id, i) => ({ type: 'trail', id, fromSrc: 43.6, color: 'red', at: 1.0 + i * 0.15, dur: 0.3, width: 3, arrow: true })),
          { type: 'label', anchor: 'a6', text: '牵扯防线', color: 'red', at: 1.6, dy: 90, dx: 40 },
        ],
      },
      // I 40.41–43.40 定格（关键瞬间）：防守距离拉大
      {
        type: 'freeze', dur: 2.99, image: fkey(g4), H: H('r2', g4), clock: '73:37', exit: true,
        view: [[0, 840, 580, 1.14], [2.99, 900, 560, 1.22]],
        items: [
          { type: 'footring', center: F4.a6, r: 1.1, color: 'red', at: 0.1 },
          { type: 'footring', center: F4.a22, r: 1.1, color: 'red', at: 0.2 },
          { type: 'measure', a: F4.a6, b: F4.a22, color: 'red', at: 0.5, dur: 0.6 },
          { type: 'label', anchor: mid(F4.a6, F4.a22), text: '间距 2.6m → 6.5m', color: 'red', at: 1.1, dy: -110 },
        ],
      },
      // J 43.40–49.43 慢放：中路大开 → 莱默尔插上，同一远景镜头播到球进网
      {
        type: 'play', dur: 6.03, warm: true, track: 'r2',
        ramp: [[0, 44.8], [2.6, 45.55], [4.2, 46.1], [6.03, 46.9]],
        shots: [{ kick: 45.68, net: 46.0 }],
        view: [[0, 900, 560, 1.22], [6.03, 820, 540, 1.12]],
        items: [
          { type: 'zone', points: [F4.a6, F4.a22, [F4.a22[0] - 4, F4.a22[1]], [F4.a6[0] - 4, F4.a6[1]]], at: 1.8, dur: 0.5 },
          { type: 'label', anchor: [mid(F4.a6, F4.a22)[0] - 2, mid(F4.a6, F4.a22)[1]], text: '中路大开', at: 1.9, dy: 80, leader: false },
          { type: 'footring', center: 'laimer', r: 1.3, at: 2.4, dur: 0.4 },
          { type: 'trail', id: 'laimer', fromSrc: 45.3, at: 2.5, dur: 0.3, width: 3, arrow: true },
          { type: 'label', anchor: 'laimer', text: '启动插上 · 致命一击', at: 3.0, dy: -150, dx: -150 },
        ],
      },

      // ===== 结尾升华 49.43–60.48：两个进球完整配合，正常速度，不加标注 =====
      { type: 'play', dur: 5.1, from: 9.0, to: 14.1, view: [[0, 960, 540, 1.0], [5.1, 900, 540, 1.04]], shots: [{ kick: 12.85, net: 13.45 }] },
      { type: 'play', dur: 5.95, from: 41.2, to: 47.15, view: [[0, 980, 540, 1.0], [5.95, 900, 540, 1.04]], shots: [{ kick: 45.68, net: 46.0 }] },
    ],
  };
}
