import React from "react";
import { AbsoluteFill, interpolate, random, Sequence, useCurrentFrame } from "remotion";
import { CinematicText } from "../components/CinematicText";
import { DeskRow } from "../components/Desk";
import { Glitch } from "../components/Glitch";
import { LogoMark } from "../components/LogoReveal";
import { Flash, Grade, Smoke } from "../components/Overlays";
import { ParticleBackground } from "../components/ParticleBackground";
import { ProfileHead, Silhouette } from "../components/Silhouette";
import { Trophy } from "../components/Trophy";
import { STOCKHOLM_2021 } from "../data/facts";
import { DISPLAY } from "../lib/fonts";
import { clamp, ease, FPS, lerpT, s } from "../lib/time";

/**
 * СЦЕНА 3. ПЕРЕЛОМ (0:25–0:45)
 * Символический ряд, а не хроника: трещины на кубке, распад «золотого»
 * состава, пустые кресла и гаснущие мониторы, напряжение, разбитый логотип.
 */
export const Collapse: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Glitch windows={[[0.15, 0.45], [4.0, 4.15], [9.3, 9.42], [12.5, 12.6], [16.0, 16.18], [18.9, 19.0], [20.25, 20.6]]}>
        <Sequence durationInFrames={s(4.1)} name="A · Трещины">
          <ShotCrack />
        </Sequence>
        <Sequence from={s(4.0)} durationInFrames={s(5.4)} name="B · Состав меняется">
          <ShotRoster />
        </Sequence>
        <Sequence from={s(9.3)} durationInFrames={s(3.3)} name="C · Пустые кресла">
          <ShotDesks />
        </Sequence>
        <Sequence from={s(12.5)} durationInFrames={s(3.6)} name="D · Напряжение">
          <ShotTension />
        </Sequence>
        <Sequence from={s(16.0)} durationInFrames={s(4.6)} name="E · Разбитый логотип">
          <ShotShatter />
        </Sequence>
      </Glitch>
      <Grade color="#0a2a55" opacity={0.35} />
      <Flash at={0.2} color="200,225,255" attack={0.02} release={0.5} peak={0.6} />
    </AbsoluteFill>
  );
};

const ShotCrack: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const crack = lerpT(t, [0.3, 3.4], [0, 1], ease.out);
  const cold = lerpT(t, [0.3, 2.6], [0, 1]);
  const zoom = lerpT(t, [0, 4.1], [1.0, 1.15], ease.cine);
  const shake = t > 0.2 && t < 0.7 ? (random(`sh${Math.floor(t * 30)}`) - 0.5) * 14 : 0;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, ${cold > 0.5 ? "#0d1b2c" : "#2a1a05"} 0%, #000 70%)` }}>
      <AbsoluteFill style={{ transform: `scale(${zoom}) translateX(${shake}px)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", width: 420, height: 546, marginTop: -150 }}>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - cold }}>
            <Trophy size={420} crack={crack} coldness={0} />
          </div>
          <div style={{ position: "absolute", inset: 0, opacity: cold }}>
            <Trophy size={420} crack={crack} coldness={1} shine={0.2} />
          </div>
        </div>
      </AbsoluteFill>
      <ParticleBackground mode="cold" count={60} seed="ca" intensity={cold} />
      <CinematicText text="КОГДА-ТО ВСЁ ИЗМЕНИЛОСЬ" start={1.0} end={4.0} size={78} tone="cold" top="76%" letterSpacing={0.2} weight={500} glitch />
    </AbsoluteFill>
  );
};

const ShotRoster: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const xs = [-520, -260, 0, 260, 520];
  const pan = lerpT(t, [0, 5.4], [40, -40], ease.inOut);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 60%, #0b1726 0%, #000 75%)" }}>
      <Smoke color="120,150,190" opacity={0.14} seed="cr" y={75} />
      <AbsoluteFill style={{ transform: `translateX(${pan}px)` }}>
        {xs.map((x, i) => {
          // уход: силуэт «осыпается», на его месте проявляется новый
          const leaveAt = 0.6 + i * 0.7;
          const gone = interpolate(t, [leaveAt, leaveAt + 0.5], [0, 1], clamp);
          const arrive = interpolate(t, [leaveAt + 0.9, leaveAt + 1.6], [0, 1], clamp);
          const flick = t > leaveAt && t < leaveAt + 0.3 && random(`rf${Math.floor(t * 30)}${i}`) > 0.5;
          return (
            <div key={i} style={{ position: "absolute", left: 960 + x - 80, top: 330 }}>
              <div style={{ opacity: (1 - gone) * (flick ? 0.3 : 1), filter: `blur(${gone * 12}px)`, transform: `translateY(${-gone * 30}px)` }}>
                <Silhouette pose="stand" height={400} rim="#7FB2F0" rimStrength={0.9} />
              </div>
              <div style={{ position: "absolute", top: 0, opacity: arrive * 0.85, filter: `blur(${(1 - arrive) * 10}px)` }}>
                <Silhouette pose="headDown" height={400} rim="#4C79B0" rimStrength={0.6} />
              </div>
              <div
                style={{
                  position: "absolute",
                  top: 420,
                  width: 160,
                  textAlign: "center",
                  fontFamily: DISPLAY,
                  fontSize: 30,
                  letterSpacing: "0.12em",
                  color: "#BFD8F5",
                  opacity: 0.85 * (1 - gone),
                  textDecoration: gone > 0.2 ? "line-through" : "none",
                }}
              >
                {STOCKHOLM_2021.roster[i]}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
      <ParticleBackground mode="cold" count={80} seed="crp" />
      <div
        style={{
          position: "absolute",
          top: 190,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontSize: 28,
          letterSpacing: "0.6em",
          color: "rgba(170,200,240,0.75)",
          opacity: lerpT(t, [0.2, 0.8, 4.8, 5.3], [0, 1, 1, 0]),
        }}
      >
        СОСТАВ МЕНЯЕТСЯ
      </div>
    </AbsoluteFill>
  );
};

const ShotDesks: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const x = lerpT(t, [0, 3.3], [60, -120], ease.inOut);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#05080d 0%,#000 100%)" }}>
      {/* parallax: дальний ряд — размыт, ближний — резкий */}
      <AbsoluteFill style={{ transform: `translateX(${x * 0.4}px) translateY(-140px) scale(0.6)`, filter: "blur(4px)", opacity: 0.6 }}>
        <DeskRow t={t} offFrom={0.2} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${x}px)` }}>
        <DeskRow t={t} offFrom={0.6} />
      </AbsoluteFill>
      <Smoke color="120,150,200" opacity={0.1} seed="cd" y={80} />
      <ParticleBackground mode="dust" count={60} seed="cdust" />
    </AbsoluteFill>
  );
};

