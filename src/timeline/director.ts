// The director: for any clip time t, returns the complete description of the frame —
// which camera layers to render, their lens / world state, and the final grade.
// Pure function of time => any frame can be rendered independently and in parallel.
import * as THREE from 'three';
import { CUE, clamp, lerp, pulse, smooth, smoother } from './timeline';

export type V = [number, number, number];
export interface Key { t: number; pos: V; tgt: V; fov?: number; roll?: number }

export interface CamState { pos: THREE.Vector3; tgt: THREE.Vector3; fov: number; roll: number; up: THREE.Vector3 }

export interface WorldState {
  memory: number; partner: number; pose: number; dissolve: number; breath: number; stir: number;
  snow: number; snowGlow: number; lamp: number; moon: number; wind: number;
  show: { present: boolean; memory: boolean; partner: boolean; standing: boolean };
  standingB: number; // visibility of the other person in scene 2
  ghost: number; // chromatic doubling of the other person
}

export interface LayerState {
  cam: CamState; world: WorldState;
  lens: { focusPoint?: V; focusDist?: number; blur: number; maxCoc: number };
  fog: { density: number; moonBeam: number; lampBeam: number; color: [number, number, number] };
  handheld: number;
  id: string;
}

export interface FrameState {
  t: number; layers: LayerState[]; mix: number; mixMode: number; reflect: number;
  grade: { exposure: number; memory: number; bloom: number; halation: number; leak: number; leakPhase: number; ca: number; glitch: number; fade: number; vignette: number };
}

// ---------------------------------------------------------------- spline camera
const hermite = (keys: Key[], t: number, get: (k: Key) => number) => {
  if (t <= keys[0].t) return get(keys[0]);
  const n = keys.length;
  if (t >= keys[n - 1].t) return get(keys[n - 1]);
  let i = 0;
  while (i < n - 2 && t > keys[i + 1].t) i++;
  const k0 = keys[i], k1 = keys[i + 1];
  const dt = k1.t - k0.t;
  const tan = (j: number) => (j <= 0 || j >= n - 1 ? 0 : (get(keys[j + 1]) - get(keys[j - 1])) / (keys[j + 1].t - keys[j - 1].t));
  const u = (t - k0.t) / dt;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(k0) + (u3 - 2 * u2 + u) * dt * tan(i) + (-2 * u3 + 3 * u2) * get(k1) + (u3 - u2) * dt * tan(i + 1);
};

const rig = (keys: Key[], t: number, up = new THREE.Vector3(0, 1, 0)): CamState => ({
  pos: new THREE.Vector3(hermite(keys, t, k => k.pos[0]), hermite(keys, t, k => k.pos[1]), hermite(keys, t, k => k.pos[2])),
  tgt: new THREE.Vector3(hermite(keys, t, k => k.tgt[0]), hermite(keys, t, k => k.tgt[1]), hermite(keys, t, k => k.tgt[2])),
  fov: hermite(keys, t, k => k.fov ?? 44),
  roll: hermite(keys, t, k => k.roll ?? 0),
  up,
});

// ---------------------------------------------------------------- shots
// Scene 1: dolly along the empty half of the bed, then drift to the window.
const S1: Key[] = [
  // high, from the window side: the empty half in the foreground, the sleeper's back beyond
  { t: 0.0, pos: [-1.38, 1.78, 0.2], tgt: [-0.02, 0.64, -1.74], fov: 50 },
  { t: 5.5, pos: [-1.02, 1.46, -0.55], tgt: [-0.08, 0.66, -1.8], fov: 48 },
  { t: 8.3, pos: [-0.76, 1.13, -1.1], tgt: [-0.3, 0.7, -1.92], fov: 46 },
  { t: 9.35, pos: [-1.05, 1.25, -1.15], tgt: [-2.3, 1.45, -1.3], fov: 42 },
  { t: 10.6, pos: [-1.78, 1.42, -1.18], tgt: [-2.76, 1.5, -1.28], fov: 38 },
];

