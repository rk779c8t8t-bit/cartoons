// The hero: one rig, used in every scene so he always looks the same.
// Local space: origin = point between the feet on the ground, y grows down,
// so the body is drawn at negative y. Limb angles are in degrees: 0 = hanging
// straight down, +90 = pointing to screen-right, 180 = straight up.
import { P, deg, lerp, clamp, ellipse, circle, rr, glow, TAU, noise1 } from './engine.js';

const THIGH = 118, SHIN = 116, UPPER = 100, FORE = 94;

export function basePose() {
  return {
    x: 540, y: 1500, s: 1, flip: 1,
    lean: 0, bob: 0,
    head: { tilt: 0, turn: 0, nod: 0 },
    armL: [8, -6], armR: [-8, 6],
    legL: [4, 0], legR: [-4, 0],
    face: { lid: 0.38, look: [0, 0], browL: 0, browR: 0, mouth: 0, smile: 0.15, grin: 0, wide: 0 },
    props: { watch: 0, gold: 0, glow: 0, mic: 0, censor: 0 },
    shadow: 1,
  };
}

const dir = (a) => [Math.sin(deg(a)), Math.cos(deg(a))];

function limb(ctx, x, y, a1, a2, l1, l2, width, color) {
  const [dx1, dy1] = dir(a1);
  const ex = x + dx1 * l1, ey = y + dy1 * l1;
  const [dx2, dy2] = dir(a1 + a2);
  const hx = ex + dx2 * l2, hy = ey + dy2 * l2;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  return { ex, ey, hx, hy, a: a1 + a2 };
}

function rimLimb(ctx, x, y, a1, a2, l1, l2, width) {
  limb(ctx, x, y, a1, a2, l1, l2, width + 5, P.rim);
  return limb(ctx, x, y, a1, a2, l1, l2, width, P.black);
}

function hand(ctx, j, open = 0) {
  circle(ctx, j.hx, j.hy, 14, P.skin);
  ctx.strokeStyle = P.skinShade;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(j.hx, j.hy, 14, 0, TAU);
  ctx.stroke();
  if (open > 0) {
    // spread fingers
    for (let i = -2; i <= 2; i++) {
      const a = deg(j.a) + i * 0.35;
      const fx = j.hx + Math.sin(a) * 22 * open, fy = j.hy + Math.cos(a) * 22 * open;
      ctx.strokeStyle = P.skin; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(j.hx, j.hy); ctx.lineTo(fx, fy); ctx.stroke();
    }
  }
}

