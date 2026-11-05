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
    this.duration = t;
  }

  resolve(p) { return p; }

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
    const src = lerp(seg.from, seg.to, lt / seg.dur);
    const idx = Math.max(0, Math.min(this.images.frames.length - 1, Math.round((src - this.fs.frameStart) * this.fs.fps)));
    ctx.drawImage(this.images.frames[idx], 0, 0, W, H);
    // 刚从定格恢复时：画面从压暗状态回暖
    if (seg.warm) {
      const a = 1 - prog(lt, 0, 0.5);
      if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${0.3 * a})`; ctx.fillRect(0, 0, W, H); }
    }
  }

  /* ---------- 定格段 ---------- */
  drawFreeze(seg, lt) {
    const { ctx, cam, U } = this;
    const { width: W, height: H } = this.canvas;
    const img = this.images[seg.image];
    const [iw, ih] = [img.naturalWidth, img.naturalHeight];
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
      this.draw_label({ anchor: null, text: o.text, dy: 0, leader: false, screen: [x + 26 * U, y], align: 'left' }, a);
    }
  }

  /** 支持屏幕坐标 / 左对齐的标签（其余沿用引擎的胶囊标签） */
  draw_label(it, p) {
    if (!it.screen) return super.draw_label(it, p);
    const save = this.cam;
    const [x, y] = it.screen;
    const { ctx, U } = this;
    ctx.font = `700 ${(it.size ?? 22) * U}px ${THEME.font}`;
    const w = ctx.measureText(it.text.replace(' · ', '  ·  ')).width + (it.size ?? 22) * U * 1.5;
    const fake = { project: () => [x + w / 2, y, 1] };
    this.cam = fake;
    super.draw_label({ ...it, anchor: [0, 0], dx: 0, dy: 0 }, p);
    this.cam = save;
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
    const text = freeze ? `定格  ${seg.clock}` : '比赛原片';
    ctx.save();
    ctx.font = `700 ${20 * U}px ${THEME.font}`;
    const tw = ctx.measureText(text).width;
    const h = 38 * U, w = tw + 58 * U, x = W - w - 30 * U, y = 52 * U - h / 2;
    ctx.fillStyle = freeze ? THEME.lime : 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = freeze ? THEME.lime : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5 * U;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill(); ctx.stroke();
    const ix = x + 22 * U, iy = 52 * U;
    if (freeze) {
      ctx.fillStyle = THEME.ink;
      ctx.fillRect(ix - 7 * U, iy - 8 * U, 5 * U, 16 * U);
      ctx.fillRect(ix + 2 * U, iy - 8 * U, 5 * U, 16 * U);
    } else {
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 6);
      ctx.fillStyle = `rgba(255,82,71,${pulse})`;
      ctx.beginPath(); ctx.arc(ix, iy, 6 * U, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = freeze ? THEME.ink : THEME.white;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 38 * U, iy + 1 * U);
    ctx.restore();
  }
}
