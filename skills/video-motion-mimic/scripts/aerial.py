#!/usr/bin/env python3
"""
真实俯视（无人机视角）定格：把一张已标定的远景帧，从转播机位“升”到高俯视，停留讲解，再降回原机位。
画面全部来自真实比赛帧：草地 = 去掉球员后的真实草地（画外部分按真实草纹 + 标准白线补齐），
球员 = 原帧抠像，按脚下接地点放回球场位置，以面向镜头的立板方式透视绘制。

用法:
  python3 aerial.py <项目目录> <config.json>            # 渲染全部镜头
  python3 aerial.py <项目目录> <config.json> --info SRC # 打印某帧所有球员的球场坐标（选目标点用）

config.json:
{
  "calib": "KA.json",          # calibrate.py 输出（H + camera），标定帧 calibSrc
  "calibSrc": 21.6,
  "track": "tA",               # 可选：画面跟踪（参考像素 → 当前帧像素），用于换算其他时刻的单应
  "feet": {"cr": "crA", "ma": "maA"},   # 可选：data.json feet 里的脚下关键帧，抠像时用来定接地点 / 拆分粘连
  "shots": [
    {"name": "aer1", "src": 21.2, "dur": 3.59,
     "still": 0.25, "rise": 0.85, "back": 0.6,      # 停住 / 升起 / 降回（秒）
     "target": [-40, 2], "elev": 62, "azim": 0,     # 俯视目标点（球场米）、俯角（度）、绕目标水平旋转（度）
     "width": 34, "dist": 60, "drift": 4}           # 俯视时画面横向覆盖（米，1920 宽）、相机距离、停留时缓慢旋转（度）
  ]
}
输出: <项目>/<name>/f00001.jpg… (30fps) 和 <项目>/aerial.json
      { name: { t0:0, fps:30, H:[每帧 球场→像素], count, players:{id:[x,y]}, blobs:[...] } }
"""
import sys, os, json, math
import numpy as np, cv2
from scipy.optimize import least_squares

W, HH, FPS = 1920, 1080, 30


# ---------- 相机 ----------
def cam_P(p):
    """p = [cx,cy,cz,tx,ty,f,roll] → 3x4 投影矩阵（与 calibrate.py camera_H 同约定）"""
    cx_, cy_, cz, tx, ty, f, roll = p
    C = np.array([cx_, cy_, cz], float); T = np.array([tx, ty, 0.0])
    fwd = T - C; fwd /= np.linalg.norm(fwd)
    up = np.array([0, 0, 1.0])
    right = np.cross(up, fwd); right /= np.linalg.norm(right)
    down = np.cross(right, fwd)
    cr, sr = math.cos(roll), math.sin(roll)
    r_ = cr * right + sr * down; d_ = -sr * right + cr * down
    R = np.stack([r_, d_, fwd])
    K = np.array([[f, 0, W / 2], [0, f, HH / 2], [0, 0, 1]])
    return K @ np.c_[R, -R @ C], r_, C


def P_to_H(P):
    Hm = P[:, [0, 1, 3]]
    return Hm / Hm[2, 2]


def proj(P, X):
    X = np.atleast_2d(np.asarray(X, float))
    if X.shape[1] == 2: X = np.c_[X, np.zeros(len(X))]
    q = np.c_[X, np.ones(len(X))] @ P.T
    return q[:, :2] / q[:, 2:3], q[:, 2]


def hmap(Hm, pts):
    pts = np.atleast_2d(np.asarray(pts, float))
    q = np.c_[pts, np.ones(len(pts))] @ Hm.T
    return q[:, :2] / q[:, 2:3]


def to_sph(p):
    C = np.array(p[:3]); T = np.array([p[3], p[4], 0.0]); v = C - T
    d = np.linalg.norm(v)
    return dict(t=np.array(p[3:5], float), d=d, e=math.degrees(math.asin(v[2] / d)),
                a=math.degrees(math.atan2(v[1], v[0])), f=p[5], roll=p[6])


def from_sph(s):
    e, a = math.radians(s['e']), math.radians(s['a'])
    C = s['t'][0] + s['d'] * math.cos(e) * math.cos(a), s['t'][1] + s['d'] * math.cos(e) * math.sin(a), s['d'] * math.sin(e)
    return [C[0], C[1], C[2], s['t'][0], s['t'][1], s['f'], s['roll']]


def fit_camera(H0, cam0):
    """转播机位位置固定：只拟合 目标点 / 焦距 / roll，使相机单应与 H0 一致"""
    gx, gy = np.meshgrid(np.linspace(-52.5, -10, 18), np.linspace(-30, 30, 16))
    G = np.c_[gx.ravel(), gy.ravel()]
    img = hmap(H0, G)
    ok = (img[:, 0] > -200) & (img[:, 0] < W + 200) & (img[:, 1] > -200) & (img[:, 1] < HH + 200)
    G, img = G[ok], img[ok]
    C = cam0[:3]

    def res(q):
        P, _, _ = cam_P([*C, q[0], q[1], q[2], q[3]])
        return (proj(P, G)[0] - img).ravel()
    q0 = np.array(cam0[3:7], float)
    r = least_squares(res, q0, x_scale=[1, 1, 100, 0.01])
    return [*C, *r.x], float(np.median(np.abs(r.fun)))


