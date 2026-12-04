// 00:03.3–00:11.4 — «это Тайная вечеря / гонки с мусорами / нож в печень / жизнь скоротечна».
// A kitchen "last supper" with the boys. A police car passes the window — every head turns,
// the beer hides under the table. A knife slams into the liver. The candle burns out in a second.
import { W, H, P, keys, tw, ease, clamp, inv, lerp, rr, circle, ellipse, glow, rng, noise1, vgrad, kick } from '../engine.js';
import { drawHero, basePose, liveFace, drawBuddy, armIK, blink } from '../character.js';
import { drawCity, drawSky, drawPoliceCar, drawSmoke, vignette, sparkle } from '../world.js';
import { vocalMouth } from '../lyrics.js';

const T0 = 3.3;
const COP_IN = 5.0, COP_OUT = 6.75;
const KNIFE = 8.62;
const CANDLE = 9.9;

function bottle(ctx, x, y, color, s = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  rr(ctx, -16, -70, 32, 70, 8); ctx.fillStyle = color; ctx.fill();
  rr(ctx, -6, -104, 12, 40, 4); ctx.fill();
  ctx.fillStyle = '#f1e3b5'; ctx.fillRect(-14, -50, 28, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-11, -66, 5, 56);
  ctx.fillStyle = '#d4a017'; ctx.fillRect(-7, -108, 14, 6);
  ctx.restore();
}

