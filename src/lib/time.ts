import { Easing, interpolate } from "remotion";
import timeline from "../data/timeline.json";

export const FPS = timeline.fps;
export const TOTAL_FRAMES = Math.round(timeline.durationSec * FPS);
export const SCENES = timeline.scenes;
export type SceneId = keyof typeof SCENES;

/** секунды → кадры */
export const s = (sec: number) => Math.round(sec * FPS);

export const sceneFrom = (id: SceneId) => s(SCENES[id].start);
export const sceneDuration = (id: SceneId) => s(SCENES[id].end) - s(SCENES[id].start);

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const ease = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  cine: Easing.bezier(0.45, 0.05, 0.15, 1),
};

/** Плавная интерполяция по секундам (локальное время сцены). */
export const lerpT = (
  t: number,
  input: number[],
  output: number[],
  easing: (n: number) => number = ease.inOut,
) => interpolate(t, input, output, { ...clamp, easing });

/** 0→1→0 окно появления/исчезновения. */
export const windowT = (t: number, a: number, b: number, fadeIn = 0.4, fadeOut = 0.4) =>
  Math.min(
    interpolate(t, [a, a + fadeIn], [0, 1], { ...clamp, easing: ease.out }),
    interpolate(t, [b - fadeOut, b], [1, 0], { ...clamp, easing: ease.in }),
  );
