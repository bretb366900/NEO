/*
 * Tactic Board Motion — 战术板动效引擎
 * 纯 Canvas 2D，无依赖。负责：3D 透视摄像机、球场绘制、球员/足球、
 * 各类战术图元（传球线、跑位箭头、空间区域、包围圈、标签、封锁线）、小地图、字幕。
 *
 * 坐标系：球场 105 x 68 米，原点在中圈。x ∈ [-52.5, 52.5]（左→右），
 * y ∈ [-34, 34]（远端→近端，y 越大越靠近镜头）。
 */

export const PITCH = { L: 105, W: 68 };

export const THEME = {
  bg: '#0a0e0f',
  pitchA: '#111719',
  pitchB: '#141b1d',
  line: 'rgba(214, 226, 226, 0.55)',
  lime: '#d4ff3a',
  limeSoft: 'rgba(212, 255, 58, 0.14)',
  red: '#ff5247',
  blue: '#4aa3ff',
  white: '#f4f7f5',
  ink: '#0b0f10',
  font: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'WenQuanYi Zen Hei', sans-serif",
};

/* ------------------------------------------------------------------ */
/* 缓动与插值                                                            */
/* ------------------------------------------------------------------ */
export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** 关键帧插值：frames = [[t, ...values], ...] */
function sampleFrames(frames, t, fn = ease.inOut) {
  if (t <= frames[0][0]) return frames[0].slice(1);
  const last = frames[frames.length - 1];
  if (t >= last[0]) return last.slice(1);
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i], b = frames[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const k = fn((t - a[0]) / (b[0] - a[0] || 1));
      return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
    }
  }
  return last.slice(1);
}

/** 进度：元素在 at 开始、持续 dur 秒 */
const prog = (t, at = 0, dur = 0.6) => clamp01((t - at) / dur);

/* ------------------------------------------------------------------ */
/* 摄像机：目标点 + 距离 + 俯仰角，透视投影到屏幕                           */
/* ------------------------------------------------------------------ */
export class Camera {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.tx = 0; this.ty = 0; this.dist = 120; this.tilt = 45; this.yaw = 0;
    // 竖屏时适当拉近，避免画面上下大面积留空
    this.focal = h * 1.35 * Math.min(1, Math.sqrt((w / h) / (4 / 3)));
    this.cy = h * 0.53; // 画面中心略偏下，给字幕和标题留空间
  }
  set({ x, y, dist, tilt, yaw = 0 }) {
    this.tx = x; this.ty = y; this.dist = dist; this.tilt = tilt; this.yaw = yaw;
    const th = (tilt * Math.PI) / 180;
    this.s = Math.sin(th); this.c = Math.cos(th);
    const yr = (yaw * Math.PI) / 180;
    this.ys = Math.sin(yr); this.yc = Math.cos(yr);
  }
  /** 地面点 → 屏幕 [sx, sy, scale] */
  project(x, y) {
    let dx = x - this.tx, dy = y - this.ty;
    if (this.yaw) { const rx = dx * this.yc - dy * this.ys; dy = dx * this.ys + dy * this.yc; dx = rx; }
    const depth = Math.max(0.5, this.dist - dy * this.c);
    const k = this.focal / depth;
    return [this.w / 2 + dx * k, this.cy + dy * this.s * k, k];
  }
  /** 屏幕点 → 地面（用于小地图视野框） */
  unproject(sx, sy) {
    let k = (sy - this.cy) / this.focal;
    const minK = -this.s / this.c + 0.02; // 避免越过地平线
    if (k < minK) k = minK;
    const dy = (k * this.dist) / (this.s + k * this.c);
    const depth = this.dist - dy * this.c;
    let dx = ((sx - this.w / 2) * depth) / this.focal;
    let ry = dy;
    if (this.yaw) { const rx = dx * this.yc + ry * this.ys; ry = -dx * this.ys + ry * this.yc; dx = rx; }
    return [dx + this.tx, ry + this.ty];
  }
}

/* ------------------------------------------------------------------ */
/* 路径工具                                                               */
/* ------------------------------------------------------------------ */
function catmull(points, segs = 24) {
  if (points.length < 3) return densify(points, segs);
  const out = [];
  const P = [points[0], ...points, points[points.length - 1]];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let s = 0; s < segs; s++) {
      const t = s / segs, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) =>
        0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
          (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
function densify(points, segs = 24) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++)
    for (let s = 0; s < segs; s++) out.push(lerp2(points[i], points[i + 1], s / segs));
  out.push(points[points.length - 1]);
  return out;
}
/** 二次贝塞尔弧线：bend 为相对弦长的侧向偏移 */
function arc(a, b, bend, segs = 40) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const c = [mx - dy * bend, my + dx * bend];
  const out = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
