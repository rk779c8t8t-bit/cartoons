// 00:39.5–01:00 — the drop and outro. Rooftop of a panel high-rise under a giant purple sky:
// he dances, planes and searchlights cross the sky, rooftop letters «BLACKLIST» light up,
// a blimp drags a «НЕ ШУТИТЬ» banner, censor bars float like clouds. The camera pulls far back,
// then dives into his face: a look straight into the lens, a wide smile — cut to black.
import { W, H, P, keys, tw, ease, clamp, inv, lerp, rr, circle, ellipse, glow, rng, kick, beatPulse, vgrad, TAU } from '../engine.js';
import { drawHero, basePose, liveFace, armIK } from '../character.js';
import { drawSky, drawCity, drawPlane, drawBeam, drawCensorBar, drawDust, sparkle, vignette, drawSmoke } from '../world.js';

const T0 = 39.5;
const B = (n) => 11.44 + n * 0.78; // beat n
const SEC = [B(36), B(40), B(44), B(48), B(52), B(56), B(60)]; // 39.52 42.64 45.76 48.88 52.0 55.12 58.24
export const END_CUT = B(61); // 59.02

function panelBuilding(ctx, x0, x1, top, bottom, seed) {
  ctx.fillStyle = '#2a1940';
  ctx.fillRect(x0, top, x1 - x0, bottom - top);
  const r = rng(seed);
  for (let y = top + 50; y < bottom; y += 120) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0, y - 20, x1 - x0, 6);
    for (let x = x0 + 40; x < x1 - 60; x += 110) {
      const on = r() < 0.35;
      ctx.fillStyle = on ? (r() < 0.3 ? P.windowPink : P.window) : '#3a2a58';
      ctx.fillRect(x, y, 56, 64);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 26, y, 4, 64);
    }
  }
}

function antenna(ctx, x, y, h, t, i) {
  ctx.strokeStyle = '#140c1e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  for (let k = 0; k < 4; k++) {
    const w = 70 - k * 12;
    ctx.beginPath(); ctx.moveTo(x - w, y - h + 20 + k * 30); ctx.lineTo(x + w, y - h + 20 + k * 30); ctx.stroke();
  }
  if (Math.sin(t * 3 + i) > 0.6) { glow(ctx, x, y - h - 8, 40, 'rgba(255,60,80,1)'); circle(ctx, x, y - h - 8, 6, '#ff4058'); }
}

function blimp(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 0.8) * 0.03);
  ellipse(ctx, 0, 0, 260, 90, 0, '#4b3a6e');
  ellipse(ctx, -20, -26, 200, 40, 0, 'rgba(255,255,255,0.1)');
  ctx.fillStyle = '#3a2b58';
  ctx.beginPath(); ctx.moveTo(220, 0); ctx.lineTo(300, -70); ctx.lineTo(300, 70); ctx.closePath(); ctx.fill();
  rr(ctx, -50, 80, 100, 34, 10); ctx.fillStyle = '#2a1d40'; ctx.fill();
  // banner on ropes
  ctx.strokeStyle = '#1a1026'; ctx.lineWidth = 4;
  const wave = (k) => Math.sin(t * 4 + k * 3) * 10;
  ctx.beginPath(); ctx.moveTo(240, 10); ctx.lineTo(360, 30 + wave(0)); ctx.stroke();
  ctx.fillStyle = '#f3e9f6';
  ctx.beginPath();
  ctx.moveTo(360, 0 + wave(0));
  for (let k = 0; k <= 10; k++) ctx.lineTo(360 + k * 52, -10 + wave(k / 10));
  for (let k = 10; k >= 0; k--) ctx.lineTo(360 + k * 52, 80 + wave(k / 10));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8102e'; ctx.font = '900 56px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('НЕ ШУТИТЬ!', 620, 36 + wave(0.5));
  ctx.restore();
}

function rooftopLetters(ctx, x, y, t, on) {
  const text = 'BLACKLIST';
  ctx.save();
  ctx.translate(x, y);
  // frame
  ctx.strokeStyle = '#140c1e'; ctx.lineWidth = 6;
  for (let i = 0; i <= 9; i++) { ctx.beginPath(); ctx.moveTo(-430 + i * 96, 0); ctx.lineTo(-430 + i * 96, 120); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-450, 60); ctx.lineTo(450, 60); ctx.stroke();
  ctx.font = '900 130px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  [...text].forEach((ch, i) => {
    const li = clamp(on * 9 - i) * (((Math.floor(t * 12) + i * 7) % 23) === 0 ? 0.3 : 1);
    const cx = -384 + i * 96;
    ctx.fillStyle = li > 0.5 ? '#ff2e4a' : '#3a1020';
    ctx.shadowColor = '#ff2e4a'; ctx.shadowBlur = li * 40;
    ctx.fillText(ch, cx, 0);
  });
  ctx.restore();
}

