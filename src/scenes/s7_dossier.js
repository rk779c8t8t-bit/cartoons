// 00:29.95–00:36.2 — second «Государева немилость … цензура для артиста».
// The hero stands in front of his own giant case file. Lines get blacked out, a CENSORED
// plate shuts his mouth, the papers fold into paper planes and fly off.
import { W, H, P, keys, tw, ease, clamp, inv, lerp, rr, circle, glow, rng, kick, vgrad } from '../engine.js';
import { drawHero, basePose, liveFace, armIK, drawHead } from '../character.js';
import { drawDocument, drawStamp, drawCensorBar, drawPaperPlane, drawDust, vignette, sparkle } from '../world.js';
import { vocalMouth } from '../lyrics.js';

const T0 = 29.95;
const STAMP = 30.64, MOUTH = [31.95, 33.05], PLANES = 33.28, CENSOR = 34.66;

export const dossier = {
  start: T0,
  end: 36.2,
  punch: 0.9,
  shake: [[STAMP, 30], [CENSOR, 18]],
  subY: () => 260,
  draw(ctx, t) {
    const z = keys(t, [[T0, 1.25], [STAMP, 1.08], [MOUTH[0], 1.3], [MOUTH[1], 1.12], [36.2, 1.0]]);
    const cy = keys(t, [[T0, 1000], [MOUTH[0], 1000], [MOUTH[0] + 0.3, 1080], [MOUTH[1], 1000], [36.2, 980]]);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(keys(t, [[T0, -0.04], [36.2, 0.03]]));
    ctx.scale(z, z);
    ctx.translate(-W / 2, -cy);

    // office darkness with a desk-lamp cone
    ctx.fillStyle = vgrad(ctx, -400, 2200, [[0, '#120c26'], [0.6, '#251040'], [1, '#3b0f2e']]);
    ctx.fillRect(-600, -600, W + 1200, 3200);
    // pinned strings board pattern
    ctx.strokeStyle = 'rgba(255,60,90,0.25)'; ctx.lineWidth = 3;
    const r0 = rng(3);
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(r0() * W, r0() * 400 - 100); ctx.lineTo(r0() * W, 1400 + r0() * 300); ctx.stroke(); }

    // background documents drifting (they turn into planes after PLANES)
    const r = rng(17);
    for (let i = 0; i < 12; i++) {
      const bx = r() * (W + 200) - 100, by = r() * 1700, rot = (r() - 0.5) * 0.8, s = 0.6 + r() * 0.5, d = r() * 0.6;
      const fold = inv(PLANES + d * 0.5, PLANES + d * 0.5 + 0.2, t);
      const dy = Math.sin(t * 0.8 + i) * 20;
      if (fold < 1) {
        ctx.save(); ctx.globalAlpha = 1 - fold;
        drawDocument(ctx, bx, by + dy, 220 * s * (1 - fold * 0.7), 290 * s, rot + Math.sin(t + i) * 0.05, t, { seed: i + 20, lines: 7, censor: tw(t, 30.9 + i * 0.1, 31.8 + i * 0.1) * 1.5 });
        ctx.restore();
      }
      if (fold > 0) {
        const ft = t - (PLANES + d * 0.5);
        const dir = i % 2 ? 1 : -1;
        drawPaperPlane(ctx, bx + dir * ft * 900, by + dy - ft * 260 + Math.sin(ft * 6) * 30, 1.3 * s * fold, dir > 0 ? -0.25 : Math.PI + 0.25);
      }
    }

    // giant case file behind the hero
    ctx.save();
    ctx.translate(540, 760);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#c99b5a';
    rr(ctx, -400, -460, 800, 1020, 20); ctx.fill();
    ctx.fillStyle = '#b88a4c'; rr(ctx, -400, -500, 300, 70, 16); ctx.fill();
    ctx.fillStyle = '#f4ecdf';
    ctx.fillRect(-360, -420, 720, 940);
    ctx.fillStyle = '#3a2f3f';
    ctx.font = '900 54px Rubik'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('ДЕЛО № 0205', -320, -390);
    ctx.font = '800 34px Rubik';
    ctx.fillText('Профессия: ЮМОРИСТ', -320, -320);
    // mugshot of the hero
    ctx.fillStyle = '#c9c0d4'; ctx.fillRect(110, -400, 210, 250);
    ctx.save();
    ctx.beginPath(); ctx.rect(110, -400, 210, 250); ctx.clip();
    ctx.translate(215, -260); ctx.scale(1.25, 1.25);
    const mp = basePose(); mp.face.lid = 0.5; mp.face.smile = -0.2;
    ctx.fillStyle = P.black; ctx.beginPath(); ctx.ellipse(0, 120, 90, 60, 0, 0, Math.PI * 2); ctx.fill();
    drawHead(ctx, mp, t);
    ctx.restore();
    ctx.strokeStyle = '#3a2f3f'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(110, -380 + i * 50); ctx.lineTo(130, -380 + i * 50); ctx.stroke(); }
    // text lines being censored line by line
    for (let i = 0; i < 14; i++) {
      const ly = -240 + i * 48;
      const lw = 380 + ((i * 97) % 260);
      ctx.fillStyle = 'rgba(70,60,80,0.45)';
      ctx.fillRect(-320, ly, lw, 14);
      const ck = tw(t, 30.9 + i * 0.12, 31.1 + i * 0.12, ease.outCubic);
      if (i % 3 !== 1 && ck > 0) { ctx.fillStyle = '#0b0710'; ctx.fillRect(-326, ly - 10, (lw + 12) * ck, 34); }
    }
    ctx.restore();
    drawStamp(ctx, 760, 520, 'BLACKLIST', STAMP, t, { rot: -0.2, s: 0.8 });

    // ---- hero ----
    const p = basePose();
    p.x = 540; p.y = 1760; p.s = 1.3;
    p.armL = armIK('L', -70, -10, -1);
    p.armR = armIK('R', 70, -10, 1);
    // points at himself "хоть я вроде бы и чистый"
    const me = tw(t, 31.4, 31.6, ease.outBack) * (1 - tw(t, MOUTH[0] - 0.05, MOUTH[0] + 0.1));
    if (me > 0) {
      const tp = armIK('R', 15, -120, 1);
      p.armR = [lerp(p.armR[0], tp[0], me), lerp(p.armR[1], tp[1], me)];
      p.face.browL = p.face.browR = 0.8; p.face.smile = 0.5;
      p.head.tilt = 6;
    }
    // mouth gets censored; he tugs at the plate and rips it off
    const c = tw(t, MOUTH[0], MOUTH[0] + 0.15, ease.outBack) * (1 - tw(t, MOUTH[1], MOUTH[1] + 0.15));
    p.props.censor = c;
    if (c > 0) {
      const tug = Math.sin(t * 18) * 10;
      const lp = armIK('L', -96 + tug, -200, -1), rp = armIK('R', 96 - tug, -200, 1);
      p.armL = [lerp(p.armL[0], lp[0], c), lerp(p.armL[1], lp[1], c)];
      p.armR = [lerp(p.armR[0], rp[0], c), lerp(p.armR[1], rp[1], c)];
      p.headLast = false;
      p.face.wide = 0.8 * c; p.face.browL = p.face.browR = -0.5 * c;
    }
    // planes: watches them fly
    const watch = tw(t, PLANES, PLANES + 0.3) * (1 - tw(t, CENSOR, CENSOR + 0.2));
    p.face.look = [Math.sin((t - PLANES) * 2) * watch, -0.8 * watch];
    p.head.turn = Math.sin((t - PLANES) * 2) * 0.4 * watch;
    // final: the bar slides over the whole picture, he looks at camera, smirks
    const fin = tw(t, CENSOR + 0.3, CENSOR + 0.6);
    if (fin > 0) { p.face.look = [0, 0]; p.face.smile = 0.5; p.face.browL = 0.7 * fin; }
    p.lean = Math.sin(t * 3) * 1.5;
    liveFace(p, t, c > 0.4 ? 0 : vocalMouth(t), 10);
    drawHero(ctx, p, t);
    if (t > MOUTH[1] && t < MOUTH[1] + 0.6) {
      // ripped plate flies away
      const k = (t - MOUTH[1]) / 0.6;
      ctx.save();
      ctx.translate(540 + k * 600, 1760 - (230 + 222) * 1.3 - k * 300 + k * k * 400);
      ctx.rotate(k * 6);
      ctx.fillStyle = '#050307'; ctx.fillRect(-90, -22, 180, 44);
      ctx.fillStyle = '#fff'; ctx.font = '900 26px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('CENSORED', 0, 2);
      ctx.restore();
      sparkle(ctx, 600, 1180, 50 * (1 - k), t * 5, '#fff');
    }
    drawDust(ctx, t, 30, 51, '255,200,220');
    ctx.restore();

    // "цензура для артиста": huge bars
    if (t > CENSOR) {
      [[470, 0.04, 0, 'ЦЕНЗУРА'], [1460, -0.05, 0.18, 'ДЛЯ АРТИСТА']].forEach(([y, rot, d, label]) => {
        drawCensorBar(ctx, 540, y, 1300, 130, inv(CENSOR + d, CENSOR + d + 0.3, t), label, rot);
      });
    }
    glow(ctx, 540, 900, 700, 'rgba(255,120,200,0.08)');
    vignette(ctx, 0.6 + 0.1 * kick(t));
  },
};
