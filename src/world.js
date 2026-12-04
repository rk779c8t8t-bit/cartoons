// Reusable scenery, props and effects.
import {
  W, H, P, TAU, rng, hash, noise1, clamp, lerp, inv, ease, rr, circle, ellipse, poly, line, glow, vgrad, cached, beatIndex,
} from './engine.js';

// ---------- sky ----------
export function drawSky(ctx, t, o = {}) {
  const top = o.top || P.skyTop, mid = o.mid || P.skyMid, low = o.low || P.skyLow;
  ctx.fillStyle = vgrad(ctx, o.y0 ?? 0, o.y1 ?? H * 0.62, [[0, top], [0.55, mid], [1, low]]);
  ctx.fillRect(-400, -400, W + 800, H + 800);
  if (o.stars !== false) drawStars(ctx, t, o.starsY ?? H * 0.45, o.seed || 3);
  if (o.sun) {
    const [sx, sy, sr] = o.sun;
    glow(ctx, sx, sy, sr * 3.2, 'rgba(255,170,150,0.55)');
    circle(ctx, sx, sy, sr, o.sunColor || P.sun);
  }
  if (o.moon) {
    const [mx, my, mr] = o.moon;
    glow(ctx, mx, my, mr * 3.5, 'rgba(255,220,240,0.35)');
    circle(ctx, mx, my, mr, '#fbe7f1');
    circle(ctx, mx - mr * 0.3, my - mr * 0.2, mr * 0.16, 'rgba(200,170,200,0.5)');
    circle(ctx, mx + mr * 0.25, my + mr * 0.3, mr * 0.11, 'rgba(200,170,200,0.5)');
  }
  if (o.clouds !== false) drawCloudStripes(ctx, t, o.cloudY ?? 260, o.cloudColor || 'rgba(230,160,210,0.32)', o.cloudSpeed ?? 14);
}

export function drawStars(ctx, t, maxY, seed = 3) {
  const r = rng(seed);
  for (let i = 0; i < 70; i++) {
    const x = r() * (W + 200) - 100, y = r() * maxY, s = 1 + r() * 2.4, ph = r() * TAU;
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.5 + r() * 3) + ph));
    ctx.globalAlpha = a;
    circle(ctx, x, y, s, '#fff2fb');
  }
  ctx.globalAlpha = 1;
}

export function drawCloudStripes(ctx, t, y, color, speed = 14) {
  const r = rng(77);
  ctx.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    const w = 220 + r() * 380, h = 16 + r() * 22;
    const yy = y + (r() - 0.5) * 360;
    let x = ((r() * (W + 800) + t * speed * (0.6 + r())) % (W + 800)) - 400;
    rr(ctx, x, yy, w, h, h / 2);
    ctx.fill();
  }
}

// ---------- city skyline ----------
// returns cached canvas of a strip of buildings (width w, height h, ground at bottom)
function cityStrip(seed, w, h, o) {
  return cached(`city-${seed}-${w}-${h}-${o.color}-${o.win}`, w, h, (c) => {
    const r = rng(seed);
    let x = -20;
    while (x < w) {
      const bw = o.minW + r() * (o.maxW - o.minW);
      const bh = o.minH + r() * (o.maxH - o.minH);
      const y = h - bh;
      c.fillStyle = o.color;
      c.fillRect(x, y, bw, bh);
      // roof details
      if (r() < 0.35) { c.fillRect(x + bw * 0.2, y - 18, bw * 0.25, 18); }
      if (r() < 0.25) { c.fillRect(x + bw * 0.6, y - 46, 4, 46); circle(c, x + bw * 0.6 + 2, y - 48, 4, '#ff5a7a'); }
      if (r() < 0.2) { c.fillStyle = o.color; c.beginPath(); c.moveTo(x, y); c.lineTo(x + bw / 2, y - 40); c.lineTo(x + bw, y); c.fill(); }
      // edge highlight
      c.fillStyle = 'rgba(255,255,255,0.05)';
      c.fillRect(x + bw - 6, y, 6, bh);
      // windows
      const cols = Math.max(2, Math.floor(bw / o.winStep));
      const rows = Math.floor((bh - 30) / o.winStepY);
      const pad = (bw - cols * o.winStep) / 2 + o.winStep * 0.25;
      for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < rows; ry++) {
        const on = r();
        c.fillStyle = on < o.lit ? (r() < 0.25 ? P.windowPink : o.win) : o.winOff;
        c.fillRect(x + pad + cx * o.winStep, y + 22 + ry * o.winStepY, o.winStep * 0.5, o.winStepY * 0.5);
      }
      x += bw + (r() < 0.3 ? 6 + r() * 20 : 0);
    }
  });
}

