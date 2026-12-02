/*
 * NEO 剪辑渲染器：多段比赛原片 + 慢放 + 定格推演，4:3 / 16:9 等任意画幅。
 * - 原片帧按需加载（loader），不一次性载入；
 * - 每段原片可以带自己的镜头跟踪（tracks[name]），光圈 / 轨迹 / 传球线贴住草地；
 * - 定格段沿用 FootageBoard 的定格逻辑（推拉、闪白、聚光、图元）。
 */
import { FootageBoard, frames, lerp, prog } from './footage.js';
import { ease, THEME } from './engine.js';

const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

export class EditBoard extends FootageBoard {
  constructor(canvas, script, loader) {
    super(canvas, script, {});
    this.loader = loader;
    this.srcW = script.srcW || 1920;
    this.srcH = script.srcH || 1080;
  }

  render(t) {
    const sg = this.fs.segments[this.segAt(t)];
    if (sg.type === 'board' || sg.type === 'lesson') {
      const { ctx } = this; this.time = t;
      ctx.save();
      if (sg.type === 'board') { this.drawBoardSeg(sg, t - sg.start); this.drawChrome(sg, t - sg.start); }
      else this.drawLessonSeg(sg, t - sg.start);
      ctx.restore();
      if (this.fs.showSubtitles) { const opEnd = this.fs.opener ? (this.fs.opener.out ?? 0) + 0.3 : 0; if (t >= opEnd) this.drawSubtitle({ subtitle: this.fs.subtitles.filter((s) => s.at >= opEnd) }, t); }
      this.drawWipes(t); this.drawOpener(t);
      const fo = this.fs.fadeOut;
      if (fo && t > this.duration - fo) { ctx.fillStyle = `rgba(0,0,0,${(t - (this.duration - fo)) / fo})`; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); }
      return;
    }
    super.render(t);
    // 开头进球：射门前短暂黑屏，不给观众看到进球过程
    const seg = this.fs.segments[this.segAt(t)];
    if (seg.blackOut) {
      const lt = t - seg.start, b0 = seg.dur - seg.blackOut;
      if (lt > b0) {
        const k = Math.min(1, (lt - b0) / 0.06);
        this.ctx.fillStyle = `rgba(0,0,0,${k})`;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
    this.drawWipes(t);
    this.drawOpener(t);
  }

  /**
   * 品牌转场（全片只用一次）：一条细的荧光绿斜线从左向右慢慢扫过，
   * 斜线左侧已是新镜头、右侧还是上一镜头的最后一帧（揭开式）。段落写 wipe: true，wipeDur 默认 0.8s。
   */
  drawWipes(t) {
    const S = this.fs.segments;
    const { ctx, U } = this; const { width: W, height: H } = this.canvas;
    for (let i = 1; i < S.length; i++) {
      const sg = S[i];
      if (!sg.wipe || ['board', 'lesson'].includes(S[i - 1].type)) continue;   // 战术板 / 总结卡之后不做揭开式转场
      const d = sg.wipeDur ?? 0.55, B = sg.start;
      if (t < B || t > B + d) continue;
      const p = ease.inOut((t - B) / d);
      const slant = H * 0.36;
      const x = -slant + p * (W + 2 * slant);        // 斜线中点的 x
      // 上一镜头最后一帧，画到离屏画布
      if (!this._wipeCanvas || this._wipeKey !== i) {
        const oc = this._wipeCanvas || document.createElement('canvas');
        oc.width = W; oc.height = H;
        const saveCtx = this.ctx, saveCanvas = this.canvas;
        this.ctx = oc.getContext('2d'); this.canvas = oc;
        try { FootageBoard.prototype.render.call(this, B - 1 / 60); } finally { this.ctx = saveCtx; this.canvas = saveCanvas; }
        this._wipeCanvas = oc; this._wipeKey = i;
      }
      // 斜线右侧显示旧画面
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + slant, 0); ctx.lineTo(W + 10, 0); ctx.lineTo(W + 10, H); ctx.lineTo(x - slant, H); ctx.closePath();
      ctx.clip(); ctx.drawImage(this._wipeCanvas, 0, 0); ctx.restore();
      // 细荧光绿斜线 + 柔光
      ctx.save();
      ctx.strokeStyle = '#d4ff3a'; ctx.lineWidth = 7 * U; ctx.lineCap = 'butt';
      ctx.shadowColor = '#d4ff3a'; ctx.shadowBlur = 22 * U;
      ctx.beginPath(); ctx.moveTo(x + slant, -10); ctx.lineTo(x - slant, H + 10); ctx.stroke();
      ctx.shadowBlur = 0; ctx.lineWidth = 2 * U; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.moveTo(x + slant - 9 * U, -10); ctx.lineTo(x - slant - 9 * U, H + 10); ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * 开场标题（参考“战术拆解”类片头）：左上描边胶囊标签 + 两行左对齐大字。
   * script.opener = { tag, line1, line2, at, line2At, strike: { line, from, to, at }, out }
   * 标题悬浮在播放中的画面上（不需要定格）；胶囊从光标拉开、标签打字、第一行滑入、第二行带拖影滑入。
   */
  drawOpener(t) {
    const O = this.fs.opener; if (!O || t < O.at) return;
    const { ctx, U } = this; const { width: W, height: H } = this.canvas;
    const k = t - O.at;
    const outK = O.out != null ? prog(t, O.out, 0.3) : 0;
    if (outK >= 1) return;
    // 位置和大小按画面空位自由设置：top / left（1080 高基准像素）、scale（整块缩放）
    const S = O.scale ?? 0.8;
    const oy = (O.top ?? 250) * U;
    const X = (O.left ?? 56) * U, yTag = oy, y1 = oy + 108 * U * S, y2 = oy + 193 * U * S;
    ctx.save();
    ctx.globalAlpha = 1 - outK;
    // 左侧压暗，保证可读
    const g = ctx.createLinearGradient(0, 0, W * 0.75, 0);
    g.addColorStop(0, `rgba(0,0,0,${0.55 * Math.min(1, k / 0.2)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.filter = `blur(${50 * U}px)`;
    ctx.fillStyle = g; ctx.fillRect(-60 * U, oy - 75 * U, W, (O.en ? 430 : 280) * U * S + 60 * U);
    ctx.restore();
    // 标签胶囊：光标 → 描边拉开 → 打字
    const TS = O.tagScale ?? 1.45;   // 胶囊标签相对缩放（用户要求放大）
    ctx.font = `800 ${24 * U * S * TS}px 'Noto Sans SC', sans-serif`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const tagW = ctx.measureText(O.tag).width + 40 * U * S * TS, tagH = 40 * U * S * TS;
    const open = ease.out(prog(k, 0.04, 0.35));
    const w = Math.max(3 * U, tagW * open);
    ctx.strokeStyle = '#f4f7f5'; ctx.lineWidth = 2.5 * U;
    ctx.beginPath(); ctx.roundRect(X, yTag - tagH / 2, w, tagH, tagH / 2); ctx.stroke();
    ctx.fillStyle = 'rgba(8,10,12,0.55)'; ctx.fill();
    const nChars = Math.floor([...O.tag].length * prog(k, 0.15, 0.4));
    ctx.fillStyle = '#f4f7f5';
    ctx.save(); ctx.beginPath(); ctx.rect(X, yTag - tagH, w, tagH * 2); ctx.clip();
    ctx.fillText([...O.tag].slice(0, nChars).join(''), X + 20 * U * S * TS, yTag + 1 * U); ctx.restore();
    // 两行大字
    const line = (text, y, color, at, fs) => {
      const p = prog(k, at, 0.22); if (p <= 0) return null;
      const e = ease.out(p);
      ctx.save();
      ctx.font = `900 ${fs}px 'Noto Sans SC', sans-serif`;
      ctx.lineJoin = 'round';
      const dx = (1 - e) * -40 * U;
      // 拖影
      if (p < 1) { ctx.globalAlpha *= 0.35 * (1 - e); ctx.fillStyle = color; ctx.fillText(text, X + dx - 30 * U * (1 - e), y); ctx.globalAlpha /= 0.35 * (1 - e) || 1; }
      ctx.globalAlpha *= e;
      // 不描边：只用柔和投影保证可读
      ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 14 * U; ctx.shadowOffsetY = 2 * U;
      ctx.fillStyle = color; ctx.fillText(text, X + dx, y);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.restore();
      return fs;
    };
    const fs = (O.size ?? 66) * U * S;
    line(O.line1, y1, '#f4f7f5', O.line1At ?? 0.06, fs);
    const L2 = line(O.line2, y2, '#d4ff3a', O.line2At ?? 0.3, fs);
    // 英文逐字打出（配打字声），按宽度自动分 2–3 行，带闪烁光标
    const E = O.en;
    if (E && k >= E.at) {
      const n = Math.min(E.text.length, Math.floor((k - E.at) * (E.cps ?? 26)));
      const efs = (E.size ?? 42) * U * S;
      ctx.font = `700 ${efs}px 'Noto Sans SC', 'Helvetica Neue', Arial, sans-serif`;
      ctx.textBaseline = 'middle';
      // 按单词换行（先用完整文本排版，打字时行位置不跳）
      const maxW = (E.maxWidth ?? 820) * U * S;
      const lines = []; let cur = '', start = 0;
      for (const word of E.text.split(' ')) {
        const tryLine = cur ? cur + ' ' + word : word;
        if (ctx.measureText(tryLine).width > maxW && cur) { lines.push([start, cur]); start += cur.length + 1; cur = word; }
        else cur = tryLine;
      }
      lines.push([start, cur]);
      const lh = efs * 1.3, ye0 = y2 + 82 * U * S;
      ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 12 * U; ctx.shadowOffsetY = 2 * U;   // 不描边，只用柔和投影
      let cx = X, cy = ye0;
      lines.forEach(([st, txt], li) => {
        const m = Math.max(0, Math.min(txt.length, n - st));
        if (m <= 0 && li > 0) return;
        const shown = txt.slice(0, m), y = ye0 + li * lh;
        ctx.fillStyle = 'rgba(244,247,245,0.95)'; ctx.fillText(shown, X, y);
        if (m > 0 || li === 0) { cx = X + ctx.measureText(shown).width + 5 * U * S; cy = y; }
      });
      const typing = n < E.text.length;
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      if (typing || Math.floor(k * 2.4) % 2 === 0) {
        ctx.fillStyle = '#d4ff3a'; ctx.fillRect(cx, cy - efs * 0.55, 3.5 * U * S, efs * 1.1);
      }
    }
    ctx.restore();
  }

  /** 原片段中原视频时间 src 对应的成片时间 */
  outTime(seg, src) {
    let lo = 0, hi = seg.dur;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (this.srcTime(seg, m) < src) lo = m; else hi = m; }
    return seg.start + lo;
  }

  /** 音效事件：[{t, kind, gain}] */
  sfxEvents() {
    const ev = [];
    const add = (t, kind, gain = 1) => { if (t >= 0 && t < this.duration) ev.push({ t: +t.toFixed(3), kind, gain }); };
    // 脚本可直接给出完整音效清单（用户要求“音效做减法”时）：sfx: [{t, kind, gain}]，不再自动生成
    if (Array.isArray(this.fs.sfx)) { for (const e of this.fs.sfx) add(e.t, e.kind, e.gain ?? 1); return ev.sort((x, y) => x.t - y.t); }
    for (const seg of this.fs.segments) {
      if (seg.type === 'freeze') add(seg.start, 'freeze');
      if (seg.type === 'board') { add(seg.start, 'whoosh', 1.0); add(seg.start + seg.timing.fadeIn, 'sweep', 1.0); add(seg.start + seg.timing.fadeIn + seg.timing.rise + seg.timing.hold, 'whoosh', 0.9); }
      if (seg.wipe) add(seg.start, 'whoosh', 1.0);
      if (seg.whipOut) add(seg.end - seg.whipOut, 'whoosh', 0.9);
      if (seg.blackOut) add(seg.start + seg.dur - seg.blackOut, 'boom');
      if (seg.hold) { add(seg.start + seg.hold.at, 'freeze', 1.0); add(seg.start + seg.hold.at, 'boom', 0.8); }
      if (false) {
        add(seg.start + seg.title.at, 'boom', 1.0); add(seg.start + seg.title.at, 'hit', 1.0);
        if (seg.title.strike) { add(seg.start + seg.title.strike.at, 'swish', 1.2); add(seg.start + seg.title.strike.at + 0.12, 'pop', 1.0); }
      }
      for (const sh of seg.shots || []) {
        const k = this.outTime(seg, sh.kick), n = sh.net != null ? this.outTime(seg, sh.net) : -1;
        if (k > seg.start + 0.02 && k < seg.end) add(k, 'kick');
        if (sh.net != null && n > seg.start + 0.02 && n < seg.end - 0.02) add(n, 'net');
        // 扑救：球打在门将身上的闷响
        if (sh.block != null) { const b = this.outTime(seg, sh.block); if (b > seg.start + 0.02 && b < seg.end) add(b, 'kick', 0.85); }
      }
      for (const it of seg.items || []) {
        if ((it.dur ?? 0.7) < 0.05) continue;   // 预先显示的复用图元不发声
        const t = seg.start + (it.at ?? 0);
        const kind = { label: 'pop', pass: 'swoosh', run: 'swish', zone: 'sweep', footring: 'ping', namecard: 'pop', spotlight: 'sweep', burst: 'hit', wedge: 'swish', sidecards: 'pop', mark: 'ping', fan: 'sweep', link: 'tick', pulse: 'ping', ring: 'ping', cross: 'hit', measure: 'tick', ripple: 'ping' }[it.type];
        if (kind) add(t, kind, it.type === 'run' ? 0.85 : 1.0);
      }
    }
    const O = this.fs.opener;
    if (O && O.sfx) {   // 片头默认不加音效、不打英文（用户要求）
      add(O.at + 0.04, 'whoosh', 0.8); add(O.at + 0.06, 'pop', 0.8); add(O.at + (O.line2At ?? 0.3), 'hit', 0.9);
      if (O.en) {
        const E = O.en, cps = E.cps ?? 26;
        [...E.text].forEach((c, i) => { if (c !== ' ') add(O.at + E.at + i / cps, 'key', 0.85 + 0.15 * ((i * 7) % 3) / 2); });
      }
    }
    ev.sort((a, b) => a.t - b.t);
    // 同类音效 70ms 内只保留一个，避免叠成噪音（打字声除外）
    const out = [];
    for (const e of ev) if (e.kind === 'key' || !out.some((o) => o.kind === e.kind && Math.abs(o.t - e.t) < 0.07)) out.push(e);
    return out;
  }

  speedAt(seg, lt) {
    if (seg.hold && lt >= seg.hold.at - 0.06) return 1;
    return super.speedAt(seg, lt);
  }

  /**
   * 地面图元（光圈、路线、传球线）画在草地上、被球员挡住（参考视频效果）：
   * 先画到离屏图层，再按当前画面把“非草地”像素（球员、球、门柱）从图层挖掉，最后叠回画面。
   * script.occlude = false 可关闭。
   */
  drawItems(seg, lt, layer) {
    if (layer !== 'under' || this.fs.occlude === false || seg.occlude === false || this._inOcclude) return super.drawItems(seg, lt, layer);   // seg.occlude:false —— 球门网 / 看台背景镜头里不挖人（否则线条被当成“非草地”挖掉）
    const W = this.canvas.width, H = this.canvas.height;
    if (!this._occ) { this._occ = document.createElement('canvas'); this._occM = document.createElement('canvas'); }
    const L = this._occ, M = this._occM; L.width = W; L.height = H; M.width = W; M.height = H;
    const lctx = L.getContext('2d'), mctx = M.getContext('2d');
    // 1) 画面像素 → 球员遮罩（非绿色即遮挡物）
    const src = this.ctx.getImageData(0, 0, W, H), d = src.data;
    const mask = mctx.createImageData(W, H), md = mask.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const grass = g > r - 8 && g > b + 3;   // 定格后画面压暗去饱和，阈值放宽，否则草地被当成球员把光圈挖掉一半
      md[i + 3] = grass ? 0 : 255;
    }
    mctx.putImageData(mask, 0, 0);
    // 遮罩稍微膨胀一点，边缘更干净
    mctx.globalCompositeOperation = 'source-over'; mctx.filter = 'blur(1.5px)'; mctx.drawImage(M, 0, 0); mctx.filter = 'none';
    // 2) 在离屏图层画地面图元
    const saveCtx = this.ctx; this.ctx = lctx; this._inOcclude = true;
    lctx.globalAlpha = saveCtx.globalAlpha;
    try { super.drawItems(seg, lt, layer); } finally { this.ctx = saveCtx; this._inOcclude = false; }
    // 3) 挖掉球员 → 叠回
    lctx.globalCompositeOperation = 'destination-out'; lctx.drawImage(M, 0, 0); lctx.globalCompositeOperation = 'source-over';
    saveCtx.save(); saveCtx.globalAlpha = 1; saveCtx.drawImage(L, 0, 0); saveCtx.restore();
  }

  /**
   * 黑屏战术板段（type: 'board'）：从定格画面同机位“长出”战术板 → 升到俯视 → 讲完降回原机位、淡回画面。
   * seg = { image, camera: [cx,cy,cz,tx,ty,f,roll]（标定得到的转播机位）, top: {x,y,h}（俯视位置）,
   *         timing: {fadeIn, rise, hold, back}, players: [{p:[x,y], team:'home'|'away', num?}], items: [...] }
   * 图元坐标用球场米。
   */
  camH(p) {
    const [cx, cy, cz, tx, ty, f, roll] = p, W = this.srcW, Hh = this.srcH;
    const C = [cx, cy, cz], T = [tx, ty, 0];
    const sub = (a, b) => a.map((v, i) => v - b[i]), nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const fwd = nrm(sub(T, C)), up = [0, 0, 1];
    let right = nrm(cross(up, fwd)); let down = cross(right, fwd);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const r_ = right.map((v, i) => cr * v + sr * down[i]), d_ = right.map((v, i) => -sr * v + cr * down[i]);
    const R = [r_, d_, fwd];
    const t = R.map((row) => -(row[0] * C[0] + row[1] * C[1] + row[2] * C[2]));
    const K = [[f, 0, W / 2], [0, f, Hh / 2], [0, 0, 1]];
    const M = [[R[0][0], R[0][1], t[0]], [R[1][0], R[1][1], t[1]], [R[2][0], R[2][1], t[2]]];
    const H = K.map((row) => [0, 1, 2].map((j) => row[0] * M[0][j] + row[1] * M[1][j] + row[2] * M[2][j]));
    // 用恒为正的量归一化（不用 H[2][2]：场地原点落到镜头背后时它会过零、变号）→ w > 0 即在镜头前
    const sN = Math.hypot(H[2][0], H[2][1], H[2][2]);
    return H.map((row) => row.map((v) => v / sN));
  }

  /** 战术板低机位时：落在镜头背后的地面部分裁掉（否则投影翻转、整屏被填满） */
  path(points, close = false) {
    if (!this._clipW || !this.cam.H) return super.path(points, close);
    const { ctx, cam } = this; const H = cam.H, eps = 0.03;
    const w = (p) => H[2][0] * p[0] + H[2][1] * p[1] + H[2][2];
    const cut = (a, b) => { const wa = w(a), wb = w(b), t = (eps - wa) / (wb - wa); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    const runs = [];
    if (close) {   // Sutherland–Hodgman，单个平面 w > eps
      const out = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length], ia = w(a) > eps, ib = w(b) > eps;
        if (ia) out.push(a);
        if (ia !== ib) out.push(cut(a, b));
      }
      if (out.length >= 3) runs.push(out);
    } else {
      let cur = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], ia = w(a) > eps;
        if (ia) cur.push(a);
        const b = points[i + 1]; if (!b) break;
        const ib = w(b) > eps;
        if (ia && !ib) { cur.push(cut(a, b)); runs.push(cur); cur = []; }
        else if (!ia && ib) cur.push(cut(a, b));
      }
      if (cur.length >= 2) runs.push(cur);
    }
    ctx.beginPath();
    for (const r of runs) { r.forEach(([x, y], i) => { const [sx, sy] = cam.project(x, y); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); if (close) ctx.closePath(); }
  }

  dot(p, r, color) {
    if (this._clipW && this.cam.H) { const H = this.cam.H; if (H[2][0] * p[0] + H[2][1] * p[1] + H[2][2] <= 0.03) return; }
    return super.dot(p, r, color);
  }

  /** 机位 → 3x4 投影矩阵（与 camH 同约定，带高度，用于画立体小人） */
  camP(p) {
    const [cx, cy, cz, tx, ty, f, roll] = p, W = this.srcW, Hh = this.srcH;
    const C = [cx, cy, cz], T = [tx, ty, 0];
    const sub = (a, b) => a.map((v, i) => v - b[i]), nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const fwd = nrm(sub(T, C)); const right = nrm(cross([0, 0, 1], fwd)); const down = cross(right, fwd);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const r_ = right.map((v, i) => cr * v + sr * down[i]), d_ = right.map((v, i) => -sr * v + cr * down[i]);
    const R = [r_, d_, fwd];
    const t = R.map((row) => -(row[0] * C[0] + row[1] * C[1] + row[2] * C[2]));
    const K = [[f, 0, W / 2], [0, f, Hh / 2], [0, 0, 1]];
    return K.map((row) => [0, 1, 2, 3].map((j) => row[0] * (j < 3 ? R[0][j] : t[0]) + row[1] * (j < 3 ? R[1][j] : t[1]) + row[2] * (j < 3 ? R[2][j] : t[2])));
  }

  /** 战术板机位：照片机位 ⇄ 球面参数（目标点 / 距离 / 俯角 / 方位 / 画面横向米数） */
  boardSph(P0) {
    const [cx, cy, cz, tx, ty, f] = P0; const dx = cx - tx, dy = cy - ty, d = Math.hypot(dx, dy, cz);
    return { x: tx, y: ty, dist: d, elev: Math.asin(cz / d) * 180 / Math.PI, azim: Math.atan2(dy, dx) * 180 / Math.PI, width: this.srcW * d / f };
  }

  boardCam(seg, lt) {
    const P0 = seg.camera;
    if (!seg.path) {   // 旧写法：照片机位 → 正上方
      const tm = seg.timing, t1 = tm.fadeIn, t2 = t1 + tm.rise, t3 = t2 + tm.hold, top = seg.top;
      const P1 = [top.x + 0.01, top.y + 0.5, top.h, top.x, top.y, P0[5] * (top.zoom ?? 0.42), 0];
      let k = 0;
      if (lt > t1 && lt <= t2) k = ease.inOut((lt - t1) / tm.rise); else if (lt > t2 && lt <= t3) k = 1; else if (lt > t3) k = 1 - ease.inOut(Math.min(1, (lt - t3) / tm.back));
      return P0.map((v, i) => lerp(v, P1[i], k));
    }
    // 新写法：seg.path = [[t, 'photo' | {x, y, elev, azim(相对照片机位, 度), dist, width}], ...]，关键帧之间缓动
    const s0 = this.boardSph(P0);
    const spec = (v) => (v === 'photo' ? s0 : { ...s0, ...v, azim: s0.azim + (v.azim ?? 0) });
    const K = seg.path; let a = K[0], b = K[K.length - 1];
    for (let i = 0; i < K.length - 1; i++) if (lt >= K[i][0] && lt <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; }
    if (lt <= K[0][0]) b = a; if (lt >= K[K.length - 1][0]) a = b;
    const u = a === b ? 0 : ease.inOut((lt - a[0]) / (b[0] - a[0]));
    const A = spec(a[1]), B = spec(b[1]);
    const m = {}; for (const k of ['x', 'y', 'elev', 'azim', 'width']) m[k] = lerp(A[k], B[k], u);
    m.dist = Math.exp(lerp(Math.log(A.dist), Math.log(B.dist), u));
    const e = m.elev * Math.PI / 180, az = m.azim * Math.PI / 180;
    const roll = (a[1] === 'photo' ? P0[6] : 0) * (1 - u) + (b[1] === 'photo' ? P0[6] : 0) * u;
    return [m.x + m.dist * Math.cos(e) * Math.cos(az), m.y + m.dist * Math.cos(e) * Math.sin(az), m.dist * Math.sin(e), m.x, m.y, this.srcW * m.dist / m.width, roll];
  }

  /** 立牌小人（参考视频样式）：永远正对镜头的扁平人形——圆头、梯形躯干、细直手臂、直腿，左亮右暗两色 */
  drawPictogram(pl, P3, grow) {
    const { ctx, cam, U } = this;
    const col = pl.color || (pl.team === 'home' ? [212, 255, 58] : [255, 82, 71]);
    const sh = (k) => `rgb(${col.map((v) => Math.round(Math.min(255, v * k))).join(',')})`;
    const S = pl.scale ?? this._figScale ?? 1.25, Hm = 1.85 * S;
    const p3 = (x, y, z) => { const q = P3.map((r) => r[0] * x + r[1] * y + r[2] * z + r[3]); return cam.toScreen(q[0] / q[2], q[1] / q[2]); };
    const [fx, fy] = p3(pl.p[0], pl.p[1], 0);
    const [hx, hy] = p3(pl.p[0], pl.p[1], Hm);
    const [, , kk] = cam.project(pl.p[0], pl.p[1]);           // 每米像素（水平）
    // 高度：真实投影，俯视时不低于 0.6 倍（立牌不被压扁）
    const h = Math.max(Math.hypot(hx - fx, hy - fy), 0.6 * kk * Hm) * grow;
    if (h < 4) return;
    const st = (pl.stride ?? 0) * 0.4 * h;                     // 跨步：两腿分开
    ctx.save(); ctx.translate(fx, fy);
    const rect = (x0, y0, x1, y1, c) => { ctx.fillStyle = c; ctx.fillRect(x0, -y1, x1 - x0, y1 - y0); };
    const quad = (pts, c) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, -y) : ctx.moveTo(x, -y))); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
    // 影子
    ctx.save(); ctx.filter = `blur(${2 * U}px)`; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(h * 0.05, 0, h * 0.16, h * 0.045, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // 腿（深一档）
    const lw = h * 0.085, hip = h * 0.5;
    quad([[-lw * 1.05 - st * 0.5, 0], [-lw * 0.05 - st * 0.5, 0], [-h * 0.012, hip], [-lw * 1.1, hip]], sh(0.62));
    quad([[lw * 0.05 + st * 0.5, 0], [lw * 1.05 + st * 0.5, 0], [lw * 1.1, hip], [h * 0.012, hip]], sh(0.52));
    // 手臂（细直条）
    const aw = h * 0.045;
    quad([[-h * 0.165, h * 0.79], [-h * 0.165 + aw, h * 0.79], [-h * 0.185 + aw, h * 0.44], [-h * 0.185, h * 0.44]], sh(0.78));
    quad([[h * 0.165 - aw, h * 0.79], [h * 0.165, h * 0.79], [h * 0.185, h * 0.44], [h * 0.185 - aw, h * 0.44]], sh(0.66));
    // 躯干：上宽下窄梯形，左亮右暗
    quad([[-h * 0.15, h * 0.81], [0, h * 0.81], [0, h * 0.49], [-h * 0.11, h * 0.49]], sh(1.0));
    quad([[0, h * 0.81], [h * 0.15, h * 0.81], [h * 0.11, h * 0.49], [0, h * 0.49]], sh(0.8));
    // 头：圆，左亮右暗
    const hr = h * 0.075, hcy = -h * 0.905;
    ctx.beginPath(); ctx.arc(0, hcy, hr, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fillStyle = sh(1.05); ctx.fill();
    ctx.beginPath(); ctx.arc(0, hcy, hr, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fillStyle = sh(0.82); ctx.fill();
    ctx.restore();
    // 头顶小标签
    if (pl.tag && grow > 0.95) {
      const tx = fx, ty = fy - h - 10 * U;
      ctx.save(); ctx.font = `800 ${22 * U}px 'Noto Sans SC', sans-serif`; const tw = ctx.measureText(pl.tag).width + 16 * U, th = 30 * U;
      ctx.fillStyle = sh(1); ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - th, tw, th, 4 * U); ctx.fill();
      ctx.fillStyle = '#0b0f10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pl.tag, tx, ty - th / 2 + U);
      ctx.restore();
    }
  }

  /** 立体小人（低多边形人形，单色：主角方荧光绿 / 对手红） */
  drawMannequin(pl, P3, grow) {
    const { ctx, cam, U } = this;
    const col = pl.color || (pl.team === 'home' ? [212, 255, 58] : [255, 82, 71]);
    const sh = (k) => `rgb(${col.map((v) => Math.round(Math.min(255, v * k))).join(',')})`;
    const f0 = pl.face || [-1, 0]; const fl = Math.hypot(...f0) || 1; const f = [f0[0] / fl, f0[1] / fl], l = [-f[1], f[0]];
    const S = (pl.scale ?? 1.25), gz = grow;
    const pr = (af, al, z) => {
      const X = pl.p[0] + S * (af * f[0] + al * l[0]), Y = pl.p[1] + S * (af * f[1] + al * l[1]), Z = S * z * gz;
      const q = P3.map((r) => r[0] * X + r[1] * Y + r[2] * Z + r[3]);
      return cam.toScreen(q[0] / q[2], q[1] / q[2]);
    };
    const poly = (pts, fill, stroke) => {
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2 * U; ctx.stroke(); }
    };
    const ell = (af, al, z, rx, ry, n = 18) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return pr(af + ry * Math.sin(t), al + rx * Math.cos(t), z); });
    const limb = (a, b, w, c) => {
      const A = pr(...a), B = pr(...b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const M0 = pr(m[0], m[1] - 0.5, m[2]), M1 = pr(m[0], m[1] + 0.5, m[2]);
      ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5 * U, w * Math.hypot(M1[0] - M0[0], M1[1] - M0[1]));
      ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke();
    };
    const st = pl.stride ?? 0.12;
    ctx.save();
    // 影子
    ctx.save(); ctx.filter = `blur(${3 * U}px)`; poly(ell(0.25, 0.2, 0, 0.42, 0.34, 20), 'rgba(0,0,0,0.55)'); ctx.restore();
    // 腿
    for (const sd of [1, -1]) limb([st * sd, 0.11 * sd, 0.03], [0, 0.1 * sd, 0.85], 0.15, sh(0.62));
    // 躯干：上下两圈椭圆取外轮廓，一次填满（实心，不分层），上亮下暗
    const hull = (pts) => {
      const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], up = [];
      for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (const p of P.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };
    const hip = pr(0, 0, 0.86), neck = pr(0, 0, 1.46);
    const tg = ctx.createLinearGradient(hip[0], hip[1], neck[0], neck[1]);
    tg.addColorStop(0, sh(0.62)); tg.addColorStop(1, sh(1.0));
    poly(hull([...ell(0, 0, 0.86, 0.19, 0.12, 20), ...ell(0, 0, 1.12, 0.22, 0.13, 20), ...ell(0, 0, 1.46, 0.26, 0.14, 20)]), tg, 'rgba(0,0,0,0.28)');
    poly(ell(0, 0, 1.46, 0.24, 0.13, 20), sh(1.12));   // 肩部顶面（俯视时看得到）
    // 手臂
    for (const sd of [1, -1]) limb([0, 0.27 * sd, 1.4], [-st * sd * 0.8, 0.31 * sd, 0.92], 0.1, sh(0.82));
    // 头：实心球
    const hc = pr(0, 0, 1.7), he = pr(0, 0.13, 1.7), hv = pr(0, 0, 1.83);
    const hr = Math.max(Math.hypot(he[0] - hc[0], he[1] - hc[1]), Math.hypot(hv[0] - hc[0], hv[1] - hc[1]));
    limb([0, 0, 1.46], [0, 0, 1.6], 0.09, sh(0.7));
    const hg = ctx.createRadialGradient(hc[0] - hr * 0.3, hc[1] - hr * 0.4, hr * 0.1, hc[0], hc[1], hr);
    hg.addColorStop(0, sh(1.2)); hg.addColorStop(1, sh(0.85));
    ctx.beginPath(); ctx.arc(hc[0], hc[1], hr, 0, Math.PI * 2); ctx.fillStyle = hg; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2 * U; ctx.stroke();
    ctx.restore();
    // 头顶小标签
    if (pl.tag && gz > 0.95) {
      const [tx, ty] = pr(0, 0, 2.25);
      ctx.save(); ctx.font = `800 ${22 * U}px 'Noto Sans SC', sans-serif`; const tw = ctx.measureText(pl.tag).width + 16 * U, th = 30 * U;
      ctx.fillStyle = sh(1); ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - th, tw, th, 4 * U); ctx.fill();
      ctx.fillStyle = '#0b0f10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pl.tag, tx, ty - th / 2 + U);
      ctx.restore();
    }
  }

  /** 战术板动起来：球员 / 球按 move 关键帧 [[板内秒, x, y], ...] 移动（缓动），朝向跟着跑动方向，跑的时候迈步 */
  boardPos(keys, lt) {
    if (lt <= keys[0][0]) return [keys[0][1], keys[0][2], 0, 0];
    for (let j = 0; j < keys.length - 1; j++) {
      const a = keys[j], b = keys[j + 1];
      if (lt <= b[0]) { const u = ease.inOut((lt - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), b[1] - a[1], b[2] - a[2]]; }
    }
    const e = keys[keys.length - 1]; return [e[1], e[2], 0, 0];
  }

  boardPlayers(seg, lt) {
    return seg.players.map((pl) => {
      if (!pl.move) return pl;
      const [x, y, vx, vy] = this.boardPos(pl.move, lt), moving = Math.hypot(vx, vy) > 0.05;
      const past = [];   // 走过的路线（画虚线轨迹）；关键帧第 4 项写 'reset' 表示从这里重新开始画（回放 / 第二种假设）
      let t0 = pl.move[0][0]; for (const k of pl.move) if (k[3] === 'reset' && k[0] <= lt) t0 = k[0];
      for (let t = t0; t < lt; t += 0.05) { const q = this.boardPos(pl.move, t); past.push([q[0], q[1]]); }
      past.push([x, y]);
      return { ...pl, p: [x, y], face: moving ? [vx, vy] : pl.face, stride: moving ? 0.5 * Math.abs(Math.sin(lt * 9)) + 0.15 : (pl.stride ?? 0), _past: past };
    });
  }

  drawBoardSeg(seg, lt) {
    const { ctx, cam, U } = this; const W = this.canvas.width, Hc = this.canvas.height;
    const tm = seg.timing, t1 = tm.fadeIn, tB = seg.dur - tm.back;
    const P0 = seg.camera;
    const P = this.boardCam(seg, lt);
    const H = this.camH(P), P3 = this.camP(P);
    const view = seg.view ? frames(seg.view, lt) : [this.srcW / 2, this.srcH / 2, 1];
    cam.set(H, this.srcW, view, this.srcH);
    // 照片层：开头淡出、结尾淡回
    const img = this.loader.get(this.hdKey(seg.image));
    const photoA = lt < t1 ? 1 - ease.inOut(lt / t1) : (lt > tB + tm.back * 0.55 ? ease.inOut(Math.min(1, (lt - tB - tm.back * 0.55) / (tm.back * 0.45))) : 0);
    ctx.fillStyle = '#0a0e0f'; ctx.fillRect(0, 0, W, Hc);
    this._clipW = true;
    this.drawPitch();
    if (seg.inShot && img && seg.underlay !== 0) {   // 镜头内切换：真实画面压暗留在底下，同一镜头不“换场景”
      ctx.save(); ctx.globalAlpha = seg.underlay ?? 0.32; const cp = this.camH(P0); cam.set(cp, this.srcW, view, this.srcH);
      const [ux, uy] = cam.toScreen(0, 0); ctx.drawImage(img, ux, uy, this.srcW * cam.s, this.srcH * cam.s); ctx.restore();
      cam.set(H, this.srcW, view, this.srcH);
    }
    const pa = 1 - photoA;
    const itemA = pa * (lt > tB ? 1 - Math.min(1, (lt - tB) / (tm.back * 0.5)) : 1);
    const mann = seg.style !== 'dots';
    const players = this.boardPlayers(seg, lt);
    const ballP = seg.ballMove ? this.boardPos(seg.ballMove, lt).slice(0, 2) : seg.ball;
    this._figScale = seg.figScale;
    // 重点球员脚下柔光（地面）
    if (mann) {
      ctx.save(); ctx.globalAlpha = pa;
      for (const pl of players) {
        if (!pl.hl || lt < (pl.hlAt ?? 0)) continue;
        const k = Math.min(1, (lt - (pl.hlAt ?? 0)) / 0.35);
        const [sx, sy, kk] = cam.project(pl.p[0], pl.p[1]);
        const col = pl.team === 'home' ? '212,255,58' : '255,82,71';
        const R = kk * 1.9 * k;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(1, R));
        g.addColorStop(0, `rgba(${col},0.55)`); g.addColorStop(0.55, `rgba(${col},0.18)`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.55 + 0.45 * Math.min(1, P[2] / Math.hypot(P[0] - P[3], P[1] - P[4], P[2]) * 1.2)); ctx.beginPath(); ctx.arc(0, 0, Math.max(1, R), 0, Math.PI * 2); ctx.restore(); ctx.fill();
      }
      ctx.restore();
    }
    // 地面图元（区域、路线、光圈）
    ctx.save(); ctx.globalAlpha = itemA;
    this.curTrack = null; this.live = {};
    for (const pl of players) if (pl.id) this.live[pl.id] = pl.p;   // 图元可以写球员 id，跟着小人走
    if (ballP) this.live.ball = ballP;
    this._inOcclude = true;   // 战术板背景不是草地，不做球员遮挡
    for (const pl of players) {   // 跑动轨迹：身后拖出虚线
      if (!pl._past || pl._past.length < 2 || pl.trail === false) continue;
      ctx.save(); ctx.strokeStyle = pl.team === 'home' ? '#d4ff3a' : '#ff5247'; ctx.lineWidth = 2.4 * U; ctx.setLineDash([9 * U, 7 * U]);
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 8 * U; this.path(pl._past); ctx.stroke(); ctx.restore();
    }
    if (seg.ballMove) {   // 球的路线
      const bp = []; for (let t = seg.ballMove[0][0]; t < lt; t += 0.05) bp.push(this.boardPos(seg.ballMove, t).slice(0, 2)); bp.push(ballP);
      if (bp.length > 1) { ctx.save(); ctx.strokeStyle = 'rgba(244,247,245,0.75)'; ctx.lineWidth = 1.8 * U; this.path(bp); ctx.stroke(); ctx.restore(); }
    }
    this.drawItems(seg, lt, 'under');
    ctx.restore();
    // 球员：立体小人（远的先画）或圆点
    ctx.save(); ctx.globalAlpha = pa;
    const grow = lt < t1 ? 0.35 + 0.65 * ease.out(lt / t1) : 1;
    const C = P.slice(0, 3);
    const pls = [...players].sort((a, b) => Math.hypot(b.p[0] - C[0], b.p[1] - C[1]) - Math.hypot(a.p[0] - C[0], a.p[1] - C[1]));
    for (const pl of pls) {
      if (mann) {
        const fig = (seg.figure ?? 'pictogram') === 'solid' ? this.drawMannequin.bind(this) : this.drawPictogram.bind(this);
        for (const g of (!pl.ghostAt || lt >= pl.ghostAt) ? (pl.ghost || []) : []) { ctx.save(); ctx.globalAlpha *= 0.3; fig({ ...pl, p: g, tag: null }, P3, grow); ctx.restore(); }
        fig(pl, P3, grow);
      } else {
        const [sx, sy, kk] = cam.project(pl.p[0], pl.p[1]);
        const r = Math.max(9 * U, Math.min(26 * U, 0.85 * kk));
        const col = pl.team === 'home' ? '#d4ff3a' : '#ff5247';
        ctx.shadowColor = col; ctx.shadowBlur = 12 * U; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        if (pl.num != null && r > 11 * U) { ctx.fillStyle = '#0b0f10'; ctx.font = `800 ${Math.round(r * 1.0)}px 'Noto Sans SC', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(pl.num), sx, sy + 1); }
      }
    }
    if (ballP) {
      const q = P3.map((r) => r[0] * ballP[0] + r[1] * ballP[1] + r[2] * 0.14 + r[3]); const [bx, by] = cam.toScreen(q[0] / q[2], q[1] / q[2]);
      const [, , kk] = cam.project(ballP[0], ballP[1]);
      ctx.fillStyle = '#f4f7f5'; ctx.beginPath(); ctx.arc(bx, by, Math.max(3 * U, kk * 0.16), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // 标签等上层图元
    ctx.save(); ctx.globalAlpha = itemA;
    this.drawItems(seg, lt, 'over');
    this._inOcclude = false;
    this._clipW = false;
    ctx.restore();
    if (img && photoA > 0.001) {
      ctx.save(); ctx.globalAlpha = photoA;
      const camPhoto = this.camH(P0); cam.set(camPhoto, this.srcW, view, this.srcH);
      const [dx, dy] = cam.toScreen(0, 0); ctx.drawImage(img, dx, dy, this.srcW * cam.s, this.srcH * cam.s);
      ctx.restore();
    }
    // 镜头内切换（参考视频）：画面原地压暗，场地线沿真实白线亮起（荧光描边），球员原地变成小人；退出时反过来
    if (seg.inShot) {
      const tin = Math.min(1, lt / (t1 * 1.6)), tout = lt > tB ? Math.min(1, (lt - tB) / tm.back) : 0;
      const g = lt < t1 * 1.6 ? Math.sin(Math.PI * tin) : (lt > tB ? Math.sin(Math.PI * tout) : 0);
      if (g > 0.01) {
        const f0 = ctx.fill, l0 = THEME.line;
        cam.set(H, this.srcW, view, this.srcH); ctx.save(); ctx.fill = () => {}; THEME.line = '#d4ff3a';
        ctx.globalAlpha = g; ctx.shadowColor = '#d4ff3a'; ctx.shadowBlur = 18 * U;
        try { this.drawPitch(); this.drawPitch(); } finally { ctx.fill = f0; THEME.line = l0; ctx.restore(); }
      }
    }
  }

  /** 定格 / 战术板照片：有 AI 还原版（script.hd，hd_import.py 生成）就换用 frames_hd/ */
  hdKey(k) { return k && (this.fs.hd || []).includes(k) ? k.replace(/^frames\//, 'frames_hd/') : k; }

  /** 某个时刻需要的图片 key（渲染前先加载） */
  needs(t) {
    const si = this.segAt(t), seg = this.fs.segments[si];
    // 揭开式转场需要上一镜头的最后一帧
    if (seg.wipe && si > 0 && t - seg.start <= (seg.wipeDur ?? 0.55)) {
      const pv = this.fs.segments[si - 1], tt = seg.start - 1 / 60;
      const k = (pv.type === 'freeze' || pv.type === 'board') ? this.hdKey(pv.image) : pv.type === 'lesson' ? null : this.frameKey(this.srcTime(pv, tt - pv.start), pv);   // 战术板 / 总结卡后接揭开式转场时不能按原片时间取帧（会算出 NaN）
      const cur = seg.type === 'freeze' ? this.hdKey(seg.image) : this.frameKey(this.srcTime(seg, t - seg.start), seg);
      return k ? [k, cur] : [cur];
    }
    if (seg.type === 'freeze' || seg.type === 'board') return [this.hdKey(seg.image)];
    if (seg.type === 'lesson') { const c = this.lessonClip(seg, t - seg.start); return c ? [this.frameKey(c.src, null)] : []; }
    const extra = (seg.items || []).filter((it) => it.img).map((it) => it.img);
    return [this.frameKey(this.srcTime(seg, t - seg.start), seg), ...extra];
  }

  frameKey(src, seg) {
    // 段落可以来自另一段素材：seg.clip = { dir, count, fps }
    if (seg && seg.clip) {
      const c = seg.clip, i = Math.max(0, Math.min(c.count - 1, Math.round(src * (c.fps || 30))));
      return `${c.dir}/f${String(i + 1).padStart(5, '0')}.jpg`;
    }
    for (const s of this.fs.slow || []) {
      const k = Math.round((src - s.start) * s.fps);
      if (k >= 0 && k < s.count) return `${s.dir}/s${String(k + 1).padStart(4, '0')}.jpg`;
    }
    const i = Math.max(0, Math.min(this.fs.frameCount - 1, Math.round(src * this.fs.fps)));
    return `frames/f${String(i + 1).padStart(5, '0')}.jpg`;
  }

  /**
   * 坐标解析：除了固定坐标 / 跟踪球员 id，还支持手动关键帧
   *   { keys: [[原视频秒, x, y], ...] }  —— x,y 是该时刻画面里的像素（或已标定时的球场米 → 用 world: true）
   * 像素关键帧会用本段跟踪换算到参考坐标再插值，所以光圈能跟着镜头和球员一起动。
   */
  resolve(p) {
    if (p && !Array.isArray(p) && Array.isArray(p.keys)) {
      const K = p.keys, src = this.src ?? K[0][0];
      const toRef = (k) => {
        if (p.world || !this.curTrack) return [k[1], k[2]];
        const tk = this.trackAt(this.curTrack, k[0]); if (!tk) return [k[1], k[2]];
        const H = tk.H, a = H[0][0], b = H[0][1], c = H[0][2], d = H[1][0], e = H[1][1], f = H[1][2], g = H[2][0], h = H[2][1], i = H[2][2];
        // 逆单应：像素 → 参考坐标
        const A = [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]];
        const w = A[2][0] * k[1] + A[2][1] * k[2] + A[2][2];
        return [(A[0][0] * k[1] + A[0][1] * k[2] + A[0][2]) / w, (A[1][0] * k[1] + A[1][1] * k[2] + A[1][2]) / w];
      };
      if (src <= K[0][0]) return toRef(K[0]);
      for (let j = 0; j < K.length - 1; j++) {
        if (src <= K[j + 1][0]) {
          const u = (src - K[j][0]) / (K[j + 1][0] - K[j][0]), A = toRef(K[j]), B = toRef(K[j + 1]);
          return [lerp(A[0], B[0], u), lerp(A[1], B[1], u)];
        }
      }
      return toRef(K[K.length - 1]);
    }
    return super.resolve(p);
  }

  /** 跟踪数据：返回某段跟踪在原视频时间 src 处的 H 和球员位置 */
  trackAt(name, src) {
    const T = this.fs.tracks[name];
    if (!T) return null;
    const j = (src - T.t0) * T.fps;
    if (j < -0.5 || j > T.H.length - 0.5) return null;
    const a = Math.max(0, Math.min(T.H.length - 1, Math.floor(j)));
    const b = Math.min(T.H.length - 1, a + 1);
    const k = Math.max(0, Math.min(1, j - a));
    const H = T.H[a].map((row, r) => row.map((v, c) => lerp(v, T.H[b][r][c], k)));
    const live = {};
    for (const id in T.players || {}) {
      const P = T.players[id], A = P[a], B = P[b];
      if (A && B) live[id] = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
      else if (A || B) live[id] = A || B;
    }
    return { H, live };
  }

  drawPlay(seg, lt) {
    const { ctx, cam } = this;
    const src0 = this.srcTime(seg, lt);
    // 图元（名字卡 / 光圈 / 跟踪 H）按当前显示的那一帧取时间：慢放拉长原帧时标注和人一起走，不会在两帧之间滑来滑去（看起来卡顿）
    const src = (seg.clip || (this.fs.slow || []).length) ? src0 : Math.round(src0 * this.fs.fps) / this.fs.fps;
    this.src = src;
    const img = this.loader.get(this.frameKey(src0, seg));
    const tk = seg.track ? this.trackAt(seg.track, src) : null;
    const view = seg.view ? frames(seg.view, lt) : [this.srcW / 2, this.srcH / 2, 1];
    cam.set(tk ? tk.H : I3, this.srcW, view, this.srcH);
    const [dx, dy] = cam.toScreen(0, 0);
    // 转场：whipIn（从放大+变焦模糊拉回）/ whipOut（急推+变焦模糊），cutFlash 自动当作轻量 whipIn
    const W = this.canvas.width, Hc = this.canvas.height;
    const wi = seg.whipIn ?? 0, wo = seg.whipOut ?? 0;
    let z = 1, wb = 0;
    if (wi && lt < wi) { const p = 1 - ease.out(lt / wi); z = 1 + 0.28 * p; wb = p; }
    if (wo && lt > seg.dur - wo) { const p = ease.inOut((lt - (seg.dur - wo)) / wo); z = 1 + 0.38 * p * p; wb = Math.max(wb, p); }
    const drawAt = (scale, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.translate(W / 2, Hc / 2); ctx.scale(scale, scale); ctx.translate(-W / 2, -Hc / 2);
      ctx.drawImage(img, dx, dy, this.srcW * cam.s, this.srcH * cam.s);
      ctx.restore();
    };
    if (img) {
      drawAt(z, 1);
      if (wb > 0.02) for (let i = 1; i <= 7; i++) drawAt(z * (1 + 0.035 * i * wb), 0.22 * wb);   // 径向变焦模糊
    }
    // 冻结悬念：hold = { at } 之后画面停住，闪白 → 去饱和压暗
    if (seg.hold && lt >= seg.hold.at) {
      const q = lt - seg.hold.at;
      const f = Math.min(1, q / 0.12);
      if (f < 1) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - f)})`; ctx.fillRect(0, 0, W, Hc); }
      const d = ease.out(Math.min(1, q / 0.18));
      ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${0.85 * d})`; ctx.fillRect(0, 0, W, Hc); ctx.restore();
      const g = ctx.createRadialGradient(W / 2, Hc / 2, Hc * 0.15, W / 2, Hc / 2, Hc * 0.85);
      g.addColorStop(0, `rgba(0,0,0,${0.45 * d})`); g.addColorStop(1, `rgba(0,0,0,${0.8 * d})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hc);
    }
    if (seg.warm) {
      const a = 1 - prog(lt, 0, 0.5);
      if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${0.3 * a})`; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); }
    }
    if (seg.items) {
      const rf0 = this.fs.ringFlat;
      if ('ringFlat' in seg) this.fs.ringFlat = seg.ringFlat;   // 段落可单独覆盖 ringFlat（null = 按球场透视画光圈）
      // 没有跟踪数据时（如近景回放），图元坐标即原图像素（只建议用标签）
      this.live = tk ? tk.live : {};
      this.curTrack = seg.track;
      ctx.save();
      this.drawItems(seg, lt, 'pre');
      this.drawItems(seg, lt, 'under');
      this.drawItems(seg, lt, 'over');
      ctx.restore();
      this.fs.ringFlat = rf0;
    }
  }

  /**
   * 开场反问大字：seg.title = { text, at, strike: { from, to, at }, out }
   * 砸下（缩放回弹 + 震屏）→ 关键词被红线划掉 → 问号弹碎 → 整体淡出。
   */
  drawTitle(seg, lt) {
    const T = seg.title; if (!T || lt < T.at) return;
    const { ctx, U } = this; const { width: W, height: H } = this.canvas;
    const k = lt - T.at;
    const outK = T.out != null ? prog(lt, T.out, 0.18) : 0;
    if (outK >= 1) return;
    // 压暗背景
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.42 * Math.min(1, k / 0.12) * (1 - outK)})`;
    ctx.fillRect(0, 0, W, H);
    const fs = (T.size ?? 118) * U;
    ctx.font = `900 ${fs}px ${'Noto Sans SC'}, sans-serif`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    const chars = [...T.text];
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0);
    // 砸下：2.1 → 1 回弹，随后轻微震屏
    const slam = Math.min(1, k / 0.2);
    const sc = 1 + 1.1 * Math.pow(1 - ease.out(slam), 2) - 0.06 * Math.sin(Math.min(1, k / 0.32) * Math.PI) * (slam >= 1 ? 1 : 0);
    const shake = k < 0.35 ? (1 - k / 0.35) * 14 * U : 0;
    const sx = Math.sin(k * 97) * shake * 0.5, sy = Math.cos(k * 83) * shake * 0.5;
    ctx.translate(W / 2 + sx, H * (T.y ?? 0.47) + sy);
    ctx.scale(sc * (1 + 0.15 * outK), sc * (1 + 0.15 * outK));
    ctx.globalAlpha = Math.min(1, k / 0.08) * (1 - outK);
    let x = -total / 2;
    const st = T.strike;
    const strikeK = st ? prog(lt, st.at, 0.22) : 0;
    chars.forEach((c, i) => {
      const isQ = i === chars.length - 1 && /[?？]/.test(c);
      const hot = st && i >= st.from && i < st.to;
      ctx.save();
      if (isQ && strikeK > 0) {
        // 问号弹碎：放大、旋转、淡出
        const q = prog(lt, st.at + 0.12, 0.3);
        ctx.translate(x + widths[i] / 2, 0); ctx.rotate(q * 0.6); ctx.scale(1 + q * 0.9, 1 + q * 0.9);
        ctx.globalAlpha *= 1 - q; ctx.translate(-(x + widths[i] / 2), 0);
      }
      ctx.lineWidth = 16 * U; ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24 * U;
      ctx.strokeText(c, x, 0); ctx.shadowBlur = 0;
      ctx.fillStyle = isQ ? '#d4ff3a' : hot ? (strikeK > 0 ? `rgba(244,247,245,${1 - 0.45 * strikeK})` : '#d4ff3a') : '#f4f7f5';
      ctx.fillText(c, x, 0);
      ctx.restore();
      x += widths[i];
    });
    // 红线划掉关键词
    if (st && strikeK > 0) {
      const x0 = -total / 2 + widths.slice(0, st.from).reduce((a, b) => a + b, 0) - 8 * U;
      const x1 = -total / 2 + widths.slice(0, st.to).reduce((a, b) => a + b, 0) + 8 * U;
      ctx.strokeStyle = '#ff5247'; ctx.lineWidth = 14 * U; ctx.lineCap = 'round';
      ctx.shadowColor = '#ff5247'; ctx.shadowBlur = 18 * U;
      ctx.beginPath(); ctx.moveTo(x0, 6 * U); ctx.lineTo(x0 + (x1 - x0) * ease.out(strikeK), -4 * U); ctx.stroke();
    }
    ctx.restore();
  }

  drawFreeze(seg, lt) {
    this.curTrack = null; this.src = seg.src ?? null;
    // 定格可挂画面跟踪：图元可以写其他时刻的像素关键帧，统一换算到这一帧
    if (seg.track && seg.src != null) {
      const tk = this.trackAt(seg.track, seg.src);
      if (tk) { seg.H = tk.H; this.curTrack = seg.track; }
    }
    // 保底：定格没写镜头运动（只有 0–1 个关键帧）时，自动推近到标注球员的中心（用户要求定格必须有镜头移动）
    if (!seg._autoView && (!seg.view || seg.view.length < 2)) {
      seg._autoView = true;
      const v0 = (seg.view && seg.view[0]) || [0, this.srcW / 2, this.srcH / 2, 1];
      const pts = (seg.items || []).filter((it) => it.type === 'footring').map((it) => this.resolve(it.center)).filter(Boolean);
      if (pts.length) {
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        seg.view = [[0, v0[1], v0[2], v0[3]], [Math.min(1.0, seg.dur * 0.4), cx, cy - 60, 1.38], [seg.dur, cx, cy - 60, 1.45]];
      }
    }
    // 定格图来自 loader；尺寸为原片尺寸
    this.images[seg.image] = this.loader.get(this.hdKey(seg.image));
    seg.calibW = this.srcW;
    const save = this.cam.set.bind(this.cam);
    const srcH = this.srcH;
    this.cam.set = (H, w, v) => save(H, w, v, srcH);
    super.drawFreeze(seg, lt);
    this.cam.set = save;
    this.drawTitle(seg, lt);
  }

  /** 轨迹：用本段跟踪数据的历史位置 */
  draw_trail(it, p, et) {
    if (Array.isArray(it.keys)) {   // 关键帧路径：从第一个关键帧画到当前位置
      const pts = [], save = this.src;
      for (let x = it.keys[0][0]; x <= save; x += 1 / 30) { this.src = x; pts.push(this.resolve(it)); }
      this.src = save; pts.push(this.resolve(it));
      if (pts.length < 2) return;
      return this.draw_run({ ...it, points: pts, arrow: it.arrow ?? true }, 1, et);
    }
    const T = this.fs.tracks[this.curTrack];
    const pts = [];
    for (let s = it.fromSrc; s <= this.src; s += 1 / T.fps) {
      const q = this.trackAt(this.curTrack, s); if (q && q.live[it.id]) pts.push(q.live[it.id]);
    }
    const cur = this.resolve(it.id); if (cur) pts.push(cur);
    if (pts.length < 2) return;
    this.draw_run({ ...it, points: pts, arrow: it.arrow ?? true }, 1, et);
  }

  /**
   * 脚下光圈（参考视频样式）：贴地的细线同心椭圆 —— 实线内圈 + 小内环 + 断开旋转的外圈弧线。
   * 已标定镜头按球场透视画；像素坐标镜头（无标定）按 script.ringFlat 压扁成贴地椭圆。
   */
  draw_footring(it, p, et) {
    const { ctx, U } = this;
    const c = this.resolve(it.center); if (!c) return;
    const red = it.color === 'red';
    const color = red ? '#ff4a3d' : '#c6ff2e';
    const flat = this.fs.ringFlat || 0.3;
    const k = ease.out(Math.min(1, p * 1.5));
    const R = (it.r ?? 1.2) * (0.55 + 0.45 * k);
    const sc = this.cam.project(c[0], c[1]);
    const zs = (this.cam.s || 1);
    // 重叠只显示一个（用户要求）
    if (this._ringFrame !== this.time) { this._ringFrame = this.time; this._rings = []; }
    {
      const rr = R * zs;
      if (this._rings.some((q) => Math.hypot(q[0] - sc[0], q[1] - sc[1]) < (q[2] + rr) * 0.75)) return;
      this._rings.push([sc[0], sc[1], rr]);
    }
    const cy = sc[1] + R * zs * flat * 0.18;   // 圈心略低于脚（参考视频）
    const pathE = (r, a0 = 0, a1 = Math.PI * 2, n = 64) => {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const x = sc[0] + Math.cos(a) * r * zs, y = cy + Math.sin(a) * r * zs * flat; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    };
    ctx.save(); ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.lineCap = 'round';
    ctx.globalAlpha *= Math.min(1, p * 3);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 5 * U;
    // 圈内半透明填充（红圈更深）
    ctx.save(); ctx.globalAlpha *= red ? 0.2 : 0.1; ctx.shadowBlur = 0; pathE(R); ctx.fill(); ctx.restore();
    // 一圈细亮实线椭圆
    ctx.lineWidth = 3.3 * U; pathE(R); ctx.stroke();
    // 外侧弧线：出现时从大圈收拢（1.9R → 1.3R），之后缓慢旋转
    const open = ease.out(Math.min(1, et / 0.45));
    const ra = 1.3 + 0.6 * (1 - open);
    const rot = et * 0.55 + (1 - open) * 1.2;
    ctx.lineWidth = 2.7 * U;
    for (const [mid, span, rad, w] of [[Math.PI / 2, 1.35, ra, 1], [Math.PI / 2 + 0.25, 1.1, ra + 0.13, 1], [-Math.PI / 2, 1.35, ra, 1], [-Math.PI / 2 - 0.25, 1.1, ra + 0.13, 1], [0, 0.55, ra + 0.04, 1], [Math.PI, 0.55, ra + 0.04, 1]]) {
      const a0 = mid + rot - span / 2;
      pathE(R * rad, a0, a0 + span, 24); ctx.stroke();
    }
    if (it.halo === true) {
      ctx.lineWidth = 2 * U; ctx.setLineDash([10 * U, 9 * U]); ctx.lineDashOffset = -et * 20 * U;
      pathE(R * 2.2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /** 聚光（参考视频）：整体压暗，只在球员脚下留一团柔和的亮光；item: {center, r, at, until} */
  draw_spotlight(it, p, et) {
    const { ctx, U } = this;
    const c = this.resolve(it.center); if (!c) return;
    const [sx, sy] = this.cam.project(c[0], c[1]);
    const W = this.canvas.width, H = this.canvas.height;
    const R = (it.r ?? 120) * (this.cam.s || 1);
    const k = ease.out(Math.min(1, p));
    ctx.save();
    ctx.translate(sx, sy - R * 0.25); ctx.scale(1, 0.55);
    const g = ctx.createRadialGradient(0, 0, R * 0.35, 0, 0, R * 2.4);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, `rgba(0,0,0,${0.62 * k})`); g.addColorStop(1, `rgba(0,0,0,${0.74 * k})`);
    ctx.fillStyle = g; ctx.fillRect(-W * 3, -H * 4, W * 6, H * 8);
    const g2 = ctx.createRadialGradient(0, R * 0.55, 0, 0, R * 0.55, R * 1.35);
    g2.addColorStop(0, `rgba(176,235,56,${0.5 * k})`); g2.addColorStop(1, 'rgba(198,255,46,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, R * 0.55, R * 1.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /** 多人聚焦（复盘定格用）：除了 spots 里的几个椭圆区域，画面去色 + 压暗，边缘羽化。
   *  {type:'focus', spots:[{center, rx, ry}], dim?:0.6, desat?:0.85}；rx/ry 为原图像素 */
  draw_focus(it, p, et) {
    const { ctx } = this; const W = this.canvas.width, H = this.canvas.height;
    const k = ease.out(Math.min(1, p)), s = this.cam.s || 1;
    const sp = it.spots.map((q) => { const c = this.resolve(q.center); const [x, y] = this.cam.project(c[0], c[1]); return [x, y, q.rx * s, q.ry * s]; });
    const hole = (scale) => { ctx.beginPath(); ctx.rect(0, 0, W, H); sp.forEach(([x, y, rx, ry]) => { ctx.moveTo(x + rx * scale, y); ctx.ellipse(x, y, rx * scale, ry * scale, 0, 0, Math.PI * 2, true); }); };
    ctx.save();
    // 去色和压暗都分 N 层、椭圆逐层放大叠加 → 边缘是渐变，不出现色环
    const N = 16, dim = (it.dim ?? 0.6) * k, de = (it.desat ?? 0.85) * k;
    for (let i = 0; i < N; i++) {
      const sc = 1 + i * 0.04;
      ctx.save(); hole(sc); ctx.clip('evenodd'); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${1 - Math.pow(1 - de, 1 / N)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
      hole(sc); ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(1 - dim, 1 / N)})`; ctx.fill('evenodd');
    }
    ctx.restore();
  }

  /** 人名卡（参考视频）：黑色圆角底 + 白字 + 红色小三角指向球员头顶；item: {anchor(头顶像素), text, at, until} */
  draw_namecard(it, p) {
    const { ctx, U } = this;
    const a = this.resolve(it.anchor); if (!a) return;
    const [sx, sy] = this.cam.project(a[0], a[1]);
    const size = (it.size ?? 31) * U, k = ease.out(Math.min(1, p * 1.6));
    ctx.save(); ctx.globalAlpha *= k;
    ctx.font = `800 ${size}px "Noto Sans SC", sans-serif`;
    const tw = ctx.measureText(it.text).width, w = tw + size * 1.1, h = size * 1.55;
    const x = sx - w / 2, y = sy - (it.dy ?? 26) * U - h - size * 0.5 + (1 - k) * 8 * U;
    if (it.img) {
      const im = this.loader.get(it.img);
      if (im) { const s = size * 3.6; ctx.drawImage(im, sx - s / 2, y - s * 0.86, s, s); }
      if (it.pos) { ctx.save(); ctx.font = `800 ${size * 0.6}px "Noto Sans SC", sans-serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(it.pos, sx + size * 1.25, y - size * 0.12); ctx.restore(); }
    }
    ctx.fillStyle = 'rgba(8,10,10,0.88)'; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5 * U;
    const r = size * 0.28; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.text, sx, y + h / 2 + size * 0.04);
    ctx.fillStyle = it.color === 'lime' ? '#c6ff2e' : '#ff4a3d';
    ctx.beginPath(); ctx.moveTo(sx - size * 0.32, y + h + size * 0.12); ctx.lineTo(sx + size * 0.32, y + h + size * 0.12); ctx.lineTo(sx, y + h + size * 0.55); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /** 总结卡（参考 Foot Studio「本期学习」）：当前片段在 seg.clips 里按 at 切换，片段内按 from→to 慢放循环 */
  lessonClip(seg, lt) {
    const cs = seg.clips || []; let c = null;
    for (const x of cs) if (lt >= (x.at ?? 0)) c = x;
    if (!c) return null;
    const span = c.to - c.from, sp = c.speed ?? 0.5, u = ((lt - (c.at ?? 0)) * sp) % span;
    return { src: c.from + u, c };
  }

  drawLessonSeg(seg, lt) {
    const { ctx, U } = this; const W = this.canvas.width, H = this.canvas.height;
    const LIME = THEME.lime, a0 = ease.out(Math.min(1, lt / 0.4));
    // 背景：深色 + 斜条纹 + 底部大号水印
    ctx.fillStyle = '#0a0e0d'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.fillStyle = '#ffffff';
    for (let x = -H; x < W; x += 180 * U) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 90 * U, H); ctx.lineTo(x + 90 * U + H * 0.6, 0); ctx.lineTo(x + H * 0.6, 0); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.05; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * U; ctx.font = `900 ${200 * U}px ${THEME.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.strokeText(seg.watermark || (this.fs.brand?.name || 'NEO'), W / 2, H - 40 * U); ctx.restore();
    ctx.globalAlpha = a0;
    this.drawBrand();
    // 右上角标签
    ctx.save(); ctx.font = `800 ${24 * U}px ${THEME.font}`;
    const tag = seg.tag || '本期复盘  ·  LESSON', tw = ctx.measureText(tag).width, ph = 46 * U, pw = tw + 46 * U, px = W - pw - 34 * U, py = 34 * U;
    ctx.strokeStyle = LIME; ctx.lineWidth = 2 * U; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, ph / 2); ctx.stroke();
    ctx.fillStyle = LIME; ctx.textBaseline = 'middle'; ctx.fillText(tag, px + 23 * U, py + ph / 2 + 1 * U); ctx.restore();
    // 标题：白 + 荧光绿
    ctx.save(); ctx.font = `900 ${60 * U}px ${THEME.font}`; ctx.textBaseline = 'middle';
    const [t1, t2] = seg.title, ty = 150 * U, tx = 40 * U;
    ctx.fillStyle = '#fff'; ctx.fillText(t1, tx, ty); ctx.fillStyle = LIME; ctx.fillText(t2, tx + ctx.measureText(t1).width, ty); ctx.restore();
    // 左侧画面框
    const bx = 40 * U, by = 205 * U, bw = 800 * U, bh = 600 * U;
    const c = this.lessonClip(seg, lt);
    ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18 * U); ctx.clip();
    ctx.fillStyle = '#000'; ctx.fillRect(bx, by, bw, bh);
    if (c) {
      const img = this.loader.get(this.frameKey(c.src, null));
      if (img) {
        const fw = this.srcW, fh = this.srcH, z = c.c.zoom ?? 1;
        const s = Math.max(bw / fw, bh / fh) * Math.max(1, z);
        const vx = Math.min(fw - bw / 2 / s, Math.max(bw / 2 / s, c.c.cx ?? fw / 2)), vy = Math.min(fh - bh / 2 / s, Math.max(bh / 2 / s, c.c.cy ?? fh / 2));   // 不露黑边
        ctx.globalAlpha = 0.92; ctx.drawImage(img, bx + bw / 2 - vx * s, by + bh / 2 - vy * s, fw * s, fh * s); ctx.globalAlpha = 1;
      }
      const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = g; ctx.fillRect(bx, by, bw, bh);
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(198,255,46,0.55)'; ctx.lineWidth = 2 * U; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18 * U); ctx.stroke();
    ctx.strokeStyle = LIME; ctx.lineWidth = 4 * U; const k = 34 * U, o = 10 * U;
    for (const [x, y, sx, sy] of [[bx - o, by - o, 1, 1], [bx + bw + o, by - o, -1, 1], [bx - o, by + bh + o, 1, -1], [bx + bw + o, by + bh + o, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(x, y + sy * k); ctx.lineTo(x, y); ctx.lineTo(x + sx * k, y); ctx.stroke();
    }
    ctx.restore();
    // 右侧编号卡片
    const cards = seg.cards || []; let cur = -1;
    cards.forEach((cd, i) => { if (lt >= cd.at) cur = i; });
    const cx = 868 * U, cw = W - cx - 34 * U, chh = 186 * U, gap = 20 * U;
    cards.forEach((cd, i) => {
      if (lt < cd.at) return;
      const p = ease.out(Math.min(1, (lt - cd.at) / 0.35)), active = i === cur;
      const y = by + i * (chh + gap) + (1 - p) * 20 * U;
      ctx.save(); ctx.globalAlpha *= p * (active ? 1 : 0.55);
      ctx.fillStyle = active ? 'rgba(198,255,46,0.06)' : 'rgba(255,255,255,0.03)'; ctx.strokeStyle = active ? LIME : 'rgba(255,255,255,0.25)'; ctx.lineWidth = (active ? 3 : 1.5) * U;
      ctx.beginPath(); ctx.roundRect(cx, y, cw, chh, 16 * U); ctx.fill(); ctx.stroke();
      const nx = cx + 40 * U, ny = y + 46 * U;
      ctx.fillStyle = active ? LIME : 'rgba(198,255,46,0.6)'; ctx.beginPath(); ctx.arc(nx, ny, 20 * U, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a0e0d'; ctx.font = `900 ${24 * U}px ${THEME.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), nx, ny + 1 * U);
      ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `900 ${38 * U}px ${THEME.font}`; ctx.fillText(cd.title, nx + 36 * U, ny);
      const tw2 = ctx.measureText(cd.title).width; ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = `700 ${24 * U}px ${THEME.font}`; ctx.fillText('·  ' + (cd.sub || ''), nx + 50 * U + tw2, ny + 2 * U);
      (cd.lines || []).forEach((ln, j) => {
        const ly = ny + 52 * U + j * 40 * U;
        ctx.fillStyle = LIME; ctx.beginPath(); ctx.arc(nx + 4 * U, ly, 5 * U, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = `700 ${27 * U}px ${THEME.font}`; ctx.fillText(ln, nx + 24 * U, ly + 1 * U);
      });
      ctx.restore();
    });
    // 底部进度 01 02 03 + 比赛信息
    ctx.save(); const py2 = by + bh + 44 * U;
    cards.forEach((cd, i) => {
      const x = bx + i * 130 * U; ctx.fillStyle = i === cur ? LIME : 'rgba(255,255,255,0.18)'; ctx.fillRect(x, py2, 112 * U, 5 * U);
      ctx.fillStyle = i === cur ? LIME : 'rgba(255,255,255,0.45)'; ctx.font = `800 ${22 * U}px ${THEME.font}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(String(i + 1).padStart(2, '0'), x, py2 + 14 * U);
    });
    if (seg.info) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = `700 ${22 * U}px ${THEME.font}`; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText(seg.info, W - 34 * U, py2 + 10 * U); }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /** 触球爆点（参考视频“碰到了皮球”）：球周围一圈放射短线，弹出后淡出；{type:'burst', center, color?} */
  draw_burst(it, p, et) {
    const { ctx, U } = this; const c = this.resolve(it.center); if (!c) return;
    const [sx, sy] = this.cam.project(c[0], c[1]);
    const k = Math.min(1, et / 0.5), a = 1 - Math.max(0, (et - 0.35) / 0.45); if (a <= 0) return;
    const r0 = (16 + 18 * ease.out(k)) * U, r1 = r0 + (14 + 10 * (1 - k)) * U;
    ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = it.color === 'lime' ? THEME.lime : '#ffffff'; ctx.lineWidth = 3.2 * U; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 6 * U;
    for (let i = 0; i < 9; i++) { const ang = i / 9 * Math.PI * 2 + 0.2; ctx.beginPath(); ctx.moveTo(sx + Math.cos(ang) * r0, sy + Math.sin(ang) * r0 * 0.8); ctx.lineTo(sx + Math.cos(ang) * r1, sy + Math.sin(ang) * r1 * 0.8); ctx.stroke(); }
    ctx.restore();
  }

  /** 方向楔形（参考视频“拨向右侧”）：从脚下指向前进方向的半透明荧光楔形，贴地延伸；{type:'wedge', points:[from,to], color?, w?} */
  draw_wedge(it, p, et) {
    const { ctx, U } = this; const A = this.resolve(it.points[0]), B = this.resolve(it.points[1]); if (!A || !B) return;
    const [ax, ay] = this.cam.project(A[0], A[1]), [bx0, by0] = this.cam.project(B[0], B[1]);
    const k = ease.out(Math.min(1, p * 1.2)), bx = ax + (bx0 - ax) * k, by = ay + (by0 - ay) * k;
    const L = Math.hypot(bx - ax, by - ay); if (L < 2) return;
    const nx = -(by - ay) / L, ny = (bx - ax) / L, w = (it.w ?? 26) * U;
    const col = it.color === 'red' ? '255,74,61' : '198,255,46';
    const g = ctx.createLinearGradient(ax, ay, bx, by); g.addColorStop(0, `rgba(${col},0.05)`); g.addColorStop(1, `rgba(${col},0.75)`);
    ctx.save(); ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(ax + nx * w * 0.25, ay + ny * w * 0.25 * 0.6); ctx.lineTo(bx + nx * w, by + ny * w * 0.6); ctx.lineTo(bx - nx * w, by - ny * w * 0.6); ctx.lineTo(ax - nx * w * 0.25, ay - ny * w * 0.25 * 0.6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(${col},0.9)`; ctx.lineWidth = 2 * U; ctx.beginPath(); ctx.moveTo(bx + nx * w, by + ny * w * 0.6); ctx.lineTo(bx - nx * w, by - ny * w * 0.6); ctx.stroke();
    ctx.restore();
  }

  /** 射门角度扇形（参考视频“压缩了射门角度”）：顶点在持球人，底边是两根门柱；红色半透明 + 虚线边 + 斜纹；{type:'fan', apex, a, b, color?} */
  draw_fan(it, p, et) {
    const { ctx, U } = this; const P0 = this.resolve(it.apex), A = this.resolve(it.a), B = this.resolve(it.b); if (!P0 || !A || !B) return;
    const [px0, py0] = this.cam.project(P0[0], P0[1]); const k = ease.out(Math.min(1, p * 1.1));
    const pa = this.cam.project(A[0], A[1]), pb = this.cam.project(B[0], B[1]);
    const ax = px0 + (pa[0] - px0) * k, ay = py0 + (pa[1] - py0) * k, bx = px0 + (pb[0] - px0) * k, by = py0 + (pb[1] - py0) * k;
    const col = it.color === 'lime' ? '198,255,46' : '255,74,61';
    ctx.save(); ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(ax, ay); ctx.lineTo(bx, by); ctx.closePath();
    ctx.fillStyle = `rgba(${col},0.22)`; ctx.fill(); ctx.save(); ctx.clip();
    ctx.strokeStyle = `rgba(${col},0.35)`; ctx.lineWidth = 2 * U; const step = 14 * U, off = (et * 30 * U) % step;
    for (let x = Math.min(px0, ax, bx) - 400 * U + off; x < Math.max(px0, ax, bx) + 400 * U; x += step) { ctx.beginPath(); ctx.moveTo(x, Math.min(py0, ay, by) - 50 * U); ctx.lineTo(x + 120 * U, Math.max(py0, ay, by) + 50 * U); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = `rgba(${col},0.95)`; ctx.lineWidth = 3 * U; ctx.setLineDash([12 * U, 8 * U]); ctx.lineDashOffset = -et * 20 * U;
    ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(ax, ay); ctx.moveTo(px0, py0); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }

  /** 牵制虚线（参考视频：防守人和持球人之间的虚线）：两点之间流动的虚线，无箭头；{type:'link', a, b, color?} */
  draw_link(it, p, et) {
    const { ctx, U } = this; const A = this.resolve(it.a), B = this.resolve(it.b); if (!A || !B) return;
    const pa = this.cam.project(A[0], A[1]), pb0 = this.cam.project(B[0], B[1]); const k = ease.out(Math.min(1, p * 1.3));
    const pb = [pa[0] + (pb0[0] - pa[0]) * k, pa[1] + (pb0[1] - pa[1]) * k];
    ctx.save(); ctx.strokeStyle = it.color === 'lime' ? THEME.lime : it.color === 'red' || !it.color ? '#ff4a3d' : it.color; ctx.lineWidth = 3 * U; ctx.setLineDash([9 * U, 8 * U]); ctx.lineDashOffset = -et * 24 * U;
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 5 * U; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke(); ctx.restore();
  }

  /** 强调波纹（参考视频：大号同心圆向外扩散）：{type:'pulse', center, r, color?}，r 为像素半径 */
  draw_pulse(it, p, et) {
    const { ctx, U } = this; const c = this.resolve(it.center); if (!c) return;
    const [sx, sy] = this.cam.project(c[0], c[1]); const flat = this.fs.ringFlat || 0.33, R = (it.r ?? 90) * (this.cam.s || 1);
    ctx.save(); ctx.strokeStyle = it.color === 'red' ? '#ff4a3d' : THEME.lime;
    for (let i = 0; i < 3; i++) {
      const q = (et - i * 0.16) / 0.9; if (q < 0 || q > 1) continue;
      ctx.globalAlpha = (1 - q) * 0.9; ctx.lineWidth = (3.2 - i * 0.6) * U;
      ctx.beginPath(); ctx.ellipse(sx, sy, R * (0.35 + 0.65 * ease.out(q)), R * flat * (0.35 + 0.65 * ease.out(q)), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  /** 侧边复盘卡片（定格时侧边淡入）：{type:'sidecards', rows:[{k,v,color?}], at, gap?, side?:'right'|'left'}，屏幕坐标 */
  draw_sidecards(it, p, et) {
    const { ctx, U } = this; const W = this.canvas.width, H = this.canvas.height;
    const rows = it.rows || [], gap = it.gap ?? 0.35, w = (it.w ?? 520) * U, rh = 118 * U, pad = 30 * U;
    const x0 = it.side === 'left' ? pad : W - w - pad, y0 = (it.y ?? (H / 2 - (rows.length * (rh + 18 * U)) / 2) / U) * U;
    rows.forEach((r, i) => {
      const t = et - i * gap; if (t < 0) return;
      const k = ease.out(Math.min(1, t / (it.slide ?? 0.4))), y = y0 + i * (rh + 18 * U), dx = (1 - k) * 40 * U * (it.side === 'left' ? -1 : 1);
      const col = r.dim ? 'rgba(255,255,255,0.55)' : r.color === 'red' ? '#ff4a3d' : THEME.lime;
      ctx.save(); ctx.globalAlpha *= k;
      ctx.fillStyle = it.bg || 'rgba(8,11,10,0.82)'; ctx.strokeStyle = it.border || 'rgba(255,255,255,0.14)'; ctx.lineWidth = (it.borderW ?? 1.5) * U;
      ctx.beginPath(); ctx.roundRect(x0 + dx, y, w, rh, 14 * U); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.fillRect(x0 + dx, y + 16 * U, 6 * U, rh - 32 * U);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillStyle = col; ctx.font = `800 ${26 * U}px ${THEME.font}`; ctx.fillText(r.k, x0 + dx + 30 * U, y + 38 * U);
      ctx.fillStyle = r.dim ? 'rgba(255,255,255,0.78)' : '#fff'; ctx.font = `900 ${36 * U}px ${THEME.font}`; ctx.fillText(r.v, x0 + dx + 30 * U, y + 82 * U);
      ctx.restore();
    });
  }

  /** 圈注（圈出手、袖子、球等局部，不贴地）：屏幕上的正圆，弹出 + 微光；{type:'mark', center, r(像素), color?} */
  draw_mark(it, p, et) {
    const { ctx, U } = this; const c = this.resolve(it.center); if (!c) return;
    const [sx, sy] = this.cam.project(c[0], c[1]); const R = (it.r ?? 60) * (this.cam.s || 1);
    const k = ease.out(Math.min(1, et / 0.25)), r = R * (1.35 - 0.35 * k);
    const col = it.color === 'lime' ? THEME.lime : it.color === 'yellow' ? '#ffd54a' : '#ff3b30';
    ctx.save(); ctx.globalAlpha *= Math.min(1, et / 0.15); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14 * U;
    ctx.lineWidth = 5 * U; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /** 皮球尾巴（参考视频）：球在动时身后拖一条渐隐的亮黄色拖尾。it.keys = 球的像素关键帧 [[原视频秒, x, y], ...] */
  draw_balltail(it, p, et) {
    const { ctx, U } = this; if (this.src == null) return;
    const save = this.src, pts = [];
    const len = it.len ?? 0.32;
    for (let k = 0; k <= 16; k++) { this.src = save - len * (1 - k / 16); if (this.src < it.keys[0][0] || this.src > it.keys[it.keys.length - 1][0]) continue; pts.push(this.cam.project(...this.resolve(it))); }
    this.src = save;
    if (pts.length < 2) return;
    const color = it.color === 'red' ? '255,82,71' : '212,255,58';
    ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = `rgb(${color})`; ctx.shadowBlur = 14 * U;
    for (let k = 1; k < pts.length; k++) {
      const f = k / (pts.length - 1);
      ctx.strokeStyle = `rgba(${color},${0.15 + 0.85 * f})`; ctx.lineWidth = (1.5 + 5.5 * f) * U;
      ctx.beginPath(); ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
    }
    const e = pts[pts.length - 1];
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(e[0], e[1], 4.5 * U, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /** 细线版传球 / 路线（参考视频那种细长发光线）：thin: true */
  draw_pass(it, p, et) {
    if (!it.thin) return super.draw_pass(it, p, et);
    const u = this.U; this.U = u * 0.5;
    try { super.draw_pass(it, p, et); } finally { this.U = u; }
  }

  /** 区域：点位也支持像素关键帧 / 跟踪 id（慢镜头里的虚线空间框、球门发光） */
  draw_zone(it, p, et) {
    const pts = it.points.map((q) => this.resolve(q));
    const { ctx, U } = this;
    if (it.sweep || it.wedge) {
      const color = it.color === 'red' ? '#ff4a3d' : '#c6ff2e';
      const k = ease.out(Math.min(1, p * 1.2));
      const q = [pts[0], [pts[0][0] + (pts[1][0] - pts[0][0]) * k, pts[0][1] + (pts[1][1] - pts[0][1]) * k], [pts[3][0] + (pts[2][0] - pts[3][0]) * k, pts[3][1] + (pts[2][1] - pts[3][1]) * k], pts[3]];
      ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color;
      ctx.globalAlpha *= it.fill ?? (it.wedge ? 0.55 : 0.3); this.path(q, true); ctx.fill(); ctx.globalAlpha /= (it.fill ?? (it.wedge ? 0.55 : 0.3));
      if (!it.wedge) { ctx.lineWidth = 3.4 * U; ctx.setLineDash([12 * U, 8 * U]); ctx.lineDashOffset = -et * 22 * U; ctx.lineCap = 'butt'; this.path(q, true); ctx.stroke(); ctx.setLineDash([]); }
      ctx.restore(); return;
    }
    return super.draw_zone({ ...it, points: pts }, p, et);
  }

  /** 距离标尺：两点之间的双向箭头 + 数字 */
  draw_measure(it, p) {
    const { ctx, U } = this;
    const a = this.resolve(it.a), b = this.resolve(it.b);
    const k = ease.out(p);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const A = [lerp(m[0], a[0], k), lerp(m[1], a[1], k)], B = [lerp(m[0], b[0], k), lerp(m[1], b[1], k)];
    const color = it.color === 'red' ? '#ff5247' : '#d4ff3a';
    const [ax, ay] = this.cam.project(A[0], A[1]), [bx, by] = this.cam.project(B[0], B[1]);
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3.5 * U;
    ctx.shadowColor = color; ctx.shadowBlur = 12 * U;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    for (const [x, y, ox, oy] of [[ax, ay, bx, by], [bx, by, ax, ay]]) {
      const ang = Math.atan2(y - oy, x - ox), s = 14 * U;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x - Math.cos(ang - 0.45) * s, y - Math.sin(ang - 0.45) * s);
      ctx.lineTo(x - Math.cos(ang + 0.45) * s, y - Math.sin(ang + 0.45) * s); ctx.fill();
    }
    ctx.restore();
  }
}
