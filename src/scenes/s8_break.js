// 00:36.2–00:39.5 — the break (music almost drops out). Lights out, one spotlight,
// he taps the mic: "тук-тук", shrugs, smirks — waiting for the drop.
import { W, H, P, keys, tw, ease, clamp, inv, lerp, rr, glow, ellipse } from '../engine.js';
import { drawHero, basePose, liveFace, armIK } from '../character.js';
import { drawBeam, drawDust, vignette } from '../world.js';

const T0 = 36.2;

export const pause = {
  start: T0,
  end: 39.5,
  noSubs: true,
  subY: () => 300,
  draw(ctx, t) {
    const on = tw(t, T0 + 0.25, T0 + 0.3); // spotlight clicks on
    const z = keys(t, [[T0, 1.0], [39.5, 1.22]], ease.inOut);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -1080);
    ctx.fillStyle = '#07040b'; ctx.fillRect(-400, -400, W + 800, H + 800);
    // spotlight
    ctx.globalAlpha = on;
    drawBeam(ctx, 540, -300, 0, 2000, 760, '255,225,245', 0.32);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ellipse(ctx, 540, 1640, 300, 60, 0, 'rgba(255,220,245,0.25)');
    ctx.restore();
    ctx.globalAlpha = 1;

    const p = basePose();
    p.x = 540; p.y = 1640; p.s = 1.35;
    p.props.mic = 1; p.props.micSide = 'R';
    p.armR = armIK('R', 78, -172, -1);
    p.armL = armIK('L', -70, -10, -1);
    // looks around: left, right
    const look = keys(t, [[T0, 0], [36.8, 0], [37.0, -1], [37.4, -1], [37.6, 1], [38.0, 1], [38.2, 0]]);
    p.head.turn = look * 0.5;
    p.face.look = [look, 0];
    // taps the mic 38.3–38.9
    const tap = tw(t, 38.2, 38.35) * (1 - tw(t, 38.9, 39.05));
    if (tap > 0) {
      const tp = armIK('L', 40 + Math.abs(Math.sin(t * 14)) * 12, -200, -1);
      p.armL = [lerp(p.armL[0], tp[0], tap), lerp(p.armL[1], tp[1], tap)];
      p.headLast = true;
    }
    // shrug + smirk before the drop
    const sm = tw(t, 39.0, 39.3, ease.outBack);
    p.face.smile = 0.2 + sm * 0.8;
    p.face.browL = sm * 0.9 + Math.abs(look) * 0.3;
    p.face.lid = 0.45 - sm * 0.1;
    p.bob = -sm * 8;
    liveFace(p, t, 0, 12);
    ctx.globalAlpha = 0.25 + 0.75 * on;
    drawHero(ctx, p, t);
    ctx.globalAlpha = 1;
    drawDust(ctx, t, 50, 61, '255,235,250', [240, 0, 600, 1700]);

    // "тук-тук" bubble
    if (tap > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(tap);
      ctx.translate(780, 900);
      rr(ctx, -120, -50, 240, 100, 40);
      ctx.fillStyle = 'rgba(24,12,38,0.8)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-60, 40); ctx.lineTo(-110, 100); ctx.lineTo(-20, 48); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 46px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('тук-тук', 0, 2 + Math.sin(t * 28) * 2);
      ctx.restore();
    }
    ctx.restore();
    glow(ctx, 540, 900, 500, 'rgba(255,160,220,0.06)');
    vignette(ctx, 0.75);
    void inv; void P; void H;
  },
};