function wristGold(ctx, j, amt, glowAmt, t) {
  if (amt <= 0) return;
  const px = lerp(j.ex, j.hx, 0.8), py = lerp(j.ey, j.hy, 0.8);
  const a = Math.atan2(j.hy - j.ey, j.hx - j.ex);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(a);
  ctx.scale(amt, amt);
  // chain links
  for (let i = -2; i <= 2; i++) {
    ellipse(ctx, i * 0.5, i * 7.5, 6, 18, 0.0, i % 2 ? P.goldDark : P.gold);
  }
  // watch face
  rr(ctx, -12, -16, 24, 32, 7);
  ctx.fillStyle = P.gold; ctx.fill();
  circle(ctx, 0, 0, 9, '#fff4c7');
  ctx.strokeStyle = '#3b2a05'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.moveTo(0, 0); ctx.lineTo(5, 2); ctx.stroke();
  ctx.restore();
  if (glowAmt > 0) {
    glow(ctx, px, py, 120 * glowAmt + 30, 'rgba(255,210,80,0.9)', glowAmt);
    // star glint
    ctx.save();
    ctx.translate(px + 10, py - 14);
    ctx.rotate(t * 2);
    ctx.globalAlpha = glowAmt;
    ctx.fillStyle = '#fffbe0';
    const r = 34 * glowAmt;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr2 = i % 2 ? r * 0.18 : r;
      ctx.lineTo(Math.cos((i * Math.PI) / 4) * rr2, Math.sin((i * Math.PI) / 4) * rr2);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function mic(ctx, j) {
  // held upright: handle below the fist, grille above it
  rr(ctx, j.hx - 8, j.hy - 14, 16, 58, 6);
  ctx.fillStyle = '#1d1d24'; ctx.fill();
  circle(ctx, j.hx, j.hy - 30, 19, '#8d8aa0');
  ctx.strokeStyle = '#5b5870'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(j.hx - 17, j.hy - 30 + i * 6); ctx.lineTo(j.hx + 17, j.hy - 30 + i * 6); ctx.stroke(); }
  circle(ctx, j.hx, j.hy, 14, P.skin);
}

export function drawHead(ctx, pose, t) {
  const f = pose.face, h = pose.head;
  const sx = h.turn * 14; // features shift when he looks sideways
  // ears
  ellipse(ctx, -53 + sx * 0.3, 4, 10, 16, 0, P.skinShade);
  ellipse(ctx, 53 + sx * 0.3, 4, 10, 16, 0, P.skinShade);
  // skull
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.bezierCurveTo(40, -64, 55, -40, 54, -4);
  ctx.bezierCurveTo(53, 30, 34, 62, 0, 64);
  ctx.bezierCurveTo(-34, 62, -53, 30, -54, -4);
  ctx.bezierCurveTo(-55, -40, -40, -64, 0, -64);
  ctx.closePath();
  ctx.fillStyle = P.skin; ctx.fill();
  ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3; ctx.stroke();
  // buzz-cut hair cap
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-60, -10);
  ctx.bezierCurveTo(-58, -30, -46, -36, -30, -34 + sx * 0.1);
  ctx.bezierCurveTo(-10, -42, 15, -42, 32, -35);
  ctx.bezierCurveTo(48, -34, 58, -26, 60, -10);
  ctx.lineTo(60, -80); ctx.lineTo(-60, -80); ctx.closePath();
  ctx.fillStyle = P.hair; ctx.fill();
  // stubble texture
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 26; i++) {
    const a = (i * 2.4) % 1, b = (i * 0.618) % 1;
    circle(ctx, -46 + a * 92, -60 + b * 22, 1.6, null); ctx.fill();
  }
  // cheek shade
  ctx.fillStyle = 'rgba(160,90,110,0.12)';
  ellipse(ctx, 0, 40, 60, 26, 0, null); ctx.fill();
  ctx.restore();

  // eyes
  const lid = clamp(f.lid + (f.blink || 0));
  const wide = f.wide || 0;
  for (const side of [-1, 1]) {
    const ex = side * 21 + sx, ey = -6;
    const rx = 13 + wide * 3, ry = 10 + wide * 5;
    ctx.save();
    ellipse(ctx, ex, ey, rx, ry, 0, '#fffdf8');
    ctx.clip();
    circle(ctx, ex + f.look[0] * 6 + h.turn * 3, ey + f.look[1] * 4 + 1, 5.6 - wide * 0.8, '#120d16');
    circle(ctx, ex + f.look[0] * 6 + h.turn * 3 + 2, ey + f.look[1] * 4 - 1, 1.6, '#fff');
    // upper lid
    const ly = ey - ry + lid * ry * 2.1;
    ctx.fillStyle = P.skin;
    ctx.fillRect(ex - rx - 2, ey - ry - 4, rx * 2 + 4, ly - (ey - ry - 4));
    ctx.restore();
    ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - rx - 1, Math.min(ey + 2, ly));
    ctx.quadraticCurveTo(ex, Math.min(ey + 2, ly) - 3, ex + rx + 1, Math.min(ey + 2, ly));
    ctx.stroke();
    // tired bags
    ctx.strokeStyle = 'rgba(120,80,130,0.55)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(ex, ey + 6, 12, deg(30), deg(150));
    ctx.stroke();
    // brows
    const raise = side < 0 ? f.browL : f.browR;
    ctx.strokeStyle = P.hair; ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(ex - 12, -24 - raise * 9 + side * raise * 2);
    ctx.lineTo(ex + 12, -24 - raise * 9 - side * raise * 2 - (side * 0));
    ctx.stroke();
  }
  // nose
  ctx.strokeStyle = '#b98d82'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx * 1.15 + 1, 2);
  ctx.quadraticCurveTo(sx * 1.2 + 7, 16, sx * 1.1 - 2, 19);
  ctx.stroke();

  // mouth
  const mx = sx * 1.1, my = 36;
  const open = clamp(f.mouth), sm = f.smile, grin = f.grin || 0;
  if (grin > 0.02) {
    const wdt = 22 + 6 * grin;
    ctx.beginPath();
    ctx.moveTo(mx - wdt, my - 6 - 4 * grin);
    ctx.quadraticCurveTo(mx, my - 2, mx + wdt, my - 6 - 4 * grin);
    ctx.quadraticCurveTo(mx, my + 18 + 10 * grin + open * 6, mx - wdt, my - 6 - 4 * grin);
    ctx.fillStyle = '#3b0f22'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(mx - wdt, my - 12, wdt * 2, 9 + 2 * grin);
    ctx.restore();
    ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3; ctx.stroke();
  } else if (open > 0.06) {
    const rx = 11 + open * 4 + Math.max(0, sm) * 5, ry = 3 + open * 15;
    ellipse(ctx, mx, my + ry * 0.3, rx, ry, 0, '#3b0f22');
    ctx.save(); ellipse(ctx, mx, my + ry * 0.3, rx, ry, 0, null); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(mx - rx, my + ry * 0.3 - ry, rx * 2, 4 + open * 2);
    ellipse(ctx, mx, my + ry * 1.1, rx * 0.7, ry * 0.5, 0, '#d0607a');
    ctx.restore();
    ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 2.5;
    ellipse(ctx, mx, my + ry * 0.3, rx, ry, 0, null); ctx.stroke();
  } else {
    // smirk: right corner goes up more than left (ironic)
    ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 15, my - sm * 3);
    ctx.quadraticCurveTo(mx, my + sm * 7, mx + 15, my - sm * 9);
    ctx.stroke();
  }
}

