/*
 * NEO 定格推演渲染器
 * 比赛原片 + 定格画面；战术图元按标定得到的单应矩阵贴在真实草地上。
 * 复用 src/engine.js 中 Board 的图元绘制（pass / run / zone / ring / ripple / label …）。
 */
import { Board, THEME, ease } from '../src/engine.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, at = 0, dur = 0.6) => clamp01((t - at) / dur);

/** 关键帧插值：[[t, ...values]] */
function frames(fr, t) {
  if (t <= fr[0][0]) return fr[0].slice(1);
  for (let i = 0; i < fr.length - 1; i++) {
    const a = fr[i], b = fr[i + 1];
    if (t <= b[0]) {
      const k = ease.inOut((t - a[0]) / (b[0] - a[0] || 1));
      return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
    }
  }
  return fr[fr.length - 1].slice(1);
}

/** 摄像机：球场(米) →(H)→ 原图像素 →(视图推拉)→ 画布像素 */
class FootageCam {
  constructor(w, h) { this.w = w; this.h = h; }
  set(H, imgW, view) {
    this.H = H; this.imgW = imgW;
    this.z = Math.max(1, view[2]);
    this.s = (this.w / imgW) * this.z;
    // 视图不能推出原图边界（否则露黑边）
    const imgH = (imgW * this.h) / this.w;
    const hw = this.w / 2 / this.s, hh = this.h / 2 / this.s;
    this.cx = Math.min(imgW - hw, Math.max(hw, view[0]));
    this.cy = Math.min(imgH - hh, Math.max(hh, view[1]));
  }
  toScreen(px, py) {
    return [(px - this.cx) * this.s + this.w / 2, (py - this.cy) * this.s + this.h / 2];
  }
  img(x, y) {
    const H = this.H;
    const w = H[2][0] * x + H[2][1] * y + H[2][2];
    return [(H[0][0] * x + H[0][1] * y + H[0][2]) / w, (H[1][0] * x + H[1][1] * y + H[1][2]) / w];
  }
  project(x, y) {
    const [sx, sy] = this.toScreen(...this.img(x, y));
    const [ax, ay] = this.toScreen(...this.img(x + 0.5, y));
    const [bx, by] = this.toScreen(...this.img(x - 0.5, y));
    return [sx, sy, Math.hypot(ax - bx, ay - by)];
  }
}

export class FootageBoard extends Board {
  constructor(canvas, script, images) {
    super(canvas, { roster: {}, scenes: [{ dur: 1, camera: { x: 0, y: 0, dist: 100, tilt: 45 } }] });
    this.fs = script;
    this.images = images;
    this.cam = new FootageCam(canvas.width, canvas.height);
    let t = 0;
    for (const seg of script.segments) { seg.start = t; t += seg.dur; seg.end = t; }
    // 跟踪数据：足球在接球后不再单独跟踪，沿用最后位置
    if (script.track) {
      let last = null;
      for (const f of script.track.frames) { if (f.ball) last = f.ball; else f.ball = last; }
    }
    this.duration = t;
  }

  resolve(p) {
    if (typeof p === 'string') return (this.live && this.live[p]) || [0, 0];
    return p;
  }

  /** 原片段：局部时间 → 原视频时间（支持变速曲线 ramp） */
  srcTime(seg, lt) {
    if (!seg.ramp) return lerp(seg.from, seg.to, lt / seg.dur);
    const r = seg.ramp;
    for (let i = 0; i < r.length - 1; i++) {
      if (lt <= r[i + 1][0]) return lerp(r[i][1], r[i + 1][1], (lt - r[i][0]) / (r[i + 1][0] - r[i][0]));
    }
    return r[r.length - 1][1];
  }
  speedAt(seg, lt) {
    const d = 0.05;
    return (this.srcTime(seg, Math.min(seg.dur, lt + d)) - this.srcTime(seg, Math.max(0, lt - d))) / (2 * d);
  }

