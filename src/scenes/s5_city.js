// 00:17.55–00:23.85 — «Государева немилость, хоть я вроде бы и чистый.
// Небо самолётом, а цензура для артиста». Huge night city, prohibition signs pop up
// on the beat, he dusts himself off ("clean"), planes cross the sky, black bars censor everything.
import { W, H, P, keys, tw, ease, clamp, inv, lerp, rr, glow, rng, kick, beatPulse } from '../engine.js';
import { drawHero, basePose, liveFace, armIK } from '../character.js';
import { drawSky, drawCity, drawLamp, drawSign, drawNoSign, drawCensorBar, drawPlane, sparkle, drawDust, vignette } from '../world.js';
import { vocalMouth } from '../lyrics.js';

const T0 = 17.55;
const DECREE = 17.62, CLEAN = 19.92, PLANES = 20.82, CENSOR = 22.2;

const SIGNS = [
  // [t, x, y, kind, text, rot]
  [17.7, 220, 760, 'sign', 'ЗАПРЕЩЕНО', -0.12],
  [18.2, 850, 900, 'no', 'ХА', 0.1],
  [18.5, 250, 1080, 'sign', 'НЕ ШУТИТЬ', 0.08],
  [18.85, 870, 680, 'sign', 'ТИШЕ!', 0.14],
  [19.25, 160, 1300, 'no', '♪', -0.1],
  [19.6, 920, 1230, 'sign', '18+', -0.06],
];