// Scene 2: two strangers standing in the same room, far apart.
// A stands deep in the room; B is a silhouette against the moonlit window.
export const STAND_A = new THREE.Vector3(1.3, 0, 2.15);
export const STAND_B = new THREE.Vector3(-1.92, 0, -1.22);
const ORBIT_KEYS = [
  { t: 10.1, a: -1.5 }, { t: 13.6, a: -0.95 }, { t: 17.35, a: 0.0 }, { t: 20.3, a: 0.55 }, { t: 23.0, a: 0.75 },
];
const orbitAngle = (t: number) => hermite(ORBIT_KEYS.map(k => ({ t: k.t, pos: [k.a, 0, 0], tgt: [0, 0, 0] })), t, k => k.pos[0]);
const s2Cam = (t: number): CamState => {
  const u = new THREE.Vector3().subVectors(STAND_A, STAND_B).setY(0).normalize();
  const a = orbitAngle(t);
  const R = lerp(1.55, 1.15, smoother(10.1, 17.35, t));
  const dir = u.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
  const pos = STAND_A.clone().addScaledVector(dir, R).setY(lerp(1.5, 1.58, smooth(10, 17, t)));
  const headB = STAND_B.clone().setY(1.45);
  const empty = new THREE.Vector3(-2.3, 1.55, -1.25); // the window where they stood
  const tgt = headB.clone().lerp(STAND_A.clone().setY(1.25), 0.1).lerp(empty, smoother(18.4, 21.5, t));
  return { pos, tgt, fov: lerp(40, 36, smooth(10, 17, t)), roll: 0, up: new THREE.Vector3(0, 1, 0) };
};

// Scene 3a: the warm bed from the protagonist's side, window & snow beyond.
// from the window side, over the partner's bare back; the lamp's glow beyond
const S3A: Key[] = [
  { t: 21.4, pos: [0.12, 1.62, 0.3], tgt: [-0.1, 0.8, -1.72], fov: 36 },
  { t: 25.6, pos: [0.06, 1.42, -0.32], tgt: [-0.05, 0.82, -1.7], fov: 34 },
];
// Scene 3b -> 4a: overhead over the two of them, gliding down to the hand (continuous).
const S3B: Key[] = [
  // overhead: the partner's hair spilling over the chest...
  { t: 25.0, pos: [0.24, 1.38, -1.5], tgt: [0.22, 0.84, -1.52], fov: 34, roll: 0 },
  // ...drifting across the cotton to their hand resting on the chest
  { t: 28.4, pos: [0.3, 1.3, -1.46], tgt: [0.3, 0.82, -1.47], fov: 33, roll: 0 },
  { t: 30.9, pos: [0.4, 1.24, -1.43], tgt: [0.39, 0.8, -1.44], fov: 31, roll: 0 },
  { t: 35.6, pos: [0.4, 1.17, -1.43], tgt: [0.39, 0.8, -1.44], fov: 30, roll: 0 },
];
// Scene 4b: the breath — low across the chest, the snowy window glowing beyond.
const S4B: Key[] = [
  { t: 35.0, pos: [1.02, 0.97, -1.2], tgt: [0.16, 0.86, -1.4], fov: 30 },
  { t: 38.2, pos: [0.88, 0.94, -1.25], tgt: [0.16, 0.86, -1.4], fov: 29 },
];
// Scene 4c: the slow pull-back — alone again.
const S4C: Key[] = [
  { t: 37.6, pos: [-1.0, 2.15, -0.45], tgt: [0.1, 0.78, -1.55], fov: 40 },
  { t: 41.0, pos: [-1.4, 2.55, 0.65], tgt: [0.08, 0.66, -1.5], fov: 44 },
];

// ---------------------------------------------------------------- world presets
const PRESENT_WORLD = (t: number): WorldState => ({
  memory: 0, partner: 0, pose: 0, dissolve: 0, breath: 0, stir: 0, snow: 0, snowGlow: 0, lamp: 0, moon: 1, wind: 0.3,
  show: { present: true, memory: false, partner: false, standing: false }, standingB: 0, ghost: 0,
  ...(t < 0 ? {} : {}),
});

const memoryWorld = (t: number): WorldState => {
  const dissolve = smooth(CUE.moveYourHead, CUE.moveYourHead + 1.75, t);
  const breath = Math.max(0, Math.sin(Math.PI * clamp((t - (CUE.scaredBreath + 0.1)) / 2.3))) // the held breath
    + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 4.2)) * (1 - smooth(CUE.scaredBreath - 0.4, CUE.scaredBreath, t)); // calm sleep breathing
  return {
    memory: 1, partner: 1, pose: 1, dissolve, breath, stir: 0,
    snow: 1, snowGlow: smoother(CUE.snowTurns, CUE.snowTurns + 2.6, t),
    lamp: 1 - 0.75 * smoother(CUE.moveYourHead + 0.4, CUE.alone + 0.6, t),
    moon: 0.55, wind: 0.15,
    show: { present: false, memory: true, partner: true, standing: false }, standingB: 0, ghost: 0,
  };
};

const COLD_FOG: [number, number, number] = [0.004, 0.006, 0.012];
const WARM_FOG: [number, number, number] = [0.01, 0.006, 0.003];

