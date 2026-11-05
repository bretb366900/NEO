/*
 * 示例脚本：2018 世界杯 比利时 3:2 日本，第 94 分钟的 9 秒反击。
 * 比利时 = 荧光绿（带号码），日本 = 红色。比利时向左进攻。
 *
 * 一个“场景”= 一句字幕 + 一个镜头 + 若干球员移动 + 若干图元。
 * 详细字段说明见 README。
 */

const home = (num, x, y) => ({ team: 'home', num, pos: [x, y] });
const away = (x, y) => ({ team: 'away', pos: [x, y] });

export const roster = {
  // 比利时
  b1: home(1, 48.5, 0),      // 库尔图瓦
  b7: home(7, 35, 5),        // 德布劳内
  b9: home(9, 16, -9),       // 卢卡库
  b15: home(15, 26, -25),    // 穆尼耶
  b22: home(22, 18, 15),     // 沙德利
  b10: home(10, 9, 24),      // 阿扎尔
  b5: home(5, 44, -9),
  b2: home(2, 45, 6),
  b4: home(4, 42, -2),
  b6: home(6, 40, 10),
  b8: home(8, 43, 2),
  // 日本
  j1: away(-50, 0),
  j2: away(46, -3),
  j3: away(44, 3),
  j4: away(45, 9),
  j5: away(41, -7),
  j6: away(38, 1),
  j7: away(33, -5),
  j8: away(29, 9),
  j9: away(24, -16),
  j10: away(21, 2),
  j11: away(6, 4),
};

const CAM = {
  start: { x: 34, y: 2, dist: 70, tilt: 52 },
  lukaku: { x: 22, y: -6, dist: 48, tilt: 46 },
  kdb: { x: 30, y: 2, dist: 62, tilt: 50 },
  mid: { x: 10, y: 0, dist: 62, tilt: 52 },
  midClose: { x: 9, y: 1, dist: 50, tilt: 48 },
  midWide: { x: 6, y: 0, dist: 84, tilt: 50 },
  wing: { x: -4, y: -8, dist: 74, tilt: 50 },
  box: { x: -26, y: -4, dist: 78, tilt: 50 },
  full: { x: 0, y: 2, dist: 128, tilt: 38 },
  goal: { x: -38, y: 0, dist: 62, tilt: 44 },
};