export const CITY = {
  far: { minW: 70, maxW: 140, minH: 260, maxH: 620, color: '#3d2860', win: '#e9a7d0', winOff: '#4a3373', winStep: 22, winStepY: 30, lit: 0.25 },
  mid: { minW: 110, maxW: 210, minH: 380, maxH: 900, color: '#2c1b47', win: P.window, winOff: '#3b2a5c', winStep: 30, winStepY: 42, lit: 0.42 },
  near: { minW: 160, maxW: 280, minH: 520, maxH: 1100, color: '#1f1433', win: P.window, winOff: '#2c1f45', winStep: 40, winStepY: 56, lit: 0.38 },
};

// draw skyline layer; groundY = screen y of building bases; px = parallax scroll in px
export function drawCity(ctx, t, layer, groundY, px = 0, seed = 1, o = {}) {
  const cfg = { ...CITY[layer], ...o };
  const sw = W * 2, sh = cfg.maxH + 80;
  const strip = cityStrip(seed, sw, sh, cfg);
  let x = -(((px % sw) + sw) % sw);
  ctx.drawImage(strip, x, groundY - sh);
  ctx.drawImage(strip, x + sw, groundY - sh);
  // beat flicker: a few windows blink in sync
  if (o.flicker !== false) {
    const b = beatIndex(t);
    for (let i = 0; i < 6; i++) {
      const hx = hash(seed * 31 + i * 7 + b * 13), hy = hash(seed * 17 + i * 11 + b * 5);
      const wx = hx * W, wy = groundY - 80 - hy * (cfg.maxH * 0.7);
      ctx.fillStyle = i % 2 ? P.windowPink : '#fff1b0';
      ctx.globalAlpha = 0.7;
      ctx.fillRect(Math.round(wx / cfg.winStep) * cfg.winStep, Math.round(wy / cfg.winStepY) * cfg.winStepY, cfg.winStep * 0.5, cfg.winStepY * 0.5);
      ctx.globalAlpha = 1;
    }
  }
}

// ---------- street props ----------
export function drawLamp(ctx, x, groundY, t, seed = 0, h = 560) {
  const flick = hash(Math.floor(t * 12) + seed * 100) < 0.12 && Math.sin(t * 0.7 + seed) > 0.2 ? 0.25 : 1;
  ctx.fillStyle = '#1a1124';
  ctx.fillRect(x - 7, groundY - h, 14, h);
  ctx.fillRect(x - 7, groundY - h, 70, 10);
  rr(ctx, x + 40, groundY - h - 4, 50, 22, 8); ctx.fill();
  // light cone
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, groundY - h, 0, groundY);
  g.addColorStop(0, `rgba(255,214,150,${0.32 * flick})`);
  g.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + 50, groundY - h + 16); ctx.lineTo(x + 80, groundY - h + 16);
  ctx.lineTo(x + 230, groundY); ctx.lineTo(x - 100, groundY); ctx.closePath(); ctx.fill();
  ctx.restore();
  glow(ctx, x + 65, groundY - h + 14, 90, `rgba(255,220,160,${0.9 * flick})`);
  ellipse(ctx, x + 65, groundY - h + 18, 22, 6, 0, flick > 0.5 ? '#fff4d0' : '#7a6a5a');
}

export function drawRailing(ctx, y, t, px = 0, color = '#120b1a') {
  ctx.fillStyle = color;
  ctx.fillRect(-50, y - 70, W + 100, 9);
  ctx.fillRect(-50, y - 20, W + 100, 6);
  const step = 46;
  const off = ((px % step) + step) % step;
  for (let x = -step - off; x < W + step; x += step) ctx.fillRect(x, y - 70, 6, 70);
}

