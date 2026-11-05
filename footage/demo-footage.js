/*
 * 20 秒演示：比利时 vs 日本 绿帽反击，口播取自原视频前 20 秒。
 * 画面 = 比赛原片（80.0–86.3s）+ 两次定格推演。
 * 坐标单位：米（球场坐标，原点中圈，比利时向 −x 进攻）。
 * 球员位置由定格帧的脚下像素经标定换算而来（见 calibrate.py）。
 */
export function buildScript(H1, H2, track) {
  // 定格 ①（原片 82.30s，库尔图瓦刚把球抛出）
  const F1 = {
    courtois: [36.86, -0.8], ball: [34.94, -3.01], kdb: [34.4, -8.48],
    chadli: [31.86, 10.38], jpChadli: [32.78, 10.6], meunier: [28.39, -19.13],
  };
  // 定格 ②（原片 86.30s，德布劳内带球过半场）
  const F2 = {
    kdb: [-0.03, -2.75], ball: [-1.17, -3.09], lukaku: [-12.52, -9.22], jpLuk: [-14.38, -9.43],
    jpA: [-9.78, -2.55], jpC: [0.35, -10.28], jpD: [3.4, -3.74],
  };

  return {
    brand: { name: 'NEO', tag: '定格推演' },
    fps: 30,
    frameStart: 80.0,
    slowStart: 82.30, slowFps: 90,   // 慢放插帧（90fps）
    track,                           // 原片逐帧标定 + 球员/足球跟踪（track.py 生成）
    fadeOut: 0.3,
    showSubtitles: false,            // 口播字幕不做；subtitles 只作为口播时间参考
    // 口播文本与时间（仅作参考，用来对齐画面节奏）
    subtitles: [
      { at: 0.0, text: '当[[库尔图瓦]]接住足球的一瞬间' },
      { at: 2.4, text: '足坛最伟大的[[绿帽反击]]就此上演' },
      { at: 5.0, text: '中场位置的[[卢卡库]]' },
      { at: 6.0, text: '以及左右两翼的队友都有日本球员[[近身防守]]' },
      { at: 9.0, text: '只有面前的好兄弟[[德布劳内无人盯防]]' },
      { at: 11.8, text: '裤袜随即用手把球滚给丁丁' },
      { at: 13.8, text: '[[德布劳内]]接球后沿中路[[快速推进]]' },
      { at: 16.5, text: '注意' },
      { at: 17.0, text: '[[中路有空间]]时' },
      { at: 18.5, text: '持球者应该[[继续向前带球]]' },
    ],
    segments: [
      // 0–2.4s 原片：接球 + 库尔图瓦特写
      { type: 'play', dur: 2.4, from: 80.0, to: 82.3 },

      // 2.4–11.8s 定格 ①
      {
        type: 'freeze', dur: 9.4, image: 'freeze1', H: H1, clock: "93:56", exit: true,
        // 视图关键帧 [t, 画面中心x, 中心y（原图像素）, 缩放]
        view: [
          [0, 960, 720, 1.0], [2.4, 1010, 690, 1.06],
          [2.7, 820, 700, 1.1], [3.5, 820, 700, 1.1],
          [3.9, 960, 720, 1.0], [6.4, 960, 720, 1.0],
          [7.0, 900, 590, 1.35], [9.4, 920, 600, 1.4],
        ],
        spots: [
          { pos: F1.courtois, at: 0.3, until: 2.5, h: 140 },
          { pos: F1.chadli, at: 3.8, until: 6.4, h: 150 },
          { pos: F1.jpChadli, at: 3.8, until: 6.4, h: 150 },
          { pos: F1.meunier, at: 4.4, until: 6.4, h: 140 },
          { pos: F1.kdb, at: 6.6, h: 130 },
        ],
        offscreen: [
          { y: 540, text: '卢卡库 · 在左侧中场', at: 2.7, until: 3.7 },
        ],
        items: [
          { type: 'ripple', center: F1.ball, r: 3, at: 0.4, until: 2.4 },
          { type: 'footring', center: F1.courtois, r: 1.4, at: 0.4, dur: 0.6, until: 2.4 },
          { type: 'label', anchor: F1.courtois, text: '库尔图瓦 · 接球即发动', at: 0.7, dy: -160, dx: 40, until: 2.4 },

          { type: 'footring', center: F1.chadli, r: 1.2, at: 3.9, dur: 0.5, until: 6.3 },
          { type: 'footring', center: F1.jpChadli, r: 1.2, color: 'red', at: 4.0, dur: 0.5, until: 6.3 },
          { type: 'run', points: [F1.jpChadli, F1.chadli], color: 'red', arrow: false, at: 4.2, dur: 0.4, until: 6.3 },
          { type: 'label', anchor: F1.chadli, text: '左路 · 近身防守', color: 'red', at: 4.4, dy: 80, dx: -30, until: 6.3 },
          { type: 'footring', center: F1.meunier, r: 1.2, at: 4.6, dur: 0.5, until: 6.3 },
          { type: 'label', anchor: F1.meunier, text: '右路 · 穆尼耶', at: 4.8, dy: 70, dx: 150, until: 6.3 },

          { type: 'footring', center: F1.kdb, r: 1.3, at: 6.7, dur: 0.6 },
          { type: 'ring', center: F1.kdb, r: 3.6, color: 'lime', at: 7.0, dur: 0.8 },
          { type: 'label', anchor: F1.kdb, text: '德布劳内 · 无人盯防', at: 7.2, dy: -190, dx: -20 },
          { type: 'run', points: [F1.ball, [34.6, -7.6]], at: 8.2, dur: 0.8 },
        ],
      },

      // 11.8–16.5s 原片：手抛球慢放（0.55×）→ 德布劳内接球后恢复速度推进
      {
        type: 'play', dur: 4.7, from: 82.3, to: 86.3, warm: true,
        // 变速曲线 [局部时间, 原视频时间]
        ramp: [[0, 82.30], [2.2, 83.50], [2.6, 83.88], [4.7, 86.30]],
        items: [
          { type: 'footring', center: 'kdb', r: 1.3, at: 0.1, dur: 0.5 },
          { type: 'ballpass', from: [34.9, -3.14], at: 0.15, until: 3.0 },
          { type: 'label', anchor: [34.9, -3.14], text: '库尔图瓦 · 手抛球', at: 0.3, dy: 70, dx: 60, until: 1.8 },
          { type: 'trail', id: 'kdb', fromSrc: 83.82, at: 2.55, dur: 0.3, width: 3 },
          { type: 'label', anchor: 'kdb', text: '德布劳内 · 持球推进', at: 2.7, dy: -160, dx: 30 },
        ],
      },

      // 16.5–20.5s 定格 ②
      {
        type: 'freeze', dur: 4.0, image: 'freeze2', H: H2, clock: "94:00",
        view: [[0, 1180, 640, 1.0], [1.5, 1250, 560, 1.18], [4.0, 1230, 560, 1.24]],
        spots: [{ pos: F2.kdb, at: 0.15, h: 150 }],
        items: [
          { type: 'footring', center: F2.kdb, r: 1.3, at: 0.2, dur: 0.5 },
          { type: 'zone', points: [[-1.8, -7.2], [-8.2, -7.2], [-8.2, 4.2], [-1.8, 4.2]], at: 0.6, dur: 0.7 },
          { type: 'label', anchor: [-5, -7.2], text: '中路空间', at: 1.0, dy: -26, leader: false },
          { type: 'footring', center: F2.jpA, r: 1.2, color: 'red', at: 1.4, dur: 0.5 },
          { type: 'footring', center: F2.jpC, r: 1.2, color: 'red', at: 1.5, dur: 0.5 },
          { type: 'pass', points: [[-1.0, -2.6], [-4.5, -2.0], [-7.4, -1.3]], curve: true, at: 2.0, dur: 1.0 },
          { type: 'label', anchor: [-7.4, -1.3], text: '继续向前带球', at: 2.6, dy: 70, dx: -20 },
        ],
      },
    ],
  };
}
