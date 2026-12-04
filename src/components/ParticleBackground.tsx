import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { FPS } from "../lib/time";

export type ParticleMode = "dust" | "gold" | "embers" | "cold" | "confetti";

type Props = {
  mode: ParticleMode;
  count?: number;
  seed?: string;
  /** для конфетти: секунда (локальная) взрыва */
  burstAt?: number;
  intensity?: number;
  /** сдвиг для parallax-а (px) */
  driftX?: number;
};

const PALETTES: Record<ParticleMode, string[]> = {
  dust: ["255,255,255"],
  gold: ["255,214,120", "255,190,70", "255,240,200"],
  embers: ["255,170,60", "255,120,40", "255,220,140"],
  cold: ["160,200,255", "120,160,220", "220,235,255"],
  confetti: ["255,215,90", "255,255,255", "230,170,40", "255,229,0"],
};

/**
 * Детерминированные частицы (пыль, золото, искры, холодная взвесь, конфетти).
 * Мягкие частицы рисуются радиальными градиентами — дешевле CSS-blur,
 * а крупные «ближние» частицы дают ощущение глубины резкости.
 */
export const ParticleBackground: React.FC<Props> = ({
  mode,
  count = 90,
  seed = "p",
  burstAt = 0,
  intensity = 1,
  driftX = 0,
}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const pal = PALETTES[mode];

  const parts = useMemo(
    () =>
      new Array(count).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}-${i}-${k}`);
        return {
          x: r("x"),
          y: r("y"),
          z: r("z"), // 0 — далеко, 1 — близко
          speed: 0.3 + r("s") * 0.9,
          phase: r("ph") * Math.PI * 2,
          color: pal[Math.floor(r("c") * pal.length)],
          vx: (r("vx") - 0.5) * 2,
          vy: r("vy"),
          rot: r("rot") * 360,
          spin: (r("sp") - 0.5) * 900,
        };
      }),
    [count, seed, pal],
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: mode === "confetti" ? "normal" : "screen" }}>
      {parts.map((p, i) => {
        if (mode === "confetti") {
          const lt = t - burstAt - p.vy * 0.15;
          if (lt < 0) return null;
          const v0 = 900 + p.speed * 900;
          const ang = -Math.PI / 2 + p.vx * 0.9;
          const drag = 1 - Math.exp(-lt * 2.2);
          const x = 960 + (Math.cos(ang) * v0 * drag) / 2.2 + Math.sin(lt * 3 + p.phase) * 40 + (p.x - 0.5) * 300;
          const y = 760 + (Math.sin(ang) * v0 * drag) / 2.2 + lt * lt * 22 + lt * 140 * p.speed;
          if (y > 1150) return null;
          const w = 8 + p.z * 16;
          const flip = Math.cos(lt * (6 + p.speed * 8) + p.phase);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: w,
                height: w * 0.55,
                background: `rgb(${p.color})`,
                opacity: Math.min(1, lt * 4) * intensity * (0.6 + 0.4 * p.z),
                transform: `rotate(${p.rot + lt * p.spin}deg) scaleY(${flip})`,
                boxShadow: `0 0 ${6 + p.z * 8}px rgba(${p.color},0.6)`,
              }}
            />
          );
        }
        const rise = mode === "embers" || mode === "gold" ? -1 : mode === "cold" ? 0.6 : -0.2;
        const px = ((p.x * 2100 + driftX * (0.3 + p.z) + Math.sin(t * 0.5 * p.speed + p.phase) * 60 + t * p.vx * 18) % 2100) - 90;
        const py = ((((p.y * 1240 + t * rise * 60 * p.speed * (0.5 + p.z)) % 1240) + 1240) % 1240) - 80;
        const size = mode === "dust" ? 2 + p.z * 10 : 3 + p.z * 16;
        const near = p.z > 0.85;
        const twinkle = 0.55 + 0.45 * Math.sin(t * (2 + p.speed * 3) + p.phase);
        const a = (near ? 0.35 : 0.9) * twinkle * intensity * (mode === "dust" ? 0.5 : 1);
        const s = near ? size * 4 : size;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px,
              top: py,
              width: s,
              height: s,
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(${p.color},${a}) 0%, rgba(${p.color},${a * 0.4}) 35%, rgba(${p.color},0) 70%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
