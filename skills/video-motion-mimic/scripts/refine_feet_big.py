#!/usr/bin/env python3
"""近景 / 长焦镜头（球员高 200–500 像素）脚底吸附：在跟踪点附近找包含它的人形连通块，取其最低处为脚底。
用法：python3 refine_feet_big.py <项目目录> <名字> [dx=90] [up=420] [down=260]
（refine_feet.py 的窗口只适合远景小人；这里窗口大、按连通块选人，再做时间平滑）"""
import sys, json, glob
import numpy as np, cv2
white = '--white' in sys.argv   # 白色球衣：不能把白色当场地线去掉，改用竖向开运算去掉横向白线
args = [a for a in sys.argv if a != '--white']
P, name = args[1], args[2]
dx, up, down = [int(v) for v in (args[3:6] + ['90', '420', '260'][len(args[3:6]):])]
FR = sorted(glob.glob(f'{P}/frames/*.jpg'))
F = json.load(open(f'{P}/feet.json')); out = []
prev = None
for t, x, y in F[name]:
    im = cv2.imread(FR[round(t * 30)]); H, W = im.shape[:2]
    cx, cy = (prev if prev is not None else (x, y))
    cx = 0.5 * cx + 0.5 * x
    x0, x1 = int(max(0, cx - dx * 2)), int(min(W, cx + dx * 2))
    y0, y1 = int(max(0, y - up)), int(min(H, y + down))
    hsv = cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    grass = (hsv[..., 0] > 28) & (hsv[..., 0] < 85) & (hsv[..., 1] > 45)
    line = (hsv[..., 1] < 45) & (hsv[..., 2] > 190)
    if white:
        m = (~grass).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((17, 3), np.uint8))   # 横向场地线（细）被去掉，腿（竖）保留
    else:
        m = (~grass & ~line).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 9), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
    best, bs = None, 1e9
    for i in range(1, n):
        bx, by, bw, bh, a = st[i]
        if a < 400 or bh < 60: continue
        # 选：水平上最接近跟踪点、且竖直上覆盖跟踪点附近的人形
        dxx = abs(cen[i][0] + x0 - x)
        if dxx > dx * 1.6: continue
        s = dxx + 0.3 * abs((by + bh + y0) - y)
        if s < bs: bs, best = s, i
    if best is None: out.append([t, x, y]); continue
    ys, xs = np.nonzero(lab == best)
    yb = ys.max(); low = ys >= yb - max(6, int(0.06 * (ys.max() - ys.min())))
    fx, fy = float(xs[low].mean() + x0), float(yb + y0)
    out.append([t, fx, fy]); prev = (fx, fy)
a = np.array(out)
for c in (1, 2):   # 时间平滑（中值 + 均值）
    v = a[:, c].copy(); k = 2
    med = np.array([np.median(v[max(0, i - k):i + k + 1]) for i in range(len(v))])
    a[:, c] = np.convolve(np.pad(med, 2, mode='edge'), np.ones(5) / 5, mode='valid')
F[name] = [[round(r[0], 4), round(r[1], 1), round(r[2], 1)] for r in a]
json.dump(F, open(f'{P}/feet.json', 'w')); print(name, 'refined(big)', len(a))
