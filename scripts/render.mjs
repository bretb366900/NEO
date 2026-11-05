#!/usr/bin/env node
/**
 * 逐帧离线渲染为 MP4（帧率稳定、无掉帧）。
 * 依赖：playwright（npm i）与系统 ffmpeg。
 *
 *   node scripts/render.mjs                       # 1440x1080 30fps → out/tactic-board.mp4
 *   node scripts/render.mjs --size 1920x1080 --fps 60 --out out/16x9.mp4
 *   node scripts/render.mjs --still 26            # 只导出第 26 秒的 PNG
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const size = args.size || '1440x1080';
const fps = Number(args.fps || 30);
const [W, H] = size.split('x').map(Number);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${port}/?capture&size=${size}&t=0`);
await page.waitForFunction(() => window.tacticBoard?.ready, null, { timeout: 30000 });
const canvas = page.locator('#board');

fs.mkdirSync(path.join(root, 'out'), { recursive: true });

if (args.still != null) {
  const out = args.out || `out/still-${args.still}.png`;
  await page.evaluate((t) => window.tacticBoard.renderAt(t), Number(args.still));
  await canvas.screenshot({ path: path.join(root, out) });
  console.log('saved', out);
} else {
  const out = args.out || 'out/tactic-board.mp4';
  const duration = await page.evaluate(() => window.tacticBoard.duration);
  const total = Math.ceil(duration * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', path.join(root, out)],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < total; i++) {
    await page.evaluate((t) => window.tacticBoard.renderAt(t), i / fps);
    const buf = await canvas.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % fps === 0) process.stdout.write(`\r${i}/${total} frames`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`\nsaved ${out}`);
}
await browser.close();
server.close();
