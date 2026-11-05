/*
 * 拜仁 vs 马竞：两次破解密集防守（4:3，口播 60.1s）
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

  // 定格①（10.00s）
  const F1 = {
    d14: [-40.64, 6.18], d11: [-39.89, -3.19], dk: [-38.68, -2.16], d6: [-40.82, -9.38], d2: [-41.12, -13.65], d1: [-41.3, -17.33],
    ball: [-38.74, -4.47], kane: [-38.2, -2.1], musiala: [-41.14, 7.44],
  };
  // 定格②（11.55s）
  const s2 = 11.55;
  const F2 = { kane: at('r1', 'kane', s2), musiala: at('r1', 'musiala', s2), d14: at('r1', 'd14', s2), d2: at('r1', 'd2', s2), d11: at('r1', 'd11', s2) };
  // 定格③（43.60s）、定格④（44.80s）
  const g3 = 43.6, g4 = 44.8;
  const F3 = Object.fromEntries(['laimer', 'w9', 'w19', 'w11', 'w17', 'a6', 'a22', 'a17'].map((id) => [id, at('r2', id, g3)]));
  const F4 = Object.fromEntries(['laimer', 'w9', 'w19', 'w11', 'a6', 'a22', 'a17', 'a11'].map((id) => [id, at('r2', id, g4)]));
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  // 两个定格共用的标注组（总结段复用）
  const f2Items = (t0) => [
    { type: 'footring', center: F2.kane, r: 1.3, at: t0 },
    { type: 'run', color: 'red', points: [F1.d14, F2.d14], at: t0 + 0.3, dur: 0.6 },
    { type: 'run', color: 'red', points: [F1.d2, F2.d2], at: t0 + 0.45, dur: 0.6 },
    { type: 'run', color: 'red', points: [F1.d11, F2.d11], at: t0 + 0.6, dur: 0.6 },
    { type: 'ring', center: F2.kane, r: 6.5, color: 'red', fill: 0.06, at: t0 + 0.9, dur: 0.8 },
  ];
  const f4Items = (t0) => [
    { type: 'footring', center: F4.a6, r: 1.1, color: 'red', at: t0 },
    { type: 'footring', center: F4.a22, r: 1.1, color: 'red', at: t0 + 0.1 },
    { type: 'measure', a: F4.a6, b: F4.a22, color: 'red', at: t0 + 0.4, dur: 0.6 },
  ];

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
      out: 5.2,
    },
    slow: [
      { dir: 'slow1', start: 10.0, fps: 90, count: 244 },
      { dir: 'slow2', start: 44.8, fps: 90, count: 154 },
      { dir: 'slow3', start: 47.0, fps: 90, count: 172 },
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
      // 预告①：从定格急推出来 → 射门前急推模糊，直接甩进预告②
      { type: 'play', dur: 1.45, from: 19.6, to: 21.05, whipIn: 0.2, whipOut: 0.22, view: [[0, 960, 540, 1]] },
      // 预告②：从模糊拉回 → 起脚前冻结、闪白、去色压暗（悬念），不展示进球
      { type: 'play', dur: 1.36, ramp: [[0, 51.27], [1.06, 52.33], [1.36, 52.33]], whipIn: 0.2, hold: { at: 1.06 }, view: [[0, 1000, 540, 1], [1.06, 1000, 540, 1.04]] },

      // ② 第一球：推进到定格①
      { type: 'play', dur: 1.56, from: 8.44, to: 10.0, cutFlash: true, view: [[0, 960, 540, 1], [1.56, 900, 540, 1]] },
      {
        type: 'freeze', dur: 6.92, image: fkey(10.0), H: D.K1, clock: '53:18', exit: true,
        view: [[0, 900, 540, 1.0], [2.4, 1000, 480, 1.08], [6.92, 1010, 470, 1.1]],
        spots: [],
        items: [
          // 6 人收缩防线
          { type: 'zone', points: [[-52.5, -20.16], [-36, -20.16], [-36, 20.16], [-52.5, 20.16]], color: 'red', fill: 0.07, at: 0.2, dur: 0.6 },
          ...['d14', 'd11', 'dk', 'd6', 'd2', 'd1'].map((id, i) => ({ type: 'footring', center: F1[id], r: 1.0, color: 'red', at: 0.35 + i * 0.12, dur: 0.4 })),
          { type: 'label', anchor: [-45, -20.16], text: '禁区内 · 6人收缩', color: 'red', at: 1.2, dy: -40, leader: false },
          // 远射 / 边路起高球
          { type: 'run', points: [F1.ball, [-52.5, -1.0]], at: 2.6, dur: 0.6, width: 4 },
          { type: 'label', anchor: [-44, -4.5], text: '强行远射', at: 2.9, dy: -60, dx: 20 },
          { type: 'run', points: [F1.ball, [-40, -26], [-47, -31]], curve: true, at: 3.4, dur: 0.6, width: 4 },
          { type: 'run', points: [[-47, -31], [-47, -3]], bend: -0.25, at: 3.9, dur: 0.6, width: 4 },
          { type: 'label', anchor: [-47, -31], text: '边路起高球', at: 4.1, dy: -44, dx: -60 },
          // 被人墙破坏
          { type: 'cross', pos: [-46.5, -2.4], at: 5.05 },
          { type: 'cross', pos: [-47, -14], at: 5.2 },
          { type: 'label', anchor: [-47, 3], text: '被人墙破坏', color: 'red', at: 5.4, dy: 70 },
        ],
      },

      // ③ 慢放：凯恩横向盘带牵制
      {
        type: 'play', dur: 5.53, from: 10.0, to: 11.55, warm: true, track: 'r1',
        view: [[0, 1000, 500, 1.1], [5.53, 920, 520, 1.12]],
        items: [
          { type: 'footring', center: 'kane', r: 1.3, at: 0.1, dur: 0.5 },
          { type: 'trail', id: 'kane', fromSrc: 10.0, at: 0.4, dur: 0.3, width: 3, arrow: true },
          { type: 'label', anchor: 'kane', text: '凯恩 · 横向盘带牵制', at: 2.0, dy: -150, dx: 40 },
          { type: 'footring', center: 'd14', r: 1.0, color: 'red', at: 3.0 },
          { type: 'footring', center: 'd2', r: 1.0, color: 'red', at: 3.15 },
        ],
      },
      // ④ 定格②：防守重心被吸走
      {
        type: 'freeze', dur: 2.34, image: fkey(s2), H: H('r1', s2), clock: '53:20', exit: true,
        view: [[0, 900, 520, 1.12], [2.34, 900, 520, 1.2]],
        items: [
          ...f2Items(0.15),
          { type: 'label', anchor: F2.kane, text: '防守重心被吸走', color: 'red', at: 0.9, dy: -165, dx: 60 },
          { type: 'zone', points: [[-38.5, 1.5], [-45, 1.5], [-45, 8.5], [-38.5, 8.5]], at: 1.4, dur: 0.5 },
          { type: 'label', anchor: [-41.5, 8.5], text: '缝隙', at: 1.6, dy: 60, leader: false },
        ],
      },
      // ⑤ 慢放：穆西亚拉盲区前插 → 同一远景镜头连贯播到球进网
      {
        type: 'play', dur: 3.14, track: 'r1', warm: true,
        ramp: [[0, 11.55], [1.5, 12.2], [3.14, 14.1]],
        view: [[0, 900, 520, 1.2], [3.14, 760, 540, 1.08]],
        shots: [{ kick: 12.85, net: 13.45 }],
        items: [
          { type: 'footring', center: 'musiala', r: 1.3, at: 0.05, dur: 0.5 },
          { type: 'trail', id: 'musiala', fromSrc: 11.55, at: 0.2, dur: 0.3, width: 3, arrow: true },
          { type: 'label', anchor: 'musiala', text: '穆西亚拉 · 盲区前插', at: 0.5, dy: -150, dx: -60 },
        ],
      },
      // 近景回放：同一机位一镜到底，从推射到球进网
      { type: 'play', dur: 3.25, from: 21.35, to: 24.6, cutFlash: true, view: [[0, 960, 540, 1], [3.25, 960, 540, 1.04]], shots: [{ kick: 21.55, net: 23.95 }] },

      // ⑥ 第二球：球入网 → 拜仁禁区前沿传切
      {
        type: 'play', dur: 5.525, from: 39.62, to: 43.6, cutFlash: true, track: 'r2b',
        view: [[0, 1000, 540, 1], [5.15, 900, 540, 1.05]],
        items: [
          { type: 'pass', points: [D.pass2.w17_pass, D.pass2.laimer_recv], at: 3.25, dur: 1.2 },
          { type: 'label', anchor: D.pass2.laimer_recv, text: '禁区前沿 · 短传渗透', at: 4.05, dy: -140, dx: -40 },
        ],
      },
      // ⑦ 定格③：无球跑动
      {
        type: 'freeze', dur: 6.59, image: fkey(g3), H: D.K2, clock: '73:36', exit: true,
        view: [[0, 900, 540, 1.05], [1.6, 820, 600, 1.15], [6.59, 820, 600, 1.2]],
        items: [
          { type: 'pass', points: [D.pass2.w17_pass, D.pass2.laimer_recv], at: 0, dur: 0.01 },
          { type: 'footring', center: F3.laimer, r: 1.2, at: 0.2 },
          ...['w9', 'w19', 'w11'].map((id, i) => ({ type: 'footring', center: F3[id], r: 1.1, at: 1.5 + i * 0.15 })),
          { type: 'label', anchor: F3.w9, text: '禁区内 · 无球跑动', at: 1.9, dy: 80 },
          ...['w9', 'w19', 'w11'].map((id, i) => ({ type: 'run', points: [F3[id], F4[id]], at: 2.5 + i * 0.15, dur: 0.7, width: 4 })),
          { type: 'run', color: 'red', points: [F3.a6, F4.a6], at: 3.6, dur: 0.6 },
          { type: 'run', color: 'red', points: [F3.a17, F4.a17], at: 3.75, dur: 0.6 },
          { type: 'label', anchor: F4.a6, text: '牵扯防线', color: 'red', at: 4.2, dy: 90, dx: 40 },
        ],
      },
      // ⑧ 定格④：防守距离拉大、中路大开
      {
        type: 'freeze', dur: 4.63, image: fkey(g4), H: H('r2', g4), clock: '73:37', exit: true,
        view: [[0, 820, 600, 1.12], [4.63, 900, 560, 1.22]],
        items: [
          ...f4Items(0.2),
          { type: 'label', anchor: mid(F4.a6, F4.a22), text: '间距 2.6m → 6.5m', color: 'red', at: 0.9, dy: -110 },
          { type: 'zone', points: [F4.a6, F4.a22, [F4.a22[0] - 4, F4.a22[1]], [F4.a6[0] - 4, F4.a6[1]]], at: 1.4, dur: 0.6 },
          { type: 'label', anchor: [mid(F4.a6, F4.a22)[0] - 2, mid(F4.a6, F4.a22)[1]], text: '中路大开', at: 1.8, dy: 80, leader: false },
          { type: 'footring', center: F4.laimer, r: 1.2, at: 3.0 },
        ],
      },
      // ⑨ 慢放：插上，致命一击
      {
        type: 'play', dur: 4.14, warm: true, track: 'r2',
        ramp: [[0, 44.8], [2.9, 45.62], [4.14, 46.35]],
        shots: [{ kick: 45.68, net: 46.0 }],
        view: [[0, 900, 560, 1.22], [4.14, 820, 540, 1.15]],
        items: [
          { type: 'footring', center: 'laimer', r: 1.3, at: 0.05, dur: 0.5 },
          { type: 'trail', id: 'laimer', fromSrc: 44.8, at: 0.3, dur: 0.3, width: 3, arrow: true },
          { type: 'label', anchor: 'laimer', text: '启动插上 · 致命一击', at: 2.4, dy: -150, dx: -150 },
        ],
      },
      // 球门后方回放
      { type: 'play', dur: 2.61, from: 51.85, to: 54.46, cutFlash: true, view: [[0, 1000, 540, 1]], shots: [{ kick: 52.45, net: 54.15 }] },

      // ⑩ 总结：中路锁死 → 持球牵制 → 无球跑位
      {
        type: 'freeze', dur: 2.01, image: fkey(10.0), H: D.K1, clock: '53:18',
        view: [[0, 1000, 480, 1.08]],
        items: [
          { type: 'zone', points: [[-52.5, -20.16], [-36, -20.16], [-36, 20.16], [-52.5, 20.16]], color: 'red', fill: 0.08, at: 0.1, dur: 0.5 },
          ...['d14', 'd11', 'dk', 'd6', 'd2', 'd1'].map((id, i) => ({ type: 'footring', center: F1[id], r: 1.0, color: 'red', at: 0.15 + i * 0.05, dur: 0.3 })),
          { type: 'label', anchor: [-45, -20.16], text: '中路空间 · 被锁死', color: 'red', at: 0.4, dy: -40, leader: false },
        ],
      },
      {
        type: 'freeze', dur: 2.77, image: fkey(s2), H: H('r1', s2), clock: '53:20',
        view: [[0, 900, 520, 1.15]],
        items: [
          ...f2Items(0.1),
          { type: 'label', anchor: F2.kane, text: '持球牵制 · 逼迫防线移动', at: 0.6, dy: -165, dx: 60 },
        ],
      },
      {
        type: 'freeze', dur: 3.75, image: fkey(g4), H: H('r2', g4), clock: '73:37',
        view: [[0, 860, 580, 1.15], [3.75, 860, 580, 1.2]],
        items: [
          ...['w9', 'w19', 'w11'].map((id, i) => ({ type: 'run', points: [F3[id], F4[id]], at: 0.1 + i * 0.1, dur: 0.5, width: 4 })),
          ...f4Items(0.4),
          { type: 'label', anchor: F4.w9, text: '无球跑位 · 撕裂盲区', at: 0.8, dy: 90, dx: -20 },
        ],
      },
    ],
  };
}
