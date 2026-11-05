"""标定帧像素 → 球场坐标（米），给定格标注取点用。
用法：python3 pitch_coords.py <标定json> '{"kane":[1072,508],"ball":[1100,480]}'
也可以列出标定帧里自动检测到的球员脚下像素：python3 pitch_coords.py <标定json> --detect <帧.jpg> <输出.png>"""
import sys, os, json
import numpy as np

H = np.array(json.load(open(sys.argv[1]))['H'])
Hi = np.linalg.inv(H)
def to_pitch(x, y):
    v = Hi @ [x, y, 1]; return [round(float(v[0] / v[2]), 2), round(float(v[1] / v[2]), 2)]

if sys.argv[2] == '--detect':
    import cv2
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from neo_players import detect
    im = cv2.imread(sys.argv[3]); D = detect(im)
    for i, d in enumerate(D):
        x, y, w, h = d['box']
        col = (0, 0, 255) if d['team'] == 'atm' else (255, 255, 255)
        cv2.rectangle(im, (x, y), (x + w, y + h), col, 2)
        cv2.putText(im, str(i), (x, y - 6), 0, 1.0, (0, 255, 255), 3)
        print(i, d['team'], [int(v) for v in d['foot']], to_pitch(*d['foot']))
    cv2.imwrite(sys.argv[4], im)
else:
    for k, (x, y) in json.loads(sys.argv[2]).items():
        print(k, to_pitch(x, y))
