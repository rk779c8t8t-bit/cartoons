import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { DISPLAY } from "../lib/fonts";
import { FPS } from "../lib/time";

export type ArenaPalette = "gold" | "cold" | "dim";

export type Cam = { x: number; y: number; zoom: number; rot?: number };

type Props = {
  palette?: ArenaPalette;
  /** 0 — пустой зал (кресла), 1 — полный зал */
  crowd?: number;
  cam?: Cam;
  stage?: React.ReactNode;
  screenText?: string;
  beams?: number;
  /** 0..1 — сколько света на сцене */
  light?: number;
  seed?: string;
};

const PAL = {
  gold: { sky: "#3a2406", key: "255,200,110", beam: "255,214,140", screen: ["#2a1600", "#7a4a08"], crowd: "#050403" },
  cold: { sky: "#0b1a2c", key: "120,170,240", beam: "150,190,255", screen: ["#03070d", "#0d2238"], crowd: "#020305" },
  dim: { sky: "#07090d", key: "140,160,190", beam: "170,190,220", screen: ["#020304", "#080b10"], crowd: "#020203" },
};

/** Слой с parallax-смещением относительно «камеры». */
const Layer: React.FC<{ cam: Cam; depth: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  cam,
  depth,
  children,
  style,
}) => (
  <AbsoluteFill
    style={{
      transform: `translate(${cam.x * depth}px, ${cam.y * depth}px) scale(${1 + (cam.zoom - 1) * depth}) rotate(${(cam.rot ?? 0) * depth}deg)`,
      transformOrigin: "50% 55%",
      ...style,
    }}
  >
    {children}
  </AbsoluteFill>
);

/**
 * Процедурная киберспортивная арена: фермы, LED-кольцо, трибуны,
 * лучи прожекторов, сцена с LED-экраном, толпа на переднем плане.
 * Каждый слой двигается со своей «глубиной» — так получается parallax.
 */
