/*
 * 齐达内 2002 欧冠决赛天外飞仙（4:3，口播 50.18s）
 * 素材已裁成 4:3（1440×1080）。皇马进攻右侧球门（x = +52.5），远景主机位 w：5.2–10.6s 已逐帧标定。
 * 节奏：定格 ~16%，慢放 ~50%，正常 ~34%；结尾升华 = 整段配合一镜到底到球进网，不加标注。
 */
export function buildScript(D) {
  const T = D.tracks;
  const H = (src) => T.w.H[Math.round((src - T.w.t0) * T.w.fps)];
  const fkey = (src) => `frames/f${String(Math.round(src * 30) + 1).padStart(5, '0')}.jpg`;
  // 球场坐标（米）：由标定 + 检测换算
  const P = {
    solari: [14.5, -31.0], carlosRecv: [33.8, -32.0], carlosHook: [43.0, -27.0], zidane: [38.4, -9.3],
    d52: [[18.92, -10.43], [15.0, 9.02], [22.24, -17.12]],
    d84: [[47.64, -22.19], [45.08, -10.82], [44.87, -3.11], [44.05, 1.43], [30.26, -5.87]],
    zid84: [36.41, -5.2],
  };
  const BOX = [[52.5, -20.16], [36, -20.16], [36, 20.16], [52.5, 20.16]];

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30, frameCount: 3264, srcW: 1440, srcH: 1080,
    fadeOut: 0.35, showSubtitles: false,
    opener: {
      tag: '1分钟战术拆解 # TACTICAL BREAKDOWN',
      line1: '为什么一次粗糙的传中', line2: '竟砸出欧冠史上最极致的艺术？',
      at: 0.0, line1At: 0.06, line2At: 0.3, top: 170, scale: 0.78,
      en: { text: 'How did one scrappy cross become the greatest work of art in Champions League history?', at: 1.6, cps: 29 },
      out: 4.75,
    },
    slow: [
      { dir: 'slowW', start: 4.5, fps: 90, count: 571 },
      { dir: 'slowR1', start: 54.85, fps: 90, count: 133 },
      { dir: 'slowR2', start: 73.4, fps: 90, count: 173 },
      { dir: 'slowR3', start: 78.0, fps: 90, count: 202 },
    ],
    tracks: T,
    subtitles: D.vo.map((v) => ({ at: v.start, text: v.text })),
    segments: [
      // ===== 开场 0–5.09 =====
      { type: 'play', dur: 2.6, from: 54.9, to: 56.3, view: [[0, 720, 540, 1.0], [2.6, 720, 540, 1.06]] },
      // 齐达内等球 → 起脚瞬间冻结悬念（不剧透进球）
      { type: 'play', dur: 2.49, ramp: [[0, 79.3], [2.2, 81.05], [2.49, 81.05]], hold: { at: 2.2 }, view: [[0, 760, 540, 1.0], [2.2, 760, 520, 1.06]] },

      // ===== 进攻发起 5.09–12.34 =====
      // “我们来看皇马在半场结束前的这次进攻”——唯一转场
      { type: 'play', dur: 2.48, from: 3.0, to: 5.2, wipe: true, view: [[0, 720, 540, 1.0], [2.48, 760, 540, 1.04]] },
      // 定格：勒沃库森严密的阵地防守
      {
        type: 'freeze', dur: 2.21, image: fkey(5.2), H: H(5.2), clock: '44:51', exit: true,
        view: [[0, 760, 540, 1.04], [2.21, 760, 540, 1.1]],
        items: [
          ...P.d52.map((p, i) => ({ type: 'footring', center: p, r: 1.1, color: 'red', at: 0.1 + i * 0.1, dur: 0.35 })),
          { type: 'label', anchor: P.d52[0], text: '勒沃库森 · 阵地防守', color: 'red', at: 0.5, dy: -160, dx: 40 },
        ],
      },
      // 慢放：索拉里左路直传
      {
        type: 'play', dur: 2.56, from: 5.2, to: 6.45, warm: true, track: 'w',
        view: [[0, 760, 540, 1.1], [2.56, 860, 500, 1.06]],
        items: [
          { type: 'pass', points: [P.solari, P.carlosRecv], at: 0.1, dur: 1.3 },
          { type: 'label', anchor: P.carlosRecv, text: '索拉里 · 左路直传', at: 0.8, dy: 90, dx: -40 },
        ],
      },

      // ===== 卡洛斯的处理 12.34–19.32（近景回放）=====
      {
        type: 'play', dur: 3.28, from: 54.95, to: 56.15,
        view: [[0, 720, 540, 1.0], [3.28, 760, 560, 1.08]],
        items: [{ type: 'label', anchor: [690, 520], text: '卡洛斯 · 贴身干扰', at: 1.4, dy: -60, dx: 120 }],
      },
      {
        type: 'play', dur: 3.7, from: 73.45, to: 75.25,
        view: [[0, 760, 540, 1.0], [3.7, 860, 540, 1.08]],
        items: [{ type: 'label', anchor: [1000, 560], text: '出底线前 · 勉强挑传', at: 1.3, dy: -70, dx: -120 }],
      },

      // ===== 解围式高球 19.32–23.52（远景慢放，弧线随球画出）=====
      {
        type: 'play', dur: 4.2, from: 6.9, to: 8.35, track: 'w',
        view: [[0, 860, 500, 1.06], [4.2, 760, 540, 1.04]],
        items: [
          { type: 'run', points: [P.carlosHook, P.zidane], bend: -0.35, at: 0.25, dur: 3.2, width: 4 },
          { type: 'label', anchor: [40.6, -17.5], text: '解围式 · 高抛球', at: 1.2, dy: -150, dx: 60 },
        ],
      },
      // 定格：防线集体观望
      {
        type: 'freeze', dur: 3.75, image: fkey(8.4), H: H(8.4), clock: '44:54', exit: true,
        view: [[0, 760, 540, 1.04], [3.75, 780, 560, 1.12]],
        items: [
          { type: 'run', points: [P.carlosHook, P.zidane], bend: -0.35, at: 0, dur: 0.01, width: 4 },
          ...P.d84.map((p, i) => ({ type: 'footring', center: p, r: 1.1, color: 'red', at: 0.15 + i * 0.1, dur: 0.35 })),
          { type: 'zone', points: BOX, color: 'red', fill: 0.06, at: 0.7, dur: 0.5 },
          { type: 'label', anchor: P.d84[2], text: '防线 · 集体观望', color: 'red', at: 1.1, dy: -160, dx: 60 },
          { type: 'footring', center: P.zid84, r: 1.3, at: 2.4, dur: 0.4 },
        ],
      },

      // ===== 齐达内提前锁定 27.27–31.93（侧后方回放）=====
      {
        type: 'play', dur: 4.66, from: 78.1, to: 80.15,
        view: [[0, 760, 540, 1.0], [4.66, 860, 540, 1.1]],
        items: [{ type: 'label', anchor: [870, 560], text: '齐达内 · 提前锁定落点', at: 1.2, dy: -60, dx: -200 }],
      },
      // 定格：起脚前一刻，不作停顿调整
      {
        type: 'freeze', dur: 1.54, image: fkey(9.15), H: H(9.15), clock: '44:55',
        view: [[0, 760, 540, 1.04], [1.54, 760, 540, 1.12]],
        items: [
          { type: 'footring', center: P.zidane, r: 1.3, at: 0.05 },
          { type: 'label', anchor: P.zidane, text: '不作停顿 · 直接迎球', at: 0.3, dy: -160, dx: 40 },
        ],
      },
      // 慢放：逆足左脚凌空抽射 → 同一远景镜头播到球进网
      {
        type: 'play', dur: 2.47, ramp: [[0, 9.15], [1.0, 9.55], [2.47, 10.6]], track: 'w', warm: true,
        shots: [{ kick: 9.2, net: 10.25 }],
        view: [[0, 760, 540, 1.12], [2.47, 900, 540, 1.04]],
        items: [{ type: 'label', anchor: P.zidane, text: '逆足左脚 · 凌空抽射', at: 0.05, dur: 0.3, until: 0.85, dy: -160, dx: 40 }],
      },

      // ===== 天外飞仙 35.94–40.75：球门后回放，凌空到入网 =====
      { type: 'play', dur: 4.81, from: 63.55, to: 66.95, view: [[0, 720, 540, 1.0], [4.81, 720, 540, 1.06]], shots: [{ kick: 64.55, net: 66.3 }] },

      // ===== 结尾升华 40.75–50.18：整段配合一镜到底，正常速度，不加标注 =====
      { type: 'play', dur: 9.43, from: 1.8, to: 11.23, view: [[0, 720, 540, 1.0], [9.43, 720, 540, 1.03]], shots: [{ kick: 9.2, net: 10.25 }] },
    ],
  };
}