const ShotTension: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const push = lerpT(t, [0, 3.6], [1.0, 1.12], ease.cine);
  const flicker = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 40% 60% at 75% 45%, rgba(60,120,220,${0.35 * flicker}) 0%, rgba(0,0,0,0) 70%)` }} />
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <div style={{ position: "absolute", left: 600, top: 140 }}>
          <ProfileHead size={760} down={lerpT(t, [0, 3.6], [0, 9])} />
        </div>
        <div style={{ position: "absolute", left: 80, top: 330, filter: "blur(5px)", opacity: 0.7 }}>
          <ProfileHead size={520} rim="#3F6FB0" flip down={12} />
        </div>
      </AbsoluteFill>
      <ParticleBackground mode="cold" count={70} seed="ct" />
    </AbsoluteFill>
  );
};

const SHARDS = (() => {
  const c: [number, number] = [52, 48];
  const b: [number, number][] = [
    [0, 0], [35, 0], [70, 0], [100, 0], [100, 40], [100, 100], [60, 100], [25, 100], [0, 100], [0, 55],
  ];
  return b.map((p, i) => {
    const q = b[(i + 1) % b.length];
    const mx = (p[0] + q[0]) / 2 - c[0];
    const my = (p[1] + q[1]) / 2 - c[1];
    const len = Math.hypot(mx, my) || 1;
    return { poly: `polygon(${c[0]}% ${c[1]}%, ${p[0]}% ${p[1]}%, ${q[0]}% ${q[1]}%)`, dx: mx / len, dy: my / len, i };
  });
})();

const ShotShatter: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const burst = lerpT(t, [0.9, 3.6], [0, 1], ease.out);
  const zoom = lerpT(t, [0, 4.6], [0.95, 1.08], ease.cine);
  const fade = lerpT(t, [3.8, 4.6], [1, 0.25]);
  const logo = (k: number) => (
    <div style={{ position: "relative", width: 760, height: 260 }}>
      {SHARDS.map((sh) => {
        const d = burst * (30 + random(`sd${sh.i}`) * 60);
        const r = burst * (random(`sr${sh.i}`) - 0.5) * 14;
        return (
          <div
            key={sh.i}
            style={{
              position: "absolute",
              inset: 0,
              clipPath: sh.poly,
              transform: `translate(${sh.dx * d}px, ${sh.dy * d * 0.6}px) rotate(${r}deg)`,
              filter: `brightness(${1 - burst * 0.3 * random(`sb${sh.i}`)})`,
            }}
          >
            <LogoMark tone="cold" width={760} glow={0.3 * k} showTagline={false} />
          </div>
        );
      })}
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #0b1522 0%, #000 70%)", opacity: fade }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, display: "flex", alignItems: "center", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ marginTop: 200 }}>{logo(1)}</div>
        {/* отражение на «полу» */}
        <div
          style={{
            transform: "scaleY(-1)",
            opacity: 0.22,
            filter: "blur(2px)",
            WebkitMaskImage: "linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 60%)",
            marginTop: 10,
          }}
        >
          {logo(0.5)}
        </div>
      </AbsoluteFill>
      <ParticleBackground mode="cold" count={50} seed="cs" />
    </AbsoluteFill>
  );
};
