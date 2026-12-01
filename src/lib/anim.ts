import {Easing, interpolate, spring} from 'remotion';
import {FPS} from './theme';
import wordsData from '../data/words.json';

export type Word = {w: string; s: number; e: number};
export const WORDS: Word[] = (wordsData as {words: Word[]}).words;

/** Start time (s) of the word starting with `text`, nearest to `near` seconds. Keeps cues locked to the real voiceover. */
export const cue = (text: string, near: number): number => {
  const t = text.toLowerCase();
  let best: Word | null = null;
  for (const w of WORDS) {
    if (!w.w.toLowerCase().startsWith(t)) continue;
    if (!best || Math.abs(w.s - near) < Math.abs(best.s - near)) best = w;
  }
  return best ? best.s : near;
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** eased 0..1 progress between two times (seconds) */
export const prog = (t: number, a: number, b: number, ease = Easing.inOut(Easing.cubic)) =>
  interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

export const lerp = (t: number, a: number, b: number, from: number, to: number, ease?: (n: number) => number) =>
  from + (to - from) * prog(t, a, b, ease);

/** springy 0..1 (overshoots) starting at time `at` */
export const pop = (t: number, at: number, damping = 11, stiffness = 170) =>
  t < at ? 0 : spring({frame: (t - at) * FPS, fps: FPS, config: {damping, stiffness, mass: 0.6}});

/** visible between a and b with fade in/out */
export const vis = (t: number, a: number, b: number, f = 0.25) =>
  clamp(Math.min((t - a) / f, (b - t) / f));

/** deterministic pseudo random */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const wobble = (t: number, speed = 1, amp = 1, seed = 0) =>
  Math.sin(t * speed * 2 * Math.PI + seed) * amp;
