// 00:00–00:03.3 — «…на часах почти семь вечера»: tired walk down a night street,
// glance at the watch, shrug.
import { W, H, P, keys, tw, ease, clamp, inv, lerp, rr, glow } from '../engine.js';
import { drawHero, basePose, walkCycle, liveFace, armIK } from '../character.js';
import { drawSky, drawCity, drawLamp, drawRailing, drawFlyingBills, drawSmoke, drawDust, vignette } from '../world.js';
import { vocalMouth } from '../lyrics.js';

export const street = {
  start: 0,
  end: 3.3,
  subY: () => 360,
  draw(ctx, t) {
    // walking stops at 1.05 s, background scroll eases out with it
    const walk = 1 - tw(t, 0.75, 1.15, ease.outQuad);
    const dist = t < 1.15 ? t * 150 - (t > 0.75 ? ((t - 0.75) ** 2) * 187 : 0) : 1.15 * 150 - 0.16 * 187;
    const z = keys(t, [[0, 1.0], [1.2, 1.06], [3.3, 1.16]]);
    const cy = keys(t, [[0, 1050], [3.3, 1000]]);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(z, z);
    ctx.translate(-W / 2, -cy);

    drawSky(ctx, t, { moon: [820, 300, 70], cloudY: 420 });
    drawCity(ctx, t, 'far', 1260, dist * 0.15 + 200, 11);
    drawCity(ctx, t, 'mid', 1400, dist * 0.35 + 600, 12);
    // haze between layers
    ctx.fillStyle = 'rgba(214,110,170,0.12)';
    ctx.fillRect(-200, 1150, W + 400, 300);
    drawCity(ctx, t, 'near', 1500, dist * 0.6 + 100, 13, { maxH: 760, minH: 300 });

    // pavement
    ctx.fillStyle = P.street;
    ctx.fillRect(-300, 1500, W + 600, 700);
    ctx.fillStyle = '#3e2a4c';
    ctx.fillRect(-300, 1500, W + 600, 18);
    // tiles scrolling
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 3;
    for (let i = -2; i < 14; i++) {
      const x = i * 140 - ((dist * 1.0) % 140);
      ctx.beginPath(); ctx.moveTo(x, 1518); ctx.lineTo(x - 120, 2100); ctx.stroke();
    }
    // lamps (scroll at ground speed)
    for (let i = 0; i < 3; i++) {
      const x = ((i * 640 - dist + 2000) % 1920) - 300;
      drawLamp(ctx, x, 1505, t, i);
    }
    drawRailing(ctx, 1505, t, dist);
    // manhole steam
    const mx = 820 - dist + 160;
    ctx.fillStyle = '#1c1226';
    ctx.beginPath(); ctx.ellipse(mx, 1700, 80, 18, 0, 0, Math.PI * 2); ctx.fill();
    drawSmoke(ctx, t, mx, 1690, 9, 4, '230,200,240', 1.1);

    // hero
    const p = basePose();
    p.x = 470; p.y = 1720; p.s = 1.5;
    walkCycle(p, t * 1.45, walk);
    // watch glance 0.25..1.85
    const watch = tw(t, 0.2, 0.55, ease.outBack) * (1 - tw(t, 1.75, 2.0));
    const [wa1, wa2] = armIK('L', 30, -150, -1);
    p.armL = [lerp(p.armL[0], wa1, watch), lerp(p.armL[1], wa2, watch)];
    p.props.watch = 1;
    p.props.watchSide = 'L';
    // shrug 2.0..3.1
    const shrug = tw(t, 2.0, 2.3, ease.outBack) * (1 - tw(t, 3.0, 3.3));
    const shL = armIK('L', -150, -230, 1), shR = armIK('R', 150, -230, -1);
    if (shrug > 0) {
      p.armL = [lerp(p.armL[0], shL[0], shrug), lerp(p.armL[1], shL[1], shrug)];
      p.armR = [lerp(p.armR[0], shR[0], shrug), lerp(p.armR[1], shR[1], shrug)];
      p.handOpenL = p.handOpenR = shrug;
    }
    p.head.tilt = lerp(p.head.tilt, -6, watch) + shrug * 8;
    p.head.nod = watch * 6 - shrug * 4;
    p.head.turn = -0.35 * watch;
    p.face.look = [lerp(0.3, -0.6, watch) * (1 - shrug), lerp(0, 0.9, watch) * (1 - shrug)];
    p.face.lid = 0.45 - shrug * 0.1;
    p.face.browL = shrug * 0.9;
    p.face.browR = shrug * 0.3 - watch * 0.3;
    p.face.smile = 0.1 + shrug * 0.5;
    p.lean = walk * 3;
    p.bob += shrug * -6;
    liveFace(p, t, vocalMouth(t), 1);
    drawHero(ctx, p, t);

    // flying banknotes in the wind
    drawFlyingBills(ctx, t + 3, 4, 9, [-100, 500, W + 200, 1500], 1.3, 0.9);
    drawDust(ctx, t, 26, 5);
    ctx.restore();

    // "tick" clock pop next to the watch
    const tk = inv(0.5, 0.7, t) * (1 - inv(1.6, 1.8, t));
    if (tk > 0) {
      ctx.save();
      ctx.globalAlpha = tk;
      ctx.translate(250, 860);
      ctx.scale(ease.outBack(clamp(tk)), ease.outBack(clamp(tk)));
      rr(ctx, -95, -45, 190, 90, 26);
      ctx.fillStyle = 'rgba(24,12,38,0.75)'; ctx.fill();
      ctx.fillStyle = '#ffd34d';
      ctx.font = '900 56px Rubik';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(Math.floor(t * 4) % 2 ? '18:59' : '18 59', 0, 4);
      ctx.restore();
    }
    glow(ctx, 540, 1100, 900, 'rgba(120,40,140,0.12)');
    vignette(ctx, 0.5);
  },
};