function fish(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = '#c9965a';
  ctx.beginPath(); ctx.ellipse(0, 0, 70, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(62, 0); ctx.lineTo(100, -22); ctx.lineTo(100, 22); ctx.closePath(); ctx.fill();
  circle(ctx, -48, -5, 5, '#2b1a12');
  ctx.strokeStyle = '#9b6c3a'; ctx.lineWidth = 3;
  for (let i = -2; i < 4; i++) { ctx.beginPath(); ctx.arc(i * 14, 0, 14, -0.9, 0.9); ctx.stroke(); }
  ctx.restore();
}

export const supper = {
  start: T0,
  end: 11.38,
  subY: () => 300,
  punch: 0.6,
  shake: [[KNIFE, 26], [COP_IN + 0.1, 10]],
  draw(ctx, t) {
    const lt = t - T0;
    const z = keys(t, [[T0, 1.3], [COP_IN, 1.2], [COP_IN + 0.25, 1.26], [KNIFE - 0.1, 1.22], [KNIFE + 0.1, 1.34], [11.4, 1.26]]);
    const cx = keys(t, [[T0, 540], [11.4, 540]]);
    const cy = keys(t, [[T0, 1180], [11.4, 1130]]);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);

    // ---- wall ----
    ctx.fillStyle = vgrad(ctx, 0, 1500, [[0, '#3b1835'], [1, '#5e1f43']]);
    ctx.fillRect(-300, -300, W + 600, 2400);
    // wallpaper diamonds
    ctx.fillStyle = 'rgba(255,150,210,0.07)';
    for (let y = 0; y < 1500; y += 90) for (let x = -100; x < W + 100; x += 90) {
      const ox = (y / 90) % 2 ? 45 : 0;
      ctx.beginPath(); ctx.moveTo(x + ox, y - 18); ctx.lineTo(x + ox + 14, y); ctx.lineTo(x + ox, y + 18); ctx.lineTo(x + ox - 14, y); ctx.fill();
    }
    // tiles band (kitchen)
    ctx.fillStyle = '#4a2a5a';
    ctx.fillRect(-300, 1100, W + 600, 400);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 3;
    for (let y = 1100; y < 1500; y += 60) { ctx.beginPath(); ctx.moveTo(-300, y); ctx.lineTo(W + 300, y); ctx.stroke(); }
    for (let x = -300; x < W + 300; x += 60) { ctx.beginPath(); ctx.moveTo(x, 1100); ctx.lineTo(x, 1500); ctx.stroke(); }

    // ---- window with the night street ----
    const wx = 230, wy = 430, ww = 620, wh = 560;
    ctx.save();
    rr(ctx, wx, wy, ww, wh, 10); ctx.clip();
    drawSky(ctx, t, { y0: wy, y1: wy + wh, moon: [wx + 470, wy + 120, 40], cloudY: wy + 120, clouds: true });
    drawCity(ctx, t, 'far', wy + wh - 90, 300 + lt * 8, 21, { flicker: false });
    ctx.fillStyle = '#251832'; ctx.fillRect(wx, wy + wh - 95, ww, 95);
    // police car crossing the window right -> left
    if (t > COP_IN - 0.2 && t < COP_OUT + 0.3) {
      const k = inv(COP_IN - 0.2, COP_OUT + 0.3, t);
      const carX = lerp(wx + ww + 300, wx - 300, ease.inOut(k));
      drawPoliceCar(ctx, carX, wy + wh - 6, 0.95, t, -1);
    }
    ctx.restore();
    // frame + cross bars
    ctx.strokeStyle = '#e8d9ef'; ctx.lineWidth = 18;
    rr(ctx, wx, wy, ww, wh, 10); ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh * 0.38); ctx.lineTo(wx + ww, wy + wh * 0.38); ctx.stroke();
    ctx.fillStyle = '#d9c7e3'; ctx.fillRect(wx - 30, wy + wh, ww + 60, 22);
    // curtains
    for (const side of [-1, 1]) {
      const sw = Math.sin(t * 1.3 + side) * 6;
      ctx.fillStyle = '#7a1d3c';
      ctx.beginPath();
      const x0 = side < 0 ? wx - 70 : wx + ww + 70;
      ctx.moveTo(x0, wy - 50);
      ctx.lineTo(x0 - side * 130, wy - 50);
      ctx.quadraticCurveTo(x0 - side * (90 + sw), wy + wh * 0.5, x0 - side * 150, wy + wh + 40);
      ctx.lineTo(x0, wy + wh + 40);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 5;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 - side * i * 30, wy - 40); ctx.lineTo(x0 - side * (i * 34 + 10), wy + wh + 30); ctx.stroke(); }
    }
    // wall clock spinning on "жизнь скоротечна"
    const spin = Math.max(0, t - CANDLE) * 40;
    ctx.save();
    ctx.translate(960, 330);
    circle(ctx, 0, 0, 62, '#f4e9f5');
    ctx.strokeStyle = '#2a1830'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.lineCap = 'round';
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(spin * 0.08 + 5.9) * 30, -Math.cos(spin * 0.08 + 5.9) * 30); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(spin + 6.1) * 46, -Math.cos(spin + 6.1) * 46); ctx.stroke();
    ctx.restore();

    // ---- hanging bulb = halo over the hero (last supper parody) ----
    const sway = Math.sin(t * 1.6) * 0.05;
    ctx.save();
    ctx.translate(540, -300); ctx.rotate(sway);
    ctx.strokeStyle = '#1a0f20'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 1010); ctx.stroke();
    const bx = 0, by = 1030;
    const fl = t > COP_IN && t < COP_OUT ? 0.6 : 1;
    ctx.restore();
    const bulbX = 540 + Math.sin(sway) * -1030, bulbY = -300 + Math.cos(sway) * 1030;
    glow(ctx, bulbX, bulbY + 40, 520, `rgba(255,214,140,${0.45 * fl})`);
    ctx.fillStyle = '#3a2440'; rr(ctx, bulbX - 18, bulbY - 22, 36, 30, 6); ctx.fill();
    circle(ctx, bulbX, bulbY + 26, 26, '#fff3c6');
    void bx; void by;

    // ---- characters ----
    const copLook = tw(t, COP_IN + 0.05, COP_IN + 0.2, ease.outBack) * (1 - tw(t, COP_OUT - 0.1, COP_OUT + 0.15));
    const follow = keys(t, [[COP_IN, 1], [COP_OUT, -1]]);
    const flinch = tw(t, KNIFE, KNIFE + 0.08) * (1 - tw(t, KNIFE + 0.7, KNIFE + 1.1));
    const buddies = [
      { x: 150, hat: 'cap', hatColor: '#2d3a6b', seed: 2 },
      { x: 322, hat: 'bald', beard: true, wide: 52, seed: 5 },
      { x: 758, hat: 'beanie', seed: 7, shades: true },
      { x: 930, hat: 'hood', seed: 9 },
    ];
    for (const b of buddies) {
      const bob = Math.sin(t * 8 + b.x) * 3 * kick(t);
      const turn = lerp(0, follow, copLook) + Math.sin(t * 0.9 + b.x) * 0.15 * (1 - copLook);
      const blinkAmt = blink(t, b.seed);
      drawBuddy(ctx, {
        x: b.x, y: 1235 + bob - flinch * 18, s: 1.25,
        hat: b.hat, hatColor: b.hatColor, beard: b.beard, wide: b.wide, shades: b.shades,
        turn, tilt: copLook * 6 * follow + flinch * (b.x < 540 ? -10 : 10),
        lid: clamp(0.35 + blinkAmt - copLook * 0.4 - flinch * 0.4),
        wide2: Math.max(copLook, flinch),
        mouth: Math.max(copLook * 0.6, flinch),
        smile: 0.4,
      }, t);
      // "!" above heads when the cops pass
      if (copLook > 0.3) {
        ctx.save();
        ctx.globalAlpha = clamp(copLook);
        ctx.fillStyle = '#ff4058';
        ctx.font = '900 64px Rubik';
        ctx.textAlign = 'center';
        ctx.fillText('!', b.x + turn * 10, 1235 - 1.25 * 170 - 10 - Math.sin(t * 20) * 4);
        ctx.restore();
      }
    }

    const p = basePose();
    p.x = 540; p.y = 1700; p.s = 1.28; p.shadow = 0;
    p.head.turn = lerp(Math.sin(t * 0.7) * 0.1, follow, copLook);
    p.head.tilt = copLook * 5 * follow + flinch * 6;
    p.face.look = [p.head.turn, copLook ? -0.2 : 0];
    p.face.wide = Math.max(copLook * 0.8, flinch);
    p.face.lid = 0.4 - copLook * 0.3 - flinch * 0.3;
    p.face.browL = 0.4 + copLook * 0.5; p.face.browR = 0.2 + copLook * 0.5;
    // arms on the table, raising a toast at the start
    const toast = tw(t, 3.4, 3.8, ease.outBack) * (1 - tw(t, 4.6, 4.95));
    const rest = armIK('R', 95, -40, -1), up = armIK('R', 120, -260, -1);
    p.armR = [lerp(rest[0], up[0], toast), lerp(rest[1], up[1], toast)];
    p.armL = armIK('L', -95, -40, 1);
    // "это всё не вечно" — palms up
    const palms = tw(t, 6.85, 7.15, ease.outBack) * (1 - tw(t, 7.9, 8.2));
    if (palms > 0) {
      const lp = armIK('L', -140, -150, 1), rp = armIK('R', 140, -150, -1);
      p.armL = [lerp(p.armL[0], lp[0], palms), lerp(p.armL[1], lp[1], palms)];
      p.armR = [lerp(p.armR[0], rp[0], palms), lerp(p.armR[1], rp[1], palms)];
      p.handOpenL = p.handOpenR = palms;
      p.face.smile = 0.5;
      p.face.browL = 0.9;
    }
    liveFace(p, t, vocalMouth(t), 3);
    drawHero(ctx, p, t);
    // beer in raised hand
    if (toast > 0.05) {
      const hx = 540 + 120 * 1.28, hy = 1700 + (-230 - 260) * 1.28;
      bottle(ctx, lerp(540 + 95 * 1.28, hx, toast) + 4, lerp(1700 - 270 * 1.28, hy, toast) + 34, '#2f7a3a', 1.1);
      if (toast > 0.9) { ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff6d8'; circle(ctx, hx + 4, hy - 46, 12 + Math.sin(t * 20) * 3, null); ctx.fill(); ctx.globalAlpha = 1; }
    }

    // ---- table ----
    const ty = 1345;
    // floor
    ctx.fillStyle = '#24112a';
    ctx.fillRect(-300, ty + 300, W + 600, 900);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 4;
    for (let i = -6; i < 14; i++) { ctx.beginPath(); ctx.moveTo(540 + i * 90, ty + 300); ctx.lineTo(540 + i * 200, ty + 1100); ctx.stroke(); }
    // long tablecloth with draped folds
    const drop = 400;
    ctx.fillStyle = '#e9dcef';
    ctx.fillRect(-300, ty, W + 600, drop);
    ctx.fillStyle = 'rgba(122,29,60,0.33)';
    for (let x = -300; x < W + 300; x += 60) ctx.fillRect(x, ty, 30, drop);
    ctx.fillStyle = 'rgba(60,20,50,0.18)';
    for (let x = -300; x < W + 300; x += 180) { ctx.beginPath(); ctx.moveTo(x, ty + 40); ctx.quadraticCurveTo(x + 90, ty + drop * 0.6, x + 40, ty + drop + 20); ctx.lineTo(x + 70, ty + drop + 20); ctx.quadraticCurveTo(x + 120, ty + drop * 0.6, x + 30, ty + 40); ctx.fill(); }
    ctx.fillStyle = '#e9dcef';
    for (let x = -300; x < W + 300; x += 60) { ctx.beginPath(); ctx.arc(x + 30, ty + drop, 30, 0, Math.PI); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-300, ty + drop + 30, W + 600, 30);
    // cat sleeping in front of the table; wakes up when the cops pass
    {
      const cx2 = 300, cy2 = ty + drop + 120;
      const awake = copLook;
      ctx.fillStyle = '#120a16';
      ellipse(ctx, cx2, cy2, 120, 48, 0, null); ctx.fill();
      ellipse(ctx, cx2 + 100, cy2 - 30 - awake * 30, 48, 42, 0, null); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx2 + 64, cy2 - 52 - awake * 30); ctx.lineTo(cx2 + 74, cy2 - 98 - awake * 30); ctx.lineTo(cx2 + 96, cy2 - 66 - awake * 30); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx2 + 108, cy2 - 66 - awake * 30); ctx.lineTo(cx2 + 132, cy2 - 98 - awake * 30); ctx.lineTo(cx2 + 140, cy2 - 50 - awake * 30); ctx.fill();
      ctx.strokeStyle = '#120a16'; ctx.lineWidth = 18; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx2 - 110, cy2); ctx.quadraticCurveTo(cx2 - 190, cy2 + 10 + Math.sin(t * 3) * 20, cx2 - 160, cy2 - 60); ctx.stroke();
      for (const ex of [86, 116]) {
        if (awake > 0.2) { ellipse(ctx, cx2 + ex, cy2 - 34 - awake * 30, 8, 10 * awake, 0, '#ffe066'); circle(ctx, cx2 + ex, cy2 - 34 - awake * 30, 3, '#120a16'); }
        else { ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx2 + ex, cy2 - 36, 7, 0.2, Math.PI - 0.2); ctx.stroke(); }
      }
      if (awake < 0.2) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '900 34px Rubik'; ctx.textAlign = 'left';
        const zz = (t * 0.8) % 1;
        ctx.globalAlpha = 1 - zz;
        ctx.fillText('z', cx2 + 150 + zz * 30, cy2 - 80 - zz * 60);
        ctx.globalAlpha = 1;
      }
    }
    // beer crate + stack of plates in the foreground
    ctx.fillStyle = '#7a2a1e'; rr(ctx, 680, ty + drop + 40, 260, 150, 10); ctx.fill();
    ctx.fillStyle = '#5a1c14'; for (let i = 0; i < 4; i++) ctx.fillRect(700 + i * 60, ty + drop + 60, 40, 110);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#2f7a3a' : '#7a4a1e'; rr(ctx, 706 + i * 60, ty + drop - 10, 28, 70, 8); ctx.fill(); }
    // newspaper + fish
    ctx.save(); ctx.translate(250, ty + 40); ctx.rotate(-0.08);
    ctx.fillStyle = '#d8d1c3'; ctx.fillRect(-120, -30, 240, 70);
    ctx.fillStyle = 'rgba(60,50,70,0.5)'; for (let i = 0; i < 5; i++) ctx.fillRect(-105, -20 + i * 12, 200 - (i % 2) * 60, 5);
    ctx.restore();
    fish(ctx, 250, ty + 30, 0.95, -0.1);
    // plate with liver + knife
    ellipse(ctx, 800, ty + 40, 120, 34, 0, '#f6f1fa');
    ellipse(ctx, 800, ty + 36, 90, 22, 0, '#e4dbe9');
    ctx.fillStyle = '#7a2235';
    ctx.beginPath(); ctx.ellipse(800, ty + 26, 58, 22, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ellipse(ctx, 785, ty + 18, 20, 6, 0.1, null); ctx.fill();
    // knife falls from above and sticks in
    if (t > KNIFE - 0.25) {
      const k = ease.inQuad(inv(KNIFE - 0.25, KNIFE, t));
      const wob = t > KNIFE ? Math.sin((t - KNIFE) * 50) * Math.exp(-(t - KNIFE) * 6) * 0.25 : 0;
      ctx.save();
      ctx.translate(805, lerp(ty - 900, ty + 20, k));
      ctx.rotate(0.12 + wob);
      ctx.fillStyle = '#d7dbe8';
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, -10); ctx.lineTo(14, -150); ctx.lineTo(-14, -150); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(4, -150, 6, 140);
      rr(ctx, -18, -250, 36, 104, 10); ctx.fillStyle = '#3a1d18'; ctx.fill();
      ctx.restore();
      if (t > KNIFE) {
        const bk = inv(KNIFE, KNIFE + 0.5, t);
        ctx.save();
        ctx.translate(890, ty - 150);
        ctx.rotate(-0.15);
        const s = ease.outBack(clamp(bk * 3)) * (1 - inv(0.75, 1, bk));
        ctx.scale(s, s);
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        for (let i = 0; i < 20; i++) { const r = i % 2 ? 60 : 110; ctx.lineTo(Math.cos(i * Math.PI / 10) * r, Math.sin(i * Math.PI / 10) * r * 0.8); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c8102e';
        ctx.font = '900 46px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ТЫЦ!', 0, 2);
        ctx.restore();
      }
    }
    // beer bottles: duck under the table while the cops pass
    const hide = tw(t, COP_IN + 0.1, COP_IN + 0.3, ease.inCubic) * (1 - tw(t, COP_OUT + 0.1, COP_OUT + 0.4, ease.outBack));
    const bottles = [[110, '#2f7a3a'], [400, '#7a4a1e'], [640, '#2f7a3a'], [700, '#7a4a1e'], [985, '#2f7a3a']];
    ctx.save();
    ctx.beginPath(); ctx.rect(-300, -300, W + 600, ty + 300 + 26); ctx.clip();
    bottles.forEach(([bx2, c], i) => {
      const yy = ty + 26 + hide * 200 + Math.sin(t * 6 + i) * 2 * (1 - hide);
      bottle(ctx, bx2, yy, c, 1, (i % 2 ? 0.05 : -0.04));
    });
    ctx.restore();
    // candle
    const burn = clamp((t - CANDLE) / 1.1);
    const ch = lerp(120, 8, ease.inQuad(burn));
    ctx.fillStyle = '#f7eedc'; ctx.fillRect(540 - 13, ty + 30 - ch, 26, ch);
    ellipse(ctx, 540, ty + 32, 40, 10, 0, '#c9b9cf');
    if (burn < 1) {
      const fy = ty + 30 - ch - 20;
      glow(ctx, 540, fy, 120 + burn * 60, 'rgba(255,180,80,0.8)');
      ctx.fillStyle = '#ffcf5a';
      ctx.beginPath(); ctx.ellipse(540 + noise1(t * 8) * 3, fy, 9 + burn * 6, 20 + burn * 10, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      drawSmoke(ctx, t, 540, ty + 20, 6, 3, '220,210,230', 0.6);
    }

    ctx.restore();

    // red / blue police wash over the whole room
    if (copLook > 0) {
      const ph = Math.floor(t * 8) % 2;
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.45 * copLook;
      ctx.fillStyle = ph ? '#ff1f3d' : '#1f6bff';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    vignette(ctx, 0.55);
  },
};
