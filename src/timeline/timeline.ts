// THE LAST DECEMBER — master timeline.
// All times are seconds relative to the start of the clip (song 00:44.000).
// Sync points were taken from tools/analyze_audio.py (beat grid @ ~92.3 BPM,
// vocal-band energy envelope) — see docs/TIMELINE.md for the full cue sheet.

export const FPS = 30;
export const DURATION = 41;
export const TOTAL_FRAMES = FPS * DURATION; // 1230
export const SONG_OFFSET = 44; // seconds into the original track

export const BPM = 92.29;
export const BEAT = 60 / BPM; // 0.650 s
export const BEAT0 = 0.256; // phase of the beat grid (first detected beat 2.856 = BEAT0 + 4 beats)
export const beatAt = (n: number) => BEAT0 + n * BEAT;

/** Lyric / musical cue sheet (clip time, seconds). */
export const CUE = {
  // SCENE 1 — THE EMPTY BED
  revealStart: 0.0,
  howCanWe: 0.27, // "How can we go back to being friends"
  sharedBed: 5.5, // "When we just shared a bed?"
  blanketBreath: 6.93, // vocal peak on "shared a bed" -> empty duvet stirs
  toWindow: 8.75, // phrase tail, camera drifts to the window
  // SCENE 2 — STRANGERS
  reflection: 10.1, // "How can you look at me and pretend" (vocal re-entry 10.6)
  orbitStart: 11.7,
  neverMet: 16.0, // "I'm someone you've never met?"
  glitchPeak: 17.33,
  emptyRoom: 18.7,
  // SCENE 3 — LAST DECEMBER
  lastDecember: 20.3, // "It was last December" (vocal pulses 20.8 / 21.6 / 22.7)
  memoryOpen: 22.65,
  onMyChest: 25.3, // "You were layin' on my chest"
  // SCENE 4 — THE MEMORY FADES
  stillRemember: 30.9, // "I still remember"
  snowTurns: 33.1,
  scaredBreath: 35.45, // "I was scared to take a breath"
  moveYourHead: 37.85, // "Didn't want you to move your head"
  alone: 39.2,
  fadeStart: 39.4,
  end: 41.0,
} as const;

// ---------- easing helpers ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
/** Quintic ease (C2 continuous) for camera moves — no velocity pops. */
export const smoother = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * clamp(t)) - 1) / 2;
/** Fast attack, slow exponential release envelope — for musically-driven accents. */
export const pulse = (t: number, at: number, attack = 0.08, release = 0.9) =>
  t < at - attack ? 0 : t < at ? smooth(at - attack, at, t) : Math.exp(-(t - at) / release);
