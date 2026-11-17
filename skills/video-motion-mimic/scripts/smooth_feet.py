#!/usr/bin/env python3
"""脚下光圈防抖：python3 smooth_feet.py <项目目录> <名字> [<名字> ...] [--sx 2.5] [--sy 4]
1) 去掉重复帧上的点（25fps 素材抽成 30fps 时每 6 帧有 1 帧重复，光圈会停一下再跳）；
2) 高斯平滑（x / y 分别给 sigma，单位 = 采样点；y 抖得更厉害，默认更强），段内有断开（>0.2s）时分段平滑。
结果写回 feet.json 和 data.json 的 feet（原数据另存为 <名字>_raw）。"""
import sys, os, json, numpy as np, cv2
P = sys.argv[1]; args = sys.argv[2:]
sx = float(args[args.index('--sx') + 1]) if '--sx' in args else 2.5
sy = float(args[args.index('--sy') + 1]) if '--sy' in args else 4.0
names = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or not args[i - 1].startswith('--'))]
fps = 30
def is_dup(k):
    a = cv2.imread(f'{P}/frames/f{k:05d}.jpg', 0); b = cv2.imread(f'{P}/frames/f{k - 1:05d}.jpg', 0)
    if a is None or b is None: return False
    return float(np.abs(a.astype(np.int16) - b).mean()) < 0.6
def gauss(v, s):
    if s <= 0 or len(v) < 3: return v
    r = int(3 * s); k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    return np.convolve(np.pad(v, (r, r), mode='edge'), k, 'valid')
for path in (f'{P}/feet.json', f'{P}/data.json'):
    if not os.path.exists(path): continue
    D = json.load(open(path)); F = D['feet'] if path.endswith('data.json') else D
    for n in names:
        if n not in F: continue
        raw = F.get(n + '_raw', F[n]); F[n + '_raw'] = raw
        pts = [p for p in sorted(raw) if not is_dup(round(p[0] * fps) + 1)]
        segs, cur = [], [pts[0]]
        for p in pts[1:]:
            (segs.append(cur), cur := [p]) if p[0] - cur[-1][0] > 0.2 else cur.append(p)
        segs.append(cur); out = []
        for s in segs:
            a = np.array(s); a[:, 1] = gauss(a[:, 1], sx); a[:, 2] = gauss(a[:, 2], sy); out += a.round(2).tolist()
        F[n] = out
        print(path, n, len(raw), '->', len(out))
    json.dump(D, open(path, 'w'))