export const roof = {
  start: T0,
  end: 60,
  punch: 1.1,
  subY: () => 300,
  noSubs: true,
  draw(ctx, t) {
    // ---------- camera ----------
    const camZ = keys(t, [
      [T0, 1.55], [SEC[1] - 0.05, 1.3], [SEC[1], 1.0], [SEC[2], 1.05], [SEC[3], 0.95], [SEC[4], 0.9],
      [SEC[5] + 0.3, 0.46], [SEC[6] - 0.9, 0.5], [SEC[6] - 0.1, 1.6], [SEC[6] + 0.25, 3.0], [60, 3.25],
    ], ease.inOutCubic);
    const camX = keys(t, [[T0, 540], [SEC[4], 540], [SEC[5] + 0.3, 560], [SEC[6] - 0.9, 560], [SEC[6] + 0.25, 540]], ease.inOutCubic);
    const camY = keys(t, [
      [T0, 980], [SEC[1], 1010], [SEC[3], 980], [SEC[4], 960], [SEC[5] + 0.3, 520], [SEC[6] - 0.9, 540], [SEC[6] + 0.25, 900], [60, 905],
    ], ease.inOutCubic);
    const orbit = Math.sin((t - T0) * 0.6) * 0.02 * (t < SEC[5] ? 1 : 0);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(orbit);
    ctx.scale(camZ, camZ);
    ctx.translate(-camX, -camY);

    // ---------- sky ----------
    ctx.fillStyle = vgrad(ctx, -1600, 1700, [[0, '#120827'], [0.35, '#2e1452'], [0.7, '#7a3384'], [1, '#e07a9e']]);
    ctx.fillRect(-1800, -2400, W + 3600, 5200);
    // stars over the full sky
    const sr = rng(91);
    for (let i = 0; i < 160; i++) {
      const x = -1500 + sr() * 4000, y = -2000 + sr() * 2800, s = 1.5 + sr() * 3;
      ctx.globalAlpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * (1 + sr() * 3) + i));
      circle(ctx, x, y, s, '#fff2fb');
    }
    ctx.globalAlpha = 1;
    // giant moon
    glow(ctx, 160, -260, 900, 'rgba(255,200,230,0.35)');
    circle(ctx, 160, -260, 300, '#fbe3ef');
    circle(ctx, 60, -330, 50, 'rgba(210,170,200,0.5)');
    circle(ctx, 250, -150, 36, 'rgba(210,170,200,0.5)');
    circle(ctx, 210, -380, 22, 'rgba(210,170,200,0.5)');
    // cloud stripes
    ctx.fillStyle = 'rgba(240,170,220,0.22)';
    const cr = rng(5);
    for (let i = 0; i < 16; i++) {
      const w = 300 + cr() * 600, y = -1500 + cr() * 2300, h = 20 + cr() * 40;
      const x = ((cr() * 4200 + t * (10 + cr() * 20)) % 4200) - 1700;
      rr(ctx, x, y, w, h, h / 2); ctx.fill();
    }
    // searchlights from the city
    for (let i = 0; i < 4; i++) {
      const x = -600 + i * 760, a = Math.PI + Math.sin(t * 0.6 + i * 1.9) * 0.45;
      drawBeam(ctx, x, 2200, a, 3600, 380, i % 2 ? '255,170,230' : '200,190,255', 0.13);
    }
    // planes
    const planes = [[SEC[1] - 0.3, -900, -500, 1.2, 1, 420], [SEC[1] + 1.2, W + 900, -900, 0.8, -1, 360], [SEC[4] - 0.5, -1300, -1400, 1.5, 1, 480], [SEC[4] + 1.0, W + 1200, -700, 1.0, -1, 420], [SEC[5], -1400, 200, 0.9, 1, 520]];
    for (const [ts, x0, y0, s, dir, sp] of planes) {
      if (t < ts) continue;
      const k = t - ts;
      drawPlane(ctx, x0 + dir * k * sp, y0 - k * 30, s, t, dir);
    }
    // floating censor bars
    if (t > SEC[3]) {
      const fr = rng(7);
      for (let i = 0; i < 6; i++) {
        const y = -1300 + fr() * 1700, w = 300 + fr() * 400, sp = 60 + fr() * 80, ts = SEC[3] + i * 0.4;
        const x = -1200 + ((fr() * 3000 + (t - ts) * sp) % 3600);
        drawCensorBar(ctx, x, y, w, 70, inv(ts, ts + 0.5, t), i % 2 ? 'CENSORED' : 'ЦЕНЗУРА', (fr() - 0.5) * 0.2);
      }
    }
    // blimp
    if (t > SEC[2] + 1) {
      const k = t - (SEC[2] + 1);
      blimp(ctx, W + 900 - k * 190, 180 + Math.sin(t) * 12, t);
    }

    // ---------- city far below ----------
    for (const off of [-1100, 1060]) {
      ctx.save(); ctx.translate(off, 0);
      drawCity(ctx, t, 'far', 2100, 0, 71, { maxH: 1100, minH: 500 });
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(224,122,158,0.18)'; ctx.fillRect(-1800, 1100, W + 3600, 1500);
    for (const off of [-1100, 1060]) {
      ctx.save(); ctx.translate(off, 0);
      drawCity(ctx, t, 'mid', 2500, 0, 72, { maxH: 1500, minH: 700 });
      ctx.restore();
    }
    // neighbour roof with BLACKLIST letters (left back)
    panelBuilding(ctx, -900, 560, 1200, 3200, 3);
    ctx.fillStyle = '#20132f'; ctx.fillRect(-920, 1185, 1500, 22);
    ctx.save(); ctx.translate(330, 1180); ctx.scale(0.56, 0.56);
    rooftopLetters(ctx, 0, 0, t, tw(t, SEC[2], SEC[2] + 0.8, ease.linear));
    ctx.restore();
    if (t > SEC[2]) glow(ctx, 330, 1140, 450, 'rgba(255,40,70,0.3)', tw(t, SEC[2], SEC[2] + 0.8));

    // ---------- our building ----------
    panelBuilding(ctx, -80, 1340, 1500, 4200, 9);
    // roof slab
    ctx.fillStyle = '#1b1028'; ctx.fillRect(-120, 1480, 1500, 40);
    ctx.fillStyle = '#3b2652'; ctx.fillRect(-120, 1476, 1500, 8);
    // elevator room + door
    ctx.fillStyle = '#24163a'; ctx.fillRect(840, 1140, 360, 340);
    ctx.fillStyle = '#1a0f28'; ctx.fillRect(860, 1120, 320, 30);
    rr(ctx, 960, 1260, 110, 220, 6); ctx.fillStyle = '#3a2a58'; ctx.fill();
    circle(ctx, 1050, 1370, 6, '#c9a1d6');
    glow(ctx, 1015, 1250, 120, 'rgba(255,220,160,0.5)');
    ctx.fillStyle = '#e9e0f0'; ctx.font = '900 30px Rubik'; ctx.textAlign = 'center';
    ctx.fillText('ВЫХОД НА КРЫШУ', 1020, 1220);
    ctx.fillText('ЗАПРЕЩЁН', 1020, 1252);
    antenna(ctx, 120, 1480, 300, t, 0);
    antenna(ctx, 1260, 1140, 220, t, 1);
    // vent pipe with steam
    ctx.fillStyle = '#2a1a3e'; ctx.fillRect(10, 1340, 70, 140);
    drawSmoke(ctx, t, 45, 1330, 7, 5, '230,210,245', 1.2);
    // laundry line
    ctx.strokeStyle = '#140c1e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(150, 1260); ctx.quadraticCurveTo(450, 1300, 760, 1250); ctx.stroke();
    [[260, '#ff6fc0'], [380, '#ffcd3c'], [640, '#8dd0ff']].forEach(([lx, c], i) => {
      const y = 1270 + (lx - 450) * (lx - 450) * -0.00005 + 18;
      ctx.save(); ctx.translate(lx, y); ctx.rotate(Math.sin(t * 3 + i) * 0.12);
      ctx.fillStyle = c; ctx.fillRect(-36, 0, 72, 90 - i * 10);
      ctx.restore();
    });

    // ---------- hero ----------
    const p = basePose();
    p.x = 540; p.y = 1480; p.s = 1.25;
    const bp = beatPulse(t, 5);
    const ph = Math.sin(((t - 11.44) / 0.78) * Math.PI * 2);
    const ph2 = Math.sin(((t - 11.44) / 0.39) * Math.PI * 2);
    const outroCalm = tw(t, SEC[5] - 0.4, SEC[5] + 0.6);
    const danceAmt = 1 - outroCalm;
    p.bob = -Math.abs(ph) * 14 * danceAmt;
    p.lean = ph * 4 * danceAmt;
    p.head.nod = bp * 9 * danceAmt;
    p.head.tilt = ph * 5 * danceAmt;
    p.legL = [6 + ph * 6 * danceAmt, -Math.max(0, ph) * 18 * danceAmt];
    p.legR = [-6 + ph * 6 * danceAmt, Math.max(0, -ph) * 18 * danceAmt];
    p.face.smile = 0.5;
    p.face.lid = 0.35;
    p.props.gold = 1; p.props.goldSide = 'L';
    p.props.glow = 0.4 * kick(t);

    if (t < SEC[1]) {
      // A: mic in hand, free arm pumping on the beat
      p.props.mic = 1; p.props.micSide = 'R';
      p.armR = armIK('R', 78, -172, -1);
      p.armL = armIK('L', -200 - ph * 25, -250 - bp * 80, 1);
      p.face.look = [0.2, 0];
    } else if (t < SEC[2]) {
      // B: both arms swing side to side
      const s = ph;
      p.armL = armIK('L', -160 + s * 50, -300 + Math.abs(s) * 40, 1);
      p.armR = armIK('R', 160 + s * 50, -300 + Math.abs(s) * 40, -1);
      p.handOpenL = p.handOpenR = 0.8;
      p.face.look = [s * 0.5, -0.4];
      p.face.grin = 0.5;
    } else if (t < SEC[3]) {
      // C: turns to the BLACKLIST letters, laughs, points at them with the gold wrist
      p.armL = armIK('L', -230, -260 + ph2 * 8, 1);
      p.armR = armIK('R', 70 + Math.abs(ph2) * 10, -40, -1);
      p.head.turn = -0.6;
      p.face.look = [-1, -0.2];
      p.face.grin = 0.8 + 0.2 * Math.abs(ph2);
      p.props.glow = 0.6 + 0.4 * kick(t);
    } else if (t < SEC[4]) {
      // D: looks up at the blimp and censor clouds, mock salute, shoulders bouncing
      p.armR = armIK('R', 190 + ph2 * 25, -330, -1);
      p.handOpenR = 1;
      p.armL = armIK('L', -80 - ph2 * 10, -40, -1);
      p.face.look = [0.6, -1];
      p.head.turn = 0.3;
      p.face.browL = 0.8; p.face.browR = 0.2;
      p.face.smile = 0.7;
      p.bob += -Math.abs(ph2) * 6 * danceAmt;
    } else {
      // E: outro — calm, hands in pockets, then turns to the camera
      p.armL = [10, -8];
      p.armR = [-10, 8];
      const lookCam = tw(t, SEC[6] - 0.8, SEC[6] - 0.3);
      p.face.look = [lerp(-0.6, 0, lookCam), lerp(-0.5, 0, lookCam)];
      p.head.turn = lerp(-0.25, 0, lookCam);
      p.head.tilt = lerp(-4, 3, lookCam);
      // the final smile
      const smile = tw(t, SEC[6] + 0.1, SEC[6] + 0.35, ease.outBack);
      p.face.grin = smile * 1.05;
      p.face.smile = 0.4;
      p.face.browL = lerp(0.2, 1.0, smile);
      p.face.browR = lerp(0.1, -0.15, smile);
      p.face.lid = lerp(0.42, 0.18, lookCam);
    }
    liveFace(p, t, 0, 14);
    if (t > SEC[6] - 0.8) p.face.blink = 0; // no blinking in the final look
    drawHero(ctx, p, t);
    // glint in the final smile
    if (t > SEC[6] + 0.2) {
      const k = inv(SEC[6] + 0.2, SEC[6] + 0.6, t);
      const hx = 540 + 22 * 1.25, hy = 1480 + (-230 - 258 + 40) * 1.25;
      sparkle(ctx, hx, hy, 26 * Math.sin(Math.min(1, k) * Math.PI) + 6, t * 3, '#fffbe0');
    }
    drawDust(ctx, t, 50, 81, '255,210,250', [-600, -400, 2300, 2400]);
    ctx.restore();

    vignette(ctx, 0.5 + 0.12 * kick(t));
  },
};