function drawCensor(ctx, amt, t) {
  if (amt <= 0) return;
  ctx.save();
  ctx.translate(0, 34);
  ctx.rotate(-0.08);
  const s = 0.6 + 0.4 * amt;
  ctx.scale(s, s);
  ctx.globalAlpha = clamp(amt * 1.5);
  rr(ctx, -92, -22, 184, 44, 6);
  ctx.fillStyle = '#050307'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '900 27px Rubik';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CENSORED', 0, 2 + Math.sin(t * 40) * 0.6);
  ctx.restore();
}

export function drawHero(ctx, pose, t = 0) {
  const p = pose;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s * p.flip, p.s);

  // ground shadow
  if (p.shadow) {
    ctx.fillStyle = 'rgba(8,4,14,0.35)';
    ellipse(ctx, 0, 4, 95, 15, 0, null); ctx.fill();
  }

  const hipY = -230 + p.bob;
  // legs
  const legs = [[-20, p.legL], [20, p.legR]];
  for (const [lx, [a1, a2]] of legs) {
    const j = rimLimb(ctx, lx, hipY, a1, a2, THIGH, SHIN, 32);
    // shoe
    ctx.save();
    ctx.translate(j.hx, j.hy + 6);
    ctx.rotate(deg(-(a1 + a2)) * 0.5);
    rr(ctx, -16 + (lx > 0 ? 6 : -6), -10, 38, 20, 10);
    ctx.fillStyle = '#e9e1ee'; ctx.fill();
    ctx.fillStyle = '#b9aec5'; ctx.fillRect(-14 + (lx > 0 ? 6 : -6), 4, 34, 5);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(deg(p.lean));

  const shoulders = { L: [-50, -168], R: [50, -168] };
  const armBehind = p.armBehind || null;
  const drawArm = (side) => {
    const [sx, sy] = shoulders[side];
    const [a1, a2] = side === 'L' ? p.armL : p.armR;
    const j = rimLimb(ctx, sx, sy, a1, a2, UPPER, FORE, 25);
    const handOpen = side === 'L' ? p.handOpenL || 0 : p.handOpenR || 0;
    hand(ctx, j, handOpen);
    if ((p.props.goldSide || 'R') === side) wristGold(ctx, j, p.props.gold, p.props.glow, t);
    if (p.props.mic && (p.props.micSide || 'R') === side) mic(ctx, j);
    if (p.props.watch && side === (p.props.watchSide || 'L')) {
      const px = lerp(j.ex, j.hx, 0.82), py = lerp(j.ey, j.hy, 0.82);
      circle(ctx, px, py, 11, '#cfc7d8');
      circle(ctx, px, py, 7, '#f7f2ff');
    }
  };
  if (armBehind) drawArm(armBehind);

  // hoodie torso
  ctx.beginPath();
  ctx.moveTo(-44, 6);
  ctx.bezierCurveTo(-50, -60, -64, -140, -56, -168);
  ctx.quadraticCurveTo(-48, -192, 0, -194);
  ctx.quadraticCurveTo(48, -192, 56, -168);
  ctx.bezierCurveTo(64, -140, 50, -60, 44, 6);
  ctx.quadraticCurveTo(0, 14, -44, 6);
  ctx.closePath();
  ctx.fillStyle = P.black; ctx.fill();
  ctx.strokeStyle = P.rim; ctx.lineWidth = 4; ctx.stroke();
  // pocket + waistband
  ctx.strokeStyle = '#2a2135'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-30, -40); ctx.quadraticCurveTo(0, -48, 30, -40); ctx.lineTo(34, -8); ctx.moveTo(-30, -40); ctx.lineTo(-34, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-42, -4); ctx.quadraticCurveTo(0, 4, 42, -4); ctx.stroke();
  // hood collar + drawstrings
  ctx.fillStyle = '#1e1826';
  ctx.beginPath(); ctx.ellipse(0, -186, 40, 14, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#a99cb8'; ctx.lineWidth = 3;
  const sw = noise1(t * 1.3) * 3;
  ctx.beginPath(); ctx.moveTo(-12, -178); ctx.lineTo(-14 + sw, -128); ctx.moveTo(12, -178); ctx.lineTo(14 + sw, -132); ctx.stroke();
  // neck
  ctx.fillStyle = P.skinShade;
  ctx.fillRect(-11, -206, 22, 24);

  const drawHeadNow = () => {
    ctx.save();
    ctx.translate(0, -258 + p.head.nod);
    ctx.rotate(deg(p.head.tilt));
    drawHead(ctx, p, t);
    drawCensor(ctx, p.props.censor, t);
    ctx.restore();
  };
  if (p.headLast) {
    for (const s of ['L', 'R']) if (s !== armBehind) drawArm(s);
    drawHeadNow();
  } else {
    drawHeadNow();
    for (const s of ['L', 'R']) if (s !== armBehind) drawArm(s);
  }
  ctx.restore();
  ctx.restore();
}

