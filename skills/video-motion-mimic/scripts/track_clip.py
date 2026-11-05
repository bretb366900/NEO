"""对一段“连贯镜头”做镜头跟踪 + 球员跟踪，写入项目 data.json 的 tracks。
用法：python3 track_clip.py <项目目录> <名字> <标定json> <标定帧秒> <另一端秒> [球员种子json]
  - 标定帧是起点；另一端秒 < 标定帧秒 时自动倒着跟踪（用于定格之前的推进段）。
  - 种子：{"kane": [x_px, y_px], ...}，标定帧里球员脚下像素（原图坐标）。可用 neo_players.detect 先看候选框。
  - 段内不能有切镜头（先用 cuts.py / sheet.py 确认）。
输出 <名字>_check.png：6 帧叠加场地线和球员圈，必须看一眼确认没有漂移、没有跟错人。"""
import sys, os, json, glob
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neo_track import track_camera, proj, MODEL
from neo_players import detect, associate, smooth

P, name, calib = sys.argv[1], sys.argv[2], sys.argv[3]
ta, tb = float(sys.argv[4]), float(sys.argv[5])
seeds = json.load(open(sys.argv[6])) if len(sys.argv) > 6 else {}
FR = sorted(glob.glob(f'{P}/frames/*.jpg')); fps = 30
ia, ib = round(ta * fps), round(tb * fps)
rev = ib < ia
paths = FR[ib:ia + 1][::-1] if rev else FR[ia:ib + 1]
Hs, _ = track_camera(paths, json.load(open(calib))['camera'])
players = {}
if seeds:
    dets = [detect(cv2.imread(p)) for p in paths]
    T = associate(Hs, dets, {k: (0, tuple(v)) for k, v in seeds.items()}, max_jump=1.3)
    players = {k: smooth(v, 5) for k, v in T.items()}
if rev:
    n = len(Hs); Hs = Hs[::-1]
    players = {k: {n - 1 - int(f): p for f, p in v.items()} for k, v in players.items()}
dense = {k: [v.get(f) for f in range(len(Hs))] for k, v in players.items()}

dj = f'{P}/data.json'
D = json.load(open(dj)) if os.path.exists(dj) else {}
D.setdefault('tracks', {})[name] = {'t0': min(ta, tb), 'fps': fps, 'H': [h.tolist() for h in Hs], 'players': dense}
json.dump(D, open(dj, 'w'))

src = FR[min(ia, ib):max(ia, ib) + 1]; ims = []
for k in np.linspace(0, len(Hs) - 1, 6).astype(int):
    im = cv2.imread(src[k])
    for _, _, pts in MODEL:
        q = proj(Hs[k], pts); q = q[np.all(np.abs(q) < 4000, axis=1)].astype(np.int32)
        if len(q) > 1:
            cv2.polylines(im, [q], False, (255, 0, 255), 3)
    for pid, arr in dense.items():
        if arr[k]:
            p = proj(Hs[k], [arr[k]])[0].astype(int)
            cv2.circle(im, tuple(p), 18, (0, 255, 255), 3)
            cv2.putText(im, pid, (p[0] - 20, p[1] + 45), 0, 1, (0, 255, 255), 2)
    cv2.putText(im, f'{min(ta, tb) + k / fps:.2f}', (30, 1050), 0, 1.5, (0, 255, 255), 3)
    ims.append(cv2.resize(im, (640, 360)))
cv2.imwrite(f'{P}/{name}_check.png', cv2.vconcat([cv2.hconcat(ims[:3]), cv2.hconcat(ims[3:])]))
print('tracked', len(Hs), 'frames ->', dj, '; check', f'{P}/{name}_check.png')
