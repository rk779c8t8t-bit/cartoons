import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { Arena } from "../components/Arena";
import { CinematicText } from "../components/CinematicText";
import { Flash, Grade, InfoCard, LightLeak, Smoke } from "../components/Overlays";
import { ParticleBackground } from "../components/ParticleBackground";
import { Silhouette } from "../components/Silhouette";
import { Trophy } from "../components/Trophy";
import { S1MPLE, STOCKHOLM_2021 } from "../data/facts";
import { DISPLAY } from "../lib/fonts";
import { clamp, ease, FPS, lerpT, s } from "../lib/time";

/** Пятёрка силуэтов на сцене; центральный держит кубок. */
export const TeamOnStage: React.FC<{ t: number; raise: boolean; trophyLift?: number; rim?: string; coldness?: number; crack?: number }> = ({
  t,
  raise,
  trophyLift = 0,
  rim = "#FFD98A",
  coldness = 0,
  crack = 0,
}) => {
  const xs = [-360, -180, 0, 180, 360];
  return (
    <AbsoluteFill>
      {xs.map((x, i) => {
        const h = i === 2 ? 430 : 400 - Math.abs(i - 2) * 8;
        const sway = Math.sin(t * 2 + i) * (raise ? 4 : 1);
        return (
          <div key={i} style={{ position: "absolute", left: 960 + x - h * 0.2, top: 800 - h + sway }}>
            <Silhouette pose={raise ? "raise" : "stand"} height={h} rim={rim} />
          </div>
        );
      })}
      {trophyLift > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 960 - 85,
            top: interpolate(trophyLift, [0, 1], [520, 255], { ...clamp, easing: ease.out }),
          }}
        >
          <Trophy size={170} shine={0.5 + 0.5 * Math.sin(t * 2)} coldness={coldness} crack={crack} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * СЦЕНА 2. ЗОЛОТАЯ ЭПОХА (0:08–0:25)
 * A: проход камеры по заполненной арене → B: титр «2021. ВЕРШИНА МИРА»
 * → C: акцент на s1mple → D: Stockholm Major 2021, кубок над головой.
 */
export const GoldenEra: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* A — арена, 0–4.4 */}
      <Sequence durationInFrames={s(4.5)} name="A · Арена">
        <ShotArena />
      </Sequence>
      {/* B — 2021, 4.4–7.9 */}
      <Sequence from={s(4.4)} durationInFrames={s(3.6)} name="B · 2021">
        <ShotYear />
      </Sequence>
      {/* C — s1mple, 7.9–10.2 */}
      <Sequence from={s(7.9)} durationInFrames={s(2.4)} name="C · s1mple">
        <ShotS1mple />
      </Sequence>
      {/* D — Stockholm, 10.2–17 */}
      <Sequence from={s(10.2)} durationInFrames={s(6.9)} name="D · Stockholm">
        <ShotTrophy />
      </Sequence>
      <Grade color="#ffb347" opacity={0.12} />
      <Flash at={0.0} color="255,240,210" attack={0.01} release={0.7} />
      <Flash at={4.4} color="255,210,140" attack={0.08} release={0.4} peak={0.7} />
      <Flash at={7.9} color="255,255,255" attack={0.06} release={0.35} peak={0.6} />
      <Flash at={10.2} color="255,220,150" attack={0.08} release={0.6} peak={0.85} />
    </AbsoluteFill>
  );
};

const ShotArena: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const zoom = lerpT(t, [0, 4.5], [1.0, 1.22], ease.cine);
  const y = lerpT(t, [0, 4.5], [60, -30], ease.cine);
  const x = Math.sin(t * 0.4) * 30;
  return (
    <AbsoluteFill>
      <Arena palette="gold" crowd={1} cam={{ x, y, zoom }} stage={<TeamOnStage t={t} raise={false} />} screenText="NAVI" />
      <ParticleBackground mode="gold" count={70} seed="ga" driftX={-x * 2} />
      <Smoke color="255,210,150" opacity={0.12} seed="ga-s" y={72} />
      <LightLeak color="255,200,110" intensity={0.35} y={30} />
    </AbsoluteFill>
  );
};

