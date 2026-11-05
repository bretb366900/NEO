# 定格推演（比赛原片 + 定格画面）

不用黑屏战术板：画面全程是比赛原片，讲解时定格，战术线贴在真实草地上。

## 约定

- 不做口播字幕（`showSubtitles: false`）；口播文本只用来对齐画面节奏。
- 标注用胶囊样式，字号 30（1440 宽画面）。

## 流程

1. **选帧**：在比赛视频里挑定格时刻（远景、能看到场地线）。
2. **标定** `calibrate.py`：在 `spec_*.json` 里写出画面中可见的场地线（大致位置即可），
   脚本自动找白线像素，拟合转播摄像机（位置、朝向、焦距），输出 `H*.json`（球场米 → 像素）
   和 `*_calib.png` 叠加检查图。
3. **增强**：去水印（inpaint）、降噪、锐化，生成 `assets/freeze*_hd.jpg`。
   正式制作时这一步换成 Real-ESRGAN / Topaz 做 AI 放大。
4. **脚本** `demo-footage.js`：按口播时间写分段（`play` 原片 / `freeze` 定格），
   定格里写镜头推拉、聚光、图元（沿用 NEO 引擎的 pass / run / zone / ring / label），
   以及画面外球员提示 `offscreen`。
5. **渲染** `node footage/render.mjs` → `out/neo-freeze-demo.mp4`（带口播音轨）。

## 素材准备（示例用的命令）

```bash
V=原视频.mp4
ffmpeg -ss 80 -t 6.4 -i $V -vf "fps=30,scale=1440:1080" -q:v 2 footage/assets/frames/f%04d.jpg
ffmpeg -ss 82.30 -i $V -frames:v 1 footage/freeze1.png
ffmpeg -ss 86.30 -i $V -frames:v 1 footage/freeze2.png
ffmpeg -t 20.6 -i $V -vn -c:a aac footage/assets/voice.m4a
python3 footage/calibrate.py footage/freeze1.png footage/spec_f1.json > footage/assets/H1.json
```
