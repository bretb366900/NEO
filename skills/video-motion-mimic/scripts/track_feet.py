"""逐帧跟踪球员脚下位置（给慢镜头光圈用，保证贴在脚下）。
用法：python3 track_feet.py <项目目录> <起始秒> <结束秒> <名字> <x> <y> [<名字> <x> <y> ...]
  x, y：起始帧里该球员两脚之间的像素位置（大致即可，脚本会找到包含它的人形区域做框）。
输出：<项目>/feet.json 里追加 {名字: [[秒, x, y], ...]}（每帧一个，已平滑），
      并生成 <项目>/feet_<名字>.png 抽 6 帧检查光圈点是否在脚下。
剪辑脚本里用：{ type: 'footring', center: { keys: FEET.名字 } }"""
import sys, os, json, glob
import numpy as np, cv2

P, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
args = sys.argv[4:]
# 每个球员：名字 x y（自动找框）或 名字 x,y,w,h（手动给起始框，更稳）
seeds = []
i = 0
while i < len(args):
    if ',' in args[i + 1]:
        seeds.append((args[i], tuple(int(v) for v in args[i + 1].split(',')))); i += 2
    else:
        seeds.append((args[i], (float(args[i + 1]), float(args[i + 2])))); i += 3
FR = sorted(glob.glob(f'{P}/frames/*.jpg')); fps = 30
i0, i1 = round(t0 * fps), round(t1 * fps)

def fg_mask(im):
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    grass = (hsv[..., 0] > 28) & (hsv[..., 0] < 85) & (hsv[..., 1] > 50)
    line = (hsv[..., 1] < 50) & (hsv[..., 2] > 200)
    m = (~grass & ~line).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 7), np.uint8))

def init_box(im, x, y):
    """在种子点上方找人形前景块，返回 (x, y, w, h)。"""
    m = fg_mask(im); H, W = m.shape
    # 只看种子点附近区域
    r = 260
    x0, y0, x1, y1 = max(0, int(x - r)), max(0, int(y - 2.2 * r)), min(W, int(x + r)), min(H, int(y + 40))
    sub = np.ascontiguousarray(m[y0:y1, x0:x1])
    n, lab, st, cen = cv2.connectedComponentsWithStats(sub)
    best = None
    for k in range(1, n):
        bx, by, bw, bh, a = st[k]
        if a < 150: continue
        fx, fy = x0 + bx + bw / 2, y0 + by + bh
        d = np.hypot(fx - x, (fy - y) * 1.5)
        if best is None or d < best[0]: best = (d, (x0 + bx, y0 + by, bw, bh))
    if best is None or best[0] > 160:
        h = 220; return (int(x - h * 0.25), int(y - h), int(h * 0.5), h)
    return tuple(int(v) for v in best[1])

out = json.load(open(f'{P}/feet.json')) if os.path.exists(f'{P}/feet.json') else {}
first = cv2.imread(FR[i0])
for name, sd in seeds:
    box = sd if len(sd) == 4 else init_box(first, *sd)
    tr = cv2.TrackerCSRT.create(); tr.init(first, box)
    pts = [(i0, box[0] + box[2] / 2, box[1] + box[3])]
    last = box
    for i in range(i0 + 1, i1 + 1):
        im = cv2.imread(FR[i]); ok, b = tr.update(im)
        if ok:
            x, y, w, h = b
            foot_x, foot_y = x + w / 2, y + h
            pts.append((i, foot_x, foot_y)); last = b
        else:
            pts.append((i, pts[-1][1], pts[-1][2]))
    P_ = np.array([[p[1], p[2]] for p in pts])
    k = 5; pad = np.pad(P_, ((k // 2, k // 2), (0, 0)), mode='edge')
    sm = np.c_[np.convolve(pad[:, 0], np.ones(k) / k, 'valid'), np.convolve(pad[:, 1], np.ones(k) / k, 'valid')]
    out[name] = [[round(pts[j][0] / fps, 4), round(float(sm[j][0]), 1), round(float(sm[j][1]), 1)] for j in range(len(pts))]
    ims = []
    for j in np.linspace(0, len(pts) - 1, 6).astype(int):
        im = cv2.imread(FR[pts[j][0]])
        cx, cy = int(sm[j][0]), int(sm[j][1])
        cv2.ellipse(im, (cx, cy), (60, 18), 0, 0, 360, (0, 255, 200), 4)
        cv2.putText(im, f'{pts[j][0] / fps:.2f}', (30, 80), 0, 2, (0, 255, 255), 4)
        ims.append(cv2.resize(im, (640, 360)))
    cv2.imwrite(f'{P}/feet_{name}.png', cv2.vconcat([cv2.hconcat(ims[:3]), cv2.hconcat(ims[3:])]))
    print(name, 'init box', box, 'frames', len(pts))
json.dump(out, open(f'{P}/feet.json', 'w'))
