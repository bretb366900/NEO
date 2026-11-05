"""
NEO 定格标定：用场地白线拟合转播摄像机，得到 球场坐标(米) -> 画面像素 的单应矩阵 H。

摄像机模型：位置 C、注视点 T（地面）、焦距 f、横滚 roll；共 7 个参数。
观测：在近似白线位置附近扫描，取“比周围亮”的像素中心；约束类型：
  point（交点）、line_x / line_y（点在某条场地线上）、circle（点在圆上）。
用法：python3 calibrate.py <frame.png> <spec.json>  → 打印 H（3x3）并输出 *_calib.png 叠加检查图
"""
import sys, json
import numpy as np, cv2
from scipy.optimize import least_squares

def line_mask(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    bg = cv2.medianBlur(g.astype(np.uint8), 31).astype(np.float32)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    return (((g - bg) > 28) & (hsv[..., 1] < 110)).astype(np.uint8)

def scan(mask, pts, axis, win):
    out = []
    H, W = mask.shape
    for x, y in pts:
        x, y = int(round(x)), int(round(y))
        if not (0 <= x < W and 0 <= y < H): continue
        if axis == 'y':
            lo = max(0, y - win); v = mask[lo:y + win, x]; idx = np.nonzero(v)[0]
            if 2 <= len(idx) <= 14 and idx.max() - idx.min() < 16: out.append((x, lo + idx.mean()))
        else:
            lo = max(0, x - win); v = mask[y, lo:x + win]; idx = np.nonzero(v)[0]
            if 2 <= len(idx) <= 14 and idx.max() - idx.min() < 16: out.append((lo + idx.mean(), y))
    return out

def sample(a, b, n):
    return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, n)]

def camera_H(p, W, Hh):
    cx_, cy_, cz, tx, ty, f, roll = p
    C = np.array([cx_, cy_, cz]); T = np.array([tx, ty, 0.0])
    fwd = T - C; fwd /= np.linalg.norm(fwd)
    up = np.array([0, 0, 1.0])
    right = np.cross(up, fwd); right /= np.linalg.norm(right)
    down = np.cross(right, fwd)
    cr, sr = np.cos(roll), np.sin(roll)
    r_ = cr * right + sr * down; d_ = -sr * right + cr * down
    R = np.stack([r_, d_, fwd])           # 世界 → 相机
    K = np.array([[f, 0, W / 2], [0, f, Hh / 2], [0, 0, 1]])
    t = -R @ C
    Hm = K @ np.c_[R[:, 0], R[:, 1], t]   # 地面 z=0
    return Hm / Hm[2, 2]

def to_img(Hm, pts):
    P = np.c_[np.asarray(pts, float), np.ones(len(pts))] @ Hm.T
    return P[:, :2] / P[:, 2:3]

def to_pitch(Hm, pts):
    return to_img(np.linalg.inv(Hm), pts)

def main(frame, spec_path):
    img = cv2.imread(frame); Hh, W = img.shape[:2]
    spec = json.load(open(spec_path))
    mask = line_mask(img)
    for (x0, y0, x1, y1) in spec.get('ignore', []): mask[y0:y1, x0:x1] = 0
    obs, pairs = [], []
    for c in spec['constraints']:
        if c['kind'] == 'point': pairs.append((c['pitch'], c['img'])); continue
        pts = []
        for seg in c['guide']: pts += sample(seg[0], seg[1], seg[2])
        found = scan(mask, pts, c.get('axis', 'y'), c.get('win', 22))
        obs.append((c, np.array(found)))
        print(f"# {c['name']}: {len(found)}/{len(pts)} pts", file=sys.stderr)

    def resid(p):
        Hm = camera_H(p, W, Hh)
        r = []
        for pw, pi in pairs:
            q = to_img(Hm, [pw])[0]; r += list((q - pi) / 6.0)
        for c, found in obs:
            if len(found) == 0: continue
            P = to_pitch(Hm, found)
            if c['kind'] == 'line_x': r += list(P[:, 0] - c['value'])
            elif c['kind'] == 'line_y': r += list(P[:, 1] - c['value'])
            else: r += list(np.hypot(P[:, 0] - c['center'][0], P[:, 1] - c['center'][1]) - c['r'])
        return np.array(r)

    best = None
    tgt = spec['look']
    for f in (1800, 2600, 3600, 5000):
        for dist in (60, 90, 130):
            for hgt in (18, 30, 45):
                p0 = [tgt[0] * 0.3, 34 + dist * 0.7, hgt, tgt[0], tgt[1], f, 0.0]
                try:
                    res = least_squares(resid, p0, loss='soft_l1', f_scale=0.5, max_nfev=600,
                                        bounds=([-80, 34, 5, -60, -40, 600, -0.25], [80, 250, 90, 60, 40, 15000, 0.25]))
                except Exception:
                    continue
                if best is None or res.cost < best.cost: best = res
    p = best.x
    Hm = camera_H(p, W, Hh)
    r = resid(p)
    print(f"# camera C=({p[0]:.1f},{p[1]:.1f},{p[2]:.1f}) look=({p[3]:.1f},{p[4]:.1f}) f={p[5]:.0f} roll={np.degrees(p[6]):.2f}deg", file=sys.stderr)
    print(f"# median |residual| = {np.median(np.abs(r)):.3f}", file=sys.stderr)

    dbg = img.copy()
    def poly(pts, color=(255, 0, 255)):
        q = to_img(Hm, pts)
        q = q[np.all(np.isfinite(q), axis=1)].astype(np.int32)
        cv2.polylines(dbg, [q], False, color, 2, cv2.LINE_AA)
    hl, hw = 52.5, 34
    poly([(-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw), (-hl, -hw)])
    poly([(0, -hw), (0, hw)])
    poly([(9.15 * np.cos(a), 9.15 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 80)])
    for s in (-1, 1):
        g = s * hl
        poly([(g, -20.16), (g - s * 16.5, -20.16), (g - s * 16.5, 20.16), (g, 20.16)])
        poly([(g, -9.16), (g - s * 5.5, -9.16), (g - s * 5.5, 9.16), (g, 9.16)])
        a0 = np.arccos(5.5 / 9.15)
        base = np.pi if s > 0 else 0
        poly([(g - s * 11 + 9.15 * np.cos(a), 9.15 * np.sin(a)) for a in np.linspace(base - a0, base + a0, 30)])
    for c, found in obs:
        for x, y in found: cv2.circle(dbg, (int(x), int(y)), 5, (0, 255, 255), -1)
    cv2.imwrite(frame.replace('.png', '_calib.png'), dbg)
    print(json.dumps({"H": [list(map(float, row)) for row in Hm], "camera": list(map(float, p)), "size": [W, Hh]}))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
