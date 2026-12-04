// Frame-exact export: renders every frame headless at 1080x1920/30fps and muxes the audio.
// Usage: node scripts/render.mjs [out.mp4] [--from s] [--to s]
import { chromium } from './pw.mjs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const out = path.resolve(args.find((a) => !a.startsWith('--') && !/^[0-9.]+$/.test(a)) || path.join(root, 'output/face_yumorist_1080x1920.mp4'));
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? parseFloat(args[i + 1]) : d; };
const FPS = 30, from = opt('--from', 0), to = opt('--to', 60);
const audio = path.join(root, 'assets/yumorist_fragment.mp3');

const server = await serve(8282);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => console.error('pageerror:', e.message));
await page.goto('http://localhost:8282/?render');
await page.waitForFunction(() => window.__ready === true);

const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
  '-ss', String(from), '-t', String(to - from), '-i', audio,
  '-map', '0:v', '-map', '1:a',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', out,
], { stdio: ['pipe', 'inherit', 'inherit'] });

const n0 = Math.round(from * FPS), n1 = Math.round(to * FPS);
const t0 = Date.now();
for (let i = n0; i < n1; i++) {
  const b64 = await page.evaluate((t) => { window.__render(t); return document.getElementById('c').toDataURL('image/png').slice(22); }, i / FPS);
  const buf = Buffer.from(b64, 'base64');
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if ((i - n0) % 60 === 0) {
    const el = (Date.now() - t0) / 1000;
    console.log(`frame ${i}/${n1}  ${el.toFixed(0)}s elapsed`);
  }
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
server.close();
console.log('done ->', out);
