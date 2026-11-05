import { Board } from './engine.js';
import { script } from './demo-script.js';

const canvas = document.getElementById('board');
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

let board;
let t = Number(params.get('t') || 0);
let playing = !params.has('t') && !params.has('capture');
let speed = 1;
let last = performance.now();

function setSize(w, h) {
  canvas.width = w;
  canvas.height = h;
  document.documentElement.style.setProperty('--ar', String(w / h));
  board = new Board(canvas, script);
  buildSceneList();
}

function buildSceneList() {
  const ol = $('scenes');
  ol.innerHTML = '';
  script.scenes.forEach((sc, i) => {
    const li = document.createElement('li');
    const first = Array.isArray(sc.subtitle) ? sc.subtitle[0].text : sc.subtitle;
    li.textContent = `${i + 1}. ${(first || '').replace(/\[\[|\]\]/g, '')}`;
    li.onclick = () => { t = sc.start; draw(); };
    ol.appendChild(li);
  });
}

function draw() {
  board.render(t);
  $('scrub').value = String(Math.round((t / board.duration) * 1000));
  $('time').textContent = `${t.toFixed(1)} / ${board.duration.toFixed(1)}s`;
  const si = board.sceneAt(t);
  [...$('scenes').children].forEach((li, i) => li.classList.toggle('on', i === si));
}

function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    t += dt * speed;
    if (t >= board.duration) {
      if (recorder) { stopRecording(); t = board.duration - 0.001; playing = false; }
      else t = 0;
    }
  }
  draw();
  $('play').textContent = playing ? '❚❚' : '▶';
  requestAnimationFrame(loop);
}

$('play').onclick = () => { playing = !playing; };
$('scrub').oninput = (e) => { t = (e.target.value / 1000) * board.duration; draw(); };
$('speed').onchange = (e) => { speed = Number(e.target.value); };
$('ratio').onchange = (e) => { const [w, h] = e.target.value.split('x').map(Number); setSize(w, h); draw(); };
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); playing = !playing; }
  if (e.code === 'ArrowRight') t = Math.min(board.duration - 0.01, t + 1);
  if (e.code === 'ArrowLeft') t = Math.max(0, t - 1);
});

/* ---------- 浏览器内录制 WebM ---------- */
let recorder = null, chunks = [];
function startRecording() {
  const stream = canvas.captureStream(60);
  const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 16e6 });
  chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
    a.download = 'tactic-board.webm';
    a.click();
    recorder = null;
    $('record').classList.remove('rec');
    $('record').textContent = '⏺ 导出 WebM';
  };
  t = 0; speed = 1; $('speed').value = '1'; playing = true;
  recorder.start();
  $('record').classList.add('rec');
  $('record').textContent = '■ 录制中…';
}
function stopRecording() { recorder?.stop(); }
$('record').onclick = () => (recorder ? stopRecording() : startRecording());

/* ---------- 逐帧渲染接口（供 scripts/render.mjs 使用） ---------- */
window.tacticBoard = {
  get duration() { return board.duration; },
  renderAt(time) { t = time; board.render(time); },
};

const size = (params.get('size') || '1440x1080').split('x').map(Number);
if (params.has('capture')) document.body.classList.add('capture');
// 中文网络字体按 unicode-range 分片加载，先把脚本里用到的字全部加载好
const allText = JSON.stringify(script).replace(/[\x00-\x7f]/g, '') + script.brand.name + '0123456789';
await Promise.all(['600', '700', '800', '900'].map((w) =>
  document.fonts.load(`${w} 40px "Noto Sans SC"`, allText).catch(() => {})));
await document.fonts.ready;
setSize(size[0], size[1]);
$('ratio').value = `${size[0]}x${size[1]}`;
if (params.has('capture')) { window.tacticBoard.ready = true; board.render(t); }
else requestAnimationFrame((n) => { last = n; loop(n); });
