import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { Arena } from "../components/Arena";
import { CinematicText } from "../components/CinematicText";
import { Glitch } from "../components/Glitch";
import { LogoReveal } from "../components/LogoReveal";
import { Grade, Smoke } from "../components/Overlays";
import { ParticleBackground } from "../components/ParticleBackground";
import { Silhouette } from "../components/Silhouette";
import { clamp, ease, FPS, lerpT, s } from "../lib/time";
import { TeamOnStage } from "./GoldenEra";

/**
 * СЦЕНА 5. ГЛАВНЫЙ ВОПРОС (1:01–1:18)
 * Контраст побед и поражений → пустая арена → одинокий игрок у монитора →
 * логотип в темноте и вопрос «ЛЕГЕНДА ЗАКАНЧИВАЕТСЯ?».
 */
export const Question: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const fadeIn = interpolate(t, [0, 0.6], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: fadeIn }}>
        <Glitch windows={[[1.95, 2.08], [3.95, 4.08], [6.35, 6.45], [7.95, 8.08]]} strength={0.7}>
          <Sequence durationInFrames={s(4.0)} name="A · Победы и поражения">
            <ShotContrast />
          </Sequence>
          <Sequence from={s(4.0)} durationInFrames={s(4.05)} name="B · Пустая арена">
            <ShotEmptyArena />
          </Sequence>
          <Sequence from={s(8.0)} durationInFrames={s(5.05)} name="C · Одинокий игрок">
            <ShotLonePlayer />
          </Sequence>
          <Sequence from={s(13.0)} durationInFrames={s(4.0)} name="D · Логотип в темноте">
            <ShotLogoDark />
          </Sequence>
        </Glitch>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Victory: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Arena palette="gold" crowd={1} cam={{ x: 0, y: 40, zoom: 1.15 + t * 0.03 }} stage={<TeamOnStage t={t} raise trophyLift={1} />} screenText="CHAMPIONS" seed="qv" />
    <ParticleBackground mode="gold" count={50} seed="qvg" />
  </AbsoluteFill>
);

const Defeat: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Arena
      palette="cold"
      crowd={0.4}
      light={0.6}
      cam={{ x: 0, y: 40, zoom: 1.15 + t * 0.03 }}
      stage={
        <AbsoluteFill>
          {[-360, -180, 0, 180, 360].map((x, i) => (
            <div key={i} style={{ position: "absolute", left: 960 + x - 80, top: 400 }}>
              <Silhouette pose="headDown" height={400} rim="#6E9BD8" rimStrength={0.7} />
            </div>
          ))}
        </AbsoluteFill>
      }
      screenText="DEFEAT"
      seed="qd"
    />
    <ParticleBackground mode="cold" count={50} seed="qdg" />
  </AbsoluteFill>
);

const ShotContrast: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // 0–2: диагональный сплит; 2–4: «победа» выцветает в «поражение»
  const split = lerpT(t, [0, 2.0], [62, 38], ease.inOut);
  if (t < 2.0) {
    return (
      <AbsoluteFill>
        <Defeat t={t} />
        <AbsoluteFill style={{ clipPath: `polygon(0 0, ${split + 8}% 0, ${split - 8}% 100%, 0 100%)` }}>
          <Victory t={t} />
        </AbsoluteFill>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <line x1={(split + 8) * 19.2} y1="0" x2={(split - 8) * 19.2} y2="1080" stroke="rgba(255,255,255,0.8)" strokeWidth="3" />
        </svg>
      </AbsoluteFill>
    );
  }
  const mix = lerpT(t, [2.2, 3.8], [0, 1]);
  return (
    <AbsoluteFill>
      <Victory t={t} />
      <AbsoluteFill style={{ opacity: mix }}>
        <Defeat t={t} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const ShotEmptyArena: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const zoom = lerpT(t, [0, 4.05], [1.0, 1.1], ease.cine);
  const x = lerpT(t, [0, 4.05], [-60, 60], ease.inOut);
  return (
    <AbsoluteFill>
      <Arena palette="dim" crowd={0} light={0.5} beams={1} cam={{ x, y: -20, zoom }} screenText="" seed="qe" />
      <Smoke color="150,170,200" opacity={0.12} seed="qes" y={65} />
      <ParticleBackground mode="dust" count={80} seed="qed" intensity={1.2} />
      <Grade color="#1a2a40" opacity={0.3} />
    </AbsoluteFill>
  );
};

const ShotLonePlayer: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const push = lerpT(t, [0, 5.05], [1.0, 1.25], ease.cine);
  const glow = 0.75 + 0.1 * Math.sin(t * 9) * Math.sin(t * 3.3);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 45%" }}>
        {/* монитор */}
        <div
          style={{
            position: "absolute",
            left: 560,
            top: 230,
            width: 800,
            height: 450,
            background: `linear-gradient(180deg, rgba(120,170,240,${glow}) 0%, rgba(40,70,120,${glow}) 100%)`,
            boxShadow: `0 0 200px 40px rgba(90,150,240,${0.35 * glow})`,
            border: "10px solid #08090c",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 5px)",
            }}
          />
        </div>
        <div style={{ position: "absolute", left: 940, top: 680, width: 40, height: 80, background: "#08090c" }} />
        <div style={{ position: "absolute", left: 300, top: 750, width: 1320, height: 24, background: "#050607" }} />
        {/* игрок со спины */}
        <div style={{ position: "absolute", left: 960 - 300, top: 470 }}>
          <Silhouette pose="seatedBack" height={750} rim="#8FC1FF" />
        </div>
      </AbsoluteFill>
      <ParticleBackground mode="dust" count={60} seed="qlp" />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 60% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.85) 100%)" }} />
    </AbsoluteFill>
  );
};

const ShotLogoDark: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const o = lerpT(t, [0, 1.6], [0, 0.85]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: o, transform: "translateY(-90px)" }}>
        <LogoReveal appearAt={0} sweepAt={1.5} tone="white" width={640} scaleFrom={0.95} scaleTo={1.05} scaleDur={4} flicker={false} showTagline={false} />
      </AbsoluteFill>
      <Smoke color="140,150,170" opacity={0.1} seed="qld" y={55} />
      <CinematicText text="ЛЕГЕНДА ЗАКАНЧИВАЕТСЯ?" start={0.6} end={3.95} size={72} tone="white" top="70%" letterSpacing={0.18} weight={500} />
    </AbsoluteFill>
  );
};
