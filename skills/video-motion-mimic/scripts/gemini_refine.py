#!/usr/bin/env python3
"""
把俯视底稿（aerial.py 画出来的定格俯视图）交给 Gemini 图像模型“照底稿重绘”：
构图 / 白线 / 球员位置 / 球衣颜色不变，草地和球员变真实。
key 由环境的 network secret 注入（请求头 x-goog-api-key），脚本里不写 key。

用法: python3 gemini_refine.py <底稿.jpg> <输出.jpg> [--n 3] [--model gemini-2.5-flash-image] [--kits "..."]
输出多张候选：<输出>_1.jpg ... 由人工 / 脚本挑一张和底稿对齐的。
"""
import sys, os, json, base64, argparse, urllib.request

PROMPT = """Photorealistic overhead drone photograph of a professional football match at night under stadium floodlights.
Use the reference image as an exact layout guide: keep the SAME camera angle, framing, pitch line positions, goal position,
and every player's exact position, facing direction and kit colours. Do not move, add or remove any player.
Replace the illustrated grass with real, freshly mowed stadium grass with subtle stripes, natural texture and soft floodlight shading.
Replace each illustrated figure with a real footballer seen from high above (head, shoulders, arms, legs, white boots, realistic shadow).
Kits: {kits}.
No text, no numbers, no logos, no graphics, no overlays, no extra people. Same aspect ratio as the reference."""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--n', type=int, default=3)
    ap.add_argument('--model', default=os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-2.5-flash-image'))
    ap.add_argument('--kits', default='orange shirt and orange shorts for one team; royal blue shirt and white shorts for the other team; red and white goalkeeper')
    a = ap.parse_args()
    img = base64.b64encode(open(a.src, 'rb').read()).decode()
    body = {
        'contents': [{'role': 'user', 'parts': [
            {'inline_data': {'mime_type': 'image/jpeg', 'data': img}},
            {'text': PROMPT.format(kits=a.kits)},
        ]}],
        'generationConfig': {'responseModalities': ['IMAGE'], 'temperature': 0.4, 'imageConfig': {'aspectRatio': '16:9'}},
    }
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent'
    base, ext = os.path.splitext(a.out)
    got = 0
    for i in range(a.n):
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                res = json.load(r)
        except urllib.error.HTTPError as e:
            print('HTTP', e.code, e.read()[:400].decode(errors='ignore'), file=sys.stderr); sys.exit(1)
        for c in res.get('candidates', []):
            for p in c.get('content', {}).get('parts', []):
                d = p.get('inline_data') or p.get('inlineData')
                if d:
                    got += 1
                    fn = f'{base}_{got}{ext or ".jpg"}'
                    open(fn, 'wb').write(base64.b64decode(d['data']))
                    print('saved', fn)
    if not got:
        print('no image returned:', json.dumps(res)[:400], file=sys.stderr); sys.exit(2)


if __name__ == '__main__':
    main()
