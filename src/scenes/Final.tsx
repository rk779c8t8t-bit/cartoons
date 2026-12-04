import { CameraMotionBlur } from "@remotion/motion-blur";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { Arena } from "../components/Arena";
import { CinematicText } from "../components/CinematicText";
import { DeskRow } from "../components/Desk";
import { LogoReveal } from "../components/LogoReveal";
import { Flash, LightLeak } from "../components/Overlays";
import { ParticleBackground } from "../components/ParticleBackground";
import { Silhouette } from "../components/Silhouette";
import { Trophy } from "../components/Trophy";
import { BODY, DISPLAY } from "../lib/fonts";
import { clamp, ease, FPS, lerpT, s } from "../lib/time";
import { TeamOnStage } from "./GoldenEra";

const CUT = 8; // кадров на склейку (~0.27 c)

/** Быстрая склейка с «хлыстом» камеры — каждая врезка с motion blur. */
const Whip: React.FC<{ children: React.ReactNode; dir?: number }> = ({ children, dir = 1 }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, CUT], [dir * 140, -dir * 140]);
  const z = interpolate(f, [0, CUT], [1.12, 1.0]);
  return <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${z})` }}>{children}</AbsoluteFill>;
};

const MONTAGE: React.ReactNode[] = [
  <Arena key="a" palette="gold" crowd={1} cam={{ x: 0, y: 30, zoom: 1.1 }} stage={<TeamOnStage t={0} raise={false} />} seed="m1" />,
  <AbsoluteFill key="b" style={{ background: "#120b02", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 260, color: "#F7D774", letterSpacing: "0.05em" }}>s1mple</div>
  </AbsoluteFill>,
  <AbsoluteFill key="c" style={{ background: "radial-gradient(#2a1a05,#000 70%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <Trophy size={500} />
  </AbsoluteFill>,
  <AbsoluteFill key="d" style={{ background: "radial-gradient(#0d1b2c,#000 70%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <Trophy size={500} coldness={1} crack={1} />
  </AbsoluteFill>,
  <AbsoluteFill key="e" style={{ background: "#03060a" }}>
    <DeskRow t={0} offFrom={10} />
  </AbsoluteFill>,
  <AbsoluteFill key="f" style={{ background: "radial-gradient(#151005,#000 70%)" }}>
    {[-520, -260, 0, 260, 520].map((x, i) => (
      <div key={i} style={{ position: "absolute", left: 960 + x - 80, top: 400 }}>
        <Silhouette height={400} rim="#FFE27A" rimStrength={1.3} />
      </div>
    ))}
  </AbsoluteFill>,
  <Arena key="g" palette="gold" crowd={1} cam={{ x: 0, y: 60, zoom: 1.25 }} stage={<TeamOnStage t={0} raise trophyLift={1} />} screenText="CHAMPIONS" seed="m2" />,
  <AbsoluteFill key="h" style={{ background: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <Silhouette pose="seatedBack" height={700} rim="#8FC1FF" />
  </AbsoluteFill>,
];

/**
 * СЦЕНА 6. ФИНАЛ (1:18–1:28)
 * Быстрая нарезка → удар и логотип на чёрном → «BORN TO WIN» →
 * финальная вспышка → вопрос → затухание.
 */
export const Final: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const endFade = interpolate(t, [9.3, 9.95], [1, 0], { ...clamp, easing: ease.in });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* нарезка 0–2 c */}
      <Sequence durationInFrames={s(2.0)} name="Нарезка">
        <CameraMotionBlur shutterAngle={200} samples={5}>
          <AbsoluteFill>
            {MONTAGE.map((node, i) => (
              <Sequence key={i} from={i * CUT} durationInFrames={CUT} layout="none">
                <Whip dir={i % 2 ? -1 : 1}>{node}</Whip>
              </Sequence>
            ))}
          </AbsoluteFill>
        </CameraMotionBlur>
      </Sequence>

      {/* логотип + BORN TO WIN, 2–6 c */}
      <Sequence from={s(1.95)} durationInFrames={s(4.15)} name="Логотип">
        <LogoBlock />
      </Sequence>

      {/* финальный вопрос, 6–10 c */}
      <Sequence from={s(6.0)} durationInFrames={s(4.0)} name="Последняя надпись">
        <AbsoluteFill style={{ opacity: endFade }}>
          <ParticleBackground mode="embers" count={30} seed="fe" intensity={0.4} />
          <CinematicText text="ЭТО КОНЕЦ" start={0.35} end={3.6} size={84} tone="white" top="40%" letterSpacing={0.25} weight={500} />
          <CinematicText text="ИЛИ НАЧАЛО НОВОЙ ЭПОХИ?" start={1.0} end={3.6} size={84} tone="yellow" top="54%" letterSpacing={0.16} weight={500} />
          <div
            style={{
              position: "absolute",
              bottom: 160,
              width: "100%",
              textAlign: "center",
              fontFamily: BODY,
              fontSize: 17,
              lineHeight: 1.5,
              color: "rgba(255,255,255,0.5)",
              opacity: lerpT(t - 6, [1.0, 1.6], [0, 1]),
            }}
          >
            Неофициальный фан-трейлер. Все сцены — художественная реконструкция (процедурная графика), а не архивные кадры.
            <br />
            NAVI / Natus Vincere и названия турниров принадлежат их правообладателям.
          </div>
        </AbsoluteFill>
      </Sequence>

      <Flash at={2.0} color="255,240,190" attack={0.04} release={0.5} peak={0.9} />
      <Flash at={6.0} color="255,255,255" attack={0.15} release={0.9} peak={1} />
    </AbsoluteFill>
  );
};

const LogoBlock: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const shake = t < 0.4 ? Math.sin(t * 90) * (0.4 - t) * 30 : 0;
  const out = interpolate(t, [3.8, 4.15], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000", opacity: out, transform: `translate(${shake}px, ${shake * 0.5}px)` }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 45% 35% at 50% 42%, rgba(255,229,0,0.18) 0%, rgba(0,0,0,0) 70%)" }} />
      <ParticleBackground mode="embers" count={70} seed="fl" intensity={1.1} />
      <AbsoluteFill style={{ transform: "translateY(-80px)" }}>
        <LogoReveal appearAt={0.05} sweepAt={0.9} width={880} scaleFrom={1.25} scaleTo={1.0} scaleDur={0.6} flicker={false} />
      </AbsoluteFill>
      <CinematicText text="BORN TO WIN" start={1.15} end={4.1} size={96} tone="white" top="74%" letterSpacing={0.4} mode="slam" />
      <LightLeak color="255,229,80" intensity={0.5} y={42} speed={0.3} />
    </AbsoluteFill>
  );
};
