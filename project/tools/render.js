// Frame-accurate renderer: drives render(t) in headless Chromium and pipes JPEG frames into ffmpeg.
// usage: node tools/render.js --from 0 --to 10 --out out/video_intro.mp4 [--workers 4]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const a = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => s.trim().split(/\s+/)));
const FPS = 30, from = +(a.from ?? 0), to = +(a.to ?? 90), out = a.out || 'out/video.mp4', W = +(a.workers || 4);
const N = Math.round((to - from) * FPS);
fs.mkdirSync(path.dirname(out), { recursive: true });
async function part(i, f0, f1, file) {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('pageerror', e => console.error('ERR', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '../src/index.html'));
  await pg.evaluate(() => window.ready);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = f0; f < f1; f++) {
    await pg.evaluate(t => render(t), from + f / FPS);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - f0) % 60 === 0) console.log(`worker ${i}: frame ${f}/${N}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
}
(async () => {
  const tmp = out + '.parts'; fs.mkdirSync(tmp, { recursive: true });
  const per = Math.ceil(N / W), files = [];
  await Promise.all([...Array(W)].map((_, i) => { const f0 = i * per, f1 = Math.min(N, f0 + per); const f = path.resolve(tmp, `p${i}.mp4`); files.push(f); return f0 < f1 ? part(i, f0, f1, f) : null; }));
  fs.writeFileSync(tmp + '/list.txt', files.filter(fs.existsSync).map(f => `file '${f}'`).join('\n'));
  await new Promise(r => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', tmp + '/list.txt', '-c', 'copy', out], { stdio: 'inherit' }).on('close', r));
  fs.rmSync(tmp, { recursive: true }); console.log('done', out, N, 'frames');
})();