  /** 跟踪数据：在原视频时间 src 处插值得到 H 与各目标位置 */
  trackAt(src) {
    const T = this.fs.track;
    const j = (src - T.start) * T.fps;
    const a = Math.max(0, Math.min(T.frames.length - 1, Math.floor(j)));
    const b = Math.min(T.frames.length - 1, a + 1);
    const k = Math.max(0, Math.min(1, j - a));
    const A = T.frames[a], B = T.frames[b];
    const H = A.H.map((row, r) => row.map((v, c) => lerp(v, B.H[r][c], k)));
    const pt = (id) => {
      if (!A[id] && !B[id]) return null;
      if (!A[id]) return B[id]; if (!B[id]) return A[id];
      return [lerp(A[id][0], B[id][0], k), lerp(A[id][1], B[id][1], k)];
    };
    return { H, kdb: pt('kdb'), ball: pt('ball') };
  }

  segAt(t) {
    const S = this.fs.segments;
    for (let i = 0; i < S.length; i++) if (t < S[i].end) return i;
    return S.length - 1;
  }

  render(t) {
    t = Math.max(0, Math.min(this.duration - 1e-4, t));
    this.time = t;
    const { ctx } = this;
    const { width: W, height: H } = this.canvas;
    const si = this.segAt(t);
    const seg = this.fs.segments[si];
    const lt = t - seg.start;
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    if (seg.type === 'play') this.drawPlay(seg, lt);
    else this.drawFreeze(seg, lt);

    this.drawChrome(seg, lt);
    // 字幕使用全局时间（与口播对齐）
    this.drawSubtitle({ subtitle: this.fs.subtitles }, t);
    // 结尾淡出
    const fo = this.fs.fadeOut;
    if (fo && t > this.duration - fo) {
      ctx.fillStyle = `rgba(0,0,0,${(t - (this.duration - fo)) / fo})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  /* ---------- 原片段 ---------- */
  drawPlay(seg, lt) {
    const { ctx } = this;
    const { width: W, height: H } = this.canvas;
    const src = this.srcTime(seg, lt);
    this.src = src;
    const slow = this.images.slow;
    let img;
    if (slow && src >= this.fs.slowStart && src <= this.fs.slowStart + (slow.length - 1) / this.fs.slowFps) {
      img = slow[Math.round((src - this.fs.slowStart) * this.fs.slowFps)];
    } else {
      const idx = Math.max(0, Math.min(this.images.frames.length - 1, Math.round((src - this.fs.frameStart) * this.fs.fps)));
      img = this.images.frames[idx];
    }
    ctx.drawImage(img, 0, 0, W, H);
    if (seg.warm) {
      const a = 1 - prog(lt, 0, 0.5);
      if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${0.3 * a})`; ctx.fillRect(0, 0, W, H); }
    }
    // 跟踪图元：镜头在动，线条按逐帧标定贴住草地
    if (seg.items && this.fs.track && src >= this.fs.track.start - 0.01) {
      const tk = this.trackAt(src);
      this.live = { kdb: tk.kdb, ball: tk.ball };
      this.cam.set(tk.H, this.fs.track.imgW, [W / 2, H / 2, 1]);
      ctx.save();
      this.drawItems(seg, lt, 'under');
      this.drawItems(seg, lt, 'over');
      ctx.restore();
    }
  }

  /** 脚下光圈：实心光晕 + 实线内圈 + 旋转虚线外圈，贴地 */
  draw_footring(it, p, et) {
    const { ctx, U } = this;
    const c = this.resolve(it.center);
    if (!c) return;
    const color = THEME[it.color || 'lime'];
    const r = (it.r ?? 1.3) * (0.6 + 0.4 * ease.outBack(p));
    const pulse = (Math.sin(this.time * 5) + 1) / 2;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, p * 2);
    // 光晕
    ctx.fillStyle = color;
    ctx.globalAlpha *= 0.22 + 0.12 * pulse;
    this.path(this.groundCircle(c[0], c[1], r * 1.05), true);
    ctx.fill();
    ctx.globalAlpha /= 0.22 + 0.12 * pulse;
    // 内圈
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14 * U;
    ctx.lineWidth = 3.2 * U;
    this.path(this.groundCircle(c[0], c[1], r), true);
    ctx.stroke();
    // 外圈：旋转虚线
    ctx.lineWidth = 2.2 * U;
    ctx.setLineDash([10 * U, 8 * U]);
    const rot = et * 1.2;
    this.path(this.groundCircle(c[0], c[1], r * (1.45 + 0.08 * pulse), rot, rot + Math.PI * 2, 72));
    ctx.stroke();
    ctx.restore();
  }

  /** 跟随足球生长的传球线：起点固定，终点 = 当前球的位置 */
  draw_ballpass(it, p, et) {
    const b = this.resolve('ball');
    if (!b) return;
    const end = it.until != null && this.live ? b : b;
    this.draw_pass({ ...it, points: [it.from, end], arrow: it.arrow ?? true }, 1, et);
    const [sx, sy] = this.cam.project(it.from[0], it.from[1]);
    const { ctx, U } = this;
    ctx.save();
    ctx.strokeStyle = THEME.lime; ctx.lineWidth = 3 * U;
    ctx.beginPath(); ctx.arc(sx, sy, 9 * U, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /** 持球推进轨迹：把跟踪到的历史位置画成流动虚线 */
  draw_trail(it, p, et) {
    const T = this.fs.track;
    const pts = [];
    const s0 = it.fromSrc, s1 = this.src;
    for (let s = s0; s <= s1; s += 1 / T.fps) { const q = this.trackAt(s)[it.id]; if (q) pts.push(q); }
    const cur = this.resolve(it.id); if (cur) pts.push(cur);
    if (pts.length < 2) return;
    this.draw_run({ ...it, points: pts, arrow: false }, 1, et);
  }

  /* ---------- 定格段 ---------- */
  drawFreeze(seg, lt) {
    const { ctx, cam, U } = this;
    const { width: W, height: H } = this.canvas;
    const img = this.images[seg.image];
    // 标定坐标基于原图尺寸（1920×1440）；AI 放大后的大图按同一逻辑尺寸绘制
    const iw = seg.calibW || 1920, ih = (iw * img.naturalHeight) / img.naturalWidth;
    // 推拉：关键帧 + 进入定格时的“顿一下”放大
    const v = frames(seg.view, lt);
    const punch = 1 + 0.035 * ease.out(prog(lt, 0, 0.35));
    const exitK = seg.exit ? prog(lt, seg.dur - 0.35, 0.35) : 0;
    v[2] *= lerp(punch, 1, exitK) ;
    cam.set(seg.H, iw, v);

    // 调色：定格后轻微去饱和、压暗，突出线条
    const g = ease.out(prog(lt, 0.05, 0.4)) * (1 - exitK);
    ctx.save();
    ctx.filter = `saturate(${1 - 0.3 * g}) brightness(${1 - 0.12 * g}) contrast(${1 + 0.06 * g})`;
    const [dx, dy] = cam.toScreen(0, 0);
    ctx.drawImage(img, dx, dy, iw * cam.s, ih * cam.s);
    ctx.restore();

    this.drawSpots(seg, lt, exitK);

    const lineAlpha = 1 - exitK;
    ctx.save();
    ctx.globalAlpha = lineAlpha;
    this.drawItems(seg, lt, 'under');
    this.drawOffscreen(seg, lt);
    this.drawItems(seg, lt, 'over');
    ctx.restore();

    // 进入定格的闪白
    const f = prog(lt, 0, 0.22);
    if (f < 1) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - f)})`; ctx.fillRect(0, 0, W, H); }
    // 取景框角标
    this.drawCorners(ease.out(prog(lt, 0.1, 0.4)) * (1 - exitK));
  }

  /** 聚光：整体压暗，只留几个人亮（屏幕空间椭圆，覆盖整个人） */
  drawSpots(seg, lt, exitK) {
    const { ctx, cam } = this;
    const { width: W, height: H } = this.canvas;
    const live = (seg.spots || []).filter((s) => lt >= s.at && (s.until == null || lt < s.until + 0.4));
    if (!live.length) return;
    let dim = 0;
    for (const s of live) {
      const a = ease.out(prog(lt, s.at, 0.45)) * (s.until != null ? 1 - prog(lt, s.until, 0.4) : 1);
      dim = Math.max(dim, a);
    }
    dim *= 1 - exitK;
    if (dim <= 0) return;
    ctx.save();
    ctx.filter = `blur(${16 * this.U}px)`;
    ctx.beginPath();
    ctx.rect(-50, -50, W + 100, H + 100);
    for (const s of live) {
      const a = ease.out(prog(lt, s.at, 0.45)) * (s.until != null ? 1 - prog(lt, s.until, 0.4) : 1);
      if (a <= 0.02) continue;
      const [sx, sy] = cam.project(s.pos[0], s.pos[1]);
      const h = (s.h ?? 150) * cam.s;
      const rx = h * 0.55 * (0.6 + 0.4 * a), ry = h * 0.8 * (0.6 + 0.4 * a);
      ctx.moveTo(sx + rx, sy - h * 0.42);
      ctx.ellipse(sx, sy - h * 0.42, rx, ry, 0, 0, Math.PI * 2, true);
    }
    ctx.fillStyle = `rgba(0, 0, 0, ${0.5 * dim})`;
    ctx.fill('evenodd');
    ctx.restore();
  }

  /** 画面外球员提示：贴在画面边缘的箭头 + 标签 */
  drawOffscreen(seg, lt) {
    const { ctx, U } = this;
    const { height: H } = this.canvas;
    for (const o of seg.offscreen || []) {
      if (lt < o.at) continue;
      let a = ease.out(prog(lt, o.at, 0.4));
      if (o.until != null) a *= 1 - prog(lt, o.until, 0.35);
      if (a <= 0) continue;
      const pulse = (Math.sin(this.time * 5) + 1) / 2;
      const x = 34 * U + pulse * 6 * U, y = o.y * U;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = THEME.lime;
      ctx.shadowColor = THEME.lime;
      ctx.shadowBlur = 16 * U;
      ctx.beginPath();
      ctx.moveTo(x - 18 * U, y);
      ctx.lineTo(x + 8 * U, y - 16 * U);
      ctx.lineTo(x + 8 * U, y + 16 * U);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      this.draw_label({ text: o.text, leader: false, screen: [x + 30 * U, y + 50 * U] }, a);
    }
  }

  /**
   * 手机优先的标注（替代胶囊标签）：
   *   左侧强调竖条 + 上行球员名（主色）+ 下行关键词（白色特粗大字，黑描边 + 阴影），
   *   引线连到球员头顶。出场：竖条先长出，文字从左往右擦出。
   * text 用 “ · ” 分成两行；没有 “ · ” 时只有一行大字。
   */
  draw_label(it, p) {
    const { ctx, U } = this;
    const { width: W } = this.canvas;
    const color = THEME[it.color || 'lime'] || it.color;
    let ax, ay, x, y;
    if (it.screen) { [x, y] = it.screen; ax = null; }
    else {
      const w = this.resolve(it.anchor);
      [ax, ay] = this.cam.project(w[0], w[1]);
      x = ax + (it.dx ?? 0) * U; y = ay + (it.dy ?? -150) * U;
    }
    const parts = it.text.split(' · ');
    const two = parts.length > 1;
    const fsTop = 42 * U, fsMain = (it.size ?? 62) * U;
    const top = two ? parts[0] : null, main = two ? parts[1] : parts[0];
    ctx.save();
    ctx.font = `900 ${fsMain}px ${THEME.font}`;
    const wMain = ctx.measureText(main).width;
    ctx.font = `800 ${fsTop}px ${THEME.font}`;
    const wTop = top ? ctx.measureText(top).width : 0;
    const blockW = Math.max(wMain, wTop) + 26 * U;
    const blockH = (two ? fsTop * 1.15 : 0) + fsMain * 1.1;
    // 文字块的左上角：默认以 (x, y) 为块的底部中心；超出画面时推回来
    let bx = it.screen ? x : x - blockW / 2;
    const below = !it.screen && (it.dy ?? -150) > 0;
    let by = below ? y : y - blockH;
    bx = Math.max(28 * U, Math.min(W - blockW - 28 * U, bx));
    by = Math.max(140 * U, by);
    const k1 = ease.out(Math.min(1, p / 0.35));          // 竖条
    const k2 = ease.out(Math.max(0, Math.min(1, (p - 0.2) / 0.8)));  // 文字擦出
    ctx.globalAlpha *= Math.min(1, p * 3);

    // 引线：从球员头顶到竖条底部
    if (ax != null && it.leader !== false) {
      const hx = ax, hy = below ? ay + 8 * U : ay - (it.head ?? 125) * (this.cam.s || 1);
      const ex = bx, ey = below ? by : by + blockH;
      ctx.strokeStyle = color; ctx.lineWidth = 3 * U;
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6 * U;
      ctx.beginPath(); ctx.moveTo(hx, hy);
      ctx.lineTo(hx + (ex - hx) * k1, hy + (ey - hy) * k1); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(hx, hy, 6 * U, 0, Math.PI * 2); ctx.fill();
    }
    // 竖条
    ctx.shadowColor = color; ctx.shadowBlur = 14 * U;
    ctx.fillStyle = color;
    const barH = blockH * k1;
    ctx.fillRect(bx, by + blockH - barH, 9 * U, barH);
    ctx.shadowBlur = 0;
    // 文字擦出
    ctx.beginPath(); ctx.rect(bx + 14 * U, by - 20 * U, (blockW + 20 * U) * k2, blockH + 40 * U); ctx.clip();
    const tx = bx + 22 * U;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    let cy = by;
    if (top) {
      cy += fsTop;
      ctx.font = `800 ${fsTop}px ${THEME.font}`;
      ctx.lineWidth = 7 * U; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(top, tx, cy);
      ctx.fillStyle = color; ctx.fillText(top, tx, cy);
      cy += fsTop * 0.15;
    }
    cy += fsMain * 0.98;
    ctx.font = `900 ${fsMain}px ${THEME.font}`;
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18 * U; ctx.shadowOffsetY = 4 * U;
    ctx.lineWidth = 10 * U; ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.strokeText(main, tx, cy);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = it.color === 'red' ? '#fff' : THEME.white;
    ctx.fillText(main, tx, cy);
    ctx.restore();
  }

  /** 字幕：手机观看，放大加粗，[[关键词]] 高亮 */
  drawSubtitle(sc, lt) {
    if (!sc.subtitle) return;
    const { ctx, U } = this;
    const { width: W, height: H } = this.canvas;
    let cur = null;
    for (const l of sc.subtitle) if (lt >= l.at) cur = l;
    if (!cur) return;
    const p = prog(lt, cur.at, 0.18);
    const fs = 64 * U;
    ctx.save();
    ctx.font = `900 ${fs}px ${THEME.font}`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    const segs = cur.text.split(/(\[\[.*?\]\])/).filter(Boolean).map((t) =>
      t.startsWith('[[') ? { t: t.slice(2, -2), hi: true } : { t, hi: false });
    let total = segs.reduce((a, g) => a + ctx.measureText(g.t).width, 0);
    const maxW = W - 80 * U;
    const sc_ = total > maxW ? maxW / total : 1;
    ctx.translate(W / 2, H - 92 * U + (1 - ease.out(p)) * 10 * U);
    ctx.scale(sc_, sc_);
    ctx.globalAlpha *= p;
    let x = -total / 2;
    for (const g of segs) {
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 16 * U; ctx.shadowOffsetY = 4 * U;
      ctx.lineWidth = 12 * U; ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.strokeText(g.t, x, 0);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = g.hi ? THEME.lime : THEME.white;
      ctx.fillText(g.t, x, 0);
      x += ctx.measureText(g.t).width;
    }
    ctx.restore();
  }

  drawCorners(a) {
    if (a <= 0) return;
    const { ctx, U } = this;
    const { width: W, height: H } = this.canvas;
    const m = 22 * U, L = 46 * U, top = 128 * U, bot = H - 104 * U;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = THEME.lime;
    ctx.lineWidth = 3 * U;
    ctx.beginPath();
    ctx.moveTo(m, top + L); ctx.lineTo(m, top); ctx.lineTo(m + L, top);
    ctx.moveTo(W - m - L, top); ctx.lineTo(W - m, top); ctx.lineTo(W - m, top + L);
    ctx.moveTo(m, bot - L); ctx.lineTo(m, bot); ctx.lineTo(m + L, bot);
    ctx.moveTo(W - m - L, bot); ctx.lineTo(W - m, bot); ctx.lineTo(W - m, bot - L);
    ctx.stroke();
    ctx.restore();
  }

  /** 顶部栏：盖住原视频水印，放 NEO 品牌和状态标记 */
  drawChrome(seg, lt) {
    const { ctx, U } = this;
    const { width: W } = this.canvas;
    const g = ctx.createLinearGradient(0, 0, 0, 150 * U);
    g.addColorStop(0, 'rgba(6,9,10,0.96)');
    g.addColorStop(0.68, 'rgba(6,9,10,0.9)');
    g.addColorStop(1, 'rgba(6,9,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 150 * U);
    this.drawBrand();
    // 右上角状态标记
    const freeze = seg.type === 'freeze';
    const sp = freeze ? 1 : this.speedAt(seg, lt);
    const slowmo = !freeze && sp < 0.85;
    const text = freeze ? `定格  ${seg.clock}` : slowmo ? `慢放  ${sp.toFixed(1)}×` : '比赛原片';
    ctx.save();
    ctx.font = `800 ${26 * U}px ${THEME.font}`;
    const tw = ctx.measureText(text).width;
    const h = 48 * U, w = tw + 64 * U, x = W - w - 30 * U, y = 54 * U - h / 2;
    ctx.fillStyle = freeze ? THEME.lime : 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = freeze ? THEME.lime : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5 * U;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill(); ctx.stroke();
    const ix = x + 24 * U, iy = 54 * U;
    if (freeze) {
      ctx.fillStyle = THEME.ink;
      ctx.fillRect(ix - 7 * U, iy - 8 * U, 5 * U, 16 * U);
      ctx.fillRect(ix + 2 * U, iy - 8 * U, 5 * U, 16 * U);
    } else if (slowmo) {
      ctx.fillStyle = THEME.lime;
      ctx.beginPath(); ctx.moveTo(ix - 7 * U, iy - 8 * U); ctx.lineTo(ix + 1 * U, iy); ctx.lineTo(ix - 7 * U, iy + 8 * U); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ix + 1 * U, iy - 8 * U); ctx.lineTo(ix + 9 * U, iy); ctx.lineTo(ix + 1 * U, iy + 8 * U); ctx.fill();
    } else {
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 6);
      ctx.fillStyle = `rgba(255,82,71,${pulse})`;
      ctx.beginPath(); ctx.arc(ix, iy, 6 * U, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = freeze ? THEME.ink : THEME.white;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 42 * U, iy + 1 * U);
    ctx.restore();
  }
}