// ---------- pose helpers ----------
export function walkCycle(p, phase, amt = 1) {
  const s = Math.sin(phase * TAU), c = Math.cos(phase * TAU);
  p.legL = [24 * s * amt, -Math.max(0, -c) * 38 * amt];
  p.legR = [-24 * s * amt, -Math.max(0, c) * 38 * amt];
  p.armL = [8 - 20 * s * amt, -12];
  p.armR = [-8 + 20 * s * amt, 12];
  p.bob = -Math.abs(Math.sin(phase * TAU)) * 8 * amt;
  p.head.tilt = s * 2 * amt;
  return p;
}

// deterministic blink: returns 0..1 extra lid closing
export function blink(t, seed = 0) {
  const period = 2.9 + (seed % 3) * 0.4;
  const off = (seed * 0.731) % period;
  const ph = (t + off) % period;
  if (ph < 0.14) return Math.sin((ph / 0.14) * Math.PI);
  return 0;
}

// a quick lerp of two poses (numbers / arrays / nested)
export function blendPose(a, b, k) {
  if (typeof a === 'number') return lerp(a, b, k);
  if (Array.isArray(a)) return a.map((v, i) => blendPose(v, b[i], k));
  if (a && typeof a === 'object') {
    const o = {};
    for (const key of Object.keys(a)) o[key] = b && key in b ? blendPose(a[key], b[key], k) : a[key];
    return o;
  }
  return k < 0.5 ? a : b;
}

