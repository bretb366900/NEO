"""口播时间对齐（不需要语音识别）：按文稿逐小句，用人声停顿 + 字数比例估算每句起止。
用法：python3 align_voice.py <voice48.wav> <文稿.txt> <输出.json>
输出 [{start,end,text}]，误差约 ±0.5–1s。点名、转折、射门这类关键句，用 splice_voice.py 的 DTW 思路精确定位，或请用户确认。"""
import sys, re, json, wave
import numpy as np
from numpy.fft import rfft, rfftfreq

w = wave.open(sys.argv[1]); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
if w.getnchannels() > 1:
    x = x.reshape(-1, w.getnchannels()).mean(1)
hop, win = sr // 100, int(sr * 0.025)
F = np.abs(np.array([rfft(x[i:i + win] * np.hanning(win)) for i in range(0, len(x) - win, hop)]))
fr = rfftfreq(win, 1 / sr)
e = 10 * np.log10(F[:, (fr > 300) & (fr < 3400)].sum(1) ** 2 + 1e-9)
es = np.convolve(e, np.ones(9) / 9, 'same')
low = es < (np.percentile(es, 10) + np.median(es)) / 2
dips, i = [], 0
while i < len(low):
    if low[i]:
        j = i
        while j < len(low) and low[j]:
            j += 1
        if (j - i) / 100 >= 0.12:
            dips.append((i / 100, (j - 1) / 100))
        i = j
    else:
        i += 1
dur = len(x) / sr
t0 = dips[0][1] if dips and dips[0][0] < 0.05 else 0.0
tail = dips[-1][0] if dips and dips[-1][1] > dur - 0.1 else dur
dips = [d for d in dips if t0 < d[0] and d[1] < tail]

txt = open(sys.argv[2]).read().replace('\n', '')
parts = re.split(r'([，。？！、；：])', txt)
clauses = [(parts[k], parts[k + 1] if k + 1 < len(parts) else '') for k in range(0, len(parts), 2) if parts[k].strip()]

def s2r(s):  # “有声时间” → 真实时间（跳过停顿）
    t, acc = t0, 0.0
    for a, b in dips:
        if acc + (a - t) >= s:
            return t + (s - acc)
        acc += a - t; t = b
    return t + (s - acc)

total = (tail - t0) - sum(b - a for a, b in dips)
N = sum(len(c) for c, _ in clauses)
cum, out, prev, used = 0, [], t0, set()
for c, p in clauses:
    cum += len(c); e_ = s2r(total * cum / N)
    near = [d for d in dips if abs(d[0] - e_) < 0.7 and d not in used and d[0] > prev + 0.3]
    if near:
        d = min(near, key=lambda d: abs(d[0] - e_)); used.add(d); end, nxt = d
    else:
        end, nxt = e_, e_
    out.append({'start': round(prev, 2), 'end': round(end, 2), 'text': c + p}); prev = nxt
out[-1]['end'] = round(tail, 2)
for o in out:
    print(f"{o['start']:6.2f}-{o['end']:6.2f}  {o['text']}")
json.dump(out, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
