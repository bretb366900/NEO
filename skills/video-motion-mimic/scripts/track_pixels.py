"""无标定的画面跟踪：以某一帧的像素坐标为“地面坐标”，逐帧估计图像单应（草地光流 + RANSAC），
让光圈 / 箭头 / 标签跟着镜头运动贴住画面。用于看不清场地线、无法标定的镜头。
用法：python3 track_pixels.py <项目目录> <名字> <参考帧秒> <结束秒>（结束秒 < 参考帧秒 时往前跟）
图元坐标写参考帧里的像素；footring 的 r 也是像素（约 35–60）。"""
import sys, os, json, glob
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neo_track import grass_mask
P, name, ta, tb = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
FR = sorted(glob.glob(f'{P}/frames/*.jpg')); fps = 30
ia, ib = round(ta * fps), round(tb * fps); step = 1 if ib >= ia else -1
M = np.eye(3); Hs = {ia: M.copy()}
prev = cv2.imread(FR[ia]); pg = cv2.cvtColor(prev, cv2.COLOR_BGR2GRAY)
for i in range(ia + step, ib + step, step):
    cur = cv2.imread(FR[i]); cg = cv2.cvtColor(cur, cv2.COLOR_BGR2GRAY)
    p0 = cv2.goodFeaturesToTrack(pg, 3000, 0.002, 6, mask=grass_mask(prev, top=0)).reshape(-1, 2)
    p1, st, _ = cv2.calcOpticalFlowPyrLK(pg, cg, p0.reshape(-1, 1, 2), None, winSize=(25, 25), maxLevel=3)
    ok = st.ravel() == 1
    D, _ = cv2.findHomography(p0[ok], p1.reshape(-1, 2)[ok], cv2.RANSAC, 1.5)
    M = D @ M; M /= M[2, 2]; Hs[i] = M.copy()
    prev, pg = cur, cg
idx = sorted(Hs)
dj = f'{P}/data.json'; Dj = json.load(open(dj)) if os.path.exists(dj) else {}
Dj.setdefault('tracks', {})[name] = {'t0': idx[0] / fps, 'fps': fps, 'H': [Hs[i].tolist() for i in idx], 'players': {}, 'pixel': True}
json.dump(Dj, open(dj, 'w'))
print('tracked', len(idx), 'frames', idx[0] / fps, '->', idx[-1] / fps)
