#!/usr/bin/env python3
"""Tape-rewind transition: plays src 6.2 -> 0.75 backwards, accelerating, with a VHS look and a big ◀◀."""
import cv2, numpy as np, subprocess, sys
SRC, T_FROM, T_TO, DUR, FPS = 'src.webm', 2.6, 0.75, 1.6, 30
W, H = 1920, 1088
CROPX = 130 * 2                      # 4:3 window in 2x pixels: [CROPX, CROPX+1450]
CX, CY = CROPX + 725, H // 2 - 10

cap = cv2.VideoCapture(SRC); cap.set(cv2.CAP_PROP_POS_MSEC, (T_TO - .1) * 1000)
frames = []
while True:
    t = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000; ok, f = cap.read()
    if not ok or t > T_FROM + .1: break
    frames.append((t, f))
ts = np.array([t for t, _ in frames])
rng = np.random.default_rng(7)
N = int(round(DUR * FPS))
out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', 'seg/s00c_rew.mp4'], stdin=subprocess.PIPE)

def tri(img, x, y, s, col):
    pts = np.array([[x, y], [x + s, y - s * .62], [x + s, y + s * .62]], np.int32)
    cv2.fillPoly(img, [pts], col, cv2.LINE_AA)

for i in range(N):
    u = i / (N - 1)
    e = u ** 1.8                                   # accelerate
    st = T_FROM - (T_FROM - T_TO) * e
    f = frames[int(np.argmin(np.abs(ts - st)))][1]
    img = cv2.resize(f, (W, H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    # VHS look: mild desaturation, contrast, RGB split that grows with speed
    gray = img.mean(2, keepdims=True); img = img * .72 + gray * .28
    sp = 1 + 6 * e
    b, g, r = img[..., 0], img[..., 1], img[..., 2]
    img = np.stack([np.roll(b, -int(sp), 1), g, np.roll(r, int(sp), 1)], 2)
    # horizontal tracking bands that roll down
    for k in range(3):
        y0 = int((u * 900 + k * 360 + rng.integers(0, 40)) % H); hgt = int(18 + 30 * e)
        sh = int(rng.integers(12, 40) * (0.6 + e))
        img[y0:y0 + hgt] = np.roll(img[y0:y0 + hgt], sh, 1) * 1.15 + 10
    # scanlines + noise
    img[::3] *= .86
    img += rng.normal(0, 6 + 8 * e, img.shape[:2])[..., None]
    img = np.clip(img, 0, 255).astype(np.uint8)
    # ◀◀ with glow, pulsing
    ov = np.zeros_like(img); s = 120; pulse = .75 + .25 * np.sin(u * 30)
    tri(ov, CX - s - 10, CY, s, (255, 255, 255)); tri(ov, CX + 10, CY, s, (255, 255, 255))
    glow = cv2.GaussianBlur(ov, (0, 0), 18)
    img = cv2.addWeighted(img, 1, glow, .7 * pulse, 0)
    img = np.where(ov > 0, (img * (1 - .92 * pulse) + 255 * .92 * pulse).astype(np.uint8), img)
    # small REW tag + speed
    cv2.putText(img, 'REW', (CROPX + 60, 110), cv2.FONT_HERSHEY_DUPLEX, 1.9, (255, 255, 255), 3, cv2.LINE_AA)
    cv2.putText(img, f'x{int(2 + 14 * e)}', (CROPX + 60, 175), cv2.FONT_HERSHEY_DUPLEX, 1.3, (220, 220, 220), 2, cv2.LINE_AA)
    # flash into the freeze on the last frames
    if i >= N - 2: img = cv2.addWeighted(img, .45, np.full_like(img, 255), .55, 0)
    out.stdin.write(img.tobytes())
out.stdin.close(); out.wait(); print('rewind frames', N)