export const city = {
  start: T0,
  end: 23.85,
  punch: 0.9,
  shake: [[DECREE, 14], [CENSOR, 22]],
  subY: () => 300,
  draw(ctx, t) {
    const tilt = tw(t, PLANES - 0.2, PLANES + 0.5) * (1 - tw(t, CENSOR - 0.3, CENSOR + 0.1));
    const z = keys(t, [[T0, 1.18], [19.8, 1.02], [PLANES, 1.0], [23.85, 1.12]]);
    const cy = lerp(1060, 760, ease.inOut(tilt));
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(keys(t, [[T0, 0.02], [23.85, -0.02]]));
    ctx.scale(z, z);
    ctx.translate(-W / 2, -cy);
    const drift = (t - T0) * 30;

    drawSky(ctx, t, { y0: -600, y1: 1300, top: '#160b2c', mid: '#3d1c63', low: '#a2457f', moon: [260, 120, 90], cloudY: 200, starsY: 900 });
    // planes cross the sky
    if (t > PLANES - 0.4) {
      const k = t - (PLANES - 0.4);
      drawPlane(ctx, -300 + k * 520, 260 - k * 20, 1.1, t, 1);
      drawPlane(ctx, W + 300 - k * 420, 470 + k * 10, 0.7, t + 1, -1);
      drawPlane(ctx, -500 + k * 380, 60, 0.5, t + 2, 1);
    }
    drawCity(ctx, t, 'far', 1300, drift * 0.3, 41);
    drawCity(ctx, t, 'mid', 1420, drift * 0.6 + 300, 42);
    ctx.fillStyle = 'rgba(200,90,150,0.12)'; ctx.fillRect(-500, 1100, W + 1000, 400);
    drawCity(ctx, t, 'near', 1520, drift + 700, 43, { maxH: 900 });

    // decree banner unrolling from the top of a tower
    const dk = tw(t, DECREE, DECREE + 0.45, ease.outCubic);
    if (dk > 0) {
      ctx.save();
      ctx.translate(540, 560);
      ctx.fillStyle = '#e9dcc4';
      rr(ctx, -220, -40, 440, 40 + 330 * dk, 10); ctx.fill();
      ctx.fillStyle = '#8a1c2c';
      ctx.fillRect(-240, -50, 480, 26);
      ctx.save(); rr(ctx, -220, -40, 440, 40 + 330 * dk, 10); ctx.clip();
      ctx.fillStyle = '#5e1730';
      ctx.font = '900 64px Rubik'; ctx.textAlign = 'center';
      ctx.fillText('УКАЗ', 0, 60);
      ctx.fillStyle = 'rgba(60,40,50,0.5)';
      for (let i = 0; i < 6; i++) ctx.fillRect(-170, 100 + i * 34, 340 - (i % 3) * 60, 12);
      // censor the decree text too
      const ck = tw(t, CENSOR + 0.2, CENSOR + 0.6);
      ctx.fillStyle = '#07040a';
      for (let i = 0; i < 6; i++) ctx.fillRect(-176, 96 + i * 34, (346 - (i % 3) * 60) * ck, 20);
      ctx.restore();
      ctx.restore();
    }

    // ground
    ctx.fillStyle = '#21142d'; ctx.fillRect(-500, 1520, W + 1000, 900);
    ctx.fillStyle = '#3e2a4c'; ctx.fillRect(-500, 1520, W + 1000, 14);
    drawLamp(ctx, 90, 1525, t, 3, 600);
    drawLamp(ctx, 880, 1525, t, 4, 560);

    // prohibition signs popping on the beat
    SIGNS.forEach(([ts, x, y, kind, text, rot], i) => {
      const k = inv(ts, ts + 0.3, t);
      const wob = Math.sin(t * 3 + i) * 0.04 + beatPulse(t) * 0.03;
      if (kind === 'sign') drawSign(ctx, x, y + Math.sin(t * 2 + i) * 8, text, k, rot + wob, { size: 50 });
      else drawNoSign(ctx, x, y + Math.sin(t * 2 + i) * 8, 74, text, k, rot + wob);
      // then censored by black bars
      const ck = inv(CENSOR + i * 0.08, CENSOR + i * 0.08 + 0.25, t);
      drawCensorBar(ctx, x, y + Math.sin(t * 2 + i) * 8, kind === 'sign' ? 360 : 180, 70, ck, i % 2 ? '' : 'ЦЕНЗУРА', rot);
    });

    // ---- hero ----
    const p = basePose();
    p.x = 540; p.y = 1740; p.s = 1.32;
    // "Государева немилость": shrinks from the decree, looks up
    const scared = tw(t, DECREE, DECREE + 0.2) * (1 - tw(t, 18.8, 19.1));
    p.face.look = [0, -1 * scared + (tilt * -0.8)];
    p.head.tilt = -scared * 4;
    p.face.wide = scared * 0.7;
    p.face.browL = p.face.browR = scared * 0.6 + tilt * 0.4;
    p.armL = armIK('L', -70, -10, -1);
    p.armR = armIK('R', 70, -10, 1);
    p.bob = scared * 10;
    // "хоть я вроде бы и чистый": dusts off the hoodie, then innocent palms
    const dust = tw(t, 18.9, 19.1) * (1 - tw(t, 19.85, 20.0));
    if (dust > 0) {
      const brush = armIK('R', -20 + Math.sin(t * 22) * 35, -110, -1);
      p.armR = [lerp(p.armR[0], brush[0], dust), lerp(p.armR[1], brush[1], dust)];
      p.face.look = [-0.3, 0.8];
      p.head.nod = 6 * dust;
    }
    const inno = tw(t, CLEAN - 0.05, CLEAN + 0.2, ease.outBack) * (1 - tw(t, 20.9, 21.2));
    if (inno > 0) {
      const lp = armIK('L', -150, -120, 1), rp = armIK('R', 150, -120, -1);
      p.armL = [lerp(p.armL[0], lp[0], inno), lerp(p.armL[1], lp[1], inno)];
      p.armR = [lerp(p.armR[0], rp[0], inno), lerp(p.armR[1], rp[1], inno)];
      p.handOpenL = p.handOpenR = inno;
      p.face.look = [0.5, -1];
      p.face.browL = p.face.browR = 0.9;
      p.face.smile = 0.6;
      p.head.tilt = 10 * inno;
    }
    // planes: points up at the sky
    const point = tw(t, PLANES - 0.1, PLANES + 0.2, ease.outBack) * (1 - tw(t, CENSOR - 0.2, CENSOR));
    if (point > 0) {
      const up = armIK('L', -110, -380, -1);
      p.armL = [lerp(p.armL[0], up[0], point), lerp(p.armL[1], up[1], point)];
      p.face.look = [-0.5, -1];
      p.head.tilt = -6;
    }
    // censorship: shrug at the camera
    const shrug = tw(t, CENSOR + 0.3, CENSOR + 0.6, ease.outBack);
    if (shrug > 0) {
      const lp = armIK('L', -150, -230, 1), rp = armIK('R', 150, -230, -1);
      p.armL = [lerp(p.armL[0], lp[0], shrug), lerp(p.armL[1], lp[1], shrug)];
      p.armR = [lerp(p.armR[0], rp[0], shrug), lerp(p.armR[1], rp[1], shrug)];
      p.handOpenL = p.handOpenR = shrug;
      p.face.browL = 0.9; p.face.browR = 0.2; p.face.smile = 0.4;
      p.face.look = [0, 0];
    }
    p.lean = Math.sin(t * 4) * 1.5;
    liveFace(p, t, vocalMouth(t), 8);
    drawHero(ctx, p, t);
    // "clean" sparkles
    if (t > CLEAN - 0.1 && t < 21.3) {
      const r = rng(9);
      for (let i = 0; i < 10; i++) {
        const k = ((t - CLEAN) * 1.5 + r()) % 1;
        sparkle(ctx, 540 + (r() - 0.5) * 420, 1740 - 200 - r() * 600 - k * 60, 26 * Math.sin(k * Math.PI), t * 2 + i, '#c8fff0');
      }
      glow(ctx, 540, 1050, 380, 'rgba(160,255,220,0.18)', inno);
    }
    drawDust(ctx, t, 30, 33);
    ctx.restore();

    // big sweeping censor bars across the screen
    if (t > CENSOR) {
      [[640, -0.06, 0], [1520, 0.05, 0.12]].forEach(([y, rot, d], i) => {
        const k = inv(CENSOR + d, CENSOR + d + 0.3, t);
        drawCensorBar(ctx, 540, y, 1300, 120, k, i ? 'CENSORED' : 'ЦЕНЗУРА', rot);
      });
    }
    vignette(ctx, 0.55 + 0.1 * kick(t));
  },
};
