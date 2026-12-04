// Club stage used by both choruses: 00:12.9–00:17.55 (small stage) and 00:23.85–00:29.95 (big show).
import { W, H, P, keys, tw, ease, clamp, inv, lerp, rr, circle, ellipse, glow, rng, kick, beatPulse, vgrad, noise1 } from '../engine.js';
import { drawHero, basePose, liveFace, armIK } from '../character.js';
import { drawBeam, drawStamp, drawSmoke, drawDust, vignette, sparkle, drawDocument } from '../world.js';
import { vocalMouth } from '../lyrics.js';

function curtains(ctx, t, red) {
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -200 : W + 200;
    const g = ctx.createLinearGradient(x0, 0, x0 - side * 380, 0);
    g.addColorStop(0, red ? '#3b0a18' : '#4a0f26');
    g.addColorStop(1, red ? '#7a1430' : '#7d1d45');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, -300);
    ctx.lineTo(x0 - side * 420, -300);
    ctx.quadraticCurveTo(x0 - side * (300 + Math.sin(t) * 12), 700, x0 - side * 330, 1700);
    ctx.lineTo(x0, 1700);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 8;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 - side * i * 65, -300);
      ctx.quadraticCurveTo(x0 - side * (i * 55 + Math.sin(t + i) * 8), 700, x0 - side * i * 56, 1700);
      ctx.stroke();
    }
  }
  // valance
  ctx.fillStyle = '#5e1730';
  ctx.fillRect(-300, -300, W + 600, 380);
  for (let x = -300; x < W + 300; x += 120) { ctx.beginPath(); ctx.arc(x + 60, 80, 60, 0, Math.PI); ctx.fill(); }
  ctx.fillStyle = '#ffcd3c';
  ctx.fillRect(-300, 70, W + 600, 8);
}

function neonSign(ctx, t, x, y, text, color, on, size = 120) {
  const fl = on * (hashFlick(t) ? 0.3 : 1);
  ctx.save();
  ctx.font = `900 ${size}px Rubik`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = fl > 0.5 ? color : 'rgba(120,60,100,0.6)';
  ctx.shadowColor = color; ctx.shadowBlur = 50 * fl;
  ctx.strokeText(text, x, y);
  ctx.shadowBlur = 20 * fl;
  ctx.lineWidth = 3;
  ctx.strokeStyle = fl > 0.5 ? '#fff' : 'rgba(150,90,120,0.6)';
  ctx.strokeText(text, x, y);
  ctx.restore();
}
const hashFlick = (t) => {
  const k = Math.floor(t * 14);
  return ((Math.sin(k * 91.7) * 43758.5) % 1 + 1) % 1 < 0.06;
};

function audience(ctx, t, y, n, gone, handsUp) {
  const r = rng(42);
  for (let i = 0; i < n; i++) {
    const x = -60 + (i / (n - 1)) * (W + 120) + (r() - 0.5) * 40;
    const s = 0.9 + r() * 0.35;
    const bob = Math.abs(Math.sin(t * Math.PI * 2 / 0.78 + r() * 0.6)) * 18 * kick(t + r() * 0.05);
    const yy = y + bob + gone * (300 + r() * 200) + r() * 40;
    ctx.fillStyle = '#0a060e';
    ellipse(ctx, x, yy - 120 * s, 56 * s, 64 * s, 0, null); ctx.fill();
    rr(ctx, x - 90 * s, yy - 70 * s, 180 * s, 260 * s, 80 * s); ctx.fill();
    if (handsUp > 0 && i % 2 === 0) {
      const wave = Math.sin(t * 6 + i) * 10;
      ctx.strokeStyle = '#0a060e'; ctx.lineWidth = 22 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 50 * s, yy - 50 * s); ctx.lineTo(x + 70 * s + wave, yy - 50 * s - 200 * s * handsUp); ctx.stroke();
      if (i % 4 === 0) {
        // phone light
        glow(ctx, x + 70 * s + wave, yy - 60 * s - 200 * s * handsUp, 50, 'rgba(255,240,255,0.8)', handsUp);
      }
    }
  }
}

