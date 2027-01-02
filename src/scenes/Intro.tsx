import React from "react";
import { AbsoluteFill, random } from "remotion";
import { E, clamp, lerp, prog, useT, useVertical, wobble } from "../components/anim";
import { INTRO, SCENES } from "../config/timings";
import { C, F } from "../config/theme";

const DEPTH = 20;
/** Геометрия удара: слева снизу → направо вверх */
const geo = (vertical: boolean) => {
  const W = vertical ? 1080 : 1920, H = vertical ? 1920 : 1080;
  const A = vertical ? { x: -120, y: 1310 } : { x: -120, y: 905 }, B = vertical ? { x: 1200, y: 610 } : { x: 2040, y: 175 };
  const yAt = (x: number) => A.y + ((x - A.x) / (B.x - A.x)) * (B.y - A.y);
  const l = -400, r = W + 400;
  return {
    W, H, A, ANG: Math.atan2(B.y - A.y, B.x - A.x), LEN: Math.hypot(B.x - A.x, B.y - A.y),
    TOP: `polygon(${l}px -400px, ${r}px -400px, ${r}px ${yAt(r)}px, ${l}px ${yAt(l)}px)`,
    BOT: `polygon(${l}px ${yAt(l)}px, ${r}px ${yAt(r)}px, ${r}px ${H + 420}px, ${l}px ${H + 420}px)`,
    /** в 9:16 слово на всю ширину и вытянуто по высоте */
    size: vertical ? 127 : 232, tall: vertical ? 2.7 : 1, half: vertical ? 54 : 47,
  };
};

/** Рваный мазок маркера */
const brush = (seed: string, half: number, LEN: number, n = 46) => {
  const up: string[] = [], dn: string[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = k * LEN, body = Math.min(1, k * 9 + 0.35) * (1 - Math.pow(k, 5) * 0.55);
    up.push(`${x},${-half * body * (0.82 + random(`${seed}u${i}`) * 0.3)}`);
    dn.unshift(`${x},${half * body * (0.82 + random(`${seed}d${i}`) * 0.3)}`);
  }
  return `M${up.join("L")}L${dn.join("L")}Z`;
};

const Strike: React.FC<{ p: number; t: number }> = ({ p, t }) => {
  const { W, H, A, ANG, LEN, half } = geo(useVertical());
  const MAIN = brush("m", half, LEN), CORE = brush("c", 15, LEN);
  const late = t - INTRO.strike;
  if (p <= 0) return null;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs><clipPath id="wipe"><rect x={-100} y={-400} width={(LEN + 200) * p} height={800} /></clipPath></defs>
      <g transform={`translate(${A.x},${A.y}) rotate(${(ANG * 180) / Math.PI})`}>
        <g clipPath="url(#wipe)">
          <path d={MAIN} fill="#5a0007" transform="translate(10,20)" />
          <path d={MAIN} fill={C.red} />
          <path d={CORE} fill="#ff7a6e" transform="translate(0,-14)" opacity={0.85} />
          {Array.from({ length: 16 }, (_, i) => {
            const y = (random(`l${i}`) - 0.5) * 120, x = random(`lx${i}`) * LEN * 0.7;
            return <rect key={i} x={x} y={y} width={LEN * (0.1 + random(`lw${i}`) * 0.4)} height={1.5 + random(`lh${i}`) * 5} fill={Math.abs(y) < 34 ? "#8f000c" : C.red} />;
          })}
        </g>
        {/* искры и брызги краски летят вдоль удара */}
        {late >= 0 && Array.from({ length: 80 }, (_, i) => {
          const k = random(`s${i}`), v = 300 + random(`v${i}`) * 1500, q = 1 - Math.exp(-late * 6);
          const s = (random(`z${i}`) * 15 + 3) * Math.max(0, 1 - late * 1.5);
          return <ellipse key={i} cx={k * LEN + v * q * 0.45} cy={(random(`y${i}`) - 0.5) * v * q + late * late * 500} rx={s * (1 + 3 * Math.exp(-late * 9))} ry={s} fill={i % 4 ? C.red : "#fff"} />;
        })}
      </g>
    </svg>
  );
};

