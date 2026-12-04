import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, random, Sequence, useCurrentFrame } from "remotion";
import { Arena } from "../components/Arena";
import { CinematicText } from "../components/CinematicText";
import { Flash, Grade, InfoCard, LightLeak, Smoke } from "../components/Overlays";
import { ParticleBackground } from "../components/ParticleBackground";
import { Silhouette } from "../components/Silhouette";
import { COPENHAGEN_2024 } from "../data/facts";
import { DISPLAY } from "../lib/fonts";
import { clamp, ease, FPS, lerpT, s } from "../lib/time";
import { TeamOnStage } from "./GoldenEra";

/**
 * СЦЕНА 4. НОВАЯ ЭПОХА (0:45.6–1:01)
 * Искра в темноте → новый состав собирается из световых частиц →
 * золотая вспышка Copenhagen 2024 → постепенное затемнение.
 */
export const Comeback: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const darken = lerpT(t, [12.0, 15.4], [1, 0.12], ease.inOut);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: darken }}>
        <Sequence durationInFrames={s(8.15)} name="A · Сборка состава">
          <ShotAssemble />
        </Sequence>
        <Sequence from={s(8.1)} durationInFrames={s(7.3)} name="B · Copenhagen 2024">
          <ShotCopenhagen />
        </Sequence>
      </AbsoluteFill>
      <Flash at={8.1} color="255,215,120" attack={0.25} release={1.1} peak={1} />
    </AbsoluteFill>
  );
};

const FIG_X = [-520, -260, 0, 260, 520];
const PARTS = [
  { w: 3, kind: "head" },
  { w: 10, kind: "torso" },
  { w: 6, kind: "legs" },
  { w: 3, kind: "arms" },
] as const;

const sampleBody = (key: string): [number, number] => {
  const r = (k: string) => random(`${key}${k}`);
  const total = PARTS.reduce((a, p) => a + p.w, 0);
  let pick = r("p") * total;
  const part = PARTS.find((p) => (pick -= p.w) < 0) ?? PARTS[1];
  switch (part.kind) {
    case "head": {
      const a = r("a") * Math.PI * 2;
      const rr = Math.sqrt(r("r"));
      return [100 + Math.cos(a) * 30 * rr, 60 + Math.sin(a) * 35 * rr];
    }
    case "torso":
      return [52 + r("x") * 96, 104 + r("y") * 196];
    case "legs":
      return [r("s") > 0.5 ? 56 + r("x") * 32 : 112 + r("x") * 32, 300 + r("y") * 190];
    default:
      return [r("s") > 0.5 ? 30 + r("x") * 20 : 150 + r("x") * 20, 128 + r("y") * 160];
  }
};

