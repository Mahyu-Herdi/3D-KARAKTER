// Render frame demi frame lalu gabungkan dengan FFmpeg.  Jalankan dari akar repo:
//   node render/render.mjs --stills          -> 2 gambar contoh per adegan (cek cepat)
//   node render/render.mjs --scale 0.5       -> pratinjau 540x960
//   node render/render.mjs                   -> final 1080x1920 30fps
//   node render/render.mjs --from 43.6 --to 50.45   -> satu potongan saja
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const stills = args.includes('--stills');
const scale = Number(opt('--scale', stills ? 0.5 : 1));
const T = JSON.parse(readFileSync(join(here, 'timeline.json')));
const audio = join(here, 'audio', 'mix_final.wav');
if (!existsSync(audio)) throw new Error('render/audio/mix_final.wav tidak ada. Jalankan mix_audio.py dulu.');

await esbuild.build({ entryPoints: [join(here, 'src/main.ts')], bundle: true, format: 'esm', outfile: join(here, 'dist/bundle.js'), loader: { '.json': 'json' }, target: 'es2022', logLevel: 'warning' });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^([.][.][/\\])+/, '');
  const file = p.replace(/\\/g, '/').startsWith('/assets/') ? join(root, 'public', p) : join(root, p);
  let body;
  try { body = readFileSync(file); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const gpu = process.platform === 'darwin' ? ['--use-angle=metal'] : process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--use-angle=gl'];
const browser = await chromium.launch({ channel: 'chromium', args: args.includes('--cpu') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [...gpu, '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[browser]', m.text().slice(0, 300)); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/render/index.html?scale=${scale}`);
await page.waitForFunction('window.renderFrame || window.initError', null, { timeout: 300000 });
const err = await page.evaluate('window.initError');
if (err) { console.error(err); process.exit(1); }

const total = await page.evaluate('window.totalFrames');
const grab = async (i) => Buffer.from((await page.evaluate((n) => window.renderFrame(n), i)).split(',')[1], 'base64');
mkdirSync(join(here, 'out'), { recursive: true });

if (stills) {
  for (let s = 0; s < T.scenes.length; s++) {
    const a = T.scenes[s].start, b = T.scenes[s + 1]?.start ?? T.duration;
    for (const k of [0.3, 0.75]) {
      const f = join(here, 'out', `still_${String(s + 1).padStart(2, '0')}_${T.scenes[s].id}_${k * 100}.jpg`);
      writeFileSync(f, await grab(Math.floor((a + (b - a) * k) * T.fps)));
      console.log(f);
    }
  }
} else {
  const from = Math.round(Number(opt('--from', 0)) * T.fps);
  const to = Math.min(total, Math.round(Number(opt('--to', T.duration)) * T.fps));
  const part = from > 0 || to < total ? `_${from}-${to}` : '';
  const file = join(here, 'out', `budi-vs-bayu${scale !== 1 ? '_preview' : ''}${part}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(T.fps), '-c:v', 'mjpeg', '-i', '-',
    '-ss', String(from / T.fps), '-t', String((to - from) / T.fps), '-i', audio, '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = from; i < to; i++) {
    if (!ff.stdin.write(await grab(i))) await new Promise((r) => ff.stdin.once('drain', r));
    const n = i - from + 1;
    if (n % 30 === 0 || i === to - 1) {
      const each = (Date.now() - t0) / n / 1000;
      console.log(`frame ${n}/${to - from}  ${each.toFixed(2)} dtk/frame  sisa ~${Math.ceil((to - i) * each / 60)} menit`);
    }
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  if (code !== 0) throw new Error('ffmpeg gagal: ' + code);
  console.log('SELESAI:', file);
  spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'compact', file], { stdio: 'inherit' });
}
await browser.close();
server.close();
