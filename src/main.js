// Composition: scene timeline, transitions, global camera punch, subtitles, post FX.
import { W, H, DURATION, clamp, inv, ease, kick, rng } from './engine.js';
import { drawSubtitles } from './subtitles.js';
import { grain } from './world.js';
import { SCENES, TRANSITIONS, END_CUT } from './timeline.js';

const buffers = [];
function buffer(i) {
  if (!buffers[i]) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    buffers[i] = c;
  }
  return buffers[i];
}

function sceneAt(t) {
  for (const s of SCENES) if (t >= s.start && t < s.end) return s;
  return SCENES[SCENES.length - 1];
}

function shake(t) {
  let a = 0;
  for (const s of SCENES) if (s.shake) for (const [t0, amp] of s.shake) {
    if (t >= t0 && t < t0 + 0.4) a = Math.max(a, amp * (1 - (t - t0) / 0.4));
  }
  return a;
}

export function renderFrame(ctx, t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const scene = sceneAt(t);
  const buf = buffer(0);
  const bctx = buf.getContext('2d');
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.globalAlpha = 1;
  bctx.globalCompositeOperation = 'source-over';
  bctx.fillStyle = '#000';
  bctx.fillRect(0, 0, W, H);
  bctx.save();
  // global camera: beat punch + shake
  const punch = (scene.punch || 0) * kick(t);
  const sh = shake(t);
  const r = rng(Math.floor(t * 60) + 7);
  bctx.translate(W / 2 + (r() - 0.5) * sh, H / 2 + (r() - 0.5) * sh);
  bctx.scale(1 + punch * 0.025, 1 + punch * 0.025);
  bctx.translate(-W / 2, -H / 2);
  scene.draw(bctx, t, t - scene.start);
  bctx.restore();

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  // transitions that move the whole picture (whip pans)
  let drawn = false;
  for (const tr of TRANSITIONS) {
    if (tr.type !== 'whip' || t < tr.at - tr.dur / 2 || t > tr.at + tr.dur / 2) continue;
    const k = t < tr.at ? ease.inCubic(inv(tr.at - tr.dur / 2, tr.at, t)) : -(1 - ease.outCubic(inv(tr.at, tr.at + tr.dur / 2, t)));
    const off = -k * W * (tr.dir || 1);
    for (let g = 4; g >= 0; g--) {
      ctx.globalAlpha = g === 0 ? 1 : 0.22;
      ctx.drawImage(buf, off + g * 40 * Math.sign(k || 1) * Math.abs(k) * 3, 0);
      ctx.drawImage(buf, off + (off > 0 ? -W : W), 0);
    }
    ctx.globalAlpha = 1;
    drawn = true;
  }
  if (!drawn) ctx.drawImage(buf, 0, 0);

  // subtitles over picture (not affected by scene camera)
  if (!scene.noSubs) drawSubtitles(ctx, t, scene.subY);

  // overlay transitions
  for (const tr of TRANSITIONS) {
    if (t < tr.at - tr.dur / 2 || t > tr.at + tr.dur / 2) continue;
    const k = 1 - Math.abs(t - tr.at) / (tr.dur / 2);
    if (tr.type === 'flash') {
      ctx.fillStyle = tr.color || '#fff';
      ctx.globalAlpha = clamp(t >= tr.at ? ease.inQuad(k) : ease.inQuad(k) * 0.6);
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    } else if (tr.type === 'iris') {
      const rad = (1 - ease.inOut(k)) * 1300;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(tr.x || W / 2, tr.y || H / 2, Math.max(0, rad), 0, Math.PI * 2, true);
      ctx.fillStyle = '#0b0610';
      ctx.fill('evenodd');
      ctx.restore();
    } else if (tr.type === 'bars') {
      // censor bars slam in and out
      const n = 6;
      for (let i = 0; i < n; i++) {
        const kk = clamp(k * 1.6 - i * 0.08);
        ctx.fillStyle = '#07040a';
        const hgt = H / n + 2;
        const w = ease.inOut(kk) * W;
        ctx.fillRect(i % 2 ? W - w : 0, i * (H / n), w, hgt);
      }
    }
  }
  grain(ctx, t, 0.035);
  // final cut to black
  if (t >= END_CUT) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
}
