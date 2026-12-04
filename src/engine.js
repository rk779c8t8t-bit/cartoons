// Core helpers: math, easing, deterministic randomness, music grid, drawing primitives.
import { AUDIO } from './audioData.js';

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DURATION = 60;

// ---------- math ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => clamp((v - a) / (b - a));
export const mix = (a, b, t) => a + (b - a) * clamp(t);
export const TAU = Math.PI * 2;
export const deg = (d) => (d * Math.PI) / 180;

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outElastic: (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  },
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
};

// progress of t inside [a,b] with easing
export const tw = (t, a, b, e = ease.inOut) => e(inv(a, b, t));

// keyframe interpolation: keys = [[time, value], ...]; value may be number or array
export function keys(t, ks, e = ease.inOut) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) {
    const [t0, v0] = ks[i], [t1, v1] = ks[i + 1];
    if (t <= t1) {
      const p = e(inv(t0, t1, t));
      if (Array.isArray(v0)) return v0.map((v, j) => lerp(v, v1[j], p));
      return lerp(v0, v1, p);
    }
  }
  return ks[ks.length - 1][1];
}

// seeded random
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return (s >>> 0) / 4294967296;
  };
}
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const noise1 = (x) => {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
};

// ---------- music grid (fragment time, 0 = 02:05 of the track) ----------
export const BEAT = 0.78; // ~77 BPM (half-time trap feel, hi-hats at 154)
export const BEAT0 = 11.44; // first downbeat of the chorus "Gold on my wrist"
export const beatPhase = (t) => {
  const b = (t - BEAT0) / BEAT;
  return b - Math.floor(b);
};
export const beatIndex = (t) => Math.floor((t - BEAT0) / BEAT);
// sharp pulse right after each beat (1 -> 0)
export const beatPulse = (t, sharp = 6) => Math.exp(-beatPhase(t) * sharp);

const sample = (arr, t) => {
  const f = clamp(t * AUDIO.fps, 0, arr.length - 1);
  const i = Math.floor(f), p = f - i;
  return lerp(arr[i], arr[Math.min(arr.length - 1, i + 1)], p);
};
export const bass = (t) => sample(AUDIO.low, t);
export const energy = (t) => sample(AUDIO.rms, t);
// smoothed kick envelope: max of recent kick onsets with decay
export function kick(t, decay = 7) {
  let v = 0;
  for (let k = 0; k < 10; k++) {
    const tt = t - k / AUDIO.fps;
    if (tt < 0) break;
    v = Math.max(v, sample(AUDIO.kick, tt) * Math.exp(-decay * (k / AUDIO.fps)));
  }
  return v;
}

// ---------- drawing helpers ----------
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

export function ellipse(ctx, x, y, rx, ry, rot = 0, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

export function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

export function line(ctx, x1, y1, x2, y2, color, width, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.stroke();
}

export function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

// offscreen canvas cache for static layers
const cache = new Map();
export function cached(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  cache.set(key, c);
  return c;
}

// palette
export const P = {
  skyTop: '#2a1747',
  skyMid: '#6b3a86',
  skyLow: '#d7739b',
  sun: '#ffb38a',
  bldDark: '#2b1b42',
  bld: '#3a2558',
  bldLight: '#4c3170',
  window: '#ffcf7a',
  windowPink: '#ff8fc4',
  windowOff: '#5a3f7c',
  ground: '#24162f',
  street: '#33213f',
  black: '#0f0b14',
  ink: '#16101d',
  rim: '#4a3466',
  skin: '#ecd3c3',
  skinShade: '#d2b0a2',
  hair: '#2b2230',
  gold: '#ffcd3c',
  goldDark: '#c8901a',
  red: '#ff3b4e',
  pink: '#ff6fc0',
  white: '#fff7fb',
  burgundy: '#5e1730',
  navy: '#151a3a',
};