// supporting cast: simple torso+head characters with different heads
export function drawBuddy(ctx, o, t) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(o.s || 1, o.s || 1);
  // torso
  ctx.beginPath();
  ctx.moveTo(-62, 120);
  ctx.bezierCurveTo(-66, 40, -62, -10, -40, -22);
  ctx.quadraticCurveTo(0, -36, 40, -22);
  ctx.bezierCurveTo(62, -10, 66, 40, 62, 120);
  ctx.closePath();
  ctx.fillStyle = o.shirt || P.black; ctx.fill();
  ctx.strokeStyle = P.rim; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = o.skin || P.skin; ctx.fillRect(-10, -44, 20, 20);
  // head
  ctx.save();
  ctx.translate(o.turn * 10, -88);
  ctx.rotate(deg(o.tilt || 0));
  const sx = o.turn * 16;
  const skin = o.skin || P.skin;
  ellipse(ctx, 0, 0, o.wide || 46, 54, 0, skin);
  ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3; ellipse(ctx, 0, 0, o.wide || 46, 54, 0, null); ctx.stroke();
  // hair / hat variants
  if (o.hat === 'cap') {
    ctx.fillStyle = o.hatColor || '#2d3a6b';
    ctx.beginPath(); ctx.ellipse(0, -26, 48, 34, 0, Math.PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(o.turn * 30 + 26, -26, 34, 8, 0, 0, TAU); ctx.fill();
  } else if (o.hat === 'beanie') {
    ctx.fillStyle = o.hatColor || '#7a1d3c';
    ctx.beginPath(); ctx.ellipse(0, -22, 50, 42, 0, Math.PI, TAU); ctx.fill();
    ctx.fillRect(-50, -28, 100, 12);
  } else if (o.hat === 'hood') {
    ctx.fillStyle = '#1b1624';
    ctx.beginPath(); ctx.ellipse(0, -6, 60, 66, 0, Math.PI * 0.95, TAU + Math.PI * 0.05); ctx.fill();
  } else if (o.hat === 'bald') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ellipse(ctx, -14, -36, 12, 6, -0.4, null); ctx.fill();
  } else {
    ctx.fillStyle = o.hairColor || P.hair;
    ctx.beginPath(); ctx.ellipse(0, -24, 47, 32, 0, Math.PI, TAU); ctx.fill();
  }
  if (o.beard) {
    ctx.fillStyle = o.beardColor || '#3a2a2a';
    ctx.beginPath(); ctx.ellipse(sx * 0.5, 30, 38, 26, 0, 0, Math.PI); ctx.fill();
  }
  // eyes
  const lid = o.lid ?? 0.3;
  for (const side of [-1, 1]) {
    const ex = side * 17 + sx, ey = -4;
    if (o.shades) {
      rr(ctx, ex - 15, ey - 9, 30, 18, 6); ctx.fillStyle = '#0d0a12'; ctx.fill();
      continue;
    }
    ellipse(ctx, ex, ey, 10 + (o.wide2 || 0) * 3, 8 + (o.wide2 || 0) * 5, 0, '#fffdf8');
    circle(ctx, ex + o.turn * 4, ey + 1, 4.2, '#120d16');
    ctx.fillStyle = skin; ctx.fillRect(ex - 12, ey - 14, 24, 6 + lid * 12 * (1 - (o.wide2 || 0)));
  }
  if (o.shades) { ctx.strokeStyle = '#0d0a12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3 + sx, -4); ctx.lineTo(3 + sx, -4); ctx.stroke(); }
  // mouth
  ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3;
  if ((o.mouth || 0) > 0.1) { ellipse(ctx, sx, 26, 9, 4 + o.mouth * 10, 0, '#3b0f22'); }
  else { ctx.beginPath(); ctx.moveTo(sx - 11, 26); ctx.quadraticCurveTo(sx, 26 + (o.smile || 0) * 6, sx + 11, 26); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}

// Two-bone IK in torso space (shoulders at (±50,-168)). bend = +1/-1 picks elbow side.
export function armIK(side, tx, ty, bend = 1) {
  const sx = side === 'L' ? -50 : 50, sy = -168;
  const dx = tx - sx, dy = ty - sy;
  const d = Math.min(UPPER + FORE - 1, Math.max(Math.abs(UPPER - FORE) + 1, Math.hypot(dx, dy)));
  const base = (Math.atan2(dx, dy) * 180) / Math.PI;
  const off = (Math.acos((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d)) * 180) / Math.PI;
  const a1 = base + bend * off;
  const ex = sx + Math.sin(deg(a1)) * UPPER, ey = sy + Math.cos(deg(a1)) * UPPER;
  const a2abs = (Math.atan2(tx - ex, ty - ey) * 180) / Math.PI;
  let a2 = a2abs - a1;
  while (a2 > 180) a2 -= 360;
  while (a2 < -180) a2 += 360;
  return [a1, a2];
}

// Applies singing mouth + blinking + subtle idle breathing.
export function liveFace(p, t, mouth, seed = 0) {
  p.face.mouth = mouth;
  p.face.blink = blink(t, seed);
  p.bob += Math.sin(t * 2.2) * 2;
  return p;
}