// ---------------------------------------------------------------- layers
function layerS1(t: number): LayerState {
  const w = PRESENT_WORLD(t);
  w.stir = Math.sin(Math.PI * smooth(CUE.blanketBreath - 0.25, CUE.blanketBreath + 1.9, t));
  w.moon = smoother(0.2, 3.0, t);
  const fp = (): V => {
    if (t < 5.4) return [0.28, 0.86, -1.62]; // the sleeper's back
    return [-0.4, 0.71, -1.97]; // the dent in the empty pillow
  };
  const rack = smoother(5.5, 6.7, t);
  const stirFocus = smooth(6.5, 7.1, t) * (1 - smooth(8.0, 8.7, t));
  const a = fp();
  const base: V = rack < 1 ? [lerp(0.28, -0.4, rack), lerp(0.86, 0.71, rack), lerp(-1.62, -1.97, rack)] : a;
  const stirP: V = [-0.42, 0.66, -1.18];
  const focus: V = [lerp(base[0], stirP[0], stirFocus), lerp(base[1], stirP[1], stirFocus), lerp(base[2], stirP[2], stirFocus)];
  const toWin = smooth(8.9, 10.0, t);
  return {
    id: 's1', cam: rig(S1, t), world: w,
    lens: toWin > 0 ? { focusDist: lerp(1.3, 1.02, toWin), focusPoint: toWin < 0.5 ? focus : undefined, blur: lerp(14, 10, toWin), maxCoc: 22 } : { focusPoint: focus, blur: 14, maxCoc: 22 },
    fog: { density: 0.15, moonBeam: 1.5 * w.moon, lampBeam: 0, color: COLD_FOG },
    handheld: 0.6,
  };
}

function layerS2(t: number): LayerState {
  const w = PRESENT_WORLD(t);
  w.show = { present: false, memory: false, partner: false, standing: true };
  // the other person: present, then glitching ("someone you've never met"), then gone.
  w.standingB = 1 - smooth(CUE.glitchPeak - 0.1, CUE.glitchPeak + 0.25, t);
  w.ghost = smooth(CUE.neverMet - 0.1, CUE.neverMet + 0.25, t) * (1 - smooth(CUE.glitchPeak, CUE.glitchPeak + 0.3, t));
  w.memory = smoother(CUE.lastDecember, CUE.memoryOpen + 0.4, t);
  w.snow = smooth(CUE.lastDecember - 0.2, CUE.lastDecember + 1.4, t);
  w.lamp = smoother(CUE.lastDecember + 0.4, CUE.memoryOpen, t);
  const cam = s2Cam(t);
  const ghostFocus = new THREE.Vector3(STAND_B.x, 1.4, STAND_B.z).distanceTo(cam.pos);
  return {
    id: 's2', cam, world: w,
    lens: { focusDist: lerp(ghostFocus, 2.2, smooth(18.4, 20.5, t)), blur: 18, maxCoc: 26 },
    fog: { density: lerp(0.18, 0.12, w.memory), moonBeam: 1.6 * (1 - 0.5 * w.memory), lampBeam: 0.5 * w.lamp, color: COLD_FOG },
    handheld: 0.45,
  };
}

function memoryLayer(id: string, keys: Key[], t: number, focus: V | (() => V), blur: number, maxCoc: number, up?: THREE.Vector3): LayerState {
  const w = memoryWorld(t);
  return {
    id, cam: rig(keys, t, up), world: w,
    lens: { focusPoint: typeof focus === 'function' ? focus() : focus, blur, maxCoc },
    fog: { density: 0.075, moonBeam: 0.45, lampBeam: 0.55 * w.lamp, color: WARM_FOG },
    handheld: 0.35,
  };
}

const PARTNER_HEAD: V = [0.17, 0.9, -1.5];
const HAND: V = [0.39, 0.805, -1.44];