const Title: React.FC<{ t: number }> = ({ t }) => {
  const { size, tall } = geo(useVertical());
  return (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1500 }}>
    <div style={{
      display: "flex", fontFamily: F.display, fontSize: size, lineHeight: 1, letterSpacing: "-0.03em", whiteSpace: "pre",
      transform: `rotateX(${lerp(16, 4, prog(t, 0.4, 1.6))}deg) rotateY(${lerp(-13, 5, prog(t, 0.4, 2.1))}deg) scale(${lerp(0.93, 1.02, prog(t, 0.4, 2.1))}) scaleY(${tall})`,
    }}>
      {INTRO.syllables.map((s, i) => {
        const at = s.at - 0.033, k = prog(t, at, at + 0.14, E.outExpo), on = t >= at, hit = clamp(1 - (t - at) / 0.25);
        const sweep = lerp(-60, 160, prog(t, 1.0, 1.6));
        return (
          <div key={i} style={{ position: "relative", opacity: on ? clamp((t - at) / 0.03 + 0.3) : 0, transform: `translateY(${lerp(i % 2 ? 120 : -120, 0, k)}px) scale(${lerp(3.2, 1, k)})`, filter: on && k < 0.9 ? `blur(${(1 - k) * 22}px)` : undefined }}>
            <div style={{ position: "absolute", inset: 0, color: "#2b0507", textShadow: Array.from({ length: DEPTH }, (_, d) => `${(d + 1) * 1.1}px ${(d + 1) * 1.7}px 0 rgb(${120 - d * 4},${8},${14})`).join(",") + `,0 0 90px rgba(255,40,50,${0.25 + hit * 0.6})` }}>{s.text}</div>
            <div style={{ position: "relative", color: "transparent", backgroundImage: `linear-gradient(105deg, transparent ${sweep - 14}%, rgba(255,255,255,.95) ${sweep}%, transparent ${sweep + 14}%), linear-gradient(180deg,#ffffff 12%,#d3d7e2 48%,#7d8496 52%,#f4f6fb 86%)`, WebkitBackgroundClip: "text", backgroundClip: "text", filter: hit > 0.02 ? `brightness(${1 + hit * 1.4})` : undefined }}>{s.text}</div>
          </div>
        );
      })}
    </div>
  </AbsoluteFill>
  );
};

/** СЦЕНА 1. «ДИНАСТИ…» → удар → слово разорвано по линии. */
export const Intro: React.FC = () => {
  const t = useT();
  const { ANG, TOP, BOT } = geo(useVertical());
  if (t >= SCENES.intro.to + 0.1) return null;
  const p = prog(t, INTRO.strike - 0.017, INTRO.strike + INTRO.strikeDuration);
  const shift = prog(t, INTRO.strike + 0.05, INTRO.strike + 0.16, E.outExpo) * 24;
  const tear = prog(t, INTRO.tear, SCENES.intro.to + 0.06, E.in);
  const nx = Math.sin(ANG), ny = -Math.cos(ANG), dx = Math.cos(ANG), dy = Math.sin(ANG);
  const push = 1 + prog(t, INTRO.strike, INTRO.tear) * 0.05 + tear * 0.25;
  const ember = clamp(t / 0.4);
  const half = (clip: string, s: number) => (
    <AbsoluteFill style={{ clipPath: clip, transform: `translate(${s * (dx * shift + nx * tear * 820)}px,${s * (dy * shift + ny * tear * 820)}px) rotate(${s * tear * -7}deg) scale(${push})` }}>
      <AbsoluteFill style={{ inset: -400, width: "auto", height: "auto", background: C.black }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 50% at 50% 52%, rgba(150,14,24,${0.5 * clamp((t - 0.42) * 2)}), transparent)` }} />
      {Array.from({ length: 50 }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: `${random(`e${i}`) * 100}%`, top: `${((random(`f${i}`) - t * (0.05 + random(`g${i}`) * 0.2) + 2) % 1) * 100}%`, width: 3 + random(`h${i}`) * 5, height: 3 + random(`h${i}`) * 5, borderRadius: 9, background: i % 3 ? "#ff4a3a" : "#ffd9b0", opacity: ember * (0.25 + 0.5 * Math.abs(wobble(t, `w${i}`, 6))), filter: "blur(1px)" }} />
      ))}
      <Title t={t} />
      <Strike p={p} t={t} />
    </AbsoluteFill>
  );
  return <>{half(BOT, -1)}{half(TOP, 1)}</>;
};