# ---------- 球场线 ----------
def pitch_lines():
    L = []
    seg = lambda a, b, n=60: np.linspace(a, b, n)
    L.append(seg([-52.5, -34], [-52.5, 34])); L.append(seg([-52.5, 34], [0, 34])); L.append(seg([-52.5, -34], [0, -34]))
    L.append(seg([0, -34], [0, 34]))
    for x, w in [(-36, 20.16), (-47, 9.16)]:
        L.append(np.array([[-52.5, -w], [x, -w], [x, w], [-52.5, w]]))
    a = math.acos(5.5 / 9.15)
    L.append(np.array([[-41.5 + 9.15 * math.cos(t), 9.15 * math.sin(t)] for t in np.linspace(-a, a, 40)]))
    L.append(np.array([[9.15 * math.cos(t), 9.15 * math.sin(t)] for t in np.linspace(0, 2 * math.pi, 120)]))
    L.append(np.array([[-41.5 + 0.05 * math.cos(t), 0.05 * math.sin(t)] for t in np.linspace(0, 2 * math.pi, 8)]))
    return [np.array(l, float) for l in L]


def densify(l, step=0.5):
    out = [l[0]]
    for a, b in zip(l[:-1], l[1:]):
        n = max(1, int(np.linalg.norm(b - a) / step))
        out += [a + (b - a) * k / n for k in range(1, n + 1)]
    return np.array(out)


LINES = [densify(l) for l in pitch_lines()]


