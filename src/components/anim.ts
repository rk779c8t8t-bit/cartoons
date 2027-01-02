import { Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";

/** Абсолютное время ролика в секундах (сцены не сдвигают время). */
export const useT = () => useCurrentFrame() / useVideoConfig().fps;

/** true в вертикальной композиции */
export const useVertical = () => { const { width, height } = useVideoConfig(); return height > width; };

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Прогресс 0..1 между двумя моментами с easing */
export const prog = (t: number, a: number, b: number, e: (x: number) => number = (x) => x) =>
  e(clamp((t - a) / (b - a)));
export const E = {
  out: Easing.out(Easing.cubic),
  outExpo: (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  in: Easing.in(Easing.cubic),
  inExpo: (x: number) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  inOut: Easing.inOut(Easing.cubic),
  back: Easing.out(Easing.back(2.2)),
};
/** Затухающий импульс: 1 в момент `at`, затем экспоненциальный спад */
export const pulse = (t: number, at: number, decay = 0.22) =>
  t < at - 1e-4 ? 0 : Math.exp((-(t - at) / decay) * 3);
/** Плавный шум -1..1 */
export const wobble = (t: number, seed: string, freq = 30) => {
  const x = t * freq, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  return lerp(random(`${seed}${i}`), random(`${seed}${i + 1}`), s) * 2 - 1;
};
export const key = (t: number, ts: readonly number[], vs: readonly number[], easing?: (x: number) => number) =>
  interpolate(t, ts as number[], vs as number[], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });
