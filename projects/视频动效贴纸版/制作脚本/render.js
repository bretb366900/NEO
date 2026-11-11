// usage: node render.js preview|export [segName...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DIR = __dirname, SP = path.join(DIR, '..');
const segs = require('./segments.js');
const mode = process.argv[2] || 'preview';
const only = process.argv.slice(3);
const FONT = {
  'NotoSansSC.ttf': path.join(SP, 'fonts/package/900Black/NotoSansSC_900Black.ttf'),
  'Barlow.ttf': path.join(SP, 'fonts/bc/package/700Bold/BarlowCondensed_700Bold.ttf'),
};
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: 'text/css', body:
    `@font-face{font-family:"Barlow Condensed";font-weight:700;src:url(https://fonts.gstatic.com/x/Barlow.ttf)}
     @font-face{font-family:"Noto Sans SC";font-weight:700;src:url(https://fonts.gstatic.com/x/NotoSansSC.ttf)}` }));
  await pg.route(/fonts\.gstatic\.com\/x\/(.*)/, r => { const n = r.request().url().split('/').pop(); r.fulfill({ path: FONT[n], contentType: 'font/ttf' }); });
  await pg.route(/jsdelivr/, r => r.fulfill({ path: path.join(SP, 'lib/package/build/mp4-muxer.js'), contentType: 'text/javascript' }));
  await pg.goto('file:///home/user/tactic-tool/tactic-studio.html');
  await pg.evaluate(() => Promise.all([document.fonts.load('700 20px "Noto Sans SC"', '大罗'), document.fonts.load('700 20px "Barlow Condensed"')]));
  await pg.setInputFiles('#fVideo', path.join(DIR, 'src.webm'));
  await pg.waitForFunction(() => S.src.kind === 'video' && video.readyState >= 2);
  const TR = JSON.parse(fs.readFileSync(path.join(DIR, 'tracks.json'), 'utf8'));
  for (const cfg of segs) {
    const short = cfg.name.split('_')[0]; const trk = {}; cfg.items.forEach((o, i) => { if (o.type === 'spot' && TR[short + ':' + i] && TR[short + ':' + i].length) trk[i] = TR[short + ':' + i]; });
    if (only.length && !only.includes(cfg.name)) continue;
    if (cfg.board || cfg.rewind) continue;
    const info = await pg.evaluate(({ cfg, trk }) => {
      const P = blankProject(960, 544, video.duration); P.videoName = 'src.webm';
      P.edit = { in: cfg.in, out: cfg.out, slows: cfg.slows.map(x => ({ id: uid(), ...x })), freezes: cfg.freezes.map(x => ({ id: uid(), ...x })) };
      if (cfg.corr) { const H = homog(cfg.corr.map(c => c[0]), cfg.corr.map(c => c[1])); const [x0, y0, x1, y1] = cfg.rect;
        P.ground = { preset: 'custom', w: x1 - x0, d: y1 - y0, quad: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(g => happly(H, g)) }; }
      else P.ground = { preset: 'custom', w: cfg.gw, d: cfg.gd, quad: cfg.quad };
      P.style = { preset: 'yellow', colors: { ...PALETTES.yellow.c }, scale: cfg.scale || 1 };
      P.items = cfg.items.map(o => ({ id: uid(), color: 'primary', ...JSON.parse(JSON.stringify(o)) }));
      loadProject(P, { silent: true });
      const outOf = s => { for (const p of S.pieces) if (p.rate > 0 && s >= p.s0 - 1e-9 && s <= p.s1 + 1e-9) return p.o0 + (s - p.s0) / p.rate; return total(); };
      P.items.forEach(it => { it.kf.forEach(k => { if (k.src != null) { k.t = outOf(k.src); delete k.src; } }); it.kf.sort((a, b) => a.t - b.t); });
      // replace positions with per-frame feet tracks (src-timed); hold still through freezes
      Object.entries(trk).forEach(([i, tr]) => { const it = P.items[+i];
        const pp = p => p.length >= 5 ? [[p[1], p[2]], [p[3], p[4]]] : [[p[1], p[2]]];
        if (tr.length <= 2 && Math.abs(tr[0][0] - tr[tr.length - 1][0]) < .05) { it.kf = [{ t: it.start, pts: pp(tr[0]) }]; return; }
        it.kf = tr.map(p => ({ t: outOf(p[0]), pts: pp(p) }));
        S.pieces.filter(p => p.rate === 0).forEach(p => { if (it.kf[0].t <= p.o0 + 1e-6 && it.kf[it.kf.length - 1].t > p.o0) { const pos = ptsAt(it, p.o0); it.kf.push({ t: p.o0 + p.dur, pts: pos.map(q => q.slice()) }); } });
        it.kf.sort((a, b) => a.t - b.t); it.track = false; });
      // callouts that follow a tracked player: anchor rides on the player, capsule stays put
      P.items.forEach(it => { if (it.type !== 'callout' || it.follow == null) return; const sp = P.items[it.follow]; if (!sp || sp.kf.length < 2) return;
        const a0 = it.kf[0].pts[0], l0 = it.kf[0].pts[1]; const f0 = ptsAt(sp, it.start)[0]; const ax = a0[0] - f0[0], ay = a0[1] - f0[1];
        const ks = sp.kf.filter(k => k.t >= it.start - .3 && k.t <= it.end + .3); if (!ks.length) return;
        it.kf = ks.map(k => ({ t: k.t, pts: [[k.pts[0][0] + ax, k.pts[0][1] + ay], l0.slice()] })); });
      return { total: total() };
    }, { cfg, trk });
    console.log(cfg.name, 'total', info.total.toFixed(3), 'expected', cfg.dur);
    const tracked = cfg.items.map((o, i) => (o.track && !trk[i]) ? i : -1).filter(i => i >= 0);
    // auto-place callout capsules on clear grass so they never cover a player, a name flag or a ring
    const moved = await pg.evaluate(async (cropX) => {
      const W = S.P.videoW, H = S.P.videoH, cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H; const cx = cv2.getContext('2d', { willReadFrequently: true });
      const log = [];
      for (const it of S.P.items.filter(i => i.type === 'callout' && !i.fixed)) {
        const fs = fontPx() * 1.5 * (it.fs || 1); cx.font = `900 ${fs}px "Noto Sans SC"`; const w = cx.measureText(it.text).width + fs * 1.3 + 10, h = fs * 1.62 + 8;
        const times = [it.start + .35, (it.start + it.end) / 2, it.end - .1];
        const masks = [];
        for (const t of times) { await seekVideo(srcAt(t)); drawSource(cx, t); const d = cx.getImageData(0, 0, W, H).data;
          // grass reference = median of a coarse sample over the pitch area
          const R = [], G = [], B = []; for (let y = Math.round(H * .3); y < H; y += 9) for (let x = 0; x < W; x += 9) { const o = (y * W + x) * 4; R.push(d[o]); G.push(d[o + 1]); B.push(d[o + 2]) }
          const md = a => { a.sort((u, v) => u - v); return a[a.length >> 1] }; const gr = md(R), gg = md(G), gb = md(B);
          const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; const dist = Math.abs(r - gr) + Math.abs(g - gg) + Math.abs(b - gb); const line = Math.min(r, g, b) > 140 && Math.max(r, g, b) - Math.min(r, g, b) < 50; m[i] = dist > 70 && !line ? 1 : 0 }
          // protected boxes: every spot's ring + body + name flag
          const boxes = S.P.items.filter(o => o.type === 'spot' && t >= o.start && t <= o.end).map(o => { const ps = ptsAt(o, t), f = ps[0], hd = ps[1] || [f[0], f[1] - 30]; const L = localAff(f); const k = L ? L.k : 10; return [Math.min(f[0], hd[0]) - k * 2.2, hd[1] - fontPx() * 2.4, Math.max(f[0], hd[0]) + k * 2.2, f[1] + k * 1.2] });
          masks.push({ m, boxes }) }
        const A = ptsAt(it, it.start)[0], B0 = ptsAt(it, it.start)[1];
        const cost = (c) => { const x0 = c[0] - w / 2, y0 = c[1] - h / 2, x1 = c[0] + w / 2, y1 = c[1] + h / 2;
          if (x0 < cropX + 8 || x1 > cropX + 717 || y0 < 8 || y1 > H - 8) return 1e9; let n = 0;
          for (const { m, boxes } of masks) { for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1); y += 2) for (let x = Math.max(0, x0 | 0); x < Math.min(W, x1); x += 2) n += m[y * W + x];
            for (const b of boxes) { const ix = Math.max(0, Math.min(x1, b[2]) - Math.max(x0, b[0])), iy = Math.max(0, Math.min(y1, b[3]) - Math.max(y0, b[1])); n += ix * iy * .6 } }
          const dl = Math.hypot(c[0] - A[0], c[1] - A[1]); return n + Math.abs(dl - 110) * .4 + Math.hypot(c[0] - B0[0], c[1] - B0[1]) * .05 };
        let best = B0, bc = cost(B0);
        for (let r = 70; r <= 200; r += 15) for (let a = 0; a < 360; a += 15) { const c = [A[0] + Math.cos(a * Math.PI / 180) * r, A[1] - Math.sin(a * Math.PI / 180) * r * .8]; const v = cost(c) + (Math.sin(a * Math.PI / 180) < 0 ? 25 : 0); if (v < bc) { bc = v; best = c } }
        const d = [best[0] - B0[0], best[1] - B0[1]]; it.kf.forEach(k => { k.pts[1] = [k.pts[1][0] + d[0], k.pts[1][1] + d[1]] });
        log.push(it.text + ' -> ' + best.map(Math.round).join(',') + ' cost ' + Math.round(bc)) }
      return log }, cfg.cropX || 0);
    if (moved.length) console.log('  callouts', moved.join(' | '));
    for (const i of tracked) {
      await pg.evaluate(async (i) => { const it = S.P.items[i]; S.outT = it.start; await autoTrack(it); }, i);
      if (process.env.DBG) console.log("  track", i, JSON.stringify(await pg.evaluate(i => S.P.items[i].kf.slice(0, 6).map(k => [+k.t.toFixed(2), k.pts[0].map(Math.round)]), i)));
    }
    if (mode === 'preview') {
      const n = 6; fs.mkdirSync(path.join(DIR, 'pv'), { recursive: true });
      for (let k = 0; k < n; k++) {
        const PV = process.env.PV ? JSON.parse(process.env.PV) : null; const t = PV && PV[cfg.name] ? PV[cfg.name][k % PV[cfg.name].length] : (k + 0.5) / n * info.total;
        await pg.evaluate(async (t) => { S.sel = null; S.outT = t; await seekVideo(srcAt(t)); }, t);
        await pg.waitForTimeout(80);
        const d = await pg.evaluate((t) => { const c = document.createElement('canvas'); c.width = 960; c.height = 544; const x = c.getContext('2d'); drawSource(x, t); drawAnnotations(x, t); return c.toDataURL('image/jpeg', .85); }, t);
        fs.writeFileSync(path.join(DIR, 'pv', `${cfg.name}_${k}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
      }
    } else {
      fs.mkdirSync(path.join(DIR, 'seg'), { recursive: true });
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 600000 }), pg.evaluate(() => { S.exportScale = 2; return exportMP4(); })]);
      await dl.saveAs(path.join(DIR, 'seg', cfg.name + '.mp4'));
      fs.writeFileSync(path.join(DIR, 'seg', cfg.name + '.json'), JSON.stringify(await pg.evaluate(() => S.P)));
      console.log('  exported');
    }
  }
  await b.close();
})();
