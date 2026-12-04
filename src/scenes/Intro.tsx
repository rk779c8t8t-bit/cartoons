import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CinematicText } from "../components/CinematicText";
import { Glitch } from "../components/Glitch";
import { LogoReveal } from "../components/LogoReveal";
import { LightLeak, Smoke } from "../components/Overlays";
import { ParticleBackground } from "../components/ParticleBackground";
import { clamp, ease, FPS } from "../lib/time";

const BOOT_LINES = ["POWER ON ........ OK", "LOADING LEGACY.EXE", "NATUS VINCERE // 2009 →"];

/**
 * СЦЕНА 1. ХУК (0:00–0:08)
 * Чёрный экран → «включение» монитора → логотип проявляется из темноты,
 * медленный наезд камеры, блик → резкий рывок в камеру и вспышка.
 */
export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  // CRT-включение: точка → линия → схлопывание
  const lineW = interpolate(t, [0.3, 0.55, 0.9, 1.1], [0, 1920, 1920, 0], { ...clamp, easing: ease.out });
  const lineH = interpolate(t, [0.3, 0.55, 0.9, 1.1], [2, 3, 3, 1], clamp);
  const lineO = interpolate(t, [0.28, 0.32, 1.0, 1.15], [0, 1, 1, 0], clamp);

  // финальный рывок в логотип
  const punch = interpolate(t, [7.2, 8.0], [1, 3.2], { ...clamp, easing: ease.in });
  const punchBlur = interpolate(t, [7.4, 8.0], [0, 18], clamp);
  const darkness = interpolate(t, [2.2, 3.5], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* CRT-линия */}
      <div
        style={{
          position: "absolute",
          left: 960 - lineW / 2,
          top: 540 - lineH / 2,
          width: lineW,
          height: lineH,
          background: "#fff",
          opacity: lineO,
          boxShadow: "0 0 30px 6px rgba(200,220,255,0.8)",
        }}
      />
      {/* загрузочные строки */}
      {BOOT_LINES.map((l, i) => {
        const a = 1.15 + i * 0.35;
        const chars = Math.floor(interpolate(t, [a, a + 0.4], [0, l.length], clamp));
        const o = interpolate(t, [a, a + 0.05, 2.6, 3.0], [0, 0.8, 0.8, 0], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 200,
              top: 640 + i * 34,
              fontFamily: "'DejaVu Sans Mono', monospace",
              fontSize: 22,
              color: "#9fd0ff",
              opacity: o,
              letterSpacing: "0.12em",
            }}
          >
            {l.slice(0, chars)}
            {chars < l.length && chars > 0 ? "█" : ""}
          </div>
        );
      })}

      <AbsoluteFill style={{ opacity: darkness }}>
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse 50% 40% at 50% 46%, rgba(80,60,10,0.45) 0%, rgba(0,0,0,0) 70%)",
          }}
        />
        <Smoke color="160,150,130" opacity={0.16} seed="intro" y={62} />
        <ParticleBackground mode="embers" count={70} seed="intro-embers" intensity={0.7} />
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: `scale(${punch})`, filter: `blur(${punchBlur}px)` }}>
        <Glitch windows={[[2.3, 2.6], [7.65, 7.95]]}>
          <AbsoluteFill style={{ transform: "translateY(-70px)" }}>
            <LogoReveal appearAt={2.35} sweepAt={4.6} width={820} scaleFrom={0.86} scaleTo={1.08} scaleDur={5.4} />
          </AbsoluteFill>
          <CinematicText text="ОНИ БЫЛИ ЛУЧШИМИ" start={3.6} end={7.5} size={64} tone="white" top="70%" letterSpacing={0.32} weight={500} />
        </Glitch>
      </AbsoluteFill>
      <LightLeak color="255,200,120" intensity={interpolate(t, [4.4, 5.2, 6.5], [0, 0.55, 0.2], clamp)} y={42} speed={0.05} />
    </AbsoluteFill>
  );
};
