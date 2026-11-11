#!/usr/bin/env python3
"""Per-frame feet tracker for wide broadcast shots.
Finds the player's shirt blob by kit colour near the predicted position, then walks down
through non-grass pixels (shorts, legs, boots) to the lowest contact row. Output: feet point per frame."""
import cv2, numpy as np, json, sys
from scipy import ndimage as ndi

FPS = 25.0
_cap = {}
def frames(path, t0, t1):
    cap = cv2.VideoCapture(path)
    cap.set(cv2.CAP_PROP_POS_FRAMES, max(0, int(round(t0 * FPS)) - 2))
    out = []
    while True:
        i = int(round(cap.get(cv2.CAP_PROP_POS_FRAMES)))
        ok, f = cap.read()
        if not ok: break
        t = i / FPS
        if t > t1 + .5 / FPS: break
        if t >= t0 - .5 / FPS: out.append((t, f))
    return out

def masks(f):
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
    H, S, V = hsv[..., 0].astype(int), hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    grass = (H >= 30) & (H <= 90) & (S >= 45) & (V >= 40)
    kits = {
        'yellow': (H >= 18) & (H <= 34) & (S >= 110) & (V >= 120),
        'dark': (V <= 85) & ~grass,
        'red': ((H <= 10) | (H >= 170)) & (S >= 110) & (V >= 90),
    }
    return grass, kits

def find(f, pred, kit, scale):
    """pred: approximate feet point. scale: px per metre near the player (sets search sizes)."""
    grass, kits = masks(f)
    km = kits[kit]
    h, w = km.shape
    R = int(max(14, scale * 1.6))
    x0, x1 = max(0, int(pred[0] - R)), min(w, int(pred[0] + R))
    y0, y1 = max(0, int(pred[1] - R - scale * 2.2)), min(h, int(pred[1] + R * .6))
    sub = km[y0:y1, x0:x1]
    lab, n = ndi.label(sub, structure=np.ones((3, 3)))
    if n == 0: return None
    best, bs = None, 1e9
    exp_torso = (pred[0], pred[1] - scale * 1.05)   # shirt sits ~1 m above the boots
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if len(ys) < max(3, scale * scale * .02): continue
        cx, cy = xs.mean() + x0, ys.mean() + y0
        d = np.hypot(cx - exp_torso[0], (cy - exp_torso[1]) * 1.2)
        if d < bs: bs, best = d, (xs + x0, ys + y0)
    if best is None or bs > R * 1.3: return None
    xs, ys = best
    cx = int(np.median(xs)); bottom = ys.max()
    half = int(max(3, (xs.max() - xs.min()) * .8 + 2))
    # walk down from the shirt through non-grass pixels to the boots
    ng = ~grass
    y = bottom; gap = 0; last = bottom; colsx = []
    while y < min(h - 1, bottom + scale * 1.6):
        y += 1
        row = ng[y, max(0, cx - half):min(w, cx + half + 1)]
        if row.any():
            gap = 0; last = y
            colsx.append(np.nonzero(row)[0].mean() + max(0, cx - half))
        else:
            gap += 1
            if gap > 1: break
    fx = float(np.mean(colsx[-3:])) if colsx else float(cx)
    # walk up from the shirt top through non-grass pixels to the top of the head
    top = ys.min(); y = top; gap = 0; head = top; hxs = []
    hw = int(max(2, (xs.max() - xs.min()) * .45 + 1))
    while y > max(1, top - scale * 1.4):
        y -= 1
        row = ng[y, max(0, cx - hw):min(w, cx + hw + 1)]
        if row.any():
            gap = 0; head = y; hxs.append(np.nonzero(row)[0].mean() + max(0, cx - hw))
        else:
            gap += 1
            if gap > 2: break
    hx = float(np.mean(hxs[-3:])) if hxs else float(np.median(xs))
    return [fx, float(last) + .5, hx, float(head)]

def track(path, t0, t1, seed, kit, scale):
    fr = frames(path, t0, t1)
    out = []; pos = list(seed); vel = [0, 0]
    for t, f in fr:
        pred = [pos[0] + vel[0], pos[1] + vel[1]]
        r = find(f, pred, kit, scale)
        if r is None:
            r = find(f, pos, kit, scale * 1.5)  # widen search around last good point
        if r is None: r = list(pos) if len(pos) == 4 else [pos[0], pos[1], pos[0], pos[1] - scale * 1.9]; vel = [0, 0]
        else:
            if out: vel = [.3 * vel[0] + .3 * (r[0] - pos[0]), .3 * vel[1] + .3 * (r[1] - pos[1])]
        pos = r; out.append([t] + list(r))
    # light smoothing (3-frame) to remove pixel jitter
    sm = []
    for i in range(len(out)):
        a = out[max(0, i - 1):i + 2]
        sm.append([out[i][0]] + [sum(p[k] for p in a) / len(a) for k in range(1, 5)])
    # head point: robust per-track height (feet->head) so the label never jumps with a stray limb
    hs = [p[2] - p[4] for p in sm]
    good = [h for h in hs if h > scale * 1.2]
    H = float(np.median(good)) if good else scale * 2.6
    for p in sm:
        h = p[2] - p[4]
        if not (H * .88 < h < H * 1.15): p[4] = p[2] - H
        if abs(p[3] - p[1]) > scale * .5: p[3] = p[1] + np.sign(p[3] - p[1]) * scale * .5
    # head = feet + per-track median offset: the label rides on the (accurate) feet track, always centred
    offs = [(p[3] - p[1], p[4] - p[2]) for p in sm if H * .88 < p[2] - p[4] < H * 1.15]
    dx = float(np.median([o[0] for o in offs])) if offs else 0.0
    dx = float(np.clip(dx, -scale * .25, scale * .25))
    out2 = [p[:3] + [p[1] + dx, p[2] - H] for p in sm]
    return out2

if __name__ == '__main__':
    jobs = json.load(open(sys.argv[1]))
    res = {}
    for key, j in jobs.items():
        res[key] = track('src.webm', j['from'], j['to'], j['seed'], j['kit'], j.get('scale', 20))
        print(key, len(res[key]), [list(map(lambda v: round(v, 1), p)) for p in res[key][::max(1, len(res[key]) // 5)]])
    json.dump(res, open(sys.argv[2], 'w'))
