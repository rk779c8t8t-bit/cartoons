// 00:11.4–00:12.9 — «Gold on my wrist»: under a giant night city the hero raises his arm,
// the camera dives into the gold chain and watch that pop onto his wrist.
import { W, H, P, keys, tw, ease, clamp, inv, lerp, glow, rng, kick } from '../engine.js';
import { drawHero, basePose, liveFace, armIK } from '../character.js';
import { drawSky, drawCity, sparkle, drawDust, vignette } from '../world.js';
import { vocalMouth } from '../lyrics.js';

const T0 = 11.38;
const WORDS = [11.44, 11.74, 12.02, 12.2];

export const gold = {
  start: T0,
  end: 12.9,
  subY: () => 330,
  punch: 1,
  draw(ctx, t) {
    // hero layout
    const p = basePose();
    p.x = 470; p.y = 1980; p.s = 1.75;
    const raise = tw(t, T0, T0 + 0.3, ease.outBack);
    const up = armIK('R', 120, -370, 1);
    const down = armIK('R', 70, -10, 1);
    p.armR = [lerp(down[0], up[0], raise), lerp(down[1], up[1], raise)];
    p.armL = armIK('L', -70, -20, 1);
    p.head.tilt = -8 * raise;
    p.head.turn = 0.35 * raise;
    p.face.look = [0.9 * raise, -0.9 * raise];
    p.face.smile = 0.6;
    p.face.browR = 0.7;
    p.face.lid = 0.3;
    p.props.gold = ease.outElastic(clamp(inv(WORDS[0], WORDS[0] + 0.45, t)));
    let g = 0;
    for (const w of WORDS) if (t >= w) g = Math.max(g, Math.exp(-(t - w) * 5));
    p.props.glow = g;
    liveFace(p, t, vocalMouth(t), 4);

    // wrist position in world space (shoulder R at (50,-168) in torso space, hip at -230)
    const sh = [50, -168 - 230];
    const ex = sh[0] + Math.sin((p.armR[0] * Math.PI) / 180) * 100, ey = sh[1] + Math.cos((p.armR[0] * Math.PI) / 180) * 100;
    const a2 = ((p.armR[0] + p.armR[1]) * Math.PI) / 180;
    const hx = ex + Math.sin(a2) * 94 * 0.8, hy = ey + Math.cos(a2) * 94 * 0.8;
    const wx = p.x + hx * p.s, wy = p.y + hy * p.s;

    // camera: dive into the wrist, then pull back on "wrist"
    const zoom = keys(t, [[T0, 1.0], [T0 + 0.35, 1.0], [11.9, 2.1], [12.35, 2.25], [12.9, 1.25]], ease.inOutCubic);
    const fx = keys(t, [[T0, 540], [T0 + 0.35, 540], [11.9, wx], [12.35, wx], [12.9, 560]], ease.inOutCubic);
    const fy = keys(t, [[T0, 1150], [T0 + 0.35, 1150], [11.9, wy], [12.35, wy], [12.9, 1100]], ease.inOutCubic);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(keys(t, [[T0, -0.03], [12.9, 0.03]]));
    ctx.scale(zoom, zoom);
    ctx.translate(-fx, -fy);

    drawSky(ctx, t, { top: '#1b0f33', mid: '#4b2470', low: '#b44f8f', y1: 1500, sun: [700, 1180, 150], sunColor: '#ff9aa8', cloudY: 520 });
    // huge low-angle skyscrapers (tilted outward)
    ctx.save();
    ctx.translate(540, 1500);
    for (const [side, h0, w0, x0] of [[-1, 1700, 300, 380], [1, 1900, 340, 330], [-1, 1250, 220, 120], [1, 1300, 240, 90]]) {
      ctx.save();
      ctx.rotate(side * 0.08);
      const bx = side * (x0 + w0 / 2) - w0 / 2;
      ctx.fillStyle = x0 > 200 ? '#22143a' : '#2e1b4d';
      ctx.fillRect(bx, -h0, w0, h0 + 300);
      const r = rng(h0);
      for (let yy = -h0 + 40; yy < 0; yy += 60) for (let xx = bx + 24; xx < bx + w0 - 30; xx += 52) {
        const on = r() < 0.4;
        ctx.fillStyle = on ? (r() < 0.3 ? P.windowPink : P.window) : '#3b2a5c';
        ctx.fillRect(xx, yy, 26, 32);
      }
      ctx.restore();
    }
    ctx.restore();
    drawCity(ctx, t, 'mid', 1560, 400, 31);
    ctx.fillStyle = '#1a1026'; ctx.fillRect(-500, 1550, W + 1000, 800);

    // golden sunburst behind the wrist
    if (p.props.gold > 0) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(t * 0.8);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25 * clamp(p.props.gold) * (0.6 + 0.4 * g);
      ctx.fillStyle = '#ffcd3c';
      for (let i = 0; i < 14; i++) {
        ctx.rotate((Math.PI * 2) / 14);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, -900); ctx.lineTo(60, -900); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    drawHero(ctx, p, t);
    // sparkles around the wrist
    const r = rng(5);
    for (let i = 0; i < 12; i++) {
      const a = r() * Math.PI * 2, d = 60 + r() * 220, ph = r();
      const life = (t * 1.6 + ph) % 1;
      sparkle(ctx, wx + Math.cos(a) * d * (0.6 + life * 0.6), wy + Math.sin(a) * d * (0.6 + life * 0.6), 18 * Math.sin(life * Math.PI) * clamp(p.props.gold), t * 3 + i, '#fff3b0');
    }
    drawDust(ctx, t, 30, 8, '255,220,140');
    ctx.restore();
    // gold flash tint on each word
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22 * g;
    ctx.fillStyle = '#ffb000';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    vignette(ctx, 0.5 + 0.1 * kick(t));
  },
};
