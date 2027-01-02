import React from "react";
import { C, F } from "../config/theme";
import { clamp, E, lerp, prog, useT, useVertical, wobble } from "./anim";

export type Enter = "slam" | "pop" | "left" | "right" | "up" | "down" | "spin" | "stretch" | "depth";

let ruler: CanvasRenderingContext2D | null = null;
/** Ширина строки при кегле 100 */
const measure = (text: string, font: string, weight: number) => {
  ruler ??= document.createElement("canvas").getContext("2d")!;
  ruler.font = `${weight} 100px ${font}`;
  return ruler.measureText(text).width;
};
/** Полезная ширина вертикального кадра */
const V_WIDTH = 985;

type Props = {
  /** раскладка для 9:16: [x, y, желаемый кегль]; кегль сам уменьшится до ширины экрана */
  v: [number, number, number];
  word: { text: string; at: number };
  /** момент исчезновения */
  out: number;
  x: number; y: number; size: number;
  enter?: Enter; rot?: number; color?: string; font?: string; weight?: number;
  /** цвет объёмной боковины; пусто — плоский текст */
  extrude?: string; depth?: number;
  outline?: string; upper?: boolean; jitter?: number; exit?: "cut" | "zoom" | "left" | "right" | "up";
  skew?: number; fill?: string; glow?: string; spacing?: number; grow?: number;
};

/** Кинетическое слово: вход, объём, motion blur по скорости, дрейф, выход. */
export const Word: React.FC<Props> = ({
  word, out, x: x0, y: y0, size: size0, v, enter = "slam", rot = 0, color = C.white, font = F.display, weight = 400, extrude, depth = 14,
  outline, upper = true, jitter = 0, exit = "cut", skew = 0, fill, glow, spacing = -0.02, grow = 0.05,
}) => {
  const t = useT();
  const vertical = useVertical();
  let x = x0, y = y0, size = size0, tall = 1;
  if (vertical) {
    const w = (measure(upper ? word.text.toUpperCase() : word.text, font, weight) / 100 + word.text.length * spacing + (extrude ? depth * 0.0045 : 0)) * (1 + grow) * (1 + Math.abs(rot) * 0.004 + Math.abs(skew) * 0.006);
    [x, y] = v;
    size = Math.min(v[2], V_WIDTH / w);
    tall = Math.min(1.5, Math.pow(v[2] / size, 0.75)); // длинные слова вытягиваем вверх, чтобы не мельчили
  }
  const at = word.at - 0.033; // визуальная атака на 2 кадра раньше голоса — глаз видит слово «в удар»
  if (t < at || t >= out) return null;
  const state = (time: number) => {
    const d = enter === "slam" ? 0.13 : 0.2;
    const k = prog(time, at, at + d, enter === "pop" || enter === "spin" ? E.back : E.outExpo);
    let dx = 0, dy = 0, s = 1, sx = 1, sy = 1, r = rot, rx = 0, o = clamp((time - at) / 0.03 + 0.4);
    if (enter === "slam") s = lerp(3.4, 1, k);
    if (enter === "pop") s = lerp(0.1, 1, k);
    if (enter === "left") dx = lerp(-1500, 0, k);
    if (enter === "right") dx = lerp(1500, 0, k);
    if (enter === "up") dy = lerp(700, 0, k);
    if (enter === "down") dy = lerp(-700, 0, k);
    if (enter === "spin") { s = lerp(0.2, 1, k); r += lerp(-70, 0, k); }
    if (enter === "stretch") { sx = lerp(3.2, 1, k); sy = lerp(0.1, 1, k); }
    if (enter === "depth") { rx = lerp(85, 0, k); dy = lerp(260, 0, k); }
    s *= 1 + grow * clamp((time - at) / 0.8);
    if (exit !== "cut") {
      const q = prog(time, out - 0.11, out, E.in);
      if (exit === "zoom") { s *= 1 + q * 5; o *= 1 - q; }
      if (exit === "left") dx -= q * 1700;
      if (exit === "right") dx += q * 1700;
      if (exit === "up") dy -= q * 900;
    }
    return { dx, dy, s, sx, sy, r, rx, o };
  };
  const a = state(t), b = state(Math.max(at, t - 1 / 60));
  const vx = Math.abs(a.dx - b.dx), vy = Math.abs(a.dy - b.dy), vs = Math.abs(a.s - b.s);
  const bx = Math.min(60, vx * 0.28 + vs * size * 0.05), by = Math.min(60, vy * 0.28 + vs * size * 0.05);
  const id = `mb-${word.text}-${Math.round(word.at * 100)}`.replace(/\s/g, "");
  const blur = bx + by > 1.5;
  const jx = jitter ? wobble(t, id, 40) * jitter : 0, jy = jitter ? wobble(t, id + "y", 37) * jitter : 0;
  const n = extrude ? depth : 0;
  const txt = upper ? word.text.toUpperCase() : word.text;
  const base: React.CSSProperties = { whiteSpace: "nowrap", lineHeight: 1 };
  return (
    <div style={{
      position: "absolute", left: x, top: y, fontFamily: font, fontSize: size, fontWeight: weight, letterSpacing: `${spacing}em`,
      opacity: a.o, perspective: 1400,
      transform: `translate(-50%,-50%) translate(${a.dx + jx}px,${a.dy + jy}px)`,
      filter: blur ? `url(#${id})` : undefined,
    }}>
      {blur && (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={id} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={`${bx} ${by}`} /></filter>
        </svg>
      )}
      <div style={{
        position: "relative",
        transform: `rotate(${a.r}deg) rotateX(${a.rx}deg) skewX(${skew}deg) scale(${a.s * a.sx},${a.s * a.sy * tall})`,
      }}>
        {n > 0 && (
          <div style={{
            ...base, position: "absolute", inset: 0, color: extrude,
            textShadow: Array.from({ length: n }, (_, i) => `${(i + 1) * size * 0.0045}px ${(i + 1) * size * 0.006}px 0 ${extrude}`).join(",")
              + `,${n * size * 0.008}px ${n * size * 0.011}px ${size * 0.12}px rgba(0,0,0,.65)`,
          }}>{txt}</div>
        )}
        <div style={{
          ...base, position: "relative", color: fill ? "transparent" : color,
          backgroundImage: fill, WebkitBackgroundClip: fill ? "text" : undefined, backgroundClip: fill ? "text" : undefined,
          WebkitTextStroke: outline, paintOrder: "stroke fill",
          textShadow: !extrude && !fill ? `0 ${size * 0.03}px ${size * 0.16}px rgba(0,0,0,.6)${glow ? `,0 0 ${size * 0.2}px ${glow}` : ""}` : undefined,
        }}>{txt}</div>
      </div>
    </div>
  );
};
