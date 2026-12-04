import React from "react";
import { AbsoluteFill, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { BODY, DISPLAY } from "../lib/fonts";
import { clamp, ease, FPS } from "../lib/time";

/** Плёночное зерно: тайл шума со случайным сдвигом на каждом кадре. */
export const FilmGrain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => {
  const frame = useCurrentFrame();
  const x = Math.floor(random(`gx${frame}`) * 512);
  const y = Math.floor(random(`gy${frame}`) * 512);
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile("images/grain.png")})`,
        backgroundPosition: `${x}px ${y}px`,
        mixBlendMode: "overlay",
        opacity,
        pointerEvents: "none",
      }}
    />
  );
};

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.75 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** Каше 2.39:1 — «киношный» кадр. */
export const LETTERBOX = 138;
export const Letterbox: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: LETTERBOX, background: "#000" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: LETTERBOX, background: "#000" }} />
  </AbsoluteFill>
);

/** Вспышка света (локальные секунды). */
export const Flash: React.FC<{ at: number; color?: string; attack?: number; release?: number; peak?: number }> = ({
  at,
  color = "255,255,255",
  attack = 0.12,
  release = 0.6,
  peak = 1,
}) => {
  const t = useCurrentFrame() / FPS;
  const o =
    t < at
      ? interpolate(t, [at - attack, at], [0, peak], { ...clamp, easing: ease.in })
      : interpolate(t, [at, at + release], [peak, 0], { ...clamp, easing: ease.out });
  if (o <= 0.001) return null;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 80% 80% at 50% 50%, rgba(${color},${o}) 0%, rgba(${color},${o * 0.85}) 60%, rgba(${color},${o * 0.6}) 100%)`,
        mixBlendMode: "screen",
        pointerEvents: "none",
      }}
    />
  );
};

/** Анаморфный световой «лик» — горизонтальная полоса с бликом. */
export const LightLeak: React.FC<{ color?: string; intensity?: number; y?: number; speed?: number }> = ({
  color = "255,190,90",
  intensity = 0.5,
  y = 50,
  speed = 0.15,
}) => {
  const t = useCurrentFrame() / FPS;
  const x = 50 + Math.sin(t * speed * 6.28) * 30;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 4% at ${x}% ${y}%, rgba(${color},${intensity}) 0%, rgba(${color},0) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 35% 30% at ${x}% ${y}%, rgba(${color},${intensity * 0.35}) 0%, rgba(${color},0) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

/** Дым: несколько больших мягких «облаков», медленно дрейфующих. */
export const Smoke: React.FC<{ color?: string; opacity?: number; seed?: string; count?: number; y?: number }> = ({
  color = "200,200,210",
  opacity = 0.18,
  seed = "smoke",
  count = 7,
  y = 60,
}) => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {new Array(count).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}${i}${k}`);
        const cx = ((r("x") * 140 - 20 + t * (1 + r("v") * 2) * (r("d") > 0.5 ? 1 : -1)) % 160) - 10;
        const cy = y + (r("y") - 0.5) * 50 + Math.sin(t * 0.3 + i) * 3;
        const w = 30 + r("w") * 40;
        const a = opacity * (0.5 + 0.5 * Math.sin(t * 0.4 + r("p") * 6));
        return (
          <AbsoluteFill
            key={i}
            style={{
              background: `radial-gradient(ellipse ${w}% ${w * 0.45}% at ${cx}% ${cy}%, rgba(${color},${a}) 0%, rgba(${color},${a * 0.4}) 40%, rgba(${color},0) 100%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Цветокоррекция кадра (тонировка поверх). */
export const Grade: React.FC<{ color: string; opacity: number; blend?: React.CSSProperties["mixBlendMode"] }> = ({
  color,
  opacity,
  blend = "soft-light",
}) => <AbsoluteFill style={{ background: color, opacity, mixBlendMode: blend, pointerEvents: "none" }} />;

/** Пометка о художественной реконструкции. */
export const ReconstructionBadge: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      top: 20,
      left: 36,
      fontFamily: BODY,
      fontWeight: 600,
      fontSize: 17,
      letterSpacing: "0.22em",
      color: "rgba(255,255,255,0.55)",
      opacity,
      display: "flex",
      alignItems: "center",
      gap: 10,
    }}
  >
    <span style={{ width: 8, height: 8, borderRadius: 4, background: "rgba(255,80,60,0.8)", display: "inline-block" }} />
    ХУДОЖЕСТВЕННАЯ РЕКОНСТРУКЦИЯ · НЕ АРХИВНЫЕ КАДРЫ
  </div>
);

/** Нижняя плашка-«титр события» в стиле документального кино. */
export const InfoCard: React.FC<{
  start: number;
  end: number;
  kicker: string;
  title: string;
  detail?: string;
  tone?: "gold" | "cold" | "yellow";
  align?: "left" | "right";
}> = ({ start, end, kicker, title, detail, tone = "gold", align = "left" }) => {
  const t = useCurrentFrame() / FPS;
  if (t < start || t > end) return null;
  const p = interpolate(t, [start, start + 0.6], [0, 1], { ...clamp, easing: ease.out });
  const q = interpolate(t, [end - 0.5, end], [0, 1], { ...clamp, easing: ease.in });
  const col = tone === "gold" ? "#F2C45A" : tone === "yellow" ? "#FFE500" : "#8FC1FF";
  return (
    <div
      style={{
        position: "absolute",
        [align]: 120,
        bottom: 190,
        opacity: 1 - q,
        transform: `translateX(${(align === "left" ? -1 : 1) * (1 - p) * 60}px)`,
        filter: `blur(${q * 8}px)`,
        textAlign: align,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "-60px -120px -40px -120px",
          background: "radial-gradient(ellipse 60% 60% at 40% 55%, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 100%)",
          zIndex: -1,
        }}
      />
      <div style={{ height: 3, width: 260 * p, background: col, marginBottom: 16, marginLeft: align === "right" ? "auto" : 0, boxShadow: `0 0 16px ${col}` }} />
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 20, letterSpacing: "0.35em", color: col, opacity: p }}>{kicker}</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, letterSpacing: "0.06em", color: "#fff", marginTop: 6, opacity: p }}>{title}</div>
      {detail ? (
        <div style={{ fontFamily: DISPLAY, fontWeight: 300, fontSize: 30, letterSpacing: "0.2em", color: "rgba(255,255,255,0.75)", marginTop: 4, opacity: p }}>
          {detail}
        </div>
      ) : null}
    </div>
  );
};
