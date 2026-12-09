// Render pipeline for THE LAST DECEMBER.
//   node scripts/render.mjs                 -> out/the-last-december_9x16.mp4 (final, 1080x1920)
//   node scripts/render.mjs --test          -> out/test_*.mp4 (a 4 s fragment around the memory transition)
//   node scripts/render.mjs --still 300 690 -> out/stills/frame-XXXX.png
//   options: --comp LastDecember-16x9 | LastDecember-preview, --frames 600-720, --concurrency 4, --out path
import path from 'node:path';
import fs from 'node:fs';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const has = (name) => args.includes(name);

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const compId = opt('--comp', 'LastDecember');
const concurrency = Number(opt('--concurrency', '4'));
const browserExecutable = process.env.REMOTION_BROWSER ?? (fs.existsSync('/opt/pw-browsers/chromium_headless_shell') ? '/opt/pw-browsers/chromium_headless_shell' : undefined);
const chromiumOptions = { gl: process.env.REMOTION_GL ?? 'swangle', ignoreCertificateErrors: false };
const timeoutInMilliseconds = 900000;
const inputProps = opt('--props') ? JSON.parse(opt('--props')) : {};

// --bundle <dir>: reuse a prebuilt bundle (useful when several renders run in parallel)
let serveUrl = opt('--bundle');
if (!serveUrl) {
  console.log('Bundling…');
  serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public') });
}
if (has('--bundle-only')) { const dst = path.join(root, 'out/bundle'); fs.rmSync(dst, { recursive: true, force: true }); fs.cpSync(serveUrl, dst, { recursive: true, dereference: true }); console.log(dst); process.exit(0); }
const composition = await selectComposition({ serveUrl, id: compId, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds });
fs.mkdirSync(path.join(root, 'out'), { recursive: true });

if (has('--still')) {
  const i = args.indexOf('--still');
  const frames = args.slice(i + 1).filter(a => /^\d+$/.test(a)).map(Number);
  const dir = path.join(root, 'out/stills');
  fs.mkdirSync(dir, { recursive: true });
  for (const frame of frames) {
    const t0 = Date.now();
    const output = path.join(dir, `${compId}-${opt('--tag', '')}${String(frame).padStart(4, '0')}.png`);
    await renderStill({ composition, serveUrl, output, frame, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds, logLevel: 'warn',
      onBrowserLog: (l) => { if (l.type === 'error' || l.type === 'warning') console.log('[browser]', l.text); } });
    console.log(`still ${frame} -> ${output} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
  process.exit(0);
}

let frameRange = null;
const fr = opt('--frames');
if (fr) { const [a, b] = fr.split('-').map(Number); frameRange = [a, b]; }
if (has('--test') && !fr) frameRange = [600, 719]; // 20.0 s – 24.0 s: "It was last December"
const out = opt('--out', path.join(root, 'out', has('--test') ? `test_${compId}_${frameRange[0]}-${frameRange[1]}.mp4` : compId === 'LastDecember' ? 'the-last-december_9x16.mp4' : `the-last-december_${compId.replace('LastDecember-', '')}.mp4`));

const t0 = Date.now();
await renderMedia({
  composition, serveUrl, inputProps, codec: 'h264', outputLocation: out, frameRange, muted: has('--muted'),
  browserExecutable, chromiumOptions, timeoutInMilliseconds, concurrency,
  videoBitrate: '28M', audioBitrate: '320k', x264Preset: 'slow', pixelFormat: 'yuv420p', colorSpace: 'bt709',
  imageFormat: 'png',
  onProgress: ({ renderedFrames, encodedFrames, stitchStage }) => {
    const el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r${stitchStage} rendered ${renderedFrames} encoded ${encodedFrames}  ${el.toFixed(0)} s   `);
  },
  onBrowserLog: (l) => { if (l.type === 'error') console.log('\n[browser]', l.text); },
});
console.log(`\nDone in ${((Date.now() - t0) / 60000).toFixed(1)} min -> ${out}`);
