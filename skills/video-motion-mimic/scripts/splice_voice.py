"""替换口播里的一句（用户补录）：在给定范围内用 DTW 精确找到原句，替换并做响度匹配。
用法：python3 splice_voice.py <原口播48k.wav> <补录(wav/mp3/mp4)> <大致开始秒> <大致结束秒> <输出.wav>
范围给宽一点（前后各多 1 秒）。脚本打印实际替换区间和时长差，之后的画面段落要整体顺延这个差值。"""
import sys, subprocess, wave
import numpy as np

sr = 48000

def rd(f):
    if not f.endswith('.wav'):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-vn', '-ac', '1', '-ar', str(sr), '/tmp/_patch.wav'], check=True)
        f = '/tmp/_patch.wav'
    w = wave.open(f)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    if w.getnchannels() > 1:
        x = x.reshape(-1, w.getnchannels()).mean(1)
    return x

V, P = rd(sys.argv[1]), rd(sys.argv[2])
lo, hi = float(sys.argv[3]), float(sys.argv[4])
env = np.convolve(np.abs(P), np.ones(480) / 480, 'same')
on = np.where(env > env.max() * 0.06)[0]
P = P[max(0, on[0] - 600):on[-1] + 600]           # 去掉补录前后的静音

hop, win = 480, 1024
idx = np.unique(np.geomspace(4, 130, 26).astype(int))
def feat(x):
    F = np.abs(np.array([np.fft.rfft(x[i:i + win] * np.hanning(win)) for i in range(0, len(x) - win, hop)]))
    M = np.stack([F[:, a:b].mean(1) for a, b in zip(idx[:-1], idx[1:])], 1)
    L = np.log(M + 1e-6); return L - L.mean(1, keepdims=True)
def dtw(a, b):
    D = np.sum((a[:, None] - b[None]) ** 2, 2); n, m = D.shape
    C = np.full((n + 1, m + 1), np.inf); C[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            C[i, j] = D[i - 1, j - 1] + min(C[i - 1, j], C[i, j - 1], C[i - 1, j - 1])
    return C[n, m] / (n + m)

# 候选边界 = 范围内的人声停顿
seg = V[int(lo * sr):int(hi * sr)]
e = np.convolve(np.abs(seg), np.ones(2400) / 2400, 'same')
q = np.where(e < np.percentile(e, 25))[0]
cand = sorted({lo, hi} | {round(lo + k / sr, 2) for k in q[::1200]})
fp, L = feat(P), len(P) / sr
best = None
for a in cand:
    for b in cand:
        if not (0.5 * L < b - a < 1.6 * L):
            continue
        c = dtw(fp, feat(V[int(a * sr):int(b * sr)]))
        if best is None or c < best[0]:
            best = (c, a, b)
_, a, b = best
seg = P * (np.sqrt(np.mean(V[int(a * sr):int(b * sr)] ** 2)) / np.sqrt(np.mean(P ** 2)))
f = int(0.008 * sr); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
out = np.r_[V[:int(a * sr)], seg, V[int(b * sr):]]
w = wave.open(sys.argv[5], 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
print(f'replaced {a:.2f}-{b:.2f} ({b - a:.2f}s) with {len(seg) / sr:.2f}s; shift after = {len(seg) / sr - (b - a):+.2f}s')
