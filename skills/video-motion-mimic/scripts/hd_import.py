#!/usr/bin/env python3
"""
导入 AI 还原后的定格图：和原图对齐、检查、替换。
用法: python3 hd_import.py <项目目录> <还原图目录> [--max-shift 6]
  还原图文件名保持 hd_export 导出时的名字（<项目名>_<秒>.jpg / .png 均可）。
做什么:
  1. 缩放到原图尺寸；SIFT 特征点 + RANSAC 求单应，把还原图对齐到原图（纠正 AI 重画带来的微小偏移 / 缩放）。
  2. 报告对齐后的残余偏移（像素，中位数 / 95 分位）和对齐前的偏移；超过 --max-shift 判为不合格，需要重做。
  3. 合格的写到 <项目>/frames_hd/fNNNNN.jpg，并把列表写进 data.json 的 "hd"（剪辑脚本据此换用高清图）。
  4. 每张出一张检查图 <项目>/hd_check_<秒>.jpg：左原图 / 右对齐后的还原图 / 下方差异图。
"""
import sys, os, json, glob, re
import numpy as np, cv2


def align(orig, enh):
    h, w = orig.shape[:2]
    enh = cv2.resize(enh, (w, h), interpolation=cv2.INTER_AREA if enh.shape[1] > w else cv2.INTER_CUBIC)
    g1, g2 = cv2.cvtColor(orig, cv2.COLOR_BGR2GRAY), cv2.cvtColor(enh, cv2.COLOR_BGR2GRAY)
    sift = cv2.SIFT_create(6000)
    k1, d1 = sift.detectAndCompute(g1, None); k2, d2 = sift.detectAndCompute(g2, None)
    if d1 is None or d2 is None: return enh, None, None, 0
    m = cv2.BFMatcher().knnMatch(d2, d1, k=2)
    good = [a for a, b in (x for x in m if len(x) == 2) if a.distance < 0.75 * b.distance]
    if len(good) < 20: return enh, None, None, len(good)
    src = np.float32([k2[g.queryIdx].pt for g in good]); dst = np.float32([k1[g.trainIdx].pt for g in good])
    Hm, inl = cv2.findHomography(src, dst, cv2.RANSAC, 3.0)
    inl = inl.ravel().astype(bool)
    before = np.linalg.norm(src[inl] - dst[inl], axis=1)   # 只统计有效匹配点
    # 合理性检查：还原图和原图只差缩放 / 微小平移，单应应接近相似变换；离谱的（拉伸、透视大）视为对不上
    sx = np.hypot(Hm[0, 0], Hm[1, 0]); sy = np.hypot(Hm[0, 1], Hm[1, 1])
    if not (0.6 < sx < 1.6 and 0.6 < sy < 1.6 and abs(sx / sy - 1) < 0.08 and abs(Hm[2, 0]) < 2e-4 and abs(Hm[2, 1]) < 2e-4):
        return enh, None, None, int(inl.sum())
    proj = cv2.perspectiveTransform(src[inl][None], Hm)[0]
    after = np.linalg.norm(proj - dst[inl], axis=1)
    out = cv2.warpPerspective(enh, Hm, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return out, before, after, int(inl.sum())


def match_color(img, ref):
    """色调匹配（Lab 空间均值 / 方差对齐）：还原图的整体颜色、亮度跟原片一致，定格和前后慢放切换时不跳色"""
    a = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32); b = cv2.cvtColor(ref, cv2.COLOR_BGR2LAB).astype(np.float32)
    for c in range(3):
        ma, sa = a[..., c].mean(), a[..., c].std() + 1e-6; mb, sb = b[..., c].mean(), b[..., c].std()
        a[..., c] = (a[..., c] - ma) * (sb / sa) + mb
    return cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def main():
    root, src_dir = sys.argv[1], sys.argv[2]
    mx = float(sys.argv[sys.argv.index('--max-shift') + 1]) if '--max-shift' in sys.argv else 6.0
    lst = json.load(open(os.path.join(root, 'hd_export', 'hd_list.json')))
    os.makedirs(os.path.join(root, 'frames_hd'), exist_ok=True)
    dp = os.path.join(root, 'data.json'); D = json.load(open(dp)); hd = set(D.get('hd', []))
    ok_all = True
    for it in lst:
        stem = os.path.splitext(it['file'])[0]
        cands = [p for p in glob.glob(os.path.join(src_dir, stem + '.*')) if os.path.splitext(p)[1].lower() in ('.jpg', '.jpeg', '.png', '.webp')]
        if not cands:   # 文件名里的秒数就近匹配（±0.05 秒），兼容手写 / 四舍五入不同的名字
            best = None
            for p in glob.glob(os.path.join(src_dir, '*')):
                if os.path.splitext(p)[1].lower() not in ('.jpg', '.jpeg', '.png', '.webp'): continue
                for x in re.findall(r'(\d+\.\d+|\d+)', os.path.basename(p)):
                    d = abs(float(x) - it['t'])
                    if d <= 0.03 and (best is None or d < best[0]): best = (d, p)
            if best: cands.append(best[1])
        if not cands: print(f'[缺] {it["file"]}：没有找到还原图'); ok_all = False; continue
        orig = cv2.imread(os.path.join(root, it['image'])); enh = cv2.imread(cands[0])
        out, before, after, n = align(orig, enh)
        if '--no-color' not in sys.argv: out = match_color(out, orig)
        if after is None:
            print(f'[不合格] {it["file"]}：匹配点太少（{n}），构图可能被改了，请重做'); ok_all = False; continue
        med, p95, bmed = float(np.median(after)), float(np.percentile(after, 95)), float(np.median(before))
        good = med <= mx / 2 and p95 <= mx
        diff = cv2.absdiff(cv2.GaussianBlur(orig, (0, 0), 3), cv2.GaussianBlur(out, (0, 0), 3))
        diff = cv2.applyColorMap(cv2.convertScaleAbs(diff.max(2), alpha=3), cv2.COLORMAP_INFERNO)
        sm = lambda im: cv2.resize(im, (960, 540))
        chk = np.vstack([np.hstack([sm(orig), sm(out)]), np.hstack([sm(diff), np.zeros((540, 960, 3), np.uint8)])])
        cv2.putText(chk, f'{it["file"]}  shift before {bmed:.1f}px  after med {med:.1f} / p95 {p95:.1f}px  {"OK" if good else "REDO"}', (980, 600), 0, 0.8, (0, 255, 255) if good else (0, 0, 255), 2)
        cv2.imwrite(os.path.join(root, f'hd_check_{it["t"]}.jpg'), chk, [cv2.IMWRITE_JPEG_QUALITY, 88])
        tag = '合格' if good else '不合格'
        print(f'[{tag}] {it["file"]}：对齐前偏移 {bmed:.1f}px → 对齐后 中位 {med:.1f}px / 95分位 {p95:.1f}px（{n} 个匹配点）')
        if good:
            cv2.imwrite(os.path.join(root, 'frames_hd', os.path.basename(it['image'])), out, [cv2.IMWRITE_JPEG_QUALITY, 95])
            hd.add(it['image'])
        else:
            ok_all = False
    D['hd'] = sorted(hd); json.dump(D, open(dp, 'w'))
    print('全部合格' if ok_all else '有图需要重做（见上方 [不合格] / [缺]）', f'；已替换 {len(hd)} 张 → frames_hd/')


if __name__ == '__main__':
    main()