// cfg: { start, end, big, gold:[times], grin:t, joke:t, blacklist:[times], censor:[t0,t1] }
export function makeStage(cfg) {
  return {
    start: cfg.start,
    end: cfg.end,
    punch: cfg.big ? 1.2 : 0.8,
    shake: cfg.blacklist.map((b) => [b, 34]),
    subY: () => 210,
    draw(ctx, t) {
      const lt = t - cfg.start;
      const bl = cfg.blacklist[0];
      const red = tw(t, bl, bl + 0.15);
      const gold = cfg.gold.reduce((g, w) => (t >= w ? Math.max(g, Math.exp(-(t - w) * 4.5)) : g), 0);
      const zoom = keys(t, cfg.cam || [[cfg.start, 1.0], [cfg.end, 1.1]]);
      const camY = keys(t, cfg.camY || [[cfg.start, 1060], [cfg.end, 1040]]);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -camY);

      // back wall
      ctx.fillStyle = vgrad(ctx, -300, 1600, [[0, red ? '#2a0610' : '#1b0d2b'], [1, red ? '#5a0f20' : '#3d1640']]);
      ctx.fillRect(-500, -500, W + 1000, 2600);
      // brick pattern
      ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 3;
      for (let y = 100; y < 1500; y += 60) {
        ctx.beginPath(); ctx.moveTo(-500, y); ctx.lineTo(W + 500, y); ctx.stroke();
        for (let x = -500 + ((y / 60) % 2) * 60; x < W + 500; x += 120) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 60); ctx.stroke(); }
      }
      if (cfg.big) {
        // LED screen
        rr(ctx, 140, 360, 800, 500, 20);
        ctx.fillStyle = '#0d0716'; ctx.fill();
        ctx.save(); rr(ctx, 150, 370, 780, 480, 14); ctx.clip();
        const scr = red > 0.5 ? '#3a0510' : '#25103d';
        ctx.fillStyle = scr; ctx.fillRect(150, 370, 780, 480);
        // scrolling equalizer bars on the screen
        for (let i = 0; i < 24; i++) {
          const hgt = 60 + Math.abs(noise1(t * 3 + i * 0.7)) * 300 * (0.4 + kick(t));
          ctx.fillStyle = red > 0.5 ? 'rgba(255,64,88,0.55)' : i % 2 ? 'rgba(255,111,192,0.5)' : 'rgba(255,205,60,0.45)';
          ctx.fillRect(160 + i * 32, 850 - hgt, 22, hgt);
        }
        ctx.restore();
        neonSign(ctx, t, 540, 560, red > 0.5 ? 'BLACKLIST' : 'ЮМОРИСТ', red > 0.5 ? '#ff2e4a' : '#ff6fc0', 1, red > 0.5 ? 120 : 132);
        // truss with lamps
        ctx.fillStyle = '#120a18';
        ctx.fillRect(-200, 120, W + 400, 26);
        for (let x = -160; x < W + 200; x += 60) { ctx.strokeStyle = '#120a18'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x + 30, 146); ctx.stroke(); }
      } else {
        neonSign(ctx, t, 540, 600, red > 0.5 ? 'BLACKLIST' : 'ЮМОРИСТ', red > 0.5 ? '#ff2e4a' : '#ff6fc0', tw(t, cfg.start + 0.1, cfg.start + 0.3), 118);
        // little "applause" bulb sign
        rr(ctx, 380, 730, 320, 70, 14); ctx.fillStyle = '#1a0f24'; ctx.fill();
        ctx.fillStyle = Math.floor(t * 4) % 2 ? '#ffcd3c' : '#6b5020';
        ctx.font = '900 38px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(red > 0.5 ? 'ТИШИНА' : 'АПЛОДИСМЕНТЫ', 540, 767);
      }
      curtains(ctx, t, red > 0.5);

      // stage floor
      ctx.fillStyle = '#2a1430';
      ctx.beginPath(); ctx.moveTo(-500, 1480); ctx.lineTo(W + 500, 1480); ctx.lineTo(W + 500, 2600); ctx.lineTo(-500, 2600); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 3;
      for (let i = -8; i < 16; i++) { ctx.beginPath(); ctx.moveTo(540 + i * 80, 1480); ctx.lineTo(540 + i * 200 - 420, 2200); ctx.stroke(); }
      ctx.fillStyle = '#ffcd3c'; ctx.fillRect(-500, 1478, W + 1000, 6);
      // floor spot
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ellipse(ctx, 540, 1560, 330, 60, 0, red > 0.5 ? 'rgba(255,40,70,0.22)' : 'rgba(255,200,240,0.2)');
      ctx.restore();

      // spotlights
      const n = cfg.big ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const sx = n === 2 ? (i ? W + 40 : -40) : -60 + i * 400;
        const base = n === 2 ? (i ? -0.55 : 0.55) : (i < 2 ? 0.35 : -0.35);
        const a = base + Math.sin(t * 1.3 + i * 1.7) * 0.25 + kick(t) * 0.05;
        const col = red > 0.5 ? '255,50,70' : gold > 0.05 ? '255,210,90' : i % 2 ? '255,130,210' : '200,170,255';
        drawBeam(ctx, sx, 100, a, 1700, 520, col, 0.2 + 0.25 * kick(t) + gold * 0.3);
        circle(ctx, sx, 100, 30, '#fff7e0');
      }
      // stage smoke
      drawSmoke(ctx, t, 120, 1560, 6, 11, '230,200,250', 1.6);
      drawSmoke(ctx, t, 960, 1560, 6, 12, '230,200,250', 1.6);

      // ---- hero performance ----
      const p = basePose();
      p.x = 540; p.y = 1560; p.s = cfg.big ? 1.42 : 1.36;
      const groove = Math.sin(((t - 11.44) / 0.78) * Math.PI * 2);
      p.bob = -Math.abs(groove) * 10 * (1 - red);
      p.lean = groove * 3;
      p.legL = [6 + groove * 4, -Math.max(0, groove) * 12];
      p.legR = [-6 + groove * 4, Math.max(0, -groove) * 12];
      p.head.nod = beatPulse(t) * 6;
      // mic in right hand close to the mouth
      p.props.mic = 1; p.props.micSide = 'R';
      p.armR = armIK('R', 78, -172, -1);
      p.headLast = false;
      p.armL = armIK('L', -80, -40, -1);
      // gold arm raise (left) on "Gold on my wrist"
      const g0 = cfg.gold[0];
      const goldUp = tw(t, g0 - 0.1, g0 + 0.2, ease.outBack) * (1 - tw(t, g0 + 1.2, g0 + 1.45));
      if (cfg.goldArm !== false) {
        const up = armIK('L', -150, -360, -1);
        p.armL = [lerp(p.armL[0], up[0], goldUp), lerp(p.armL[1], up[1], goldUp)];
        p.props.goldSide = 'L';
        p.props.gold = 1;
        p.props.glow = gold;
      }
      // "я юморист": grin + finger gun to camera
      const grin = tw(t, cfg.grin, cfg.grin + 0.15, ease.outBack) * (1 - tw(t, cfg.grin + 1.1, cfg.grin + 1.4));
      if (grin > 0) {
        const fg = armIK('L', -215, -235, 1);
        p.armL = [lerp(p.armL[0], fg[0], grin), lerp(p.armL[1], fg[1], grin)];
        p.face.grin = grin;
        p.face.browL = 0.8 * grin;
        p.face.browR = -0.2 * grin;
        p.head.tilt = -8 * grin;
      }
      // joke: leans to mic, hand explains
      const joke = tw(t, cfg.joke, cfg.joke + 0.2) * (1 - red);
      if (joke > 0) {
        const ex = armIK('L', -150 + Math.sin(t * 9) * 25, -150 + Math.cos(t * 7) * 20, 1);
        p.armL = [lerp(p.armL[0], ex[0], joke), lerp(p.armL[1], ex[1], joke)];
        p.handOpenL = joke;
        p.lean += joke * 4;
        p.face.browL = 0.6; p.face.smile = 0.5;
      }
      // blacklisted: shocked, mic hand drops
      if (red > 0) {
        p.face.wide = red;
        p.face.lid = 0.1;
        p.face.browL = p.face.browR = 0.9 * red;
        p.head.tilt = 0;
        const dn = armIK('R', 80, -30, 1);
        p.armR = [lerp(p.armR[0], dn[0], red), lerp(p.armR[1], dn[1], red)];
        p.armL = armIK('L', -80, -30, -1);
        p.handOpenL = 0;
      }
      p.face.look = [Math.sin(t * 0.8) * 0.4 * (1 - red), 0];
      if (cfg.censor) p.props.censor = tw(t, cfg.censor[0], cfg.censor[0] + 0.18, ease.outBack) * (1 - tw(t, cfg.censor[1], cfg.censor[1] + 0.2));
      liveFace(p, t, p.props.censor > 0.5 ? 0 : vocalMouth(t), 6);
      drawHero(ctx, p, t);
      // finger-gun "pew" sparkle
      if (grin > 0.3) {
        const k = inv(cfg.grin + 0.15, cfg.grin + 0.6, t);
        sparkle(ctx, 540 - 160 * p.s - 30, 1560 - (230 + 260) * p.s - 30, 40 * Math.sin(k * Math.PI), t * 4, '#fff3b0');
        if (k > 0 && k < 1) {
          ctx.save();
          ctx.globalAlpha = Math.sin(k * Math.PI);
          ctx.fillStyle = '#ffd34d'; ctx.font = '900 54px Rubik'; ctx.textAlign = 'center';
          ctx.fillText('ПИУ!', 200, 880 - k * 40);
          ctx.restore();
        }
      }
      // crickets when the joke doesn't land
      if (cfg.crickets && t > cfg.crickets && red < 0.5) {
        const k = inv(cfg.crickets, cfg.crickets + 0.25, t);
        ctx.save();
        ctx.globalAlpha = clamp(k);
        ctx.fillStyle = '#c8b9e0'; ctx.font = '900 40px Rubik'; ctx.textAlign = 'center';
        ctx.fillText('*сверчки*', 860, 1380 + Math.sin(t * 30) * 3);
        ctx.restore();
      }
      // documents falling on big blacklist
      if (cfg.big && red > 0) {
        const r = rng(4);
        for (let i = 0; i < 7; i++) {
          const x = r() * W, sp = 500 + r() * 400, dl = r() * 0.4;
          const y = -200 + (t - bl - dl) * sp;
          if (t > bl + dl) drawDocument(ctx, x, y, 200, 260, Math.sin(t * 2 + i) * 0.5, t, { seed: i + 3, lines: 6, censor: 1, title: 'ДЕЛО' });
        }
      }

      drawDust(ctx, t, 40, 21, red > 0.5 ? '255,120,140' : '255,210,250', [0, 0, W, 1500]);
      // audience (foreground parallax)
      audience(ctx, t, 1980, cfg.big ? 9 : 7, tw(t, bl + 0.05, bl + 0.6, ease.inCubic), cfg.big ? tw(t, cfg.grin, cfg.grin + 0.4) : 0);
      ctx.restore();

      // stamps (screen space)
      cfg.blacklist.forEach((b, i) => {
        const pos = [[540, 1260, -0.16, 1.1], [300, 760, 0.2, 0.75], [800, 1560, -0.3, 0.8], [760, 640, 0.12, 0.6]][i % 4];
        drawStamp(ctx, pos[0], pos[1], 'BLACKLIST', b, t, { rot: pos[2], s: pos[3] });
      });
      // gold flash
      if (gold > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25 * gold;
        ctx.fillStyle = '#ffb000';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      // red alarm pulse
      if (red > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = 0.35 * red * (0.6 + 0.4 * Math.sin(t * 12));
        ctx.fillStyle = '#ff0022';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      vignette(ctx, 0.6);
    },
  };
}

export const stage1 = makeStage({
  start: 12.9, end: 17.55,
  gold: [11.44], goldArm: false,
  grin: 13.22,
  joke: 14.55,
  crickets: 15.5,
  blacklist: [16.34],
  cam: [[12.9, 1.35], [13.3, 1.15], [16.2, 1.0], [16.4, 1.12], [17.55, 1.05]],
  camY: [[12.9, 980], [13.3, 1040], [17.55, 1080]],
});

export const stage2 = makeStage({
  start: 23.85, end: 29.95, big: true,
  gold: [23.92, 24.16, 24.48, 24.64],
  grin: 25.68,
  joke: 26.95,
  censor: [27.9, 29.6],
  blacklist: [28.8, 29.02, 29.22, 29.42],
  cam: [[23.85, 0.92], [25.5, 1.05], [25.7, 1.2], [26.9, 1.1], [27.9, 1.32], [28.8, 1.12], [29.95, 1.0]],
  camY: [[23.85, 1050], [27.9, 900], [28.8, 1040], [29.95, 1060]],
});
