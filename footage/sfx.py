"""
NEO 音效：全部用代码合成（无版权问题），并按事件表混进口播。
用法：python3 sfx.py events.json voice.wav out.wav
事件 kind：freeze / whoosh / boom / kick / net / pop / swoosh / swish / sweep / ping / hit / tick
"""
import sys, json, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
def t(d): return np.arange(int(SR * d)) / SR
def env(n, a=0.005, r=0.2):
    x = np.arange(n) / SR
    return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / max(r, 1e-4))
def lp(x, fc):
    # 一阶低通（多次叠加更陡）
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y
def hp(x, fc): return x - lp(x, fc)
def bp(x, lo, hi): return hp(lp(lp(x, hi), hi), lo)
def norm(x, peak): return x / (np.abs(x).max() + 1e-9) * peak
def noise(d): return rng.standard_normal(int(SR * d))

def sweep_noise(d, f0, f1, q=3):
    # 频率随时间滑动的带通噪声（风声 / whoosh）
    n = noise(d); out = np.zeros_like(n); seg = 512
    for i in range(0, len(n), seg):
        k = i / len(n); fc = f0 * (f1 / f0) ** k
        out[i:i + seg] = bp(n[i:i + seg + 0][:seg], fc / q * 1.0, fc)[:len(out[i:i + seg])]
    return out

def make():
    S = {}
    # 定格：快门“咔” + 低频冲击
    d = 0.45; x = t(d)
    thump = np.sin(2 * np.pi * (90 * np.exp(-x * 8) + 45) * x) * env(len(x), 0.002, 0.12)
    click = hp(noise(d), 3000) * env(len(x), 0.0005, 0.012)
    S['freeze'] = norm(thump * 0.9 + click * 0.6, 0.85)
    # 转场 whoosh
    d = 0.35; w = sweep_noise(d, 400, 4000) * np.hanning(int(SR * d)) ** 1.5
    S['whoosh'] = norm(w, 0.5)
    # 黑屏：沉闷的 boom
    d = 0.9; x = t(d)
    S['boom'] = norm(np.sin(2 * np.pi * (60 * np.exp(-x * 3) + 32) * x) * env(len(x), 0.004, 0.35) + lp(noise(d), 200) * env(len(x), 0.002, 0.2) * 0.6, 0.9)
    # 踢球：短促闷击 + 皮面高频
    d = 0.18; x = t(d)
    S['kick'] = norm(np.sin(2 * np.pi * (180 * np.exp(-x * 40) + 70) * x) * env(len(x), 0.0008, 0.05)
                     + bp(noise(d), 1500, 5000) * env(len(x), 0.0003, 0.008) * 0.7, 0.95)
    # 进网：球网“唰”声（带通噪声快起慢收）+ 一点低频
    d = 0.75; x = t(d)
    rustle = bp(noise(d), 1800, 7000) * env(len(x), 0.01, 0.22)
    S['net'] = norm(rustle + np.sin(2 * np.pi * 70 * x) * env(len(x), 0.002, 0.1) * 0.5, 0.75)
    # 标签弹出：气泡 pop
    d = 0.12; x = t(d)
    S['pop'] = norm(np.sin(2 * np.pi * (900 + 1400 * np.exp(-x * 60)) * x) * env(len(x), 0.001, 0.035), 0.45)
    # 传球线：上扬的 swoosh
    d = 0.5; S['swoosh'] = norm(sweep_noise(d, 600, 6000) * np.hanning(int(SR * d)) ** 2, 0.4)
    d = 0.35; S['swish'] = norm(sweep_noise(d, 1500, 7000) * np.hanning(int(SR * d)) ** 2, 0.25)
    # 区域：柔和的上扫
    d = 0.6; x = t(d)
    S['sweep'] = norm(np.sin(2 * np.pi * (300 + 500 * x / d) * x) * np.hanning(len(x)) * 0.6 + sweep_noise(d, 500, 2500) * np.hanning(len(x)) * 0.3, 0.3)
    # 光圈：清脆 ping
    d = 0.5; x = t(d)
    S['ping'] = norm((np.sin(2 * np.pi * 1760 * x) + 0.4 * np.sin(2 * np.pi * 2640 * x)) * env(len(x), 0.002, 0.12), 0.28)
    # 红叉：短促撞击
    d = 0.25; x = t(d)
    S['hit'] = norm(np.sin(2 * np.pi * (220 * np.exp(-x * 20) + 90) * x) * env(len(x), 0.001, 0.06) + hp(noise(d), 2000) * env(len(x), 0.0005, 0.02) * 0.5, 0.6)
    # 测距：两声 tick
    d = 0.2; x = t(d); tk = np.sin(2 * np.pi * 2400 * x) * env(len(x), 0.0005, 0.015)
    S['tick'] = norm(np.r_[tk, np.zeros(int(SR * 0.06)), tk], 0.35)
    # 打字声：清脆短促的机械键 click（一点高频噪声 + 短促低频敲击），每次略有变化
    d = 0.06; x = t(d)
    S['key'] = norm(hp(noise(d), 2500) * env(len(x), 0.0003, 0.006) * 0.8
                    + np.sin(2 * np.pi * 420 * x) * env(len(x), 0.0005, 0.012) * 0.6, 0.5)
    return S

def read_wav(fn):
    w = wave.open(fn); sr = w.getframerate(); ch = w.getnchannels()
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    if ch > 1: x = x.reshape(-1, ch).mean(1)
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return x

if __name__ == '__main__':
    events = json.load(open(sys.argv[1])); voice = read_wav(sys.argv[2])
    S = make(); bed = np.zeros(len(voice) + SR)
    for e in events:
        s = S[e['kind']] * e.get('gain', 1.0); i = int(e['t'] * SR)
        bed[i:i + len(s)] += s[:len(bed) - i]
    bed = bed[:len(voice)]
    # 口播优先：有人声时音效压低（简单侧链）
    venv = np.convolve(np.abs(voice), np.ones(2400) / 2400, 'same')
    duck = 1 - 0.45 * np.clip(venv / (np.percentile(venv, 90) + 1e-9), 0, 1)
    mix = voice + bed * 0.55 * duck
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    st = (np.clip(np.repeat(mix[:, None], 2, 1), -1, 1) * 32767).astype(np.int16)
    w = wave.open(sys.argv[3], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
    print('mixed', len(events), 'events')
