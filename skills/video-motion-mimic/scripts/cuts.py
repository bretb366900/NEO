"""找镜头硬切点：python3 cuts.py <frames目录> [fps=30]
注意：回放的擦除转场、跟拍摇镜不一定被识别；关键段落（尤其射门到入网）仍要用 sheet.py 逐帧确认是同一个镜头。"""
import sys, glob, cv2

FR = sorted(glob.glob(sys.argv[1] + '/*.jpg'))
fps = float(sys.argv[2]) if len(sys.argv) > 2 else 30
prev, out = None, []
for i, f in enumerate(FR):
    im = cv2.resize(cv2.imread(f), (160, 90))
    h = cv2.calcHist([cv2.cvtColor(im, cv2.COLOR_BGR2HSV)], [0, 1], None, [30, 16], [0, 180, 0, 256])
    cv2.normalize(h, h)
    if prev is not None and cv2.compareHist(prev, h, cv2.HISTCMP_BHATTACHARYYA) > 0.25:
        out.append(round(i / fps, 2))
    prev = h
print('cuts at:', out)