/** 截取屏幕折线的前 p 比例，可选裁掉起止端（避开球员圆点） */
function cutPolyline(pts, p, trimStart = 0, trimEnd = 0) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = L[L.length - 1];
  const a = Math.min(trimStart, total * 0.3);
  const b = total - Math.min(trimEnd, total * 0.3);
  const end = a + (b - a) * p;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    if (L[i] < a) {
      if (L[i + 1] !== undefined && L[i + 1] >= a) out.push(lerp2(pts[i], pts[i + 1], (a - L[i]) / (L[i + 1] - L[i] || 1)));
      continue;
    }
    if (L[i] <= end) out.push(pts[i]);
    else { out.push(lerp2(pts[i - 1], pts[i], (end - L[i - 1]) / (L[i] - L[i - 1] || 1))); break; }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 渲染器                                                                */
/* ------------------------------------------------------------------ */
export class Board {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{roster: object, scenes: object[], brand?: object}} script
   */
  constructor(canvas, script) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.script = script;
    this.cam = new Camera(canvas.width, canvas.height);
    this.U = Math.min(canvas.height / 1080, canvas.width / 1440); // 以 1440x1080 为基准的尺寸单位
    this.compile();
  }

  /** 预计算场景起止时间、每个场景开始/结束时的球员位置与球的状态 */
  compile() {
    const { scenes, roster } = this.script;
    let t = 0;
    let pos = {};
    for (const id in roster) pos[id] = roster[id].pos.slice();
    let ball = { holder: null, pos: [0, 0] };
    let cam = scenes[0].camera;
    for (const sc of scenes) {
      sc.start = t; sc.end = t + sc.dur; t = sc.end;
      sc.fromPos = { ...pos };
      sc.fromCam = cam;
      sc.fromBall = { ...ball };
      // 计算本场景结束时的位置
      const endPos = { ...pos };
      for (const id in sc.players || {}) {
        const v = sc.players[id];
        endPos[id] = Array.isArray(v[0]) ? v[v.length - 1].slice(1) : v.slice();
      }
      sc.endPos = endPos;
      pos = endPos;
      cam = sc.camera;
      if (sc.ball) {
        const b = sc.ball;
        if (typeof b === 'string') ball = { holder: b, pos: endPos[b] };
        else if (b.to) ball = typeof b.to === 'string' ? { holder: b.to, pos: endPos[b.to] } : { holder: null, pos: b.to };
      } else if (ball.holder) ball = { holder: ball.holder, pos: endPos[ball.holder] };
    }
    this.duration = t;
  }

  sceneAt(t) {
    const S = this.script.scenes;
    for (let i = 0; i < S.length; i++) if (t < S[i].end) return i;
    return S.length - 1;
  }

  /* ---------- 状态求值 ---------- */
  playerPos(sc, id, lt) {
    const morph = sc.morph ?? 0.9;
    const from = sc.fromPos[id];
    const v = sc.players?.[id];
    if (!v) return from;
    if (!Array.isArray(v[0])) return lerp2(from, v, ease.inOut(clamp01(lt / morph)));
    const t0 = v[0][0];
    if (lt < t0) return lerp2(from, v[0].slice(1), ease.inOut(clamp01(lt / t0)));
    return sampleFrames(v, lt);
  }

  resolve(p) {
    if (typeof p === 'string') return this.state.pos[p] || [0, 0];
    return p;
  }

  evalState(t) {
    const S = this.script.scenes;
    const si = this.sceneAt(t);
    const sc = S[si];
    const lt = t - sc.start;
    const pos = {};
    for (const id in this.script.roster) pos[id] = this.playerPos(sc, id, lt);
    this.state = { pos, sc, lt, si };

    // 摄像机：从上一场景镜头平滑过渡 + 可选的场景内关键帧
    const camDur = sc.camDur ?? 1.2;
    const target = sc.cameraFrames ? Object.fromEntries(
      ['x', 'y', 'dist', 'tilt', 'yaw'].map((k, i) => [k, sampleFrames(sc.cameraFrames, lt)[i]])) : sc.camera;
    const from = sc.fromCam;
    const k = ease.inOut(clamp01(lt / camDur));
    const cam = {};
    for (const key of ['x', 'y', 'dist', 'tilt', 'yaw']) cam[key] = lerp(from[key] ?? 0, target[key] ?? 0, k);
    // 轻微的“呼吸”漂移，让画面不死板
    cam.dist *= 1 - 0.012 * Math.sin(t * 0.6);
    cam.x += 0.35 * Math.sin(t * 0.4);
    this.cam.set(cam);

    // 足球
    const b = sc.ball;
    const fb = sc.fromBall;
    let bp;
    if (!b) bp = fb.holder ? pos[fb.holder] : fb.pos;
    else if (typeof b === 'string') bp = pos[b];
    else {
      const from0 = b.from ? this.resolve(b.from) : (fb.holder ? pos[fb.holder] : fb.pos);
      const to = this.resolve(b.to);
      const p = prog(lt, b.at ?? 0, b.dur ?? 0.8);
      bp = p >= 1 && typeof b.to === 'string' ? pos[b.to] : lerp2(from0, to, ease.out(p));
      this.state.ballFlight = p > 0 && p < 1 ? { from: from0, to, p } : null;
    }
    this.state.ball = bp;
  }

  /* ---------- 主渲染 ---------- */
  render(t) {
    t = Math.max(0, Math.min(this.duration - 1e-4, t));
    this.time = t;
    this.evalState(t);
    const { ctx } = this;
    const { width: W, height: H } = this.canvas;
    ctx.save();
    ctx.fillStyle = THEME.bg;
    ctx.fillRect(0, 0, W, H);

    this.drawPitch();

    const { sc, lt, si } = this.state;
    // 上一场景的图元淡出
    const prev = this.script.scenes[si - 1];
    const fadeOut = 0.45;
    if (prev && lt < fadeOut && !sc.keepPrev) {
      ctx.globalAlpha = 1 - lt / fadeOut;
      this.drawItems(prev, prev.dur, 'under');
      ctx.globalAlpha = 1;
    }
    this.drawItems(sc, lt, 'under');
    this.drawPlayers();
    if (prev && lt < fadeOut && !sc.keepPrev) {
      ctx.globalAlpha = 1 - lt / fadeOut;
      this.drawItems(prev, prev.dur, 'over');
      ctx.globalAlpha = 1;
    }
    this.drawItems(sc, lt, 'over');

    this.drawVignette();
    this.drawBrand();
    this.drawMinimap();
    this.drawSubtitle(sc, lt);
    if (sc.flash) this.drawFlash(lt, sc.flash);
    ctx.restore();
  }

  /* ---------- 球场 ---------- */
  path(points, close = false) {
    const { ctx, cam } = this;
    ctx.beginPath();
    points.forEach(([x, y], i) => {
      const [sx, sy] = cam.project(x, y);
      i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy);
    });
    if (close) ctx.closePath();
  }
  groundCircle(cx, cy, r, a0 = 0, a1 = Math.PI * 2, n = 64) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return pts;
  }

  drawPitch() {
    const { ctx, U } = this;
    const hl = PITCH.L / 2, hw = PITCH.W / 2;
    const m = 7; // 场外留边
    // 场外地面
    ctx.fillStyle = '#0d1214';
    this.path([[-hl - m, -hw - m], [hl + m, -hw - m], [hl + m, hw + m], [-hl - m, hw + m]], true);
    ctx.fill();
    // 修剪条纹
    const n = 18;
    for (let i = 0; i < n; i++) {
      const x0 = -hl - m + ((PITCH.L + 2 * m) * i) / n;
      const x1 = -hl - m + ((PITCH.L + 2 * m) * (i + 1)) / n;
      ctx.fillStyle = i % 2 ? THEME.pitchA : THEME.pitchB;
      this.path([[x0, -hw - m], [x1, -hw - m], [x1, hw + m], [x0, hw + m]], true);
      ctx.fill();
    }
    // 白线
    ctx.strokeStyle = THEME.line;
    ctx.lineWidth = 2 * U;
    ctx.lineJoin = 'round';
    const L = (pts, c) => { this.path(pts, c); ctx.stroke(); };
    L([[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]], true);
    L([[0, -hw], [0, hw]]);
    L(this.groundCircle(0, 0, 9.15));
    for (const s of [-1, 1]) {
      const gx = s * hl;
      L([[gx, -20.16], [gx - s * 16.5, -20.16], [gx - s * 16.5, 20.16], [gx, 20.16]]);
      L([[gx, -9.16], [gx - s * 5.5, -9.16], [gx - s * 5.5, 9.16], [gx, 9.16]]);
      // 禁区弧
      const ang = Math.acos(5.5 / 9.15);
      const base = s > 0 ? Math.PI : 0;
      L(this.groundCircle(gx - s * 11, 0, 9.15, base - ang, base + ang, 24));
      // 球门
      L([[gx, -3.66], [gx + s * 2, -3.66], [gx + s * 2, 3.66], [gx, 3.66]]);
      // 点球点
      this.dot([gx - s * 11, 0], 0.25, THEME.line);
    }
    this.dot([0, 0], 0.3, THEME.line);
    // 角球弧
    for (const [cx, cy, a] of [[-hl, -hw, 0], [hl, -hw, Math.PI / 2], [hl, hw, Math.PI], [-hl, hw, -Math.PI / 2]])
      L(this.groundCircle(cx, cy, 1, a, a + Math.PI / 2, 8));
  }

  dot(p, r, color) {
    const [sx, sy, k] = this.cam.project(p[0], p[1]);
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(sx, sy, Math.max(1.2, r * k), 0, Math.PI * 2);
    this.ctx.fill();
  }

  /* ---------- 球员 ---------- */
  radius(k) {
    // 球员圆点：随透视缩放，但限制在可读范围
    return Math.max(7 * this.U, Math.min(26 * this.U, 0.95 * k));
  }

  drawPlayers() {
    const { ctx, U } = this;
    const { pos, sc, lt } = this.state;
    const roster = this.script.roster;
    const focus = new Set(sc.focus || []);
    const halo = new Set(sc.halo || []);
    const dim = sc.dim === 'all' ? null : new Set(sc.dim || []);
    const keepBright = new Set(sc.bright || []);
    const morph = sc.morph ?? 0.9;
    const prevDim = this.script.scenes[this.state.si - 1]?.dim;

    // 由远及近排序，近处覆盖远处
    const ids = Object.keys(pos).sort((a, b) => pos[a][1] - pos[b][1]);
    for (const id of ids) {
      const p = pos[id];
      const info = roster[id];
      const [sx, sy, k] = this.cam.project(p[0], p[1]);
      const r = this.radius(k);
      const isDim = sc.dim === 'all' ? !keepBright.has(id) : dim.has(id);
      const wasDim = prevDim === 'all' || (Array.isArray(prevDim) && prevDim.includes(id));
      let a = isDim ? 0.32 : 1;
      if (wasDim !== isDim) a = lerp(isDim ? 1 : 0.32, a, clamp01(lt / morph));
      ctx.globalAlpha *= a;
      const color = info.team === 'home' ? THEME.lime : THEME.red;

      // 高亮呼吸光圈
      if (focus.has(id) || halo.has(id)) {
        const ap = ease.out(prog(lt, 0.2, 0.5));
        const pulse = (Math.sin(this.time * 4) + 1) / 2;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2 * U;
        ctx.globalAlpha *= ap;
        ctx.beginPath();
        ctx.arc(sx, sy, r * (1.55 + 0.12 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha *= 0.25 + 0.25 * (1 - pulse);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx, sy, r * (1.9 + 0.5 * pulse), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha /= ap || 1;
      }

      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 14 * U;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (info.num != null && r > 9 * U) {
        ctx.fillStyle = THEME.ink;
        ctx.font = `800 ${Math.round(r * 0.95)}px ${THEME.font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(info.num), sx, sy + r * 0.05);
      }
      ctx.globalAlpha /= a || 1;
    }
    ctx.textAlign = 'left';

    // 足球
    const b = this.state.ball;
    if (b) {
      const holder = Object.keys(pos).find((id) => pos[id] === b);
      const [sx, sy, k] = this.cam.project(b[0] + (holder ? -1.3 : 0), b[1] + (holder ? 0.9 : 0));
      ctx.fillStyle = THEME.white;
      ctx.shadowColor = 'rgba(255,255,255,0.8)';
      ctx.shadowBlur = 8 * U;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(3.5 * U, 0.38 * k), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  /* ---------- 战术图元 ---------- */
  drawItems(sc, lt, layer) {
    for (const it of sc.items || []) {
      const lay = (it.type === 'spotlight' || it.type === 'focus') ? 'pre' : ['label', 'cross', 'tag', 'namecard', 'sidecards', 'mark'].includes(it.type) ? 'over' : 'under';
      if (lay !== layer) continue;
      const at = it.at ?? 0;
      if (lt < at) continue;
      let alpha = 1;
      if (it.until != null) alpha = 1 - prog(lt, it.until, 0.35);
      if (alpha <= 0) continue;
      this.ctx.save();
      this.ctx.globalAlpha *= alpha;
      const p = prog(lt, at, it.dur ?? 0.7);
      const fn = this['draw_' + it.type];
      if (fn) fn.call(this, it, p, lt - at);
      this.ctx.restore();
    }
  }

  worldPath(it) {
    const pts = it.points.map((p) => this.resolve(p));
    if (it.bend) return arc(pts[0], pts[pts.length - 1], it.bend);
    return it.curve ? catmull(pts) : densify(pts, 16);
  }

  strokeScreen(pts) {
    const { ctx } = this;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }

  arrowHead(pts, color, size) {
    if (pts.length < 2) return;
    const { ctx } = this;
    const a = pts[pts.length - 1];
    let b = pts[pts.length - 2];
    for (let i = pts.length - 2; i >= 0; i--) {
      b = pts[i];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > size) break;
    }
    const ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(a[0] + Math.cos(ang) * size * 0.4, a[1] + Math.sin(ang) * size * 0.4);
    ctx.lineTo(a[0] + Math.cos(ang + 2.6) * size, a[1] + Math.sin(ang + 2.6) * size);
    ctx.lineTo(a[0] + Math.cos(ang - 2.6) * size, a[1] + Math.sin(ang - 2.6) * size);
    ctx.closePath();
    ctx.fill();
  }

  /** 发光实线传球（逐渐“画”出来） */
  draw_pass(it, p) {
    const { ctx, U } = this;
    const color = it.color ? THEME[it.color] || it.color : THEME.lime;
    const scr = this.worldPath(it).map(([x, y]) => this.cam.project(x, y));
    const trim = 22 * U;
    const pts = cutPolyline(scr, ease.inOut(p), typeof it.points[0] === 'string' ? trim : 0,
      typeof it.points[it.points.length - 1] === 'string' ? trim : 0);
    if (pts.length < 2) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 22 * U;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = 9 * U;
    this.strokeScreen(pts);
    ctx.restore();
    ctx.lineWidth = 4.5 * U;
    this.strokeScreen(pts);
    if (it.arrow !== false) this.arrowHead(pts, color, 17 * U);
    // 节点小环
    if (it.nodes) {
      for (const n of it.nodes) {
        const w = this.resolve(n);
        const [sx, sy] = this.cam.project(w[0], w[1]);
        ctx.strokeStyle = color; ctx.lineWidth = 3 * U;
        ctx.beginPath(); ctx.arc(sx, sy, 11 * U, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(sx, sy, 5 * U, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /** 虚线跑位箭头（流动虚线） */
  draw_run(it, p, et) {
    const { ctx, U } = this;
    const color = it.color ? THEME[it.color] || it.color : THEME.lime;
    const scr = this.worldPath(it).map(([x, y]) => this.cam.project(x, y));
    const trim = 22 * U;
    const pts = cutPolyline(scr, ease.out(p), typeof it.points[0] === 'string' ? trim : 0,
      typeof it.points[it.points.length - 1] === 'string' ? trim : 0);
    if (pts.length < 2) return;
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = (it.width ?? 3.5) * U;
    ctx.setLineDash([12 * U, 9 * U]);
    ctx.lineDashOffset = -et * 30 * U;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 * U;
    this.strokeScreen(pts);
    ctx.restore();
    ctx.setLineDash([]);
    if (it.arrow !== false) this.arrowHead(pts, color, 14 * U);
  }

  /** 虚线框空间区域 */
  draw_zone(it, p, et) {
    const { ctx, U } = this;
    const color = it.color ? THEME[it.color] || it.color : THEME.lime;
    const pts = it.points;
    const k = ease.out(p);
    // 从中心向外展开
    const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
    const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
    const sp = pts.map(([x, y]) => [lerp(cx, x, 0.85 + 0.15 * k), lerp(cy, y, 0.85 + 0.15 * k)]);
    ctx.globalAlpha *= k;
    ctx.fillStyle = color;
    ctx.save();
    ctx.globalAlpha *= it.fill ?? 0.1;
    this.path(sp, true);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = color;
    ctx.globalAlpha *= 0.85;
    ctx.lineWidth = 2 * U;
    ctx.setLineDash([10 * U, 8 * U]);
    ctx.lineDashOffset = -et * 14 * U;
    this.path(sp, true);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** 地面虚线圆（包围圈），扫掠出现，缓慢旋转 */
  draw_ring(it, p, et) {
    const { ctx, U } = this;
    const color = it.color ? THEME[it.color] || it.color : THEME.red;
    const c = this.resolve(it.center);
    const r = it.r * (it.shrink ? lerp(1.6, 1, ease.inOut(p)) : 1);
    const sweep = Math.PI * 2 * ease.out(p);
    const rot = et * 0.4;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3 * U;
    ctx.setLineDash([12 * U, 10 * U]);
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 * U;
    this.path(this.groundCircle(c[0], c[1], r, rot, rot + sweep, 90));
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);
    if (it.fill) {
      ctx.fillStyle = color;
      ctx.globalAlpha *= it.fill * ease.out(p);
      this.path(this.groundCircle(c[0], c[1], r), true);
      ctx.fill();
    }
  }

  /** 地面扩散波纹（强调某个点） */
  draw_ripple(it, p, et) {
    const { ctx, U } = this;
    const color = it.color ? THEME[it.color] || it.color : THEME.lime;
    const c = this.resolve(it.center);
    for (let i = 0; i < 3; i++) {
      const q = ((et * 0.8 + i / 3) % 1);
      ctx.strokeStyle = color;
      ctx.globalAlpha = (1 - q) * 0.8 * Math.min(1, p * 3);
      ctx.lineWidth = 2.5 * U;
      this.path(this.groundCircle(c[0], c[1], (it.r ?? 4) * (0.3 + q)), true);
      ctx.stroke();
    }
  }

  /** 封锁的出球线路：蓝色虚线 + 红色 X */
  draw_lane(it, p, et) {
    const { ctx, U } = this;
    const a = this.resolve(it.from), b = this.resolve(it.to);
    const scr = densify([a, b], 20).map(([x, y]) => this.cam.project(x, y));
    const pts = cutPolyline(scr, ease.out(p), 20 * U, 20 * U);
    ctx.strokeStyle = THEME.blue;
    ctx.lineWidth = 3 * U;
    ctx.setLineDash([9 * U, 8 * U]);
    ctx.lineDashOffset = -et * 20 * U;
    this.strokeScreen(pts);
    ctx.setLineDash([]);
    if (it.block != null) {
      const bp = prog(et, it.block, 0.35);
      if (bp > 0) {
        const m = lerp2(a, b, it.blockAt ?? 0.6);
        const [sx, sy] = this.cam.project(m[0], m[1]);
        this.cross(sx, sy, ease.outBack(bp));
      }
    }
  }

  cross(sx, sy, s) {
    const { ctx, U } = this;
    const r = 14 * U * s;
    ctx.save();
    ctx.strokeStyle = THEME.red;
    ctx.lineWidth = 5 * U;
    ctx.lineCap = 'round';
    ctx.shadowColor = THEME.red;
    ctx.shadowBlur = 12 * U;
    ctx.beginPath();
    ctx.moveTo(sx - r, sy - r); ctx.lineTo(sx + r, sy + r);
    ctx.moveTo(sx + r, sy - r); ctx.lineTo(sx - r, sy + r);
    ctx.stroke();
    ctx.restore();
  }

  draw_cross(it, p) {
    const w = this.resolve(it.pos);
    const [sx, sy] = this.cam.project(w[0], w[1]);
    this.cross(sx, sy, ease.outBack(p));
  }

  /**
   * 胶囊标签。text 中用 “ · ” 分隔：前半段为主色，后半段为白色。
   * anchor 可以是球员 id 或坐标；dx/dy 为屏幕偏移（以 1080p 像素计）。
   */
  draw_label(it, p) {
    const { ctx, U } = this;
    const color = it.color ? THEME[it.color] || it.color : THEME.lime;
    const w = this.resolve(it.anchor);
    const [ax, ay] = this.cam.project(w[0], w[1]);
    const x = ax + (it.dx ?? 0) * U, y = ay + (it.dy ?? -42) * U;
    const fs = (it.size ?? 22) * U;
    ctx.font = `700 ${fs}px ${THEME.font}`;
    const parts = it.text.split(' · ');
    const sep = '  ·  ';
    const widths = parts.map((s) => ctx.measureText(s).width);
    const sepW = parts.length > 1 ? ctx.measureText(sep).width : 0;
    const tw = widths.reduce((s, v) => s + v, 0) + sepW * (parts.length - 1);
    const padX = fs * 0.75, h = fs * 1.75;
    const s = ease.outBack(p);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha *= clamp01(p * 2);
    // 引线
    if (it.leader !== false && (it.dy ?? -42) !== 0) {
      ctx.strokeStyle = color;
      ctx.globalAlpha *= 0.6;
      ctx.lineWidth = 1.5 * U;
      ctx.beginPath();
      ctx.moveTo(0, Math.sign(it.dy ?? -42) * -h / 2);
      ctx.lineTo((ax - x) / s * 0.55, (ay - y) / s * 0.55);
      ctx.stroke();
      ctx.globalAlpha /= 0.6;
    }
    const bw = tw + padX * 2;
    ctx.fillStyle = it.solid ? color : 'rgba(10, 14, 15, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2 * U;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12 * U;
    roundRect(ctx, -bw / 2, -h / 2, bw, h, h / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    let cx = -tw / 2;
    parts.forEach((str, i) => {
      ctx.fillStyle = it.solid ? THEME.ink : i === 0 ? color : THEME.white;
      ctx.fillText(str, cx, fs * 0.05);
      cx += widths[i];
      if (i < parts.length - 1) {
        ctx.fillStyle = it.solid ? THEME.ink : THEME.white;
        ctx.fillText(sep, cx, fs * 0.05);
        cx += sepW;
      }
    });
    ctx.restore();
  }

  /* ---------- 叠加层 ---------- */
  drawVignette() {
    const { ctx } = this;
    const { width: W, height: H } = this.canvas;
    const g = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, H * 0.95);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const top = ctx.createLinearGradient(0, 0, 0, H * 0.2);
    top.addColorStop(0, 'rgba(6,9,10,0.9)');
    top.addColorStop(1, 'rgba(6,9,10,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, H * 0.2);
  }

  drawBrand() {
    const { ctx, U } = this;
    const b = this.script.brand || { name: 'Tactic Lab', tag: '战术板深度解析' };
    const x = 42 * U, y = 52 * U;
    ctx.save();
    ctx.strokeStyle = THEME.lime;
    ctx.lineWidth = 3.5 * U;
    ctx.beginPath(); ctx.arc(x, y, 14 * U, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = THEME.lime;
    // 五边形球心
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 6 * U, y + Math.sin(a) * 6 * U);
    }
    ctx.fill();
    ctx.font = `800 ${24 * U}px ${THEME.font}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = THEME.white;
    ctx.fillText(b.name, x + 26 * U, y + 1 * U);
    const nw = ctx.measureText(b.name).width;
    ctx.fillStyle = 'rgba(244,247,245,0.55)';
    ctx.fillRect(x + 38 * U + nw, y - 10 * U, 2 * U, 20 * U);
    ctx.font = `600 ${19 * U}px ${THEME.font}`;
    ctx.fillStyle = 'rgba(244,247,245,0.85)';
    ctx.fillText(b.tag, x + 50 * U + nw, y + 1 * U);
    ctx.restore();
  }

  drawMinimap() {
    const { ctx, U, cam } = this;
    const { width: W } = this.canvas;
    const mw = 270 * U, mh = mw * (PITCH.W / PITCH.L) + 16 * U;
    const x0 = W - mw - 26 * U, y0 = 20 * U;
    const pad = 8 * U;
    const pw = mw - pad * 2, ph = mh - pad * 2;
    const M = (x, y) => [x0 + pad + ((x + PITCH.L / 2) / PITCH.L) * pw, y0 + pad + ((y + PITCH.W / 2) / PITCH.W) * ph];
    ctx.save();
    ctx.fillStyle = 'rgba(14, 20, 18, 0.85)';
    ctx.strokeStyle = 'rgba(212,255,58,0.55)';
    ctx.lineWidth = 2 * U;
    roundRect(ctx, x0, y0, mw, mh, 10 * U);
    ctx.fill(); ctx.stroke();
    // 视野框
    ctx.save();
    ctx.beginPath(); ctx.rect(x0 + pad, y0 + pad, pw, ph); ctx.clip();
    const { width: CW, height: CH } = this.canvas;
    const corners = [[0, CH * 0.12], [CW, CH * 0.12], [CW, CH], [0, CH]].map(([sx, sy]) => M(...cam.unproject(sx, sy)));
    ctx.fillStyle = 'rgba(212,255,58,0.16)';
    ctx.strokeStyle = 'rgba(212,255,58,0.7)';
    ctx.lineWidth = 1.5 * U;
    ctx.beginPath(); corners.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    // 场地线
    ctx.strokeStyle = 'rgba(214,226,226,0.5)';
    ctx.lineWidth = 1.2 * U;
    const R = (ax, ay, bx, by) => { const [a, b] = M(ax, ay), [c, d] = M(bx, by); ctx.strokeRect(a, b, c - a, d - b); };
    R(-52.5, -34, 52.5, 34);
    R(-52.5, -20.16, -36, 20.16); R(36, -20.16, 52.5, 20.16);
    R(-52.5, -9.16, -47, 9.16); R(47, -9.16, 52.5, 9.16);
    ctx.beginPath(); ctx.moveTo(...M(0, -34)); ctx.lineTo(...M(0, 34)); ctx.stroke();
    const [ccx, ccy] = M(0, 0);
    ctx.beginPath(); ctx.arc(ccx, ccy, (9.15 / PITCH.L) * pw, 0, Math.PI * 2); ctx.stroke();
    // 本场景的传球 / 跑位
    const { sc, lt } = this.state;
    for (const it of sc.items || []) {
      if (!['pass', 'run'].includes(it.type) || lt < (it.at ?? 0)) continue;
      const pts = cutPolyline(this.worldPath(it).map((q) => M(q[0], q[1])), ease.out(prog(lt, it.at ?? 0, it.dur ?? 0.7)));
      ctx.strokeStyle = it.color === 'red' ? THEME.red : THEME.lime;
      ctx.lineWidth = (it.type === 'pass' ? 2 : 1.3) * U;
      ctx.setLineDash(it.type === 'run' ? [3 * U, 3 * U] : []);
      this.strokeScreen(pts);
      ctx.setLineDash([]);
    }
    // 球员
    for (const id in this.state.pos) {
      const [a, b] = M(...this.state.pos[id]);
      ctx.fillStyle = this.script.roster[id].team === 'home' ? THEME.lime : THEME.red;
      ctx.beginPath(); ctx.arc(a, b, 3.2 * U, 0, Math.PI * 2); ctx.fill();
    }
    const bp = this.state.ball;
    if (bp) {
      const [a, b] = M(...bp);
      ctx.strokeStyle = THEME.lime; ctx.lineWidth = 1.5 * U;
      ctx.beginPath(); ctx.arc(a, b, 6 * U, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  /** 字幕：[[关键词]] 高亮为荧光绿 */
  drawSubtitle(sc, lt) {
    if (!sc.subtitle) return;
    const { ctx, U } = this;
    const { width: W, height: H } = this.canvas;
    const lines = Array.isArray(sc.subtitle) ? sc.subtitle : [{ at: 0, text: sc.subtitle }];
    let cur = null;
    for (const l of lines) if (lt >= l.at) cur = l;
    if (!cur) return;
    const p = prog(lt, cur.at, 0.3);
    const fs = 40 * U;
    ctx.save();
    ctx.font = `900 ${fs}px ${THEME.font}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const segs = cur.text.split(/(\[\[.*?\]\])/).filter(Boolean).map((s) =>
      s.startsWith('[[') ? { s: s.slice(2, -2), hi: true } : { s, hi: false });
    const tw = segs.reduce((acc, g) => acc + ctx.measureText(g.s).width, 0);
    let x = W / 2 - tw / 2;
    const y = H - 52 * U + (1 - ease.out(p)) * 12 * U;
    ctx.globalAlpha *= p;
    for (const g of segs) {
      ctx.lineWidth = 7 * U;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineJoin = 'round';
      ctx.strokeText(g.s, x, y);
      ctx.fillStyle = g.hi ? THEME.lime : THEME.white;
      ctx.fillText(g.s, x, y);
      x += ctx.measureText(g.s).width;
    }
    ctx.restore();
  }

  drawFlash(lt, cfg) {
    const { ctx } = this;
    const at = cfg.at ?? 0;
    const p = prog(lt, at, cfg.dur ?? 0.6);
    if (p <= 0 || p >= 1) return;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.55;
    ctx.fillStyle = cfg.color || THEME.lime;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
