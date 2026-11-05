#!/usr/bin/env node
/**
 * 渲染定格推演 demo：逐帧截图 → ffmpeg 合成 MP4（带口播音轨）。
 *   node footage/render.mjs                 → out/bayern-breakdown.mp4
 *   node footage/render.mjs --still 8.5     → out/bayern-8.5.png
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const fps = Number(arg('fps', 30));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.m4a': 'audio/mp4' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
fs.mkdirSync(path.join(root, 'out'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto(`http://localhost:${port}/projects/bayern/index.html?capture`);
await page.waitForFunction(() => window.neo?.ready, null, { timeout: 60000 });
const canvas = page.locator('#c');

const still = arg('still');
// 音效：导出事件表 → 合成并混入口播 → mix.wav
{
  const ev = await page.evaluate(() => window.neo.sfx());
  fs.writeFileSync(path.join(root, 'projects/bayern/sfx.json'), JSON.stringify(ev));
  const { execFileSync } = await import('node:child_process');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(root, 'projects/bayern/voice.m4a'), '-ar', '48000', path.join(root, 'projects/bayern/voice48.wav')]);
  execFileSync('python3', [path.join(root, 'footage/sfx.py'), path.join(root, 'projects/bayern/sfx.json'), path.join(root, 'projects/bayern/voice48.wav'), path.join(root, 'projects/bayern/mix.wav')], { stdio: 'inherit' });
}
if (still != null) {
  for (const t of still.split(',')) {
    await page.evaluate(async (x) => await window.neo.renderAt(x), Number(t));
    await canvas.screenshot({ path: path.join(root, `out/bayern-${t}.png`) });
    console.log('saved', `out/bayern-${t}.png`);
  }
} else {
  const out = path.join(root, arg('out', 'out/bayern-breakdown.mp4'));
  const duration = await page.evaluate(() => window.neo.duration);
  // --range a,b：只渲染一段（预览用）
  const [ra, rb] = (arg('range', `0,${duration}`)).split(',').map(Number);
  const total = Math.round((rb - ra) * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-ss', String(ra), '-t', String(rb - ra), '-i', path.join(root, 'projects/bayern/mix.wav'), '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < total; i++) {
    await page.evaluate(async (x) => await window.neo.renderAt(x), ra + i / fps);
    const buf = await canvas.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('saved', out);
}
await browser.close();
server.close();
