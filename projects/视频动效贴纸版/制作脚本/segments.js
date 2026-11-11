// Shot list for "大罗踩单车" — times are local output seconds of each segment.
// Coordinates are source pixels (960x544). Pitch coords: x from goal line, y from far touchline (metres).
const P = (o) => o;
module.exports = [
  { name: 's00a_cu', cropX: 175, dur: 4.3, in: 32.3, out: 36.2, slows: [{ a: 32.3, b: 36.2, rate: 3.9 / 4.3 }], freezes: [],
    quad: [[300, 420], [780, 420], [860, 540], [220, 540]], gw: 4, gd: 4, items: [] },

  { name: 's00b_live', cropX: 130, dur: 2.2, in: 0.4, out: 2.6, slows: [], freezes: [],
    quad: [[300, 420], [780, 420], [860, 540], [220, 540]], gw: 4, gd: 4, items: [] },

  { name: 's00c_rew', rewind: true, cropX: 130, dur: 1.6, items: [] },

  { name: 's02_pass', cropX: 130, dur: 7.3, in: 0.75, out: 3.7,
    slows: [{ a: 0.75, b: 2.3, rate: 1.55 / 2.6 }, { a: 2.3, b: 3.3, rate: 0.6 }, { a: 3.3, b: 3.7, rate: 0.4 / 1.5333 }], freezes: [{ t: 0.75, dur: 1.5 }],
    quad: [[364, 145], [737, 173], [703, 318], [235, 283]], gw: 20, gd: 20,
    items: [
      { type: 'spot', label: '罗纳尔迪尼奥', lift: 1.05, color: 'primary', size: 1, dim: true, start: 0.05, end: 3.0, kf: [{ t: 0.05, pts: [[678, 296]] }] },
      { type: 'zone', color: 'danger', opacity: .2, start: 0.1, end: 2.0, kf: [{ t: 0.1, pts: [[338, 122], [570, 146], [482, 292], [252, 362], [205, 332], [276, 190]] }] },
      { type: 'line', color: 'danger', start: 0.25, end: 2.0, kf: [{ t: 0.25, pts: [[347, 145], [300, 207], [232, 333]] }] },
      { type: 'spot', label: '罗纳尔多', lift: 1.05, color: 'run', size: .9, dim: true, start: 1.0, end: 7.3, kf: [{ t: 1.0, pts: [[268, 231]] }], track: true },
      { type: 'arrow', color: 'neutral', dashed: true, bend: .12, width: 1.15, grow: 1.0, start: 1.3, end: 4.6,
        kf: [{ t: 1.5, pts: [[655, 292], [212, 286]] }, { src: 1.8, pts: [[761, 277], [318, 271]] }] },
      { type: 'callout', text: '绞肉机防线', start: 0.2, end: 1.5, kf: [{ t: 0.2, pts: [[340, 230], [250, 120]] }] },
      { type: 'callout', text: '一脚直塞', start: 0.75, end: 1.6, kf: [{ t: 0.75, pts: [[676, 290], [760, 210]] }] },
      { type: 'spot', label: '', color: 'danger', size: .7, dim: false, start: 5.75, end: 7.3, kf: [{ t: 5.75, pts: [[413, 305]] }] },
      { type: 'spot', label: '', color: 'danger', size: .7, dim: false, start: 5.85, end: 7.3, kf: [{ t: 5.85, pts: [[400, 366]] }] },
      { type: 'spot', label: '', color: 'danger', size: .7, dim: false, start: 5.95, end: 7.3, kf: [{ t: 5.95, pts: [[683, 283]] }] },
      { type: 'callout', text: '三人包夹', fixed: true, follow: 3, start: 6.0, end: 7.3, kf: [{ t: 6.0, pts: [[436, 318], [335, 252]] }] },
    ] },

  { name: 's04_stepover', cropX: 175, dur: 10, in: 32.3, out: 36.2,
    slows: [{ a: 32.3, b: 35.3, rate: 0.6 }, { a: 35.3, b: 35.9, rate: 0.4 }, { a: 35.9, b: 36.2, rate: 0.2 }], freezes: [{ t: 36.2, dur: 2.0 }],
    quad: [[300, 420], [780, 420], [860, 540], [220, 540]], gw: 4, gd: 4, scale: 1.15,
    items: [
      { type: 'callout', text: '为什么怪？', fixed: true, start: 4.4, end: 5.4, kf: [{ src: 35.0, pts: [[610, 330], [330, 432]] }] },
      { type: 'cone', color: 'danger', spread: 30, start: 7.6, end: 10.0, kf: [{ t: 7.6, pts: [[200, 505], [560, 470]] }] },
      { type: 'cone', color: 'danger', spread: 30, start: 7.8, end: 10.0, kf: [{ t: 7.8, pts: [[905, 505], [570, 472]] }] },
      { type: 'spot', label: '', color: 'primary', size: .3, dim: true, start: 8.0, end: 10.0, kf: [{ t: 8.0, pts: [[552, 476]] }] },
      { type: 'callout', text: '视线诱导', fixed: true, start: 7.9, end: 10.0, kf: [{ t: 7.9, pts: [[552, 470], [470, 426]] }] },
    ] },

  { name: 's05_decoy_pass', cropX: 60, dur: 11.1, in: 4.2, out: 6.45,
    slows: [{ a: 4.2, b: 5.4, rate: 0.4 }, { a: 5.4, b: 6.45, rate: 1.05 / 4.1 }], freezes: [{ t: 5.4, dur: 4.0 }],
    corr: [[[16.5, 13.84], [845, 129]], [[16.5, 54.16], [355, 452]], [[5.5, 24.84], [482, 162]], [[5.5, 43.16], [237, 290]]], rect: [0, 5, 40, 65],
    items: [
      { type: 'spot', label: '罗纳尔多', lift: 1.05, color: 'primary', size: 1, dim: true, start: 0.2, end: 7.6, kf: [{ t: 0.2, pts: [[442, 359]] }], track: true },
      { type: 'spot', label: '', color: 'danger', size: .7, dim: false, start: 2.2, end: 7.0, kf: [{ t: 2.2, pts: [[401, 339]] }] },
      { type: 'spot', label: '', color: 'danger', size: .7, dim: false, start: 2.3, end: 7.0, kf: [{ t: 2.3, pts: [[464, 343]] }] },
      { type: 'spot', label: '', color: 'danger', size: .7, dim: false, start: 2.4, end: 7.0, kf: [{ t: 2.4, pts: [[605, 322]] }] },
      { type: 'arrow', dashed: true, color: 'danger', bend: 0, width: .75, grow: 0.80, start: 3.0, end: 7.0, kf: [{ t: 3.0, pts: [[414, 344], [384, 392]] }] },
      { type: 'arrow', dashed: true, color: 'danger', bend: 0, width: .75, grow: 0.80, start: 3.1, end: 7.0, kf: [{ t: 3.1, pts: [[462, 341], [432, 389]] }] },
      { type: 'arrow', dashed: true, color: 'danger', bend: 0, width: .75, grow: 0.80, start: 3.2, end: 7.0, kf: [{ t: 3.2, pts: [[577, 334], [547, 382]] }] },
      { type: 'cone', color: 'danger', spread: 16, start: 4.3, end: 7.0, kf: [{ t: 4.3, pts: [[487, 360], [246, 205]] }] },
      { type: 'arrow', dashed: true, color: 'neutral', bend: -.08, width: 1.1, grow: 1.76, start: 6.95, end: 11.05, kf: [{ t: 7.0, pts: [[495, 356], [662, 250]] }, { src: 6.45, pts: [[440, 373], [607, 267]] }] },
      { type: 'spot', label: '阿德里亚诺', lift: 1.05, color: 'primary', size: 1, dim: false, start: 8.5, end: 11.1, kf: [{ t: 8.5, pts: [[668, 229]] }], track: true },
      { type: 'callout', text: '重心被骗', start: 3.0, end: 4.25, kf: [{ t: 3.0, pts: [[425, 330], [300, 230]] }] },
      { type: 'callout', text: '没有射门空间', start: 4.5, end: 7.0, kf: [{ t: 4.5, pts: [[370, 275], [330, 150]] }] },
    ] },

  { name: 's06_wide', cropX: 40, dur: 17.6, in: 6.45, out: 8.9,
    slows: [{ a: 6.45, b: 7.45, rate: .15 }, { a: 7.45, b: 7.75, rate: .25 }, { a: 7.75, b: 8.9, rate: 1.15 / 6.4 }],
    freezes: [{ t: 7.45, dur: 3.3333 }],
    corr: [[[16.5, 13.84], [738, 172]], [[16.5, 54.16], [308, 463]], [[5.5, 24.84], [420, 204]], [[5.5, 43.16], [210, 300]]], rect: [0, 5, 40, 65],
    items: [
      { type: 'spot', label: '阿德里亚诺', lift: 1.05, color: 'primary', size: 1, dim: true, start: 0.1, end: 10.9, kf: [{ t: 0.1, pts: [[648, 229]] }], track: true },
      { type: 'spot', label: '施瓦泽', lift: 1.05, color: 'danger', size: .8, dim: false, start: 6.9, end: 17.3, kf: [{ t: 6.9, pts: [[280, 251]] }], track: true },
      { type: 'spot', label: '', color: 'danger', size: .7, dim: false, start: 1.2, end: 6.67, kf: [{ t: 1.2, pts: [[553, 244]] }], track: true },
      { type: 'callout', text: '封死左脚', follow: 2, start: 1.6, end: 4.0, kf: [{ t: 1.6, pts: [[555, 228], [470, 150]] }] },
      { type: 'arrow', dashed: true, color: 'neutral', bend: -.15, width: .7, grow: 2.4, start: 3.9, end: 10.0, kf: [{ t: 3.9, pts: [[618, 256], [597, 274]] }] },
      { type: 'callout', text: '左脚一领', fixed: true, follow: 0, start: 4.0, end: 6.6, kf: [{ t: 4.0, pts: [[619, 252], [672, 322]] }] },
      { type: 'cone', color: 'primary', spread: 9, start: 6.8, end: 10.0, kf: [{ t: 6.8, pts: [[598, 270], [184, 238]] }] },
      { type: 'callout', text: '射门空间', start: 7.0, end: 10.0, kf: [{ t: 7.0, pts: [[420, 262], [440, 160]] }] },
      { type: 'arrow', dashed: true, color: 'neutral', bend: .03, width: 1.25, grow: .9, start: 9.95, end: 12.6,
        kf: [{ src: 7.45, pts: [[598, 270], [126, 259]] }, { src: 7.82, pts: [[623, 270], [151, 259]] }] },
    ] },

  { name: 's09_board', board: true, dur: 4.58, items: [] },

  { name: 's10_full', cropX: 60, dur: 10.1, in: 0.4, out: 10.5, slows: [], freezes: [], quad: [[300, 420], [780, 420], [860, 540], [220, 540]], gw: 4, gd: 4, items: [] },
];
