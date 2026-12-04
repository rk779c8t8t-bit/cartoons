import React from "react";
import { useCurrentFrame } from "remotion";
import { DISPLAY } from "../lib/fonts";
import { clamp, ease, FPS } from "../lib/time";
import { interpolate, random } from "remotion";

export type TextTone = "gold" | "white" | "cold" | "yellow";

const TONES: Record<TextTone, { fill: string; glow: string }> = {
  gold: { fill: "linear-gradient(180deg,#FFF6D6 0%,#F7D774 38%,#C8902B 70%,#8A5A12 100%)", glow: "rgba(255,190,70,0.55)" },
  white: { fill: "linear-gradient(180deg,#FFFFFF 0%,#E9EDF2 60%,#AEB6C2 100%)", glow: "rgba(255,255,255,0.35)" },
  cold: { fill: "linear-gradient(180deg,#EAF4FF 0%,#9FC3E8 55%,#4D6F94 100%)", glow: "rgba(90,160,255,0.45)" },
  yellow: { fill: "linear-gradient(180deg,#FFF9B0 0%,#FFE500 50%,#D9A900 100%)", glow: "rgba(255,229,0,0.5)" },
};

type Props = {
  text: string;
  /** локальные секунды появления/исчезновения */
  start: number;
  end: number;
  size?: number;
  tone?: TextTone;
  top?: string;
  weight?: number;
  /** «reveal» — побуквенное проявление из размытия; «slam» — удар с масштабом */
  mode?: "reveal" | "slam";
  letterSpacing?: number;
  subtitle?: string;
  glitch?: boolean;
};

/**
 * Анимированный кинематографический титр: побуквенное проявление из
 * размытия, «дыхание» трекинга, мягкое свечение и уход в расфокус.
 */
export const CinematicText: React.FC<Props> = ({
  text,
  start,
  end,
  size = 120,
  tone = "white",
  top = "50%",
  weight = 700,
  mode = "reveal",
  letterSpacing = 0.12,
  subtitle,
  glitch = false,
}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < start - 0.1 || t > end + 0.1) return null;
  const local = t - start;
  const dur = end - start;
  const out = interpolate(t, [end - 0.6, end], [0, 1], { ...clamp, easing: ease.in });
  const letters = Array.from(text);
  const tc = TONES[tone];

  const tracking =
    mode === "slam"
      ? interpolate(local, [0, 0.35, dur], [0.5, letterSpacing, letterSpacing + 0.04], { ...clamp, easing: ease.out })
      : interpolate(local, [0, dur], [letterSpacing + 0.18, letterSpacing], { ...clamp, easing: ease.out });
  const scale =
    mode === "slam"
      ? interpolate(local, [0, 0.25, dur], [1.6, 1, 1.05], { ...clamp, easing: ease.out })
      : interpolate(local, [0, dur], [0.96, 1.03], clamp);

  // глитч-дрожание
  const jitter = glitch && random(`g${frame}`) > 0.82 ? (random(`gx${frame}`) - 0.5) * 18 : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top,
        transform: `translateY(-50%) translateX(${jitter}px) scale(${scale})`,
        textAlign: "center",
        filter: `blur(${out * 14}px)`,
        opacity: 1 - out,
      }}
    >
      <div
        style={{
          fontFamily: DISPLAY,
          fontWeight: weight,
          fontSize: size,
          letterSpacing: `${tracking}em`,
          lineHeight: 1,
          whiteSpace: "nowrap",
          textTransform: "uppercase",
        }}
      >
        {letters.map((ch, i) => {
          const delay = mode === "slam" ? i * 0.015 : i * 0.045;
          const p = interpolate(local, [delay, delay + (mode === "slam" ? 0.2 : 0.7)], [0, 1], {
            ...clamp,
            easing: ease.out,
          });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                opacity: p,
                transform: `translateY(${(1 - p) * (mode === "slam" ? 0 : 24)}px)`,
                filter: `blur(${(1 - p) * 16}px) drop-shadow(0 0 ${18 + 10 * Math.sin(t * 2 + i)}px ${tc.glow})`,
                backgroundImage: tc.fill,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
                whiteSpace: "pre",
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      {subtitle ? (
        <div
          style={{
            marginTop: size * 0.28,
            fontFamily: DISPLAY,
            fontWeight: 300,
            fontSize: size * 0.22,
            letterSpacing: "0.5em",
            color: "rgba(255,255,255,0.8)",
            opacity: interpolate(local, [0.6, 1.4], [0, 1], clamp),
            textTransform: "uppercase",
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
};