const ShotYear: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const zoom = lerpT(t, [0, 3.6], [1.35, 1.5], ease.cine);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: "blur(7px) brightness(0.55)" }}>
        <Arena palette="gold" crowd={1} cam={{ x: 0, y: 40, zoom }} stage={<TeamOnStage t={t} raise={false} />} screenText="2021" seed="b" />
      </AbsoluteFill>
      <ParticleBackground mode="gold" count={110} seed="gy" intensity={1.2} />
      <CinematicText text="2021" start={0.15} end={3.5} size={210} tone="gold" top="40%" letterSpacing={0.2} />
      <CinematicText text="ВЕРШИНА МИРА" start={0.55} end={3.5} size={92} tone="gold" top="60%" letterSpacing={0.28} weight={500} />
      <LightLeak color="255,210,120" intensity={0.6} y={40} speed={0.2} />
    </AbsoluteFill>
  );
};

const ShotS1mple: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const push = lerpT(t, [0, 2.4], [1.0, 1.12], ease.out);
  const scopeR = lerpT(t, [0, 0.8], [900, 330], ease.out);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 40% 50%, #2b1a04 0%, #000 70%)" }}>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        {/* прицел AWP как графический мотив */}
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <circle cx="620" cy="540" r={scopeR} fill="none" stroke="rgba(255,214,120,0.55)" strokeWidth="3" />
          <circle cx="620" cy="540" r={scopeR + 18} fill="none" stroke="rgba(255,214,120,0.18)" strokeWidth="14" />
          <line x1={620 - scopeR} y1="540" x2={620 + scopeR} y2="540" stroke="rgba(255,214,120,0.5)" strokeWidth="2" />
          <line x1="620" y1={540 - scopeR} x2="620" y2={540 + scopeR} stroke="rgba(255,214,120,0.5)" strokeWidth="2" />
        </svg>
        <div style={{ position: "absolute", left: 620 - 110, top: 260 }}>
          <Silhouette pose="stand" height={560} rim="#FFC85A" rimStrength={1.4} />
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 1020,
          top: 330,
          fontFamily: DISPLAY,
          transform: `translateX(${lerpT(t, [0, 0.6], [80, 0], ease.out)}px)`,
          opacity: lerpT(t, [0, 0.4], [0, 1]),
        }}
      >
        <div style={{ fontSize: 26, letterSpacing: "0.5em", color: "#F2C45A", fontWeight: 500 }}>ЗОЛОТОЙ СОСТАВ</div>
        <div
          style={{
            fontSize: 200,
            fontWeight: 700,
            lineHeight: 1,
            backgroundImage: "linear-gradient(180deg,#FFF6D6 0%,#F7D774 45%,#B87F1E 100%)",
            WebkitBackgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 0 30px rgba(255,190,70,0.5))",
          }}
        >
          {S1MPLE.nick}
        </div>
        <div style={{ fontSize: 30, letterSpacing: "0.25em", color: "rgba(255,255,255,0.8)", fontWeight: 300, marginTop: 10 }}>{S1MPLE.note}</div>
        <div style={{ fontSize: 22, letterSpacing: "0.3em", color: "rgba(255,255,255,0.5)", fontWeight: 300, marginTop: 26 }}>
          {STOCKHOLM_2021.roster.join("  ·  ")}
        </div>
      </div>
      <ParticleBackground mode="gold" count={60} seed="s1" />
    </AbsoluteFill>
  );
};

const ShotTrophy: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const zoom = lerpT(t, [0, 6.9], [1.05, 1.42], ease.cine);
  const y = lerpT(t, [0, 6.9], [0, 120], ease.cine);
  const lift = interpolate(t, [0.1, 0.9], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Arena
        palette="gold"
        crowd={1}
        cam={{ x: Math.sin(t * 0.5) * 20, y, zoom }}
        stage={<TeamOnStage t={t} raise trophyLift={lift} />}
        screenText="CHAMPIONS"
        seed="d"
        beams={8}
      />
      <ParticleBackground mode="confetti" count={160} seed="conf" burstAt={0.15} />
      <ParticleBackground mode="gold" count={80} seed="gd" />
      <LightLeak color="255,215,130" intensity={0.5} y={28} />
      <InfoCard start={0.5} end={4.2} kicker={STOCKHOLM_2021.result} title={STOCKHOLM_2021.event} detail={STOCKHOLM_2021.detail} tone="gold" />
    </AbsoluteFill>
  );
};
