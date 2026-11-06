/*
 * 诺伊尔两连扑（拜仁 vs 罗马 2014-11-05），4:3，口播 49.2s
 * 素材 16:9（1920×1080），渲染时按 view 取 4:3 画面。
 * 远景 w：6.0–9.6s 无标定画面跟踪（坐标 = 7.4s 那一帧的像素）；回放镜头坐标 = 该镜头原图像素。
 * 规则：片头不打英文、无音效；慢放多做动效；射门 / 扑救有击球声。
 */
export function buildScript(D) {
  const T = D.tracks;
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // 远景参考帧（7.4s）像素
  const W = {
    neuerSave1: [683, 623], ball1: [813, 674], neuerDown: [800, 600], ballOut: [1700, 799],
    nain: [1890, 832], neuer2a: [819, 591], neuer2b: [984, 588],
  };

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 1526, srcW: 1920, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '为什么说诺伊尔不是门将', line2: '只能算后防线上的“清道夫”？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 760, scale: 0.78,
      out: 3.6,
    },
    slow: [
      { dir: 'slowA', start: 3.8, fps: 90, count: 227 },
      { dir: 'slowR1', start: 15.15, fps: 90, count: 84 },
      { dir: 'slowR3', start: 16.4, fps: 90, count: 170 },
      { dir: 'slowR2', start: 23.55, fps: 90, count: 167 },
      { dir: 'slowW', start: 7.35, fps: 90, count: 149 },
    ],
    tracks: T,
    subtitles: D.vo.map((v) => ({ at: v.start, text: v.text })),
    segments: [
      // 片头 0–3.91：诺伊尔与博阿滕近景（不剧透扑救）
      { type: 'play', dur: 3.91, from: 11.6, to: 15.15, view: [[0, 820, 540, 1.0], [3.91, 860, 540, 1.05]] },

      // 3.91–7.47 罗马反击、热尔维尼奥单刀（唯一转场）
      { type: 'play', dur: 3.56, from: 3.85, to: 6.3, wipe: true, view: [[0, 1000, 540, 1.0], [3.56, 900, 540, 1.04]] },
      // 7.47–9.19 慢放：突入禁区
      {
        type: 'play', dur: 1.72, from: 15.2, to: 16.0, view: [[0, 900, 540, 1.0], [1.72, 820, 560, 1.06]],
        items: [
          { type: 'footring', center: [744, 700], r: 70, color: 'red', at: 0.1, dur: 0.4 },
          { type: 'label', anchor: [744, 456], text: '热尔维尼奥 · 突入禁区', color: 'red', at: 0.25, dy: -100, dx: 60 },
        ],
      },
      // 9.19–12.36 慢放（球门后）：诺伊尔没有弃门出击
      {
        type: 'play', dur: 3.17, from: 23.6, to: 25.3, view: [[0, 1100, 540, 1.0], [3.17, 1200, 540, 1.08]],
        items: [
          { type: 'footring', center: [1650, 700], r: 80, at: 0.4, dur: 0.5 },
          { type: 'ripple', center: [1650, 700], r: 90, at: 0.6 },
          { type: 'label', anchor: [1650, 520], text: '诺伊尔 · 没有弃门出击', at: 0.8, dy: -60, dx: -220 },
        ],
      },
      // 12.36–15.49 定格：守在小禁区线上，最佳封堵角度
      {
        type: 'freeze', dur: 3.13, image: fkey(16.45), H: I3, clock: '两连扑', exit: true,
        view: [[0, 960, 600, 1.0], [3.13, 1000, 640, 1.08]],
        items: [
          { type: 'zone', points: [[504, 751], [1690, 1010], [1690, 560]], color: 'lime', fill: 0.16, at: 0.2, dur: 0.6 },
          { type: 'pass', points: [[504, 751], [1690, 1010]], arrow: false, at: 0.3, dur: 0.5 },
          { type: 'pass', points: [[504, 751], [1690, 560]], arrow: false, at: 0.4, dur: 0.5 },
          { type: 'footring', center: [1200, 1035], r: 75, at: 0.8, dur: 0.4 },
          { type: 'ripple', center: [1200, 1035], r: 90, at: 1.0 },
          { type: 'label', anchor: [1176, 760], text: '守在小禁区线 · 封堵角度', at: 1.2, dy: -150, dx: -150 },
        ],
      },
      // 15.49–20.11 慢放：推射 → 倒地用腿挡出
      {
        type: 'play', dur: 4.62, from: 16.45, to: 18.2, warm: true,
        shots: [{ kick: 16.95, block: 17.25 }],
        view: [[0, 1000, 640, 1.08], [4.62, 900, 520, 1.04]],
        items: [
          { type: 'label', anchor: [612, 600], text: '热尔维尼奥 · 起脚推射', color: 'red', at: 0.2, until: 1.6, dy: -170, dx: 40 },
          { type: 'ripple', center: [744, 520], r: 110, at: 2.2 },
          { type: 'footring', center: [744, 560], r: 90, at: 2.2, dur: 0.4 },
          { type: 'label', anchor: [744, 480], text: '迅速倒地 · 用腿挡出', at: 2.4, dy: -170, dx: 80 },
        ],
      },
      // 20.11–25.57 球门后回放：纳因戈兰高速跟进、怒射
      {
        type: 'play', dur: 5.46, from: 27.2, to: 32.4,
        shots: [{ kick: 31.95 }],
        view: [[0, 1200, 540, 1.0], [5.46, 900, 540, 1.06]],
        items: [
          { type: 'footring', center: [1632, 1040], r: 90, color: 'red', at: 2.0, dur: 0.4, until: 3.6 },
          { type: 'label', anchor: [1632, 480], text: '纳因戈兰 · 高速跟进', color: 'red', at: 2.2, until: 3.6, dy: -80, dx: -200 },
          { type: 'label', anchor: [792, 480], text: '大半空门 · 迎球怒射', color: 'red', at: 4.3, dy: -80, dx: 100 },
        ],
      },
      // 25.57–29.31 定格（远景）：第一次扑救后，球被挡向纳因戈兰
      {
        type: 'freeze', dur: 3.74, image: fkey(7.4), H: I3, clock: '两连扑', exit: true,
        view: [[0, 1100, 640, 1.0], [3.74, 1050, 660, 1.12]],
        items: [
          { type: 'footring', center: W.neuerDown, r: 55, at: 0.1, dur: 0.4 },
          { type: 'run', points: [W.ball1, W.ballOut], color: 'red', at: 0.4, dur: 0.6, width: 4 },
          { type: 'footring', center: W.ballOut, r: 45, color: 'red', at: 0.9, dur: 0.4 },
          { type: 'label', anchor: W.neuerDown, text: '一般门将 · 需要起身调整', at: 1.4, dy: -170, dx: 40 },
        ],
      },
      // 29.31–33.95 慢放（远景）：倒地后立刻二次起跳，起跳瞬间短暂停住
      {
        type: 'play', dur: 4.64, track: 'w', warm: true,
        ramp: [[0, 7.4], [4.04, 8.86], [4.64, 8.86]], hold: { at: 4.04 },
        shots: [{ kick: 8.25, block: 8.85 }],
        view: [[0, 1050, 660, 1.12], [4.64, 1000, 620, 1.12]],
        items: [
          { type: 'footring', center: W.neuer2a, r: 55, at: 0.1, dur: 0.4, until: 2.5 },
          { type: 'label', anchor: W.neuer2a, text: '倒地后 · 没有多余动作', at: 0.3, until: 2.4, dy: -170, dx: 40 },
          { type: 'pass', points: [W.nain, [W.neuer2b[0] + 40, W.neuer2b[1] - 20]], color: 'red', at: 2.3, dur: 1.5 },
          { type: 'run', points: [W.neuer2a, W.neuer2b], bend: 0.25, at: 2.8, dur: 1.0, width: 4 },
          { type: 'ripple', center: W.neuer2b, r: 70, at: 3.9 },
          { type: 'label', anchor: W.neuer2b, text: '像弹簧 · 二次起跳', at: 3.0, dy: -190, dx: 60 },
        ],
      },
      // 33.95–37.38 回放：用身体封出底线
      {
        type: 'play', dur: 3.43, from: 32.6, to: 35.2,
        shots: [{ block: 33.35 }],
        view: [[0, 900, 540, 1.0], [3.43, 900, 540, 1.04]],
        items: [
          { type: 'ripple', center: [840, 640], r: 110, at: 0.6 },
          { type: 'label', anchor: [840, 560], text: '身体封堵 · 挡出底线', at: 0.9, dy: -120, dx: -60 },
        ],
      },

      // 37.38–49.2 结尾升华：两连扑完整一镜到底，正常速度，不加标注
      { type: 'play', dur: 7.65, from: 3.85, to: 11.5, shots: [{ kick: 6.4, block: 6.5 }, { kick: 8.25, block: 8.85 }], view: [[0, 1000, 540, 1.0], [3.0, 860, 540, 1.04], [7.65, 900, 540, 1.0]] },
      { type: 'play', dur: 4.17, from: 32.6, to: 36.77, shots: [{ block: 33.35 }], view: [[0, 900, 540, 1.0], [4.17, 900, 540, 1.03]] },
    ],
  };
}