const ShotAssemble: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const H = 400;
  const k = H / 500;
  const pts = useMemo(
    () =>
      FIG_X.flatMap((fx, f) =>
        new Array(110).fill(0).map((_, i) => {
          const key = `as${f}-${i}`;
          const [bx, by] = sampleBody(key);
          return {
            tx: 960 + fx + (bx - 100) * k,
            ty: 800 - H + by * k,
            sx: random(`${key}sx`) * 1920,
            sy: random(`${key}sy`) * 1080,
            delay: random(`${key}d`) * 1.2 + f * 0.15,
            swirl: (random(`${key}w`) - 0.5) * 300,
            sz: 3 + random(`${key}z`) * 5,
          };
        }),
      ),
    [k],
  );
  const spark = interpolate(t, [0.7, 1.0, 2.4], [0, 1, 0.6], clamp);
  const solid = interpolate(t, [5.0, 6.0], [0, 1], clamp);
  const zoom = lerpT(t, [0, 8.1], [1.08, 1.0], ease.cine);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 60%, #151005 0%, #000 70%)" }}>
      <Smoke color="255,220,140" opacity={0.08 + 0.08 * solid} seed="cbs" y={78} />
      {/* искра */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 52%, rgba(255,240,180,${spark}) 0%, rgba(255,210,80,${spark * 0.5}) 2%, rgba(255,200,60,0) ${8 + spark * 10}%)`,
          opacity: interpolate(t, [2.4, 3.2], [1, 0.2], clamp),
        }}
      />
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        {/* частицы, летящие к силуэтам */}
        <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 1 - solid * 0.6 }}>
          {pts.map((p, i) => {
            const pr = interpolate(t, [2.4 + p.delay, 4.6 + p.delay * 0.6], [0, 1], { ...clamp, easing: ease.inOut });
            if (t < 1.0) return null;
            const appear = interpolate(t, [1.0, 2.2], [0, 1], clamp);
            const sw = Math.sin(pr * Math.PI) * p.swirl;
            const x = p.sx + (p.tx - p.sx) * pr + sw;
            const y = p.sy + (p.ty - p.sy) * pr - sw * 0.3;
            const a = appear * (0.5 + 0.5 * pr);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: x - p.sz,
                  top: y - p.sz,
                  width: p.sz * 2,
                  height: p.sz * 2,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, rgba(255,236,150,${a}) 0%, rgba(255,200,60,${a * 0.4}) 45%, rgba(255,200,60,0) 70%)`,
                }}
              />
            );
          })}
        </AbsoluteFill>
        {/* проявление силуэтов */}
        {FIG_X.map((fx, i) => (
          <div key={i} style={{ position: "absolute", left: 960 + fx - H * 0.2, top: 800 - H, opacity: solid }}>
            <Silhouette pose="stand" height={H} rim="#FFE27A" rimStrength={1.2} />
            <div
              style={{
                position: "absolute",
                top: H + 18,
                width: H * 0.4,
                textAlign: "center",
                fontFamily: DISPLAY,
                fontSize: 30,
                letterSpacing: "0.1em",
                color: "#FFE9A0",
                opacity: interpolate(t, [5.6 + i * 0.12, 6.2 + i * 0.12], [0, 1], clamp),
              }}
            >
              {COPENHAGEN_2024.roster[i]}
            </div>
          </div>
        ))}
      </AbsoluteFill>
      <ParticleBackground mode="embers" count={50} seed="cbe" intensity={0.6} />
      <CinematicText text="2024" start={2.5} end={8.0} size={170} tone="yellow" top="22%" letterSpacing={0.2} />
      <CinematicText text="ОНИ ВЕРНУЛИСЬ" start={3.0} end={8.0} size={70} tone="white" top="34%" letterSpacing={0.3} weight={500} />
      <LightLeak color="255,215,110" intensity={0.3 * solid} y={60} />
    </AbsoluteFill>
  );
};

const ShotCopenhagen: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const zoom = lerpT(t, [0, 7.3], [1.0, 1.3], ease.cine);
  const lift = interpolate(t, [0.0, 0.8], [0.2, 1], { ...clamp, easing: ease.out });
  return (
    <AbsoluteFill>
      <Arena
        palette="gold"
        crowd={1}
        cam={{ x: Math.sin(t * 0.4) * 25, y: lerpT(t, [0, 7.3], [0, 90]), zoom }}
        stage={<TeamOnStage t={t} raise trophyLift={lift} rim="#FFE27A" />}
        screenText="CHAMPIONS"
        seed="cph"
        beams={8}
      />
      <ParticleBackground mode="confetti" count={160} seed="conf2" burstAt={0.1} />
      <ParticleBackground mode="gold" count={70} seed="cbg" />
      <LightLeak color="255,220,120" intensity={0.55} y={30} />
      <Grade color="#ffcc40" opacity={0.12} />
      <InfoCard start={0.35} end={4.3} kicker={COPENHAGEN_2024.result} title={COPENHAGEN_2024.event} detail={COPENHAGEN_2024.detail} tone="yellow" />
    </AbsoluteFill>
  );
};
