"""
NEO 通用镜头跟踪：从一帧已标定的画面出发，逐帧估计转播镜头（机位固定，只变 注视点/焦距/横滚），
运动用草地光流，误差用场地白线吸附拉回。
"""
import numpy as np, cv2
from scipy.optimize import least_squares
from calibrate import camera_H, line_mask

def proj(H, P):
    P = np.asarray(P, float)
    q = np.c_[P, np.ones(len(P))] @ H.T; return q[:, :2] / q[:, 2:3]
def unproj(H, P): return proj(np.linalg.inv(H), P)

def _seg(a, b, n): return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, n)]
def pitch_model():
    M = [('y', -34, _seg((-52.5, -34), (52.5, -34), 160)), ('y', 34, _seg((-52.5, 34), (52.5, 34), 160)),
         ('x', 0, _seg((0, -34), (0, 34), 80)),
         ('c', (0, 0, 9.15), [(9.15 * np.cos(t), 9.15 * np.sin(t)) for t in np.linspace(0, 6.28, 90)])]
    for s in (-1, 1):
        g = s * 52.5
        M += [('x', g, _seg((g, -34), (g, 34), 90)),
              ('x', g - s * 16.5, _seg((g - s * 16.5, -20.16), (g - s * 16.5, 20.16), 60)),
              ('y', -20.16, _seg((g, -20.16), (g - s * 16.5, -20.16), 30)),
              ('y', 20.16, _seg((g, 20.16), (g - s * 16.5, 20.16), 30)),
              ('x', g - s * 5.5, _seg((g - s * 5.5, -9.16), (g - s * 5.5, 9.16), 30)),
              ('y', -9.16, _seg((g, -9.16), (g - s * 5.5, -9.16), 12)),
              ('y', 9.16, _seg((g, 9.16), (g - s * 5.5, 9.16), 12))]
        a0 = np.arccos(5.5 / 9.15); base = np.pi if s > 0 else 0
        M.append(('c', (g - s * 11, 0, 9.15), [(g - s * 11 + 9.15 * np.cos(a), 9.15 * np.sin(a)) for a in np.linspace(base - a0, base + a0, 30)]))
    return M
MODEL = pitch_model()

def snap_obs(img, H, top=140):
    Hh, W = img.shape[:2]
    m = line_mask(img); m[:top] = 0
    obs = []
    for kind, val, pts in MODEL:
        P = np.array(pts, float); q = proj(H, P)
        for j in range(len(P)):
            x, y = q[j]
            if not (20 < x < W - 20 and top + 5 < y < Hh - 20): continue
            k = min(j + 1, len(P) - 1); k0 = max(j - 1, 0)
            d = q[k] - q[k0]; n = np.array([-d[1], d[0]]); nn = np.linalg.norm(n)
            if nn < 1e-6: continue
            n /= nn; hits = []
            for s in range(-26, 27):
                xx, yy = int(round(x + n[0] * s)), int(round(y + n[1] * s))
                if 0 <= xx < W and 0 <= yy < Hh and m[yy, xx]: hits.append(s)
            if 1 <= len(hits) <= 10 and max(hits) - min(hits) < 12:
                s = np.mean(hits); obs.append((kind, val, (x + n[0] * s, y + n[1] * s)))
    return obs

def grass_mask(img, top=140):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    grass = ((hsv[..., 0] > 28) & (hsv[..., 0] < 80) & (hsv[..., 1] > 50)).astype(np.uint8)
    line = ((hsv[..., 1] < 70) & (hsv[..., 2] > 170)).astype(np.uint8)
    players = cv2.dilate(((1 - grass) & (1 - line)).astype(np.uint8), np.ones((31, 31), np.uint8))
    fm = np.where(players == 0, 255, 0).astype(np.uint8); fm[:top] = 0
    return fm

def track_camera(paths, P0, log=None):
    img0 = cv2.imread(paths[0]); Hh, W = img0.shape[:2]
    CAM = lambda p: camera_H(p, W, Hh)
    params = [np.array(P0, float)]
    prev_img = img0; prev = cv2.cvtColor(img0, cv2.COLOR_BGR2GRAY)
    for i in range(1, len(paths)):
        img = cv2.imread(paths[i]); cur = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        p0 = cv2.goodFeaturesToTrack(prev, 3000, 0.002, 6, mask=grass_mask(prev_img)).reshape(-1, 2)
        p1, st, _ = cv2.calcOpticalFlowPyrLK(prev, cur, p0.reshape(-1, 1, 2), None, winSize=(25, 25), maxLevel=3)
        pb, st2, _ = cv2.calcOpticalFlowPyrLK(cur, prev, p1, None, winSize=(25, 25), maxLevel=3)
        p1 = p1.reshape(-1, 2); fb = np.hypot(*(pb.reshape(-1, 2) - p0).T)
        ok = (st.ravel() == 1) & (st2.ravel() == 1) & (fb < 0.8)
        a, b = p0[ok], p1[ok]
        if len(a) >= 8:
            _, inl = cv2.findHomography(a, b, cv2.RANSAC, 1.5); a, b = a[inl.ravel() == 1], b[inl.ravel() == 1]
        pv = params[-1]; fixed = pv[:3]
        G = unproj(CAM(pv), a); keep = (G[:, 1] > -34.5) & (G[:, 1] < 40); G, b = G[keep], b[keep]
        r = least_squares(lambda q: (proj(CAM(np.r_[fixed, q]), G) - b).ravel(), pv[3:], loss='soft_l1', f_scale=1.5)
        pred = np.r_[fixed, r.x]
        obs = snap_obs(img, CAM(pred))
        def res(q):
            Hq = CAM(np.r_[fixed, q]); r1 = (proj(Hq, G) - b).ravel() / 1.5; r2 = []
            if obs:
                O = unproj(Hq, np.array([o[2] for o in obs]))
                for (kind, val, _), (X, Y) in zip(obs, O):
                    if kind == 'x': r2.append(X - val)
                    elif kind == 'y': r2.append(Y - val)
                    else: r2.append(np.hypot(X - val[0], Y - val[1]) - val[2])
            return np.r_[r1, np.array(r2) * 12.0]
        r = least_squares(res, pred[3:], loss='soft_l1', f_scale=1.0)
        params.append(np.r_[fixed, r.x])
        if log and i % 15 == 0: log(f'frame {i}: grass {len(G)}, lines {len(obs)}')
        prev, prev_img = cur, img
    return [CAM(p) for p in params], params
