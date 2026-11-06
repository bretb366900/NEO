"""把跟踪得到的脚下点吸附到真实脚底：在 (x±dx, y-up … y+down) 窗口内，找球员（非草地）像素的最低一行。
用法：python3 refine_feet.py <项目目录> <名字> [dx=18] [up=60] [down=25]   （改写 feet.json 中该名字）"""
import sys, json, glob
import numpy as np, cv2
P, name = sys.argv[1], sys.argv[2]
dx, up, down = [int(v) for v in (sys.argv[3:6] + ['18', '60', '25'][len(sys.argv[3:6]):])]
FR = sorted(glob.glob(f'{P}/frames/*.jpg'))
F = json.load(open(f'{P}/feet.json')); out = []
for t, x, y in F[name]:
    im = cv2.imread(FR[round(t * 30)]); H, W = im.shape[:2]
    x0, x1, y0, y1 = int(max(0, x - dx)), int(min(W, x + dx)), int(max(0, y - up)), int(min(H, y + down))
    sub = im[y0:y1, x0:x1].astype(int)
    r, g, b = sub[..., 2], sub[..., 1], sub[..., 0]
    body = ~((g > r + 8) & (g > b + 4))
    rows = body.sum(1) >= 3
    ny = y
    # 从上往下：找连续的身体像素段，取其最低行（要求上方至少 6 行也是身体，避免抓到草地噪点）
    run = 0
    for j in range(len(rows)):
        run = run + 1 if rows[j] else 0
        if run >= 6: ny = y0 + j
    out.append([t, x, round(float(ny), 1)])
ys = np.array([o[2] for o in out]); k = 5; pad = np.pad(ys, (2, 2), mode='edge'); sm = np.convolve(pad, np.ones(k) / k, 'valid')
F[name] = [[o[0], o[1], round(float(sm[i]) + 2, 1)] for i, o in enumerate(out)]
json.dump(F, open(f'{P}/feet.json', 'w')); print(name, 'refined', len(out))
