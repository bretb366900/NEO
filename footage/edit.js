/*
 * NEO 剪辑渲染器：多段比赛原片 + 慢放 + 定格推演，4:3 / 16:9 等任意画幅。
 * - 原片帧按需加载（loader），不一次性载入；
 * - 每段原片可以带自己的镜头跟踪（tracks[name]），光圈 / 轨迹 / 传球线贴住草地；
 * - 定格段沿用 FootageBoard 的定格逻辑（推拉、闪白、聚光、图元）。
 */
import { FootageBoard, frames, lerp, prog } from './footage.js';
import { ease } from '../src/engine.js';

const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

export class EditBoard extends FootageBoard {
  constructor(canvas, script, loader) {
    super(canvas, script, {});
    this.loader = loader;
    this.srcW = script.srcW || 1920;
    this.srcH = script.srcH || 1080;
  }

  render(t) {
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
    for (const seg of this.fs.segments) {
      if (seg.type === 'freeze') add(seg.start, 'freeze');
      if (seg.cutFlash) add(seg.start, 'whoosh', 0.7);
      if (seg.blackOut) add(seg.start + seg.dur - seg.blackOut, 'boom');
      for (const sh of seg.shots || []) {
        const k = this.outTime(seg, sh.kick), n = this.outTime(seg, sh.net);
        if (k > seg.start + 0.02 && k < seg.end) add(k, 'kick');
        if (n > seg.start + 0.02 && n < seg.end - 0.02) add(n, 'net');
      }
      for (const it of seg.items || []) {
        if ((it.dur ?? 0.7) < 0.05) continue;   // 预先显示的复用图元不发声
        const t = seg.start + (it.at ?? 0);
        const kind = { label: 'pop', pass: 'swoosh', run: 'swish', zone: 'sweep', footring: 'ping', ring: 'ping', cross: 'hit', measure: 'tick', ripple: 'ping' }[it.type];
        if (kind) add(t, kind, it.type === 'run' ? 0.5 : 0.8);
      }
    }
    ev.sort((a, b) => a.t - b.t);
    // 同类音效 70ms 内只保留一个，避免叠成噪音
    const out = [];
    for (const e of ev) if (!out.some((o) => o.kind === e.kind && Math.abs(o.t - e.t) < 0.07)) out.push(e);
    return out;
  }

  /** 某个时刻需要的图片 key（渲染前先加载） */
  needs(t) {
    const seg = this.fs.segments[this.segAt(t)];
    if (seg.type === 'freeze') return [seg.image];
    return [this.frameKey(this.srcTime(seg, t - seg.start))];
  }

  frameKey(src) {
    for (const s of this.fs.slow || []) {
      const k = Math.round((src - s.start) * s.fps);
      if (k >= 0 && k < s.count) return `${s.dir}/s${String(k + 1).padStart(4, '0')}.jpg`;
    }
    const i = Math.max(0, Math.min(this.fs.frameCount - 1, Math.round(src * this.fs.fps)));
    return `frames/f${String(i + 1).padStart(5, '0')}.jpg`;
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
    const src = this.srcTime(seg, lt);
    this.src = src;
    const img = this.loader.get(this.frameKey(src));
    const tk = seg.track ? this.trackAt(seg.track, src) : null;
    const view = seg.view ? frames(seg.view, lt) : [this.srcW / 2, this.srcH / 2, 1];
    cam.set(tk ? tk.H : I3, this.srcW, view, this.srcH);
    const [dx, dy] = cam.toScreen(0, 0);
    if (img) ctx.drawImage(img, dx, dy, this.srcW * cam.s, this.srcH * cam.s);
    if (seg.warm) {
      const a = 1 - prog(lt, 0, 0.5);
      if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${0.3 * a})`; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); }
    }
    if (tk && seg.items) {
      this.live = tk.live;
      this.curTrack = seg.track;
      ctx.save();
      this.drawItems(seg, lt, 'under');
      this.drawItems(seg, lt, 'over');
      ctx.restore();
    }
    // 片段之间的硬切加一点点白闪，节奏更利落
    if (seg.cutFlash) {
      const f = prog(lt, 0, 0.12);
      if (f < 1) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - f)})`; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); }
    }
  }

  drawFreeze(seg, lt) {
    // 定格图来自 loader；尺寸为原片尺寸
    this.images[seg.image] = this.loader.get(seg.image);
    seg.calibW = this.srcW;
    const save = this.cam.set.bind(this.cam);
    const srcH = this.srcH;
    this.cam.set = (H, w, v) => save(H, w, v, srcH);
    super.drawFreeze(seg, lt);
    this.cam.set = save;
  }

  /** 轨迹：用本段跟踪数据的历史位置 */
  draw_trail(it, p, et) {
    const T = this.fs.tracks[this.curTrack];
    const pts = [];
    for (let s = it.fromSrc; s <= this.src; s += 1 / T.fps) {
      const q = this.trackAt(this.curTrack, s); if (q && q.live[it.id]) pts.push(q.live[it.id]);
    }
    const cur = this.resolve(it.id); if (cur) pts.push(cur);
    if (pts.length < 2) return;
    this.draw_run({ ...it, points: pts, arrow: it.arrow ?? true }, 1, et);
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