// focus rests on the duvet folds in the foreground; the two of them are soft shapes beyond
function layerS3A(t: number) { return memoryLayer('s3a', S3A, t, [0.0, 0.9, -0.85], 30, 32); }
/** One continuous move: overhead on the hair -> down to chest height -> the hand -> the breath. */
function layerS3B(t: number) {
  const P = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // hair in focus; on "I still remember" the focus slides from the strands to the fingers
  const hair: V = [0.24, 0.86, -1.5];
  const f = P(hair, HAND, smoother(CUE.stillRemember + 0.4, CUE.stillRemember + 1.5, t));
  const l = memoryLayer('s3b', S3B, t, f, lerp(22, 30, smooth(27, 31, t)), 32);
  // overhead: headboard at the top of frame, then turn so the fingers point up the frame
  l.cam.up = new THREE.Vector3(-0.2, 0, -1).normalize().lerp(new THREE.Vector3(0.76, 0, -0.64), smoother(27.2, 31.0, t)).normalize();
  return l;
}
function layerS4B(t: number) { return memoryLayer('s4b', S4B, t, PARTNER_HEAD, 30, 34); }
function layerS4C(t: number, present: boolean): LayerState {
  if (!present) {
    const l = memoryLayer('s4c', S4C, t, [0.15, 0.8, -1.5], lerp(24, 8, smooth(37.8, 40.5, t)), 26);
    return l;
  }
  const w = PRESENT_WORLD(t);
  return {
    id: 's4c-present', cam: rig(S4C, t), world: w,
    lens: { focusPoint: [0.35, 0.8, -1.6], blur: lerp(24, 8, smooth(37.8, 40.5, t)), maxCoc: 26 },
    fog: { density: 0.15, moonBeam: 1.5, lampBeam: 0, color: COLD_FOG },
    handheld: 0.3,
  };
}

// ---------------------------------------------------------------- the edit
export function frameState(t: number): FrameState {
  let layers: LayerState[] = [];
  let mix = 0, mixMode = 0, reflect = 0;

  if (t < CUE.reflection) {
    layers = [layerS1(t)];
  } else if (t < 12.0) {
    // through the glass: the stranger appears as a reflection over the night outside
    layers = [layerS1(t), layerS2(t)];
    mixMode = 1;
    reflect = smooth(CUE.reflection, 11.0, t) * 0.75;
    mix = smoother(11.0, 12.0, t);
  } else if (t < 21.5) {
    layers = [layerS2(t)];
  } else if (t < 23.0) {
    layers = [layerS2(t), layerS3A(t)];
    mix = smoother(21.5, 22.95, t);
  } else if (t < 25.0) {
    layers = [layerS3A(t)];
  } else if (t < 25.7) {
    layers = [layerS3A(t), layerS3B(t)];
    mix = smoother(25.0, 25.7, t);
  } else if (t < 35.15) {
    layers = [layerS3B(t)];
  } else if (t < 35.75) {
    layers = [layerS3B(t), layerS4B(t)];
    mix = smoother(35.15, 35.75, t);
  } else if (t < 37.6) {
    layers = [layerS4B(t)];
  } else if (t < 38.2) {
    layers = [layerS4B(t), layerS4C(t, false)];
    mix = smoother(37.6, 38.2, t);
  } else if (t < 38.9) {
    layers = [layerS4C(t, false)];
  } else if (t < 39.8) {
    layers = [layerS4C(t, false), layerS4C(t, true)];
    mix = smoother(38.9, 39.8, t);
  } else {
    layers = [layerS4C(t, true)];
  }

  // ---------- grade ----------
  const memGrade = smoother(CUE.lastDecember, 23.0, t) * (1 - smoother(38.6, 39.8, t));
  const memExposure = 1 - 0.18 * memGrade;
  const exposure = smoother(0.1, 3.4, t) * 1.0 + 0.04 * pulse(t, 2.856, 0.1, 1.2);
  const leak =
    0.55 * smooth(21.0, 22.4, t) * (1 - smooth(22.6, 24.4, t)) +
    0.18 * pulse(t, 25.3, 0.3, 0.9) +
    0.12 * pulse(t, CUE.stillRemember, 0.4, 1.4) +
    0.35 * smooth(37.9, 38.6, t) * (1 - smooth(38.7, 39.7, t));
  const glitchEnv = smooth(CUE.neverMet - 0.05, CUE.neverMet + 0.2, t) * (1 - smooth(CUE.glitchPeak + 0.05, CUE.glitchPeak + 0.45, t));
  const flick = (0.55 + 0.45 * pulse(t, 16.27, 0.03, 0.25) + 0.6 * pulse(t, 16.53, 0.03, 0.25) + 0.9 * pulse(t, 17.33, 0.03, 0.35));
  const glitch = glitchEnv * Math.min(1.4, flick);
  const fade = 1 - smoother(39.75, 40.95, t);
  return {
    t, layers, mix, mixMode, reflect,
    grade: {
      exposure: exposure * memExposure, memory: memGrade,
      bloom: lerp(0.9, 1.7, memGrade) + 0.6 * smooth(37.9, 38.5, t) * (1 - smooth(38.6, 39.6, t)),
      halation: lerp(0.25, 1.1, memGrade),
      leak, leakPhase: t * 0.6,
      ca: 0.55 + 0.4 * memGrade,
      glitch, fade, vignette: lerp(0.62, 0.5, memGrade),
    },
  };
}
