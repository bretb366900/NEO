#!/usr/bin/env node
/**
 * 渲染成片：逐帧截图 → ffmpeg；自动导出音效事件 → 合成音效并混入口播。
 *   node render.mjs <项目目录>                    → <项目>/out.mp4
 *   node render.mjs <项目目录> --still 8.5,24     → <项目>/still-8.5.png …（检查用，不出音频）
 *   node render.mjs <项目目录> --size 1440x1080   （默认 1440x1080 = 4:3；16:9 用 1920x1080，9:16 用 1080x1920）
 * 依赖：playwright（全局或本地）、ffmpeg、python3 + numpy。
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright'))); }

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const root = path.resolve(argv[0]);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const fps = Number(arg('fps', 30));
const [W, H] = arg('size', '1440x1080').split('x').map(Number);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto(`http://localhost:${server.address().port}/index.html?capture&size=${W}x${H}`);
await page.waitForFunction(() => window.neo?.ready, null, { timeout: 120000 });
const canvas = page.locator('#c');

const still = arg('still');
if (still != null) {
  for (const t of still.split(',')) {
    await page.evaluate(async (x) => await window.neo.renderAt(x), Number(t));
    await canvas.screenshot({ path: path.join(root, `still-${t}.png`) });
    console.log('saved', `still-${t}.png`);
  }
} else {
  // 音效
  const ev = await page.evaluate(() => window.neo.sfx());
  fs.writeFileSync(path.join(root, 'sfx.json'), JSON.stringify(ev));
  execFileSync('python3', [path.join(here, 'sfx.py'), path.join(root, 'sfx.json'), path.join(root, 'voice48.wav'), path.join(root, 'mix.wav')], { stdio: 'inherit' });
  const out = path.join(root, arg('out', 'out.mp4'));
  const duration = await page.evaluate(() => window.neo.duration);
  const total = Math.round(duration * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-i', path.join(root, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < total; i++) {
    await page.evaluate(async (x) => await window.neo.renderAt(x), i / fps);
    const buf = await canvas.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % (fps * 5) === 0) process.stdout.write(`\r${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('\nsaved', out);
}
await browser.close();
server.close();