// ---------- flying things ----------
export function drawBill(ctx, x, y, rot, flip, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s * flip);
  rr(ctx, -42, -20, 84, 40, 5);
  ctx.fillStyle = '#7fd36f'; ctx.fill();
  ctx.strokeStyle = '#3d8a3a'; ctx.lineWidth = 3; ctx.stroke();
  circle(ctx, 0, 0, 11, '#4fa24a');
  ctx.fillStyle = '#4fa24a'; ctx.fillRect(-34, -12, 10, 24); ctx.fillRect(24, -12, 10, 24);
  ctx.restore();
}

export function drawFlyingBills(ctx, t, n, seed, area = [0, 0, W, H], speed = 1, s = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x0 = area[0] + r() * area[2], ph = r(), sp = (0.5 + r()) * speed;
    const life = ((t * 0.18 * sp + ph) % 1);
    const y = area[1] - 80 + life * (area[3] + 160);
    const x = x0 + Math.sin(t * 2 * sp + ph * 9) * 60 + t * 30 * sp;
    const xx = ((x % (area[2] + 200)) + area[2] + 200) % (area[2] + 200) + area[0] - 100;
    drawBill(ctx, xx, y, Math.sin(t * 3 * sp + i) * 0.9, Math.cos(t * 5 * sp + i), s * (0.7 + r() * 0.5));
  }
}

export function drawPlane(ctx, x, y, s, t, dir = 1, trail = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  if (trail) {
    const g = ctx.createLinearGradient(-900, 0, -40, 0);
    g.addColorStop(0, 'rgba(255,230,245,0)');
    g.addColorStop(1, 'rgba(255,230,245,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(-900, -4, 860, 8);
  }
  ctx.fillStyle = '#1e1430';
  rr(ctx, -70, -12, 150, 24, 12); ctx.fill();
  poly(ctx, [-10, 0, 30, 0, -20, 62, -42, 62], '#1e1430');
  poly(ctx, [-10, 0, 30, 0, -20, -56, -40, -56], '#2a1d40');
  poly(ctx, [-70, -8, -52, -8, -76, -44, -88, -44], '#1e1430');
  const on = Math.sin(t * 9) > 0.4;
  if (on) { glow(ctx, -20, 60, 30, 'rgba(255,80,90,1)'); circle(ctx, -20, 60, 5, '#ff5060'); }
  if (!on) { glow(ctx, 78, 0, 22, 'rgba(255,255,255,1)'); }
  for (let i = 0; i < 6; i++) circle(ctx, -40 + i * 16, -2, 3, '#ffd88a');
  ctx.restore();
}

export function drawPaperPlane(ctx, x, y, s, rot, color = '#f3ecf6') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  poly(ctx, [60, 0, -40, -30, -20, 0], color);
  poly(ctx, [60, 0, -20, 0, -40, 26], '#d9cfe0');
  poly(ctx, [60, 0, -20, 0, -28, 12], '#bfb2c8');
  // printed lines on wing
  ctx.fillStyle = 'rgba(40,30,60,0.35)';
  ctx.fillRect(-16, -16, 36, 3);
  ctx.fillStyle = '#111';
  ctx.fillRect(-10, -10, 26, 5);
  ctx.restore();
}

// smoke puffs rising from (x,y)
export function drawSmoke(ctx, t, x, y, n = 8, seed = 1, color = '200,180,220', spread = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const ph = r(), sp = 0.4 + r() * 0.4;
    const life = (t * sp + ph) % 1;
    const px = x + Math.sin(life * 5 + i) * 30 * spread + life * 40 * spread * (r() - 0.3);
    const py = y - life * 260 * spread;
    const rad = (14 + life * 60) * spread;
    ctx.fillStyle = `rgba(${color},${0.18 * (1 - life) * Math.min(1, life * 5)})`;
    circle(ctx, px, py, rad, null); ctx.fill();
  }
}

