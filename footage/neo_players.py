"""
NEO 球员检测与关联：
- 检测：非草地、非白线的连通块 → 球员；按颜色分队（红色像素占比高 = 马竞红白条纹，否则白衣 = 拜仁）。
- 关联：在草地坐标（米）里做最近邻 + 匀速预测，得到每名球员的逐帧脚下位置。
"""
import numpy as np, cv2
from neo_track import proj, unproj

def detect(img, top=140):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    grass = ((hsv[..., 0] > 28) & (hsv[..., 0] < 80) & (hsv[..., 1] > 45))
    line = (hsv[..., 1] < 60) & (hsv[..., 2] > 190)
    fg = (~grass).astype(np.uint8); fg[:top] = 0
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((9, 5), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(fg)
    red = (((hsv[..., 0] < 8) | (hsv[..., 0] > 170)) & (hsv[..., 1] > 110) & (hsv[..., 2] > 80))
    out = []
    for k in range(1, n):
        x, y, w, h, a = st[k]
        if a < 120 or h < 25 or h > 260 or w > 140 or h < 0.9 * w: continue
        sub = lab[y:y + h, x:x + w] == k
        r = red[y:y + h, x:x + w][sub].mean()
        wh = line[y:y + h, x:x + w][sub].mean()
        team = 'atm' if r > 0.12 else ('bay' if wh > 0.08 else '?')
        out.append({'foot': (x + w / 2, y + h - 2), 'box': (int(x), int(y), int(w), int(h)), 'team': team})
    return out

def associate(Hs, dets, seeds, max_jump=1.6):
    """seeds: {name: (frame_index, (px, py))} → 每帧草地坐标"""
    tracks = {}
    for name, (f0, px) in seeds.items():
        H = Hs[f0]; pos = unproj(H, [px])[0]; vel = np.zeros(2); T = {f0: pos.tolist()}
        for direction in (1, -1):
            p, v = pos.copy(), np.zeros(2)
            f = f0 + direction
            while 0 <= f < len(Hs):
                pred = p + v
                best = None
                for d in dets[f]:
                    g = unproj(Hs[f], [d['foot']])[0]
                    dist = np.hypot(*(g - pred))
                    if best is None or dist < best[0]: best = (dist, g)
                if best and best[0] < max_jump:
                    v = 0.6 * v + 0.4 * (best[1] - p); p = best[1]
                else:
                    p = pred
                T[f] = p.tolist(); f += direction
                if direction == -1 and f < f0 - 0: pass
            # 只向后关联到起始帧之前时停止（seed 通常设在段首）
        tracks[name] = T
    return tracks

def smooth(T, win=5):
    idx = sorted(T); P = np.array([T[i] for i in idx])
    if len(P) > win:
        k = np.ones(win) / win
        pad = np.pad(P, ((win // 2, win // 2), (0, 0)), mode='edge')
        P = np.c_[np.convolve(pad[:, 0], k, 'valid'), np.convolve(pad[:, 1], k, 'valid')]
    return {i: [float(v) for v in P[j]] for j, i in enumerate(idx)}