export const scenes = [
  {
    dur: 4.2,
    camera: CAM.start,
    subtitle: '当[[库尔图瓦]]接住足球的一瞬间',
    ball: { from: [47, -6], to: 'b1', at: 0.2, dur: 0.6 },
    focus: ['b1'],
    items: [
      { type: 'ripple', center: 'b1', r: 5, at: 0.7 },
      { type: 'label', anchor: 'b1', text: '库尔图瓦 · 接球', at: 0.9, dy: -46 },
    ],
  },
  {
    dur: 3.8,
    camera: CAM.lukaku,
    subtitle: '中场位置的[[卢卡库]]',
    focus: ['b9'],
    halo: ['j10'],
    players: { b9: [15, -8] },
    items: [
      { type: 'label', anchor: 'b9', text: '中场 · 卢卡库', at: 0.8, dy: -48 },
    ],
  },
  {
    dur: 4.6,
    camera: CAM.kdb,
    subtitle: '只有面前的好兄弟[[德布劳内]]无人盯防',
    focus: ['b7'],
    ball: { from: 'b1', to: 'b7', at: 1.4, dur: 0.9 },
    players: { b7: [[0, 35, 5], [1.4, 34, 4], [2.4, 33, 3]] },
    items: [
      { type: 'run', points: ['b1', [36, 4.5]], at: 0.6, dur: 0.8 },
      { type: 'ring', center: 'b7', r: 7, color: 'lime', at: 2.3, dur: 0.8 },
      { type: 'label', anchor: 'b7', text: '德布劳内 · 无人盯防', at: 2.5, dy: -50 },
    ],
  },
  {
    dur: 4.4,
    camera: CAM.mid,
    camDur: 2.2,
    subtitle: '德布劳内随即[[持球推进]]',
    ball: 'b7',
    focus: ['b7'],
    morph: 0.01,
    players: {
      b7: [[0, 33, 3], [3.6, 14, 1]],
      j10: [[0, 21, 2], [3.6, 17, 4]],
      j7: [[0, 33, -5], [3.6, 23, -4]],
      j8: [[0, 29, 9], [3.6, 22, 8]],
      j11: [[0, 6, 4], [3.6, 7, 2]],
      b15: [[0, 26, -25], [3.6, 14, -26]],
      b10: [[0, 9, 24], [3.6, 4, 25]],
      b9: [[0, 15, -8], [3.6, 6, -9]],
      b22: [[0, 18, 15], [3.6, 10, 14]],
    },
    items: [
      { type: 'pass', points: [[33, 3], [14, 1]], at: 0.3, dur: 3.3 },
    ],
  },
  {
    dur: 4.4,
    camera: CAM.mid,
    subtitle: '[[中路]]有空间时',
    ball: 'b7',
    focus: ['b7'],
    players: { b7: [[0, 14, 1], [4.4, 12, 1]] },
    items: [
      { type: 'zone', points: [[10, -8], [-6, -8], [-9, 9], [10, 9]], at: 0.3, dur: 0.8 },
      { type: 'label', anchor: [1, -8], text: '中路空间', at: 0.7, dy: -6, leader: false },
      { type: 'label', anchor: 'b7', text: '持球 · 德布劳内', at: 1.1, dy: 44 },
    ],
  },
  {
    dur: 5,
    camera: CAM.midClose,
    subtitle: '迫使尽可能多的防守者对自己形成[[包围圈]]',
    ball: 'b7',
    halo: ['j7', 'j8', 'j10', 'j11'],
    players: {
      b7: [[0, 12, 1], [4, 10, 1]],
      j7: [[0.4, 23, -4], [3.2, 15, -4]],
      j8: [[0.4, 22, 8], [3.2, 15, 7]],
      j10: [[0.4, 17, 4], [3.2, 13, 4.5]],
      j11: [[0.4, 7, 2], [3.2, 5.5, -1]],
    },
    items: [
      { type: 'run', color: 'red', points: [[23, -4], [16, -4]], at: 0.4, dur: 1.2 },
      { type: 'run', color: 'red', points: [[22, 8], [16, 7]], at: 0.6, dur: 1.2 },
      { type: 'run', color: 'red', points: [[17, 4], [14, 4.5]], at: 0.8, dur: 1 },
      { type: 'run', color: 'red', points: [[7, 2], [5.8, -0.6]], at: 1, dur: 1 },
      { type: 'ring', center: 'b7', r: 7, shrink: true, fill: 0.08, at: 2, dur: 1.2 },
      { type: 'label', anchor: 'b7', text: '包围圈', color: 'red', at: 2.8, dx: -110, dy: -70 },
    ],
  },
  {
    dur: 5.2,
    camera: CAM.midWide,
    subtitle: '这样就能为边路队友创造出足够的[[向前空间]]',
    ball: 'b7',
    focus: ['b15', 'b10'],
    players: {
      b15: [[0.3, 14, -26], [4.5, 0, -26]],
      b10: [[0.3, 4, 25], [4.5, -8, 25]],
    },
    items: [
      { type: 'zone', points: [[6, -30], [-12, -30], [-12, -21], [6, -21]], at: 0.3 },
      { type: 'zone', points: [[-2, 20], [-20, 20], [-20, 30], [-2, 30]], at: 0.5 },
      { type: 'run', points: ['b15', [-8, -26]], at: 1, dur: 1 },
      { type: 'run', points: ['b10', [-16, 25]], at: 1.2, dur: 1 },
      { type: 'label', anchor: [-3, -30], text: '向前空间', at: 1.8, dy: -4, leader: false },
      { type: 'label', anchor: [-11, 20], text: '向前空间', at: 2, dy: -4, leader: false },
      { type: 'ring', center: 'b7', r: 7, at: 0, dur: 0.01 },
    ],
  },
  {
    dur: 5.8,
    camera: CAM.midClose,
    subtitle: [
      { at: 0, text: '[[假设]]德布劳内再晚几秒出球' },
      { at: 2.6, text: '对方的防守包围圈就封锁了所有的[[出球线路]]' },
    ],
    ball: 'b7',
    halo: ['j7', 'j8', 'j10', 'j11'],
    players: {
      j7: [11, -4], j8: [11, 6], j10: [13, 2], j11: [7, -1.5],
    },
    items: [
      { type: 'lane', from: 'b7', to: 'b9', at: 0.8, block: 1.2 },
      { type: 'lane', from: 'b7', to: 'b22', at: 1.0, block: 1.2 },
      { type: 'lane', from: 'b7', to: 'b15', at: 1.2, block: 1.2, blockAt: 0.25 },
      { type: 'lane', from: 'b7', to: 'b10', at: 1.4, block: 1.2, blockAt: 0.22 },
      { type: 'label', anchor: 'b7', text: '假设 · 再晚几秒出球', color: 'blue', at: 0.4, dx: -150, dy: -80 },
      { type: 'label', anchor: 'b7', text: '出球线路被封死', color: 'red', at: 3, dx: -130, dy: 80 },
    ],
  },
  {
    dur: 4.4,
    camera: CAM.wing,
    subtitle: '当球[[传向边路]]的那一刻',
    flash: { at: 0.9, dur: 0.5 },
    focus: ['b15'],
    players: {
      j7: [14, -5], j8: [14, 7], j10: [15, 3], j11: [7, -1],
      b15: [[0, 0, -26], [2.6, -10, -25]],
    },
    ball: { from: 'b7', to: 'b15', at: 0.6, dur: 1.4 },
    items: [
      { type: 'pass', points: ['b7', [-10, -25]], bend: -0.12, at: 0.6, dur: 1.4 },
      { type: 'label', anchor: 'b15', text: '穆尼耶 · 接球', at: 2, dy: -48 },
    ],
  },
  {
    dur: 5,
    camera: CAM.box,
    camDur: 2,
    subtitle: '为队友的后续传中提供更多的[[接应点]]',
    ball: 'b15',
    focus: ['b9', 'b22', 'b10'],
    players: {
      b15: [[0, -10, -25], [4, -30, -22]],
      b9: [[0, 6, -9], [4, -38, -4]],
      b22: [[0, 10, 14], [4, -32, 9]],
      b10: [[0, -8, 25], [4, -30, 20]],
      b7: [[0, 10, 1], [4, -6, 3]],
      j2: [-44, -3], j3: [-45, 3], j5: [-40, -9], j6: [-38, 2],
      j7: [-12, -4], j8: [-22, 8], j10: [-6, 4], j9: [-30, -14], j4: [-36, 12],
    },
    items: [
      { type: 'run', points: [[6, -9], [-38, -4]], curve: true, at: 0.2, dur: 3.6 },
      { type: 'run', points: [[10, 14], [-10, 12], [-32, 9]], curve: true, at: 0.3, dur: 3.6 },
      { type: 'run', points: [[-8, 25], [-30, 20]], at: 0.4, dur: 3.6 },
      { type: 'run', points: [[-10, -25], [-30, -22]], at: 0.1, dur: 3.8 },
    ],
  },
  {
    dur: 3.2,
    camera: CAM.full,
    camDur: 1.8,
    subtitle: '回看这次[[反击]]',
    dim: 'all',
    items: [],
  },
  {
    dur: 5.2,
    camera: CAM.full,
    subtitle: '[[库尔图瓦]]快发 · [[德布劳内]]推进',
    dim: 'all',
    items: [
      { type: 'pass', points: [[48.5, 0], [33, 3]], at: 0.2, dur: 0.8, nodes: [[48.5, 0]] },
      { type: 'pass', points: [[33, 3], [22, 2], [10, 1]], curve: true, at: 1.0, dur: 1.4, nodes: [[10, 1]] },
      { type: 'label', anchor: [48.5, 0], text: '库尔图瓦 · 快发', at: 0.6, dy: 48 },
      { type: 'label', anchor: [10, 1], text: '德布劳内 · 推进', at: 2.2, dy: 48 },
    ],
  },
  {
    dur: 5.2,
    camera: CAM.full,
    keepPrev: true,
    subtitle: '[[穆尼耶]]的接应横传',
    dim: 'all',
    items: [
      { type: 'pass', points: [[48.5, 0], [33, 3]], at: 0, dur: 0.01, nodes: [[48.5, 0]] },
      { type: 'pass', points: [[33, 3], [22, 2], [10, 1]], curve: true, at: 0, dur: 0.01, nodes: [[10, 1]] },
      { type: 'label', anchor: [48.5, 0], text: '库尔图瓦 · 快发', at: 0, dur: 0.01, dy: 48 },
      { type: 'label', anchor: [10, 1], text: '德布劳内 · 推进', at: 0, dur: 0.01, dy: 48 },
      { type: 'pass', points: [[10, 1], [-10, -25]], at: 0.3, dur: 1, nodes: [[-10, -25]] },
      { type: 'run', points: [[-10, -25], [-30, -22]], at: 1.3, dur: 0.8 },
      { type: 'pass', points: [[-30, -22], [-44, -2]], at: 2.1, dur: 0.8 },
      { type: 'label', anchor: [-10, -25], text: '穆尼耶 · 接应横传', at: 1.4, dy: -46 },
    ],
  },
  {
    dur: 5.6,
    camera: CAM.full,
    keepPrev: true,
    subtitle: '[[五个人]]的行动环环相扣',
    dim: 'all',
    items: [
      { type: 'pass', points: [[48.5, 0], [33, 3]], at: 0, dur: 0.01, nodes: [[48.5, 0]] },
      { type: 'pass', points: [[33, 3], [22, 2], [10, 1]], curve: true, at: 0, dur: 0.01, nodes: [[10, 1]] },
      { type: 'pass', points: [[10, 1], [-10, -25]], at: 0, dur: 0.01, nodes: [[-10, -25]] },
      { type: 'run', points: [[-10, -25], [-30, -22]], at: 0, dur: 0.01 },
      { type: 'pass', points: [[-30, -22], [-44, -2]], at: 0, dur: 0.01 },
      { type: 'label', anchor: [48.5, 0], text: '库尔图瓦 · 快发', at: 0, dur: 0.01, dy: 48 },
      { type: 'label', anchor: [10, 1], text: '德布劳内 · 推进', at: 0, dur: 0.01, dy: 48 },
      { type: 'label', anchor: [-10, -25], text: '穆尼耶 · 接应横传', at: 0, dur: 0.01, dy: -46 },
      { type: 'run', points: [[16, -9], [-10, -6], [-38, -4]], curve: true, at: 0.3, dur: 1.4 },
      { type: 'label', anchor: [-38, -4], text: '卢卡库 · 漏球', at: 1.5, dx: -40, dy: -60 },
      { type: 'run', points: [[18, 15], [-10, 13], [-32, 9], [-44, 4]], curve: true, at: 1.2, dur: 1.8 },
      { type: 'label', anchor: [-44, 4], text: '沙德利 · 长途奔袭', at: 2.8, dy: 54 },
    ],
  },
  {
    dur: 6,
    camera: CAM.goal,
    camDur: 1.6,
    subtitle: '最终变成了[[教科书级别]]的反击进球',
    flash: { at: 2.2, dur: 0.8 },
    focus: ['b22'],
    halo: ['j1'],
    players: {
      b15: [-30, -22], b9: [-40, -4], b22: [[0, -32, 9], [2, -45, 3]],
      j1: [[0, -50, 0], [2.2, -49, 1.5]], j2: [-45, -3], j3: [-44, 4], j6: [-41, 1],
    },
    ball: { from: [-30, -22], to: [-51.5, 1.6], at: 0.8, dur: 1.5 },
    items: [
      { type: 'pass', points: [[-30, -22], [-44.5, 2.5]], at: 0.8, dur: 1, arrow: false },
      { type: 'run', points: [[-44.5, 2.5], [-52, 1.6]], at: 1.8, dur: 0.4 },
      { type: 'ripple', center: [-52, 1.6], r: 6, at: 2.2 },
      { type: 'label', anchor: [-52, 1.6], text: 'GOAL · 3 : 2', solid: true, size: 30, at: 2.4, dy: -70 },
    ],
  },
];

export const script = {
  brand: { name: 'Tactic Lab', tag: '战术板深度解析' },
  roster,
  scenes,
};