export function sparkle(ctx, x, y, r, rot, color = '#fffbe0', alpha = 1) {
  if (r <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr2 = i % 2 ? r * 0.2 : r;
    ctx.lineTo(Math.cos((i * Math.PI) / 4) * rr2, Math.sin((i * Math.PI) / 4) * rr2);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// floating dust / bokeh particles
export function drawDust(ctx, t, n, seed, color = '255,200,240', area = [0, 0, W, H]) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = area[0] + ((r() * area[2] + t * (8 + r() * 20)) % area[2]);
    const y = area[1] + ((r() * area[3] - t * (10 + r() * 30)) % area[3] + area[3]) % area[3];
    const s = 2 + r() * 5;
    ctx.fillStyle = `rgba(${color},${0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + i))})`;
    circle(ctx, x, y, s, null); ctx.fill();
  }
}

// ---------- censorship graphics ----------
export function drawStamp(ctx, x, y, text, t0, t, o = {}) {
  if (t < t0) return;
  const k = inv(t0, t0 + 0.18, t);
  const sc = lerp(o.from ?? 2.6, 1, ease.outCubic(k)) * (o.s || 1);
  const a = clamp(k * 3) * (o.alpha ?? 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot ?? -0.18);
  ctx.scale(sc, sc);
  ctx.globalAlpha = a;
  ctx.font = `900 ${o.size || 92}px Rubik`;
  const tw2 = ctx.measureText(text).width;
  const pw = tw2 + 70, ph = (o.size || 92) * 1.35;
  const col = o.color || P.red;
  rr(ctx, -pw / 2, -ph / 2, pw, ph, 18);
  ctx.lineWidth = 12; ctx.strokeStyle = col; ctx.stroke();
  rr(ctx, -pw / 2 + 14, -ph / 2 + 14, pw - 28, ph - 28, 10);
  ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = col;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 4);
  // worn ink: knock out little specks
  ctx.globalCompositeOperation = 'destination-out';
  const r = rng(text.length * 13 + Math.floor(x));
  for (let i = 0; i < 40; i++) { circle(ctx, (r() - 0.5) * pw, (r() - 0.5) * ph, 1 + r() * 4, '#000'); }
  ctx.restore();
}

