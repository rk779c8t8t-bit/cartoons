import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { FPS } from "../lib/time";

type Props = {
  children: React.ReactNode;
  /** интервалы (локальные секунды), в которые кадр «ломается» */
  windows: [number, number][];
  strength?: number;
};

/**
 * Glitch-переход: в заданные окна кадр режется на горизонтальные полосы
 * со смещением и RGB-расслоением. Вне окон дети рендерятся один раз.
 */
export const Glitch: React.FC<Props> = ({ children, windows, strength = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const active = windows.some(([a, b]) => t >= a && t <= b);
  if (!active) return <AbsoluteFill>{children}</AbsoluteFill>;
  const slices = 7;
  const cuts = new Array(slices - 1)
    .fill(0)
    .map((_, i) => random(`cut${frame}${i}`) * 100)
    .sort((a, b) => a - b);
  const bounds = [0, ...cuts, 100];
  return (
    <AbsoluteFill>
      {bounds.slice(0, -1).map((top, i) => {
        const bottom = bounds[i + 1];
        const dx = (random(`dx${frame}${i}`) - 0.5) * 120 * strength;
        const shift = random(`rgb${frame}${i}`) > 0.5;
        return (
          <AbsoluteFill
            key={i}
            style={{
              clipPath: `inset(${top}% 0 ${100 - bottom}% 0)`,
              transform: `translateX(${dx}px)`,
              filter: shift ? `drop-shadow(${8 * strength}px 0 0 rgba(255,0,60,0.6)) drop-shadow(${-8 * strength}px 0 0 rgba(0,220,255,0.6))` : undefined,
            }}
          >
            {children}
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 4px)",
          mixBlendMode: "overlay",
        }}
      />
    </AbsoluteFill>
  );
};
