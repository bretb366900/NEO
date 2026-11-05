"""
NEO 原片跟踪：让光圈和传球线在镜头运动时也贴住草地。

1) 镜头：转播机位固定，逐帧估计 注视点(tx,ty)、焦距 f、横滚 roll。
   - 运动：只取草地上的特征点（挖掉球员），LK 光流（前后向一致）+ RANSAC；
   - 吸附：在预测位置附近搜索真实白线（边线、禁区线、中线、中圈），把误差拉回来，避免累积漂移。
2) 德布劳内：CSRT 跟踪器；足球：白色小斑点检测 + 草地坐标预测。
输出 assets/track.json：每帧 H（球场米 → 1440 宽画面像素）与目标的球场坐标。
"""
import json, glob
import numpy as np, cv2
from scipy.optimize import least_squares
from calibrate import camera_H, line_mask

FR = sorted(glob.glob('assets/frames/*.jpg'))
FPS, T0 = 30, 80.0
i0, i1 = round((82.30 - T0) * FPS), round((86.30 - T0) * FPS)
W, Hh = 1440, 1080
J1 = json.load(open('assets/H1.json')); J2 = json.load(open('assets/H2.json'))
def scaled(p): p = list(p); p[5] *= 0.75; return np.array(p, float)
P1, P2 = scaled(J1['camera']), scaled(J2['camera'])
CAM = lambda p: camera_H(p, W, Hh)
def proj(H, P):
    q = np.c_[P, np.ones(len(P))] @ H.T; return q[:, :2] / q[:, 2:3]
def unproj(H, P): return proj(np.linalg.inv(H), P)

# 场地线模型（米）：(类型, 值, 采样点)
def seg(a, b, n): return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, n)]
MODEL = [('y', -34, seg((-52.5, -34), (52.5, -34), 140)),
         ('x', 0, seg((0, -34), (0, 34), 80)),
         ('x', 36, seg((36, -20.16), (36, 20.16), 50)),
         ('y', -20.16, seg((36, -20.16), (52.5, -20.16), 24)),
         ('c', (0, 0, 9.15), [(9.15 * np.cos(t), 9.15 * np.sin(t)) for t in np.linspace(0, 6.28, 90)])]

def snap_obs(img, H):
    m = line_mask(img); m[:110] = 0
    obs = []
    for kind, val, pts in MODEL:
        P = np.array(pts, float)
        q = proj(H, P)
        for j in range(len(P)):
            x, y = q[j]
            if not (20 < x < W - 20 and 115 < y < Hh - 20): continue
            k = min(j + 1, len(P) - 1); k0 = max(j - 1, 0)
            d = q[k] - q[k0]; n = np.array([-d[1], d[0]]); nn = np.linalg.norm(n)
            if nn < 1e-6: continue
            n /= nn
            hits = []
            for s in range(-28, 29):
                xx, yy = int(round(x + n[0] * s)), int(round(y + n[1] * s))
                if 0 <= xx < W and 0 <= yy < Hh and m[yy, xx]: hits.append(s)
            if 1 <= len(hits) <= 10 and max(hits) - min(hits) < 12:
                s = np.mean(hits); obs.append((kind, val, (x + n[0] * s, y + n[1] * s)))
    return obs