export function drawCensorBar(ctx, x, y, w, h, k, label = '', rot = 0) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const ww = w * ease.outCubic(clamp(k));
  ctx.fillStyle = '#07040a';
  ctx.fillRect(-w / 2, -h / 2, ww, h);
  if (label && k > 0.6) {
    ctx.globalAlpha = clamp((k - 0.6) * 3);
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.floor(h * 0.55)}px Rubik`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 2);
  }
  ctx.restore();
}

// forbidden sign: red circle with slash, optional icon text
export function drawNoSign(ctx, x, y, r, icon, k = 1, rot = 0) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(ease.outBack(clamp(k)), ease.outBack(clamp(k)));
  circle(ctx, 0, 0, r, '#fff3f6');
  ctx.fillStyle = '#2a1830';
  ctx.font = `900 ${r * 0.8}px Rubik`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(icon, 0, 4);
  ctx.strokeStyle = P.red; ctx.lineWidth = r * 0.18;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.64, -r * 0.64); ctx.lineTo(r * 0.64, r * 0.64); ctx.stroke();
  ctx.restore();
}

// sign plate with text (ЗАПРЕЩЕНО etc.)
export function drawSign(ctx, x, y, text, k = 1, rot = 0, o = {}) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = ease.outBack(clamp(k));
  ctx.scale(s, s);
  ctx.font = `900 ${o.size || 54}px Rubik`;
  const w = ctx.measureText(text).width + 56, h = (o.size || 54) * 1.6;
  rr(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fillStyle = o.bg || P.red; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = o.fg || '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 3);
  ctx.restore();
}

// dossier paper
export function drawDocument(ctx, x, y, w, h, rot, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-w / 2 + 10, -h / 2 + 12, w, h);
  ctx.fillStyle = '#f4ecdf';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#e4d8c6';
  ctx.fillRect(-w / 2, -h / 2, w, 8);
  ctx.fillStyle = '#3a2f3f';
  ctx.font = `900 ${Math.floor(w * 0.075)}px Rubik`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(o.title || 'ДЕЛО №', -w / 2 + w * 0.08, -h / 2 + h * 0.06);
  const r = rng(o.seed || 5);
  const lines = o.lines || 9;
  const top = -h / 2 + h * 0.2;
  for (let i = 0; i < lines; i++) {
    const ly = top + i * (h * 0.72 / lines);
    const lw = w * (0.55 + r() * 0.3);
    ctx.fillStyle = 'rgba(70,60,80,0.45)';
    ctx.fillRect(-w / 2 + w * 0.08, ly, lw, h * 0.018);
    const kk = o.censor ? clamp((o.censor - i * 0.08) * 2) : 0;
    if (kk > 0 && r() < 0.65) {
      ctx.fillStyle = '#0b0710';
      ctx.fillRect(-w / 2 + w * 0.08 - 4, ly - h * 0.012, lw * kk + 8, h * 0.042);
    }
  }
  ctx.restore();
}

// ---------- police car ----------
export function drawPoliceCar(ctx, x, y, s, t, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  // body
  rr(ctx, -260, -110, 520, 90, 30);
  ctx.fillStyle = '#eef0f8'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-150, -110); ctx.lineTo(-100, -190); ctx.lineTo(110, -190); ctx.lineTo(170, -110); ctx.closePath();
  ctx.fillStyle = '#e2e5f0'; ctx.fill();
  // windows
  poly(ctx, [-130, -116, -92, -178, -10, -178, -10, -116], '#2b2f52');
  poly(ctx, [5, -116, 5, -178, 100, -178, 150, -116], '#2b2f52');
  // stripe
  ctx.fillStyle = '#2c5bd8';
  ctx.fillRect(-258, -80, 516, 24);
  ctx.fillStyle = '#fff';
  ctx.font = '900 22px Rubik';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.scale(dir, 1); ctx.fillText('ПОЛИЦИЯ', -10 * dir, -68); ctx.restore();
  // wheels
  for (const wx of [-160, 170]) {
    circle(ctx, wx, -20, 46, '#141019');
    circle(ctx, wx, -20, 20, '#9b98ad');
    ctx.save(); ctx.translate(wx, -20); ctx.rotate(t * 14);
    ctx.fillStyle = '#5a5770'; ctx.fillRect(-3, -18, 6, 36); ctx.restore();
  }
  // lights
  const ph = Math.floor(t * 8) % 2;
  rr(ctx, -40, -214, 90, 24, 8); ctx.fillStyle = '#333'; ctx.fill();
  ctx.fillStyle = ph ? '#ff2840' : '#5a1420'; ctx.fillRect(-36, -210, 40, 16);
  ctx.fillStyle = ph ? '#1c2a6a' : '#3aa0ff'; ctx.fillRect(6, -210, 40, 16);
  ctx.restore();
  // glows in world space
  const ph2 = Math.floor(t * 8) % 2;
  glow(ctx, x + (-16) * s * dir, y - 202 * s, 220 * s, ph2 ? 'rgba(255,40,64,0.9)' : 'rgba(40,140,255,0.9)');
}

// spotlight beam from (x,y) at angle a (0 = down)
export function drawBeam(ctx, x, y, a, len, width, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-a);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, 0, 0, len);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(width / 2, len); ctx.lineTo(-width / 2, len); ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function vignette(ctx, strength = 0.55) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, 'rgba(10,4,20,0)');
  g.addColorStop(1, `rgba(10,4,20,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// light film grain (deterministic per frame)
export function grain(ctx, t, amt = 0.05) {
  const r = rng(Math.floor(t * 30) + 1);
  ctx.fillStyle = `rgba(255,255,255,${amt})`;
  for (let i = 0; i < 160; i++) ctx.fillRect(r() * W, r() * H, 2, 2);
  ctx.fillStyle = `rgba(0,0,0,${amt * 1.5})`;
  for (let i = 0; i < 160; i++) ctx.fillRect(r() * W, r() * H, 2, 2);
}

export { noise1, line };
