import sys, json, glob, numpy as np, cv2
sys.path.insert(0, '/home/user/NEO/footage')
from neo_track import track_camera, proj, MODEL
FR = sorted(glob.glob('frames/*.jpg'))
def idx(t): return int(round(t * 30))
out = {}
for name, key, t0, t1 in (('r1', 'K1.json', 10.00, 12.70), ('r2', 'K2.json', 43.60, 46.10)):
    P0 = json.load(open(key))['camera']
    paths = FR[idx(t0):idx(t1) + 1]
    Hs, params = track_camera(paths, P0, log=lambda m: print(name, m))
    out[name] = {'t0': t0, 'fps': 30, 'H': [h.tolist() for h in Hs]}
    dbg = []
    for k in np.linspace(0, len(paths) - 1, 6).astype(int):
        im = cv2.imread(paths[k])
        for _, _, pts in MODEL:
            q = proj(Hs[k], pts); q = q[np.all(np.abs(q) < 4000, axis=1)].astype(np.int32)
            if len(q) > 1: cv2.polylines(im, [q], False, (255, 0, 255), 3)
        cv2.putText(im, f'{t0 + k / 30:.2f}', (30, 1050), 0, 1.5, (0, 255, 255), 3)
        dbg.append(cv2.resize(im, (640, 360)))
    cv2.imwrite(f'track_{name}.png', cv2.vconcat([cv2.hconcat(dbg[:3]), cv2.hconcat(dbg[3:])]))
json.dump(out, open('camtrack.json', 'w'))