def grass_features(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    grass = ((hsv[..., 0] > 28) & (hsv[..., 0] < 75) & (hsv[..., 1] > 60)).astype(np.uint8)
    line = ((hsv[..., 1] < 70) & (hsv[..., 2] > 170)).astype(np.uint8)
    players = cv2.dilate(((1 - grass) & (1 - line)).astype(np.uint8), np.ones((31, 31), np.uint8))
    fm = np.where(players == 0, 255, 0).astype(np.uint8); fm[:110] = 0
    return fm

params = {i0: P1.copy()}
imgs = {i0: cv2.imread(FR[i0])}
prev = cv2.cvtColor(imgs[i0], cv2.COLOR_BGR2GRAY)
for i in range(i0 + 1, i1 + 1):
    img = cv2.imread(FR[i]); cur = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    p0 = cv2.goodFeaturesToTrack(prev, 3000, 0.002, 6, mask=grass_features(cv2.imread(FR[i - 1]))).reshape(-1, 2)
    p1, st, _ = cv2.calcOpticalFlowPyrLK(prev, cur, p0.reshape(-1, 1, 2), None, winSize=(25, 25), maxLevel=3)
    pb, st2, _ = cv2.calcOpticalFlowPyrLK(cur, prev, p1, None, winSize=(25, 25), maxLevel=3)
    p1 = p1.reshape(-1, 2); fb = np.hypot(*(pb.reshape(-1, 2) - p0).T)
    ok = (st.ravel() == 1) & (st2.ravel() == 1) & (fb < 0.8)
    a, b = p0[ok], p1[ok]
    _, inl = cv2.findHomography(a, b, cv2.RANSAC, 1.5)
    a, b = a[inl.ravel() == 1], b[inl.ravel() == 1]
    pv = params[i - 1]
    G = unproj(CAM(pv), a); keep = (G[:, 1] > -34.5) & (G[:, 1] < 40); G, b = G[keep], b[keep]
    fixed = pv[:3]
    # 先用光流预测
    r = least_squares(lambda q: (proj(CAM(np.r_[fixed, q]), G) - b).ravel(), pv[3:], loss='soft_l1', f_scale=1.5)
    pred = np.r_[fixed, r.x]
    # 再做白线吸附
    obs = snap_obs(img, CAM(pred))
    def res(q):
        Hq = CAM(np.r_[fixed, q])
        r1 = (proj(Hq, G) - b).ravel() / 1.5
        r2 = []
        if obs:
            O = unproj(Hq, np.array([o[2] for o in obs]))
            for (kind, val, _), (X, Y) in zip(obs, O):
                if kind == 'x': r2.append(X - val)
                elif kind == 'y': r2.append(Y - val)
                else: r2.append(np.hypot(X - val[0], Y - val[1]) - val[2])
        return np.r_[r1, np.array(r2) * 12.0]
    r = least_squares(res, pred[3:], loss='soft_l1', f_scale=1.0)
    params[i] = np.r_[fixed, r.x]
    imgs[i] = img
    prev = cur
    if (i - i0) % 20 == 0: print(f'# frame {i}: {len(G)} grass pts, {len(obs)} line pts')

probe = np.array([[x, y] for x in (-20, -10, 0, 10) for y in (-20, -5, 10)], float)
drift = np.abs(proj(CAM(params[i1]), probe) - proj(CAM(P2), probe))
print(f'# drift at freeze2 before correction: median {np.median(drift):.1f}px, max {drift.max():.1f}px')
# 末端仍有的小偏差：按时间把 H 的差值分摊（图像空间修正）
Cfix = CAM(P2) @ np.linalg.inv(CAM(params[i1])); Cfix /= Cfix[2, 2]
Hs = {}
for i in range(i0, i1 + 1):
    a_ = (i - i0) / (i1 - i0)
    R = np.eye(3) * (1 - a_) + Cfix * a_; R /= R[2, 2]
    Hs[i] = R @ CAM(params[i])

def to_pitch(H, p): return unproj(H, np.array([p], float))[0]
# ---- 德布劳内：红色球衣斑点 + 预测（草地坐标）----
def red_blobs(img, cx, cy, r):
    x0, y0 = max(0, int(cx - r)), max(0, int(cy - r * 1.6))
    crop = img[y0:max(y0, int(cy + r * 0.6)), x0:max(x0, int(cx + r))]
    if crop.shape[0] < 5 or crop.shape[1] < 5: return []
    sub = cv2.cvtColor(np.ascontiguousarray(crop), cv2.COLOR_BGR2HSV)
    m = (((sub[..., 0] < 8) | (sub[..., 0] > 172)) & (sub[..., 1] > 120) & (sub[..., 2] > 90)).astype(np.uint8)
    m = cv2.morphologyEx(np.ascontiguousarray(m), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    out = []
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < 60: continue
        x, y, w, h = st[k, :4]
        out.append((x0 + x + w / 2, y0 + y + h))   # 球衣+短裤的底部 ≈ 膝盖，再往下补一点到脚
    return out
K = {i0: to_pitch(Hs[i0], (620, 406))}
last, vel = K[i0].copy(), np.zeros(2)
for i in range(i0 + 1, i1 + 1):
    pred = last + vel
    px = proj(Hs[i], np.array([pred]))[0]
    cands = red_blobs(imgs[i], px[0], px[1] - 40, 70)
    best = None
    for (bx, by) in cands:
        foot = (bx, by + 28)
        g = to_pitch(Hs[i], foot)
        d = np.hypot(*(g - pred))
        if best is None or d < best[0]: best = (d, g)
    if best and best[0] < 2.5:
        vel = 0.7 * vel + 0.3 * (best[1] - last); last = best[1]
    else:
        last = pred
    K[i] = last.copy()
# ---- 足球：沿“出手点 → 德布劳内接球点”的先验路线，在预测位置附近找白色小斑点 ----
iB = round((83.80 - T0) * FPS)
B0 = to_pitch(Hs[i0], (802, 469))
Brx = np.array(K[iB]) + np.array([-0.6, 0.3])        # 接球点：脚前一点
B = {}
for i in range(i0, iB + 1):
    a_ = (i - i0) / (iB - i0)
    prior = B0 + (Brx - B0) * (1 - (1 - a_) ** 1.6)    # 球在减速
    px = proj(Hs[i], np.array([prior]))[0]
    x0, y0 = int(px[0]) - 40, int(px[1]) - 40
    hsv = cv2.cvtColor(imgs[i], cv2.COLOR_BGR2HSV)
    sub = hsv[max(0, y0):max(0, y0 + 80), max(0, x0):max(0, x0 + 80)]
    got = None
    if sub.shape[0] > 5 and sub.shape[1] > 5:
        m = np.ascontiguousarray(((sub[..., 1] < 80) & (sub[..., 2] > 165)).astype(np.uint8))
        n, lab, st_, cen = cv2.connectedComponentsWithStats(m)
        for k in range(1, n):
            ar, w_, h_ = st_[k, cv2.CC_STAT_AREA], st_[k, cv2.CC_STAT_WIDTH], st_[k, cv2.CC_STAT_HEIGHT]
            if 8 <= ar <= 220 and 4 <= w_ <= 22 and 4 <= h_ <= 22:
                c = cen[k] + [max(0, x0), max(0, y0)]
                d = np.hypot(*(c - px))
                if d < 45 and (got is None or d < got[0]): got = (d, c)
    B[i] = to_pitch(Hs[i], got[1]) if got else prior
    if got is None: print(f'# ball fallback at {T0 + i / FPS:.2f}')

def smooth(D, win):
    idx = sorted(D); P = np.array([D[i] for i in idx])
    if len(P) > win:
        k = np.ones(win) / win
        pad = np.pad(P, ((win // 2, win // 2), (0, 0)), mode='edge')
        P = np.c_[np.convolve(pad[:, 0], k, 'valid'), np.convolve(pad[:, 1], k, 'valid')]
    return {i: [float(v) for v in P[j]] for j, i in enumerate(idx)}
K, B = smooth(K, 7), smooth(B, 3)
print(f'# kdb {len(K)} frames, ball {len(B)} frames; ball start {B[i0]}, end {B[iB]}; kdb at reception {K.get(iB)}')

json.dump({'fps': FPS, 'start': 82.30, 'imgW': W,
           'frames': [{'H': Hs[i].tolist(), 'kdb': K.get(i), 'ball': B.get(i)} for i in range(i0, i1 + 1)]},
          open('assets/track.json', 'w'))

dbg = []
for i in (i0 + 10, i0 + 30, i0 + 45, i0 + 60, i0 + 90, i1 - 5):
    im = imgs[i].copy(); H = Hs[i]
    for _, _, pts in MODEL:
        q = proj(H, np.array(pts, float)); q = q[np.all(np.abs(q) < 5000, axis=1)].astype(np.int32)
        cv2.polylines(im, [q], False, (255, 0, 255), 3)
    for D_, col in ((K, (0, 255, 200)), (B, (0, 200, 255))):
        if i in D_:
            p = proj(H, np.array([D_[i]]))[0].astype(int); cv2.circle(im, tuple(p), 18, col, 4)
    cv2.putText(im, f'{T0 + i / FPS:.2f}', (20, 1050), 0, 1.4, (0, 255, 255), 3)
    dbg.append(cv2.resize(im, (480, 360)))
cv2.imwrite('track_debug.png', cv2.vconcat([cv2.hconcat(dbg[:3]), cv2.hconcat(dbg[3:])]))
