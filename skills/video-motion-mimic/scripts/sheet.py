"""抽帧拼图，用来看素材：python3 sheet.py <视频> <输出.png> <开始秒> <结束秒> [步长=1] [列数=6]
每格左上角标时间。看完整视频先用步长 1；找射门 / 入网 / 切镜头用 0.1–0.3。"""
import sys, cv2, numpy as np

v, out, a, b = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
step = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
cols = int(sys.argv[6]) if len(sys.argv) > 6 else 6
cap = cv2.VideoCapture(v)
ims = []
t = a
while t <= b + 1e-6:
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
    ok, im = cap.read()
    if not ok:
        break
    im = cv2.resize(im, (400, int(400 * im.shape[0] / im.shape[1])))
    cv2.putText(im, f'{t:.2f}', (6, 26), 0, 0.8, (0, 255, 255), 2)
    ims.append(im)
    t += step
while len(ims) % cols:
    ims.append(np.zeros_like(ims[0]))
cv2.imwrite(out, cv2.vconcat([cv2.hconcat(ims[i:i + cols]) for i in range(0, len(ims), cols)]))
print(out, len(ims))
