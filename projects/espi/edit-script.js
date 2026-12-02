/*
 * 埃斯皮绝杀（皇马）—— 用户要求：原视频一刀不剪，只叠加动效。1:1（1080×1080），原声保留（不延迟、不替换）。
 * 原片自带标注（白 / 绿圈 4.5–6.4、红箭头 8–10.5 / 26–28、橙虚线圈 23–24.6、白线 30–31.5）全部保留，我们的动效避开这些时段 / 位置。
 * 结构（原视频秒 = 成片秒）：0–3.93 开场（不加）；3.93–16.5 贝林厄姆推进（T1 画面跟踪）；16.5–46 维尼修斯被包夹 → 观察 → 传中 → 埃斯皮破门（T2）；46–50 庆祝（不加）。
 * 身份按文案和球衣：5 号贝林厄姆、7 号维尼修斯；埃斯皮按原片 30s 的标注位置推断，请核对。
 */
export function buildScript(D) {
  const F = D.feet;
  const K = (a) => ({ keys: a });
  const px = (t, x, y) => ({ keys: [[t, x, y]] });
  const at = (arr, t) => arr.reduce((b, p) => (Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b));
  const PT = (arr, t) => ({ keys: [[t, ...at(arr, t).slice(1)]] });
  const rng = (arr, a, b) => arr.filter((p) => p[0] >= a && p[0] <= b);
  const HEAD = (arr, h) => K(arr.map(([t, x, y]) => [t, x, y - h]));
  const ring = (c, color, a, r = 34, x = {}) => ({ type: 'footring', center: c, r, color, at: a, dur: 0.35, ...x });
  const name = (arr, text, a, h, color, x = {}) => ({ type: 'namecard', anchor: HEAD(arr, h), dy: 2, text, at: a, until: a + 1.0, color, ...x });
  const spot = (c, a, r = 60, x = {}) => ({ type: 'spotlight', center: c, r, at: a, until: a + 1.0, ...x });
  const burst = (c, a, x = {}) => ({ type: 'burst', center: c, at: a, dur: 0.8, until: a + 0.8, ...x });
  const wedge = (p0, p1, a, x = {}) => ({ type: 'wedge', points: [p0, p1], at: a, dur: 0.5, w: 20, ...x });
  const link = (A, B, a, x = {}) => ({ type: 'link', a: A, b: B, at: a, dur: 0.4, ...x });
  const pulse = (c, a, x = {}) => ({ type: 'pulse', center: c, at: a, dur: 1.2, until: a + 1.2, r: 70, ...x });
  const zone = (pts, color, a, x = {}) => ({ type: 'zone', points: pts, color, fill: 0.16, at: a, dur: 0.45, ...x });
  const tag = (t, x, y, text, a, color = 'lime', o = {}) => ({ type: 'label', anchor: px(t, x, y), text, color, at: a, dx: 0, dy: 0, fixed: true, ...o });
  const BEL = K(F.bel), DP = K(F.dp), D2 = K(F.d2), VIN = K(F.vin), DL = K(F.dl), DR = K(F.dr), ESP = K(F.espi);
  const V = [[0, 540, 540, 1.0]];
  const T1s = 3.95, CUT = 11.08, T2s = 16.5, END = 1499 / 30;

  return {
    brand: { name: 'NEO', tag: '战术板深度解析' },
    fps: 30, frameCount: 1499, srcW: 1080, srcH: 1080,
    fadeOut: 0, showSubtitles: false, ringFlat: 0.33, chromeH: 0,
    slow: [],
    tracks: D.tracks,
    subtitles: [],
    segments: [
      // 0–3.93 开场（原片自带标注，不加）
      { type: 'play', dur: T1s, from: 0, to: T1s, view: V },
      // 3.95–16.5 贝林厄姆中场推进：两名防守者紧跟、一人贴身逼抢 → 冷静分边给维尼修斯
      {
        type: 'play', dur: CUT - T1s, from: T1s, to: CUT, track: 'T1', view: V,
        items: [
          name(F.bel, '贝林厄姆', 6.65 - T1s, 108, 'lime'),
          ring(K(rng(F.bel, 6, 11.05)), 'lime', 6.75 - T1s, 34),
          ring(D2, 'red', 7.2 - T1s, 34, { until: 10.6 - T1s }),
          ring(DP, 'red', 7.6 - T1s, 34),
          link(DP, BEL, 8.2 - T1s),
          tag(9.5, 760, 930, '贴身紧逼 · 不给喘息', 8.4 - T1s, 'red', { until: 11.0 - T1s }),
        ],
      },
      // 11.1–16.5（原片在 11.1 换了机位，单独跟踪）
      {
        type: 'play', dur: T2s - CUT, from: CUT, to: T2s, track: 'T1b', view: V, shots: [{ kick: 15.7 }],
        items: [
          ring(K(rng(F.bel, 12.4, 16)), 'lime', 0, 34, { dur: 0.01, until: 15.9 - CUT }),
          wedge(PT(F.bel, 12.5), PT(F.bel, 14.0), 11.4 - CUT, { until: 14.3 - CUT }),
          tag(12.5, 700, 850, '冷静 · 稳稳控球', 11.6 - CUT, 'lime', { until: 14.2 - CUT }),
          { type: 'pass', thin: true, points: [px(15.5, 430, 712), px(15.5, 605, 800)], color: 'lime', at: 15.55 - CUT, dur: 0.45, until: 16.45 - CUT },
        ],
      },
      // 16.5–50 维尼修斯：被两人包夹 → 抬头观察 → 10 号前插（会被预判）→ 发现无人盯防的埃斯皮 → 精准传中 → 破门
      {
        type: 'play', dur: END - T2s, from: T2s, to: END, track: 'T2', view: V, shots: [{ kick: 40.55 }, { kick: 43.0, net: 44.6 }],
        items: [
          name(F.vin, '维尼修斯', 17.2 - T2s, 112, 'lime'),
          ring(VIN, 'lime', 17.3 - T2s, 36, { until: 22.8 - T2s }),
          ring(DL, 'red', 19.4 - T2s, 34, { until: 22.8 - T2s }), ring(DR, 'red', 19.6 - T2s, 34, { until: 22.8 - T2s }),
          link(DL, VIN, 20.0 - T2s, { until: 22.8 - T2s }), link(DR, VIN, 20.1 - T2s, { until: 22.8 - T2s }),
          tag(21.5, 470, 960, '两人包夹', 20.3 - T2s, 'red', { until: 22.8 - T2s }),
          ring(VIN, 'lime', 24.8 - T2s, 36, { until: 40.9 - T2s }),
          ring(DL, 'red', 28.4 - T2s, 34, { until: 34.0 - T2s }), ring(DR, 'red', 28.5 - T2s, 34, { until: 34.0 - T2s }),
          { type: 'fan', apex: PT(F.vin, 28.6), a: px(28.6, 420, 330), b: px(28.6, 800, 470), color: 'lime', at: 28.6 - T2s, dur: 0.45, until: 29.95 - T2s },
          tag(28.6, 760, 960, '抬头 · 找无人盯防的点', 28.8 - T2s, 'lime', { until: 30.0 - T2s }),
          { type: 'run', thin: true, points: [px(31.6, 787, 482), px(31.6, 690, 420)], color: 'lime', at: 31.7 - T2s, dur: 0.45, until: 34.4 - T2s },
          tag(31.6, 840, 560, '10号 · 前插', 31.8 - T2s, 'lime', { until: 33.0 - T2s }),
          { type: 'fan', apex: px(33.0, 650, 340), a: px(33.0, 690, 440), b: px(33.0, 760, 400), color: 'red', at: 32.9 - T2s, dur: 0.4, until: 34.4 - T2s },
          tag(33.0, 840, 560, '传给他 · 会被预判', 33.1 - T2s, 'red', { until: 34.4 - T2s }),
          spot(ESP, 34.7 - T2s), name(F.espi, '埃斯皮', 34.7 - T2s, 92, 'lime'),
          ring(ESP, 'lime', 35.5 - T2s, 34, { until: 43.4 - T2s }), pulse(ESP, 35.5 - T2s, { r: 70 }),
          zone([px(36.5, 500, 340), px(36.5, 650, 340), px(36.5, 660, 440), px(36.5, 490, 440)], 'lime', 35.8 - T2s, { until: 39.8 - T2s }),
          tag(36.5, 575, 270, '禁区内 · 无人盯防', 36.0 - T2s, 'lime', { until: 39.8 - T2s }),
          burst(PT(F.vin, 40.55), 40.55 - T2s, { color: 'lime' }),
          { type: 'pass', points: [PT(F.vin, 40.55), px(43.0, 400, 290)], bend: 0.25, color: 'lime', at: 40.6 - T2s, dur: 0.9, until: 43.6 - T2s },
          tag(41.8, 700, 280, '落点精准', 41.3 - T2s, 'lime', { until: 43.4 - T2s }),
          burst(px(43.0, 400, 290), 43.0 - T2s, { color: 'lime' }),
          pulse(px(44.6, 200, 330), 44.6 - T2s, { r: 90 }),
        ],
      },
    ],
  };
}
