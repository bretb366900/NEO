#!/usr/bin/env node
/**
 * 导出需要 AI 还原的原图：剪辑脚本里所有定格（freeze）用到的画面帧（--with-board 时也导出战术板照片）。
 * 用法: node hd_export.mjs <项目目录> [输出目录] [--with-board]
 * 输出: <输出目录>/<项目名>_<原视频秒>.jpg（默认输出到 <项目>/hd_export/），另写 hd_list.json
 * 用户在 ChatGPT 等工具里还原后保留文件名发回，再用 hd_import.py 对齐检查、替换。
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const root = path.resolve(process.argv[2]);
const withBoard = process.argv.includes('--with-board');   // 默认只导出定格（战术板照片不还原）
const out = path.resolve((process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3] : path.join(root, 'hd_export'));
const D = JSON.parse(fs.readFileSync(path.join(root, 'data.json'), 'utf8'));
const { buildScript } = await import(pathToFileURL(path.join(root, 'edit-script.js')).href + '?t=' + Date.now());
const S = buildScript(D);
const fps = S.fps || 30, name = path.basename(root);
fs.mkdirSync(out, { recursive: true });
const seen = new Map();
for (const seg of S.segments) {
  if ((seg.type === 'freeze' || (withBoard && seg.type === 'board')) && seg.image) {
    const m = seg.image.match(/f(\d+)\.jpg$/); if (!m) continue;
    const t = +((+m[1] - 1) / fps).toFixed(2);
    if (!seen.has(seg.image)) seen.set(seg.image, { image: seg.image, t, use: seg.type, clock: seg.clock || '' });
  }
}
const list = [];
for (const it of seen.values()) {
  const dst = `${name}_${it.t}.jpg`;
  fs.copyFileSync(path.join(root, it.image), path.join(out, dst));
  list.push({ ...it, file: dst });
  console.log(`${dst}  ← ${it.image}（${it.use === 'board' ? '战术板起止照片' : '定格'} ${it.clock}）`);
}
fs.writeFileSync(path.join(out, 'hd_list.json'), JSON.stringify(list, null, 1));
console.log(`共 ${list.length} 张 → ${out}`);