def draw_lines(img, P, color, width_m=0.12, alpha=1.0):
    over = img.copy()
    for l in LINES:
        q, w = proj(P, l)
        good = w > 0.5
        if good.sum() < 2: continue
        q = q[good]
        mid = l[good][len(q) // 2]
        a, _ = proj(P, [mid]); b, _ = proj(P, [mid + [0.5 * width_m, 0]]); c, _ = proj(P, [mid + [0, 0.5 * width_m]])
        th = max(1, int(round(2 * max(np.linalg.norm(b - a), np.linalg.norm(c - a)))))
        cv2.polylines(over, [np.round(q * 8).astype(np.int32)], False, color, th, cv2.LINE_AA, shift=3)
    return cv2.addWeighted(over, alpha, img, 1 - alpha, 0) if alpha < 1 else over


def draw_goal(img, P, ppm):
    """3D 球门：门柱 + 横梁 + 网（在合成区域里补上真实帧里被拉伸的球门）"""
    gl, hw, gh, dp = -52.5, 3.66, 2.44, 2.0
    th = max(2, int(0.12 * ppm))
    out = img.copy()
    net = []
    for y in np.linspace(-hw, hw, 13):
        net.append([[gl, y, gh], [gl - dp, y, gh * 0.6], [gl - dp, y, 0]])
    for z in np.linspace(0, gh * 0.6, 5):
        net.append([[gl - dp, -hw, z], [gl - dp, hw, z]])
    for x in np.linspace(gl, gl - dp, 5):
        u = (gl - x) / dp
        net.append([[x, -hw, gh * (1 - 0.4 * u)], [x, hw, gh * (1 - 0.4 * u)]])
    for l in net:
        q, w = proj(P, np.array(l, float))
        if (w > 0).all():
            cv2.polylines(out, [np.round(q * 8).astype(np.int32)], False, (215, 220, 220), max(1, th // 3), cv2.LINE_AA, shift=3)
    out = cv2.addWeighted(out, 0.3, img, 0.7, 0)
    frame = [[gl, -hw, 0], [gl, -hw, gh], [gl, hw, gh], [gl, hw, 0]]
    q, w = proj(P, np.array(frame, float))
    if (w > 0).all():
        cv2.polylines(out, [np.round(q * 8).astype(np.int32)], False, (250, 252, 252), th, cv2.LINE_AA, shift=3)
    return out


# ---------- 抠像 ----------
def extract(img, H0, P0, feet_pts):
    """返回 背景草地（球员已修补） 和 球员立板列表"""
    Hinv = np.linalg.inv(H0)
    # 白线遮罩
    lm = np.zeros(img.shape[:2], np.uint8)
    lm = draw_lines(lm[..., None].repeat(3, 2), P0, (255, 255, 255), width_m=0.3)[..., 0]
    lm = cv2.dilate((lm > 0).astype(np.uint8), np.ones((5, 5), np.uint8))
    # 区域：球场内、去掉顶部广告和台标
    yy, xx = np.mgrid[0:HH, 0:W]
    pc = hmap(Hinv, np.c_[xx.ravel(), yy.ravel()]).reshape(HH, W, 2)
    roi = (pc[..., 0] > -53.0) & (np.abs(pc[..., 1]) < 34.5) & (yy > 112)
    roi &= ~((xx > 1560) & (yy < 175))
    med = cv2.medianBlur(img, 41).astype(np.int16)
    dist = np.abs(img.astype(np.int16) - med).sum(2)
    lm_wide = draw_lines(np.zeros_like(img), P0, (255, 255, 255), width_m=2.0)[..., 0] > 0
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    whitish = (hsv[..., 1] < 70) & (hsv[..., 2] > 140)
    lm_n = lm.astype(bool)
    lm = lm | (lm_wide & whitish)
    Hh_, Ss_, Vv_ = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    colored = (((Hh_ < 22) | (Hh_ > 88)) & (Ss_ > 60)) | ((Vv_ < 50) & (dist > 25))
    hi = ((dist > 60) | colored) & roi & (lm == 0) & ~whitish
    hi = cv2.morphologyEx(hi.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    lo = ((dist > 34) | colored) & roi
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(hi, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 13))), 8)
    # 合并上下叠在一起的碎块（被白线隔开的上半身 / 腿）
    par = list(range(n))
    def fd(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    ids = [i for i in range(1, n) if st[i][4] >= 40]
    for i in ids:
        for j in ids:
            if j <= i: continue
            xi, yi, wi, hi_, _ = st[i]; xj, yj, wj, hj, _ = st[j]
            ox = min(xi + wi, xj + wj) - max(xi, xj)
            gap = max(yi, yj) - min(yi + hi_, yj + hj)
            if ox > 0.45 * min(wi, wj) and gap < 0.3 * max(hi_, hj):
                bot = max(yi + hi_, yj + hj); top = min(yi, yj)
                cxm = (max(xi, xj) + min(xi + wi, xj + wj)) / 2
                X = hmap(Hinv, [[cxm, bot]])[0]
                q0, _ = proj(P0, [[X[0], X[1], 0]]); q1, _ = proj(P0, [[X[0], X[1], 2.0]])
                if bot - top <= 1.1 * (q0[0][1] - q1[0][1]):
                    par[fd(j)] = fd(i)
    # 跟踪球员：脚点上方一人大小范围内的碎块都并进来（深色球衣在阴影草地上容易碎）
    for f in feet_pts:
        X = hmap(Hinv, [[f[1], f[2]]])[0]
        q0, _ = proj(P0, [[X[0], X[1], 0]]); q1, _ = proj(P0, [[X[0], X[1], 2.0]]); q2, _ = proj(P0, [[X[0] + 0.9, X[1], 0]])
        ph = q0[0][1] - q1[0][1]; pw = max(abs(q2[0][0] - q0[0][0]), 0.35 * ph)
        near = [i for i in ids if abs(st[i][0] + st[i][2] / 2 - f[1]) < pw and f[2] - ph < st[i][1] + st[i][3] / 2 < f[2] + 12]
        for i in near[1:]: par[fd(i)] = fd(near[0])
    groups = {}
    for i in ids: groups.setdefault(fd(i), []).append(i)
    blobs = []
    full_mask = np.zeros((HH, W), np.uint8)
    for g in groups.values():
        gm = np.isin(lab, g)
        ys_, xs_ = np.nonzero(gm)
        x, y, w, h = xs_.min(), ys_.min(), xs_.max() - xs_.min() + 1, ys_.max() - ys_.min() + 1
        a = len(ys_)
        if a < 60 or h < 8: continue
        pd = 12
        x, y = max(0, x - pd), max(0, y - pd); w, h = min(W - x, w + 2 * pd), min(HH - y, h + 2 * pd)
        comp = gm[y:y + h, x:x + w]
        seed = comp & hi[y:y + h, x:x + w].astype(bool)
        lo_s = lo[y:y + h, x:x + w]
        m1 = (lo_s & (~lm_n[y:y + h, x:x + w] | colored[y:y + h, x:x + w])).astype(np.uint8)
        nn, ll = cv2.connectedComponents(m1, connectivity=8)
        keep = np.unique(ll[seed & (m1 > 0)]); keep = keep[keep > 0]
        m1 = np.isin(ll, keep)
        m2 = cv2.morphologyEx(m1.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))).astype(bool)
        m = m1 | (m2 & lo_s)
        ff = np.pad((~m).astype(np.uint8), 1, constant_values=1); cv2.floodFill(ff, None, (0, 0), 2)
        m = m | (ff[1:-1, 1:-1] == 1)   # 填内部空洞
        if m.sum() < 25: continue
        # 细长条（白线残留）丢掉
        er = cv2.erode(m.astype(np.uint8), np.ones((5, 5), np.uint8)).sum()
        if er < 0.12 * m.sum(): continue
        dtm = cv2.distanceTransform(np.pad(m.astype(np.uint8), 1), cv2.DIST_L2, 3).max()
        if max(h, w) > 40 and dtm < 6.5: continue
        sub = hsv[y:y + h, x:x + w][m]
        if ((sub[:, 1] < 110) & (sub[:, 2] > 110)).mean() > 0.6: continue   # 白线 / 弧线残留
        m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        rows = np.where(m.any(1))[0]; cols = np.where(m.any(0))[0]
        y0, y1, x0, x1 = y + rows[0], y + rows[-1] + 1, x + cols[0], x + cols[-1] + 1
        mm = np.zeros((HH, W), np.uint8); mm[y:y + h, x:x + w] = m
        # 粘连拆分：框里有多个跟踪脚点时按最近脚点分
        inside = [f for f in feet_pts if x0 - 15 <= f[1] <= x1 + 15 and y0 <= f[2] <= y1 + 25]
        parts = [(mm, None)]
        if len(inside) >= 2:
            ys, xs = np.nonzero(mm)
            d = np.stack([np.abs(xs - f[1]) + 0.3 * np.abs(ys - f[2]) for f in inside])
            k = d.argmin(0)
            parts = []
            for j, f in enumerate(inside):
                pm = np.zeros((HH, W), np.uint8); pm[ys[k == j], xs[k == j]] = 1
                parts.append((pm, f))
        elif len(inside) == 1:
            parts = [(mm, inside[0])]
        for pm, f in parts:
            ys, xs = np.nonzero(pm)
            if len(ys) < 20: continue
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            hgt = y1 - y0
            if f is not None:
                foot = np.array([f[1], max(f[2], y1 - 4)], float); fid = f[0]
            else:
                low = ys >= y1 - max(3, 0.12 * hgt)
                foot = np.array([xs[low].mean(), y1 - 1], float); fid = None
            X = hmap(Hinv, [foot])[0]
            if X[0] < -52.2 or abs(X[1]) > 34.5: continue
            # 身高（米）：头顶像素 → 在 X 上方多高
            a3 = P0[2, 0] * X[0] + P0[2, 1] * X[1] + P0[2, 3]; b3 = P0[2, 2]
            a2 = P0[1, 0] * X[0] + P0[1, 1] * X[1] + P0[1, 3]; b2 = P0[1, 2]
            v = y0; hm = (a2 - v * a3) / (v * b3 - b2)
            hm = float(np.clip(hm, 0.15, 2.3))
            q0, _ = proj(P0, [X]); q1, _ = proj(P0, [[X[0], X[1], hm]])
            pad = 3
            cx0, cy0, cx1, cy1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(HH, y1 + pad)
            alpha = cv2.GaussianBlur((pm[cy0:cy1, cx0:cx1] * 255).astype(np.uint8), (3, 3), 0)
            rgba = np.dstack([img[cy0:cy1, cx0:cx1], alpha])
            blobs.append(dict(id=fid, pos=[float(X[0]), float(X[1])], h=hm, foot=foot.tolist(),
                              box=[int(cx0), int(cy0), int(cx1), int(cy1)], top_px=float(q1[0][1]), foot_px=float(q0[0][1]),
                              rgba=rgba, area=int(len(ys))))
            full_mask |= pm
    if os.environ.get('AERIAL_DEBUG'):
        dbg = img.copy(); dbg[full_mask > 0] = (dbg[full_mask > 0] * 0.4 + np.array([255, 0, 255]) * 0.6).astype(np.uint8)
        for b in blobs:
            x0, y0, x1, y1 = b['box']; cv2.rectangle(dbg, (x0, y0), (x1, y1), (0, 255, 255), 1)
            cv2.circle(dbg, tuple(int(v) for v in b['foot']), 4, (0, 0, 255), -1)
            cv2.putText(dbg, f"{b['h']:.1f}", (x0, y0 - 3), 0, 0.5, (0, 255, 255), 1)
        cv2.imwrite(os.environ['AERIAL_DEBUG'], dbg)
    hole = cv2.dilate(full_mask, np.ones((11, 11), np.uint8))
    # 跟踪球员框里压在白线上的白色（短裤 / 球袜）也补掉，补完再按标定重画白线
    relin = np.zeros((HH, W), np.uint8)
    for b in blobs:
        if not b['id']: continue
        x0, y0, x1, y1 = b['box']
        sub = whitish[y0:y1, x0:x1] & lm_n[y0:y1, x0:x1]
        relin[y0:y1, x0:x1] |= cv2.dilate(sub.astype(np.uint8), np.ones((9, 9), np.uint8))
    hole |= relin
    bg = cv2.inpaint(img, hole, 6, cv2.INPAINT_TELEA)
    if relin.any():
        lines_img = draw_lines(bg.copy(), P0, tuple(int(c) for c in np.percentile(img[lm_n & roi & whitish], 60, axis=0)), 0.12)
        rm = cv2.GaussianBlur(cv2.dilate(relin, np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 2)[..., None]
        bg = (lines_img * rm + bg * (1 - rm)).astype(np.uint8)
    return bg, blobs, roi, pc


def grass_profile(bg, pc, roi, P0=None):
    """沿球场 x 方向的草纹颜色（真实条纹），用于补画外区域"""
    xs = np.arange(-60, 5, 0.25)
    hsv = cv2.cvtColor(bg, cv2.COLOR_BGR2HSV)
    inner = np.zeros(roi.shape, bool); inner[40:-40, 40:-40] = True
    inner &= cv2.erode(roi.astype(np.uint8), np.ones((31, 31), np.uint8)) > 0
    if P0 is not None:
        inner &= draw_lines(np.zeros_like(bg), P0, (255, 255, 255), width_m=1.6)[..., 0] == 0
    sel = inner & (np.abs(pc[..., 1]) < 30) & ~((hsv[..., 1] < 90) & (hsv[..., 2] > 120))
    px = pc[..., 0][sel]; col = bg[sel].astype(np.float32)
    idx = np.clip(((px + 60) / 0.25).astype(int), 0, len(xs) - 1)
    cnt = np.bincount(idx, minlength=len(xs))
    prof = np.stack([np.bincount(idx, col[:, c], minlength=len(xs)) for c in range(3)], 1)
    have = cnt > 1500
    prof[have] /= cnt[have, None]
    obs = np.where(have)[0]
    lum = prof[obs].mean(1)
    # 估计条纹周期（米）
    period = None
    if len(obs) > 60:
        l = lum - lum.mean()
        ac = np.correlate(l, l, 'full')[len(l) - 1:]
        lo, hi = int(6 / 0.25), min(len(ac) - 1, int(16 / 0.25))
        if hi > lo:
            k = lo + int(np.argmax(ac[lo:hi])); period = k * 0.25
    lo_i, hi_i = obs.min(), obs.max()
    mean = prof[obs].mean(0)
    for i in range(len(xs)):
        if have[i]: continue
        if period:
            n = int(round(period / 0.25)); j = i
            while j < lo_i: j += n
            while j > hi_i: j -= n
            prof[i] = prof[j] if (lo_i <= j <= hi_i and have[j]) else mean
        else:
            prof[i] = mean
    prof = cv2.GaussianBlur(prof[None], (1, 5), 0)[0]
    return xs, prof, period


def synth_plate(Hm, prof_x, prof, scale=0.5):
    w, h = int(W * scale), int(HH * scale)
    yy, xx = np.mgrid[0:h, 0:w]
    S = np.diag([1 / scale, 1 / scale, 1])
    Hi = np.linalg.inv(Hm) @ S
    q = np.c_[xx.ravel(), yy.ravel(), np.ones(w * h)] @ Hi.T
    X = (q[:, 0] / q[:, 2]).reshape(h, w); Y = (q[:, 1] / q[:, 2]).reshape(h, w)
    idx = np.clip(((X + 60) / 0.25).astype(int), 0, len(prof_x) - 1)
    out = prof[idx]
    outside = (X < -54) | (np.abs(Y) > 36)
    out[outside] *= 0.82
    out = cv2.resize(out.astype(np.float32), (W, HH), interpolation=cv2.INTER_LINEAR)
    rng = np.random.default_rng(7)
    out += rng.normal(0, 2.2, out.shape).astype(np.float32)
    return np.clip(out, 0, 255).astype(np.uint8)


# ---------- 画出来的球员（俯视立体小人） ----------
SKIN = (118, 150, 196); HAIR = (32, 30, 34); SHOE = (246, 248, 248); SHOE_EDGE = (150, 155, 155)


def kit_colors(rgba):
    """从抠像里取球衣 / 短裤颜色"""
    h = rgba.shape[0]
    a = rgba[..., 3] > 200
    def med(r0, r1):
        sub = rgba[int(h * r0):int(h * r1)][..., :3][a[int(h * r0):int(h * r1)]]
        return tuple(int(c) for c in np.median(sub, 0)) if len(sub) > 10 else None
    def med_sat(r0, r1):   # 球衣取饱和度高的像素（避开阴影 / 白色号码）
        sub = rgba[int(h * r0):int(h * r1)][..., :3][a[int(h * r0):int(h * r1)]]
        if len(sub) < 10: return None
        hs = cv2.cvtColor(sub[None].astype(np.uint8), cv2.COLOR_BGR2HSV)[0]
        sel = hs[:, 1] >= np.percentile(hs[:, 1], 55)
        sel &= hs[:, 2] >= np.percentile(hs[:, 2], 35)
        return tuple(int(c) for c in np.median(sub[sel], 0)) if sel.sum() > 5 else None
    shirt = med_sat(0.15, 0.45) or med(0.18, 0.45) or (200, 200, 200)
    shorts = med(0.47, 0.62) or shirt
    socks = med(0.75, 0.92) or shirt
    return shirt, shorts, socks


def shade(c, k): return tuple(int(min(255, max(0, v * k))) for v in c)


def draw_figure(img, P, X, facing, kit, stride=0.0, lean=0.0, S=1.3):
    """在球场位置 X 画一个有厚度的小人（球场米 → 3D → 当前镜头），俯视也有头肩身体，不会扁"""
    shirt, shorts, socks = kit
    f = np.array([facing[0], facing[1], 0.0]); f /= (np.linalg.norm(f) + 1e-9)
    l = np.array([-f[1], f[0], 0.0])
    base = np.array([X[0], X[1], 0.0])
    def pt(af, al, z): return base + S * (af * f + al * l + np.array([0, 0, z]) + f * lean * z / 1.8)
    pt0 = pt
    def ell(af, al, z, rx, ry, n=20):
        return np.array([pt(af + ry * math.sin(t), al + rx * math.cos(t), z) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    def fill(pts3, col):
        q, w = proj(P, pts3)
        if (w > 0).all(): cv2.fillPoly(img, [np.round(q * 8).astype(np.int32)], col, cv2.LINE_AA, shift=3)
    def limb(a, b, r, col):
        q, w = proj(P, np.array([a, b]))
        if (w <= 0).any(): return
        m = (np.array(a) + np.array(b)) / 2
        e, _ = proj(P, np.array([m, m + l * r * S]))
        th = max(2, int(round(2 * np.linalg.norm(e[1] - e[0]))))
        cv2.line(img, tuple(np.round(q[0] * 8).astype(int)), tuple(np.round(q[1] * 8).astype(int)), col, th, cv2.LINE_AA, shift=3)
    # 腿（跨步：一前一后）
    for side, st in ((1, stride), (-1, -stride)):
        foot = pt(st, 0.11 * side, 0.03); knee = pt(st * 0.5, 0.11 * side, 0.48); hip = pt(0, 0.1 * side, 0.82)
        limb(foot, knee, 0.065, socks); limb(knee, hip, 0.075, SKIN)
        fill(ell(st + 0.05, 0.11 * side, 0.02, 0.075, 0.125, 12), SHOE_EDGE)
        fill(ell(st + 0.05, 0.11 * side, 0.03, 0.06, 0.11, 12), SHOE)
    # 短裤
    for z, k in ((0.74, 0.8), (0.84, 0.9), (0.94, 1.0)):
        fill(ell(0, 0, z, 0.19, 0.12), shade(shorts, k))
    # 手臂（摆臂）
    for side, sw in ((1, -stride), (-1, stride)):
        sh_ = pt(0, 0.24 * side, 1.42); hand = pt(sw * 0.8, 0.29 * side, 0.92)
        limb(sh_, hand, 0.05, shirt); fill(ell(sw * 0.8, 0.29 * side, 0.9, 0.045, 0.045, 8), SKIN)
    # 躯干：分层叠出圆柱，越往上越亮
    for z, k in ((1.0, 0.72), (1.12, 0.8), (1.24, 0.88), (1.36, 0.95), (1.46, 1.05)):
        fill(ell(0, 0, z, 0.24 if z > 1.3 else 0.21, 0.13), shade(shirt, k))
    # 头
    fill(ell(0, 0, 1.6, 0.07, 0.07, 10), shade(SKIN, 0.85))
    fill(ell(0, 0, 1.7, 0.11, 0.12, 16), SKIN)
    fill(ell(-0.02, 0, 1.79, 0.1, 0.1, 16), HAIR)


def find_ball(img, H0, near):
    """球：脚边的小白圆块"""
    if near is None: return None
    x, y = int(near[0]), int(near[1])
    x0, y0, x1, y1 = max(0, x - 160), max(0, y - 120), min(W, x + 160), min(HH, y + 40)
    hsv = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 1] < 70) & (hsv[..., 2] > 170)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
    best = None
    for i in range(1, n):
        bx, by, bw, bh, a = st[i]
        if 70 <= a <= 600 and 0.7 < bw / max(1, bh) < 1.4 and a > 0.5 * bw * bh:
            d = abs(bx + bw / 2 + x0 - x) + abs(by + bh + y0 - y)
            if best is None or d < best[0]: best = (d, (bx + bw / 2 + x0, by + bh - 1 + y0))
    return hmap(np.linalg.inv(H0), [best[1]])[0] if best else None


def ease(u):
    u = min(1.0, max(0.0, u))
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def lerp(a, b, u): return a + (b - a) * u


def main():
    proj_dir, cfg_path = sys.argv[1], sys.argv[2]
    cfg = json.load(open(cfg_path))
    D = json.load(open(os.path.join(proj_dir, 'data.json')))
    K = json.load(open(os.path.join(proj_dir, cfg['calib'])))
    Hc, camc = np.array(K['H']), K['camera']
    tr = D['tracks'].get(cfg.get('track')) if cfg.get('track') else None

    def trH(t):
        j = int(round((t - tr['t0']) * tr['fps'])); j = max(0, min(len(tr['H']) - 1, j))
        return np.array(tr['H'][j])

    def H_at(t):
        if not tr: return Hc
        return trH(t) @ np.linalg.inv(trH(cfg['calibSrc'])) @ Hc

    def feet_at(t):
        out = []
        for fid, key in (cfg.get('feet') or {}).items():
            ks = D['feet'].get(key) or []
            if not ks or t < ks[0][0] - 0.05 or t > ks[-1][0] + 0.05: continue
            b = min(ks, key=lambda k: abs(k[0] - t))
            out.append((fid, b[1], b[2]))
        return out

    info = '--info' in sys.argv
    shots = cfg['shots']
    if info:
        t = float(sys.argv[sys.argv.index('--info') + 1])
        shots = [dict(name='_info', src=t)]
    result = {}
    jp = os.path.join(proj_dir, 'aerial.json')
    if os.path.exists(jp) and not info: result = json.load(open(jp))
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    for sh in shots:
        if only and sh['name'] not in only: continue
        t = sh['src']
        img = cv2.imread(os.path.join(proj_dir, 'frames', 'f%05d.jpg' % (round(t * FPS) + 1)))
        for (lx0, ly0, lx1, ly1) in cfg.get('logo', []):   # 台标区域先补成草地（交叉淡化时不出现）
            lm_ = np.zeros(img.shape[:2], np.uint8); lm_[ly0:ly1, lx0:lx1] = 1
            img = cv2.inpaint(img, lm_, 7, cv2.INPAINT_TELEA)
        H0 = H_at(t)
        cam0, err = fit_camera(H0, camc)
        P0, r0, C0 = cam_P(cam0)
        H0 = P_to_H(P0)   # 用拟合后的相机（与 3D 投影一致）
        bg, blobs, roi, pc = extract(img, H0, P0, feet_at(t))
        players = {b['id']: b['pos'] for b in blobs if b['id']}
        print(f"[{sh['name']}] src={t} fit={err:.2f}px blobs={len(blobs)} players={players}", file=sys.stderr)
        if info:
            for b in sorted(blobs, key=lambda b: b['pos'][0]):
                print(f"  id={b['id']} pos=({b['pos'][0]:.1f},{b['pos'][1]:.1f}) h={b['h']:.2f} area={b['area']} foot={np.round(b['foot']).tolist()}")
            s0 = to_sph(cam0); print('  cam0', {k: (np.round(v, 2).tolist() if hasattr(v, 'tolist') else round(v, 2)) for k, v in s0.items()})
            continue
        prof_x, prof, period = grass_profile(bg, pc, roi, P0)
        synth = sh.get('style', cfg.get('style')) == 'synth'
        figs, ball = [], None
        if synth:
            fts = {f[0]: f for f in feet_at(t)}
            def fpos(fid, tt):
                ks = D['feet'][cfg['feet'][fid]]; b = min(ks, key=lambda k: abs(k[0] - tt))
                return hmap(np.linalg.inv(H_at(b[0])), [[b[1], b[2]]])[0]
            focus = np.array(players.get('cr', sh['target']))
            for b in blobs:
                if b['h'] < 0.9: continue
                kit = kit_colors(b['rgba'])
                X = np.array(b['pos']); facing = focus - X if np.linalg.norm(focus - X) > 0.5 else np.array([-1.0, 0])
                stride = 0.18
                if b['id'] in fts:
                    v = fpos(b['id'], t + 0.15) - fpos(b['id'], t - 0.15)
                    if np.linalg.norm(v) > 0.15: facing = v
                    stride = float(np.clip(np.linalg.norm(v) / 0.3 * 0.06, 0.08, 0.32))
                    if b['id'] == 'ma': facing = focus - X
                figs.append(dict(X=X, facing=facing, kit=kit, stride=stride, id=b['id']))
            ball = find_ball(img, H0, fts['cr'][1:] if 'cr' in fts else None)
            if ball is not None and np.linalg.norm(ball - np.array(players.get('cr', ball))) > 1.5: ball = None
            if ball is not None: players['ball'] = [float(ball[0]), float(ball[1])]
        # 真实草地有效区域（羽化）
        valid = roi.astype(np.uint8) * 255
        valid[:, :6] = 0; valid[:, -6:] = 0; valid[-6:, :] = 0; valid[:6, :] = 0
        valid = cv2.erode(valid, np.ones((41, 41), np.uint8))
        valid = cv2.GaussianBlur(valid, (0, 0), 18).astype(np.float32) / 255
        lmask = (draw_lines(np.zeros_like(img), P0, (255, 255, 255), 0.12)[..., 0] > 0) & roi
        gl_col = tuple(int(c) for c in np.percentile(img[lmask], 70, axis=0)) if lmask.sum() > 50 else (225, 230, 225)

        s0 = to_sph(cam0)
        s1 = dict(t=np.array(sh['target'], float), d=sh.get('dist', 60.0), e=sh.get('elev', 62.0),
                  a=s0['a'] + sh.get('azim', 0.0), f=None, roll=0.0)
        w0 = W * s0['d'] / s0['f']; w1 = sh.get('width', 34.0)
        dur, still, rise, back = sh['dur'], sh.get('still', 0.25), sh.get('rise', 0.85), sh.get('back', 0.6)
        ai_img = None
        if sh.get('ai') and os.path.exists(os.path.join(proj_dir, sh['ai'])):
            ai_img = cv2.resize(cv2.imread(os.path.join(proj_dir, sh['ai'])), (W, HH), interpolation=cv2.INTER_CUBIC)
        drift = 0.0 if sh.get('ai') else sh.get('drift', 4.0)   # 用 AI 图时停留段镜头不动，保证图元对齐
        plate_saved = False
        n = int(round(dur * FPS))
        out_dir = os.path.join(proj_dir, sh['name']); os.makedirs(out_dir, exist_ok=True)
        Hs = []
        r0h = r0.copy(); r0h[2] = 0; r0h /= np.linalg.norm(r0h)
        for k in range(n):
            lt = k / FPS
            if lt < still: u = 0.0
            elif lt < still + rise: u = ease((lt - still) / rise)
            elif lt < dur - back: u = 1.0
            else: u = 1 - ease((lt - (dur - back)) / back)
            hold = min(1.0, max(0.0, (lt - still - rise) / max(0.01, dur - back - still - rise)))
            dr = drift * (hold if lt < dur - back else 1.0) * u
            s = dict(t=lerp(s0['t'], s1['t'], u), d=math.exp(lerp(math.log(s0['d']), math.log(s1['d']), u)),
                     e=lerp(s0['e'], s1['e'], u), a=lerp(s0['a'], s1['a'], u) + dr, roll=lerp(s0['roll'], 0.0, u))
            wv = math.exp(lerp(math.log(w0), math.log(w1 * (1 - 0.04 * (dr / drift if drift else 0))), u))
            s['f'] = W * s['d'] / wv
            p = from_sph(s)
            P, r_, C = cam_P(p)
            Hm = P_to_H(P)
            Hs.append((Hm / Hm[2, 2]).tolist())
            M = Hm @ np.linalg.inv(H0)
            if synth:
                frame = synth_plate(Hm, prof_x, prof)
                frame = draw_lines(frame, P, (236, 240, 236))
                ppm = np.linalg.norm(proj(P, [[-52.5, 0]])[0] - proj(P, [[-52.5, 1]])[0])
                frame = draw_goal(frame, P, ppm)
                shl = np.zeros((HH, W), np.uint8)
                for fg in figs:
                    X = fg['X']
                    circ = np.array([[X[0] + 0.55 * math.cos(a) + 0.3, X[1] + 0.42 * math.sin(a) + 0.25] for a in np.linspace(0, 2 * math.pi, 24)])
                    q, w = proj(P, circ)
                    if (w > 0).all(): cv2.fillPoly(shl, [np.round(q).astype(np.int32)], 120)
                shl = cv2.GaussianBlur(shl, (0, 0), 4)[..., None].astype(np.float32) / 255
                frame = (frame * (1 - 0.6 * shl)).astype(np.uint8)
                if ball is not None:
                    q, w = proj(P, np.array([[ball[0] + 0.15 * math.cos(a), ball[1] + 0.15 * math.sin(a), 0.15] for a in np.linspace(0, 2 * math.pi, 16)]))
                    if (w > 0).all():
                        cv2.fillPoly(frame, [np.round(q * 8).astype(np.int32)], (245, 245, 245), cv2.LINE_AA, shift=3)
                        cv2.polylines(frame, [np.round(q * 8).astype(np.int32)], True, (60, 60, 60), 1, cv2.LINE_AA, shift=3)
                for fg in sorted(figs, key=lambda fg: -np.linalg.norm(np.array([*fg['X'], 0]) - C)):
                    draw_figure(frame, P, fg['X'], fg['facing'], fg['kit'], fg['stride'])
                if u >= 0.999 and not plate_saved:   # 俯视底稿（给 gemini_refine.py 照着重绘）
                    cv2.imwrite(os.path.join(proj_dir, sh['name'] + '_plate.jpg'), frame, [cv2.IMWRITE_JPEG_QUALITY, 95]); plate_saved = True
                if ai_img is not None and u > 0.75:
                    wa = (u - 0.75) / 0.25; wa = wa * wa * (3 - 2 * wa)
                    frame = cv2.addWeighted(ai_img, wa, frame, 1 - wa, 0)
                ok_ = min(1.0, u / 0.4)
                orig_k = 1 - (ok_ * ok_ * (3 - 2 * ok_))
                if orig_k > 0:
                    ow = cv2.warpPerspective(img, M, (W, HH), flags=cv2.INTER_LINEAR)
                    frame = cv2.addWeighted(ow, orig_k, frame, 1 - orig_k, 0)
                cv2.imwrite(os.path.join(out_dir, 'f%05d.jpg' % (k + 1)), frame, [cv2.IMWRITE_JPEG_QUALITY, 92])
                continue
            real = cv2.warpPerspective(bg, M, (W, HH), flags=cv2.INTER_LINEAR)
            va = cv2.warpPerspective(valid, M, (W, HH), flags=cv2.INTER_LINEAR)[..., None]
            if u > 0.001:
                syn = synth_plate(Hm, prof_x, prof)
                syn = draw_lines(syn, P, gl_col)
                frame = (real * va + syn * (1 - va)).astype(np.uint8)
            else:
                frame = real.copy()
            ppm = np.linalg.norm(proj(P, [[-52.5, 0]])[0] - proj(P, [[-52.5, 1]])[0])
            frame = draw_goal(frame, P, ppm)
            # 阴影
            sh_l = np.zeros((HH, W), np.uint8)
            for b in blobs:
                if b['h'] < 0.5: continue
                X = np.array(b['pos'])
                circ = np.array([[X[0] + 0.45 * math.cos(a), X[1] + 0.32 * math.sin(a)] for a in np.linspace(0, 2 * math.pi, 24)])
                q, w = proj(P, circ)
                if (w > 0).all(): cv2.fillPoly(sh_l, [np.round(q).astype(np.int32)], 110)
            sh_l = cv2.GaussianBlur(sh_l, (0, 0), 3)[..., None].astype(np.float32) / 255
            frame = (frame * (1 - 0.55 * sh_l)).astype(np.uint8)
            # 球员立板：远的先画
            order = sorted(blobs, key=lambda b: -np.linalg.norm(np.array([*b['pos'], 0]) - C))
            beta = math.radians(max(0.0, (s['e'] - s0['e']) * 0.62))
            for b in order:
                X = np.array([*b['pos'], 0.0])
                aw = X - C; aw[2] = 0; aw /= (np.linalg.norm(aw) + 1e-9)
                upv = np.array([0, 0, 1.0]) * math.cos(beta) + aw * math.sin(beta)
                ppm0 = np.linalg.norm(proj(P0, [X + r0h])[0] - proj(P0, [X])[0])
                x0, y0, x1, y1 = b['box']
                fx, fy = b['foot']
                vpm = (b['foot_px'] - b['top_px']) / max(0.05, b['h'])   # 每米竖直像素
                def w3(px, py):
                    return X + r0h * ((px - fx) / ppm0) + upv * ((fy - py) / max(1e-3, vpm))
                src = np.float32([[0, 0], [x1 - x0, 0], [x1 - x0, y1 - y0], [0, y1 - y0]])
                dst, ww = proj(P, np.array([w3(x0, y0), w3(x1, y0), w3(x1, y1), w3(x0, y1)]))
                if os.environ.get("AERIAL_DST") and k == int(os.environ["AERIAL_DST"]): print(b["id"], np.round(b["pos"],1), np.round(dst).tolist(), file=sys.stderr)
                if (ww <= 0).any(): continue
                bx0, by0 = np.floor(dst.min(0)).astype(int) - 2; bx1, by1 = np.ceil(dst.max(0)).astype(int) + 2
                if bx1 < 0 or by1 < 0 or bx0 >= W or by0 >= HH or bx1 - bx0 > 900: continue
                Mt = cv2.getPerspectiveTransform(src, np.float32(dst - [bx0, by0]))
                spr = cv2.warpPerspective(b['rgba'], Mt, (bx1 - bx0, by1 - by0), flags=cv2.INTER_LINEAR)
                cx0, cy0, cx1, cy1 = max(0, bx0), max(0, by0), min(W, bx1), min(HH, by1)
                sp = spr[cy0 - by0:cy1 - by0, cx0 - bx0:cx1 - bx0].astype(np.float32)
                a = sp[..., 3:4] / 255
                frame[cy0:cy1, cx0:cx1] = (frame[cy0:cy1, cx0:cx1] * (1 - a) + sp[..., :3] * a).astype(np.uint8)
            # 起止和原帧交叉淡化（升起刚开始 / 降回将结束时，无缝接上真实画面）
            orig_k = 1 - min(1.0, u / 0.12) if u < 0.12 else 0.0
            if orig_k > 0:
                ow = cv2.warpPerspective(img, M, (W, HH), flags=cv2.INTER_LINEAR)
                frame = cv2.addWeighted(ow, orig_k, frame, 1 - orig_k, 0)
            cv2.imwrite(os.path.join(out_dir, 'f%05d.jpg' % (k + 1)), frame, [cv2.IMWRITE_JPEG_QUALITY, 92])
        result[sh['name']] = dict(t0=0, fps=FPS, H=Hs, count=n, src=t, players=players,
                                  blobs=[dict(id=b['id'], pos=b['pos'], h=b['h'], area=b['area']) for b in blobs],
                                  period=period)
        print(f"  -> {n} frames, grass period={period}", file=sys.stderr)
    if not info:
        json.dump(result, open(jp, 'w'))


if __name__ == '__main__':
    main()
