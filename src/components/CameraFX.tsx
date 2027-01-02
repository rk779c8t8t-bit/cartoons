import React from "react";
import { AbsoluteFill, random } from "remotion";
import { IMPACTS } from "../config/timings";
import { pulse, useT, wobble } from "./anim";

/** Тряска, RGB-глитч и вспышки всего кадра. Всё управляется списком IMPACTS. */
export const CameraFX: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const t = useT();
  let shake = 0, glitch = 0;
  const flashes: { a: number; c: string }[] = [];
  for (const i of IMPACTS) {
    const p = pulse(t, i.at, i.decay ?? 0.24);
    if (p < 0.01) continue;
    shake = Math.max(shake, (i.shake ?? 0) * p);
    glitch = Math.max(glitch, (i.glitch ?? 0) * p);
    if (i.flash) {
      const a = i.flash * pulse(t, i.at, 0.14);
      if (a > 0.01) flashes.push({ a, c: i.color ?? "#fff" });
    }
  }
  const x = wobble(t, "sx", 34) * shake, y = wobble(t, "sy", 31) * shake * 0.7, r = wobble(t, "sr", 27) * shake * 0.03;
  const g = glitch > 1 ? glitch : 0;
  const f = Math.round(t * 60);
  const slices = glitch > 6 ? 5 : 0;
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="rgb" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={-g} dy={g * 0.15} result="r2" />
          <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feOffset in="b" dx={g} dy={-g * 0.15} result="b2" />
          <feBlend in="r2" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b2" mode="screen" />
        </filter>
      </svg>
      <AbsoluteFill
        style={{
          transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${1 + shake * 0.0016})`,
          filter: g ? "url(#rgb)" : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
      {/* Полосы глитча с инверсией */}
      {Array.from({ length: slices }, (_, i) => {
        const s = `gl${i}-${Math.floor(f / 2)}`;
        return (
          <div key={i} style={{
            position: "absolute", left: 0, right: 0, top: `${random(s) * 100}%`, height: 4 + random(s + "h") * 46,
            transform: `translateX(${(random(s + "x") - 0.5) * glitch * 8}px)`,
            backdropFilter: i % 3 ? "contrast(2.2) brightness(1.5)" : "invert(1)",
          }} />
        );
      })}
      {flashes.map((fl, i) => (
        <AbsoluteFill key={i} style={{ background: fl.c, opacity: fl.a, mixBlendMode: i ? "screen" : "normal" }} />
      ))}
    </AbsoluteFill>
  );
};