export const Arena: React.FC<Props> = ({
  palette = "gold",
  crowd = 1,
  cam = { x: 0, y: 0, zoom: 1 },
  stage,
  screenText = "NAVI",
  beams = 6,
  light = 1,
  seed = "arena",
}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const P = PAL[palette];

  const stands = useMemo(
    () =>
      new Array(260).fill(0).map((_, i) => ({
        x: random(`${seed}sx${i}`),
        y: random(`${seed}sy${i}`),
        ph: random(`${seed}sp${i}`) * 6.28,
        lit: random(`${seed}sl${i}`),
      })),
    [seed],
  );

  const rows = useMemo(
    () =>
      [0, 1, 2, 3].map((r) => {
        const scale = 0.75 + r * 0.42;
        const spacing = 62 * scale;
        const n = Math.ceil(2300 / spacing);
        return {
          r,
          scale,
          y: 790 + r * 78,
          people: new Array(n).fill(0).map((_, i) => ({
            x: -190 + i * spacing + (random(`${seed}cx${r}${i}`) - 0.5) * spacing * 0.5,
            ph: random(`${seed}cp${r}${i}`) * 6.28,
            arms: random(`${seed}ca${r}${i}`),
            h: 0.85 + random(`${seed}ch${r}${i}`) * 0.3,
            speed: 3 + random(`${seed}cs${r}${i}`) * 3,
          })),
        };
      }),
    [seed],
  );

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {/* небо купола */}
      <Layer cam={cam} depth={0.15}>
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse 70% 55% at 50% 38%, ${P.sky} 0%, #000 75%)`,
            opacity: 0.6 + 0.4 * light,
          }}
        />
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          {/* фермы */}
          {new Array(9).fill(0).map((_, i) => (
            <line key={i} x1={-200 + i * 290} y1={0} x2={960 + (i - 4) * 60} y2={250} stroke="#1a1a1a" strokeWidth="3" />
          ))}
          <ellipse cx="960" cy="235" rx="760" ry="70" fill="none" stroke={`rgba(${P.key},${0.35 * light})`} strokeWidth="5" />
          <ellipse cx="960" cy="235" rx="760" ry="70" fill="none" stroke={`rgba(${P.key},${0.12 * light})`} strokeWidth="24" />
        </svg>
      </Layer>

      {/* верхние трибуны с огоньками */}
      <Layer cam={cam} depth={0.3}>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <path d="M-200 300 L760 420 L760 640 L-200 700 Z" fill="#06060a" />
          <path d="M2120 300 L1160 420 L1160 640 L2120 700 Z" fill="#06060a" />
          {stands.map((s, i) => {
            const left = i % 2 === 0;
            const x = left ? -180 + s.x * 920 : 1180 + s.x * 920;
            const yTop = left ? 300 + (x + 200) * 0.125 : 300 + (2120 - x) * 0.125;
            const y = yTop + 10 + s.y * (640 - yTop - 10);
            const on = crowd > 0.3 && s.lit < 0.45 * crowd;
            const tw = on ? 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + s.ph)) : 0;
            return <circle key={i} cx={x} cy={y} r={on ? 2.2 : 1.4} fill={on ? `rgba(255,255,240,${tw})` : `rgba(${P.key},0.08)`} />;
          })}
        </svg>
      </Layer>

      {/* лучи прожекторов */}
      <Layer cam={cam} depth={0.4} style={{ mixBlendMode: "screen" }}>
        {new Array(beams).fill(0).map((_, i) => {
          const x = 260 + (i * 1400) / Math.max(1, beams - 1);
          const ang = Math.sin(t * 0.6 + i * 1.7) * 18 + (i < beams / 2 ? 12 : -12);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x - 90,
                top: 200,
                width: 180,
                height: 900,
                transformOrigin: "50% 0%",
                transform: `rotate(${ang}deg)`,
                background: `linear-gradient(180deg, rgba(${P.beam},${0.42 * light}) 0%, rgba(${P.beam},${0.12 * light}) 45%, rgba(${P.beam},0) 85%)`,
                clipPath: "polygon(44% 0, 56% 0, 100% 100%, 0 100%)",
              }}
            />
          );
        })}
      </Layer>

      {/* сцена и LED-экран */}
      <Layer cam={cam} depth={0.55}>
        <div
          style={{
            position: "absolute",
            left: 460,
            top: 300,
            width: 1000,
            height: 330,
            background: `linear-gradient(180deg, ${P.screen[1]} 0%, ${P.screen[0]} 100%)`,
            boxShadow: `0 0 120px rgba(${P.key},${0.35 * light}), inset 0 0 60px rgba(0,0,0,0.8)`,
            border: `2px solid rgba(${P.key},${0.4 * light})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 190,
              letterSpacing: "0.12em",
              color: `rgba(${P.key},${0.55 * light})`,
              textShadow: `0 0 40px rgba(${P.key},${0.7 * light})`,
            }}
          >
            {screenText}
          </div>
          {/* пиксельная сетка LED */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: "linear-gradient(rgba(0,0,0,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.35) 1px, transparent 1px)",
              backgroundSize: "6px 6px",
            }}
          />
        </div>
        {/* пол сцены */}
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <defs>
            <linearGradient id={`floor-${palette}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={`rgba(${P.key},${0.25 * light})`} />
              <stop offset="1" stopColor="#000" />
            </linearGradient>
          </defs>
          <path d="M360 690 L1560 690 L1800 800 L120 800 Z" fill={`url(#floor-${palette})`} />
          <rect x="120" y="798" width="1680" height="5" fill={`rgba(${P.key},${0.7 * light})`} />
          <rect x="120" y="792" width="1680" height="18" fill={`rgba(${P.key},${0.15 * light})`} />
        </svg>
        <AbsoluteFill>{stage}</AbsoluteFill>
      </Layer>

      {/* дымка */}
      <Layer cam={cam} depth={0.6}>
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse 60% 25% at ${50 + Math.sin(t * 0.2) * 8}% 70%, rgba(${P.key},${0.16 * light}) 0%, rgba(0,0,0,0) 70%)`,
          }}
        />
      </Layer>

      {/* толпа / пустые кресла на переднем плане */}
      {rows.map((row) => (
        <Layer key={row.r} cam={cam} depth={0.75 + row.r * 0.18} style={{ filter: row.r === 3 ? "blur(3px)" : undefined }}>
          <svg width="1920" height="1080" style={{ position: "absolute", overflow: "visible" }}>
            {row.people.map((p, i) => {
              if (crowd <= 0.05) {
                // пустые кресла
                const sw = 46 * row.scale;
                return (
                  <g key={i} transform={`translate(${p.x}, ${row.y})`}>
                    <rect x={-sw / 2} y={-sw * 0.9} width={sw} height={sw * 1.3} rx={sw * 0.18} fill="#0b0e13" />
                    <rect x={-sw / 2} y={-sw * 0.9} width={sw} height={3} fill={`rgba(${P.key},0.18)`} />
                  </g>
                );
              }
              const bob = Math.abs(Math.sin(t * p.speed + p.ph)) * 10 * crowd * row.scale;
              const s = row.scale * p.h;
              const armsUp = p.arms < 0.45 * crowd;
              const armSwing = Math.sin(t * p.speed * 0.8 + p.ph) * 12;
              return (
                <g key={i} transform={`translate(${p.x}, ${row.y - bob}) scale(${s})`}>
                  {armsUp ? (
                    <>
                      <path d={`M-20 -4 L${-34 + armSwing * 0.3} -78 L${-26 + armSwing * 0.3} -80 L-10 -8 Z`} fill={P.crowd} />
                      <path d={`M20 -4 L${34 + armSwing * 0.3} -78 L${26 + armSwing * 0.3} -80 L10 -8 Z`} fill={P.crowd} />
                    </>
                  ) : null}
                  <ellipse cx="0" cy="-30" rx="15" ry="18" fill={P.crowd} />
                  <path d="M-30 20 Q-30 -8 0 -10 Q30 -8 30 20 L30 120 L-30 120 Z" fill={P.crowd} />
                  <path d="M-12 -45 Q0 -50 12 -45" stroke={`rgba(${P.key},${0.35 * light})`} strokeWidth="2.5" fill="none" />
                </g>
              );
            })}
          </svg>
        </Layer>
      ))}
    </AbsoluteFill>
  );
};
