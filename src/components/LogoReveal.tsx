import React from "react";
import { Img, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { ASSETS } from "../data/facts";
import { DISPLAY } from "../lib/fonts";
import { clamp, ease, FPS } from "../lib/time";

export type LogoTone = "yellow" | "gold" | "cold" | "white";

const BASE: Record<LogoTone, [string, string, string]> = {
  yellow: ["#FFF27A", "#FFE500", "#C99A00"],
  gold: ["#FFF0C2", "#E8B850", "#8A5A12"],
  cold: ["#D9E8F7", "#7FA3C8", "#2E4763"],
  white: ["#FFFFFF", "#D8DDE4", "#8D96A3"],
};

type MarkProps = {
  tone?: LogoTone;
  /** позиция блика 0..1 (или <0, чтобы спрятать) */
  sweep?: number;
  glow?: number;
  width?: number;
  showTagline?: boolean;
};

/**
 * Стилизованный словесный знак «NAVI» (не копия официального логотипа).
 * Если в ASSETS.officialLogo указан лицензионный файл — показывается он.
 */
export const LogoMark: React.FC<MarkProps> = ({ tone = "yellow", sweep = -1, glow = 0.6, width = 900, showTagline = true }) => {
  const [hi, mid, lo] = BASE[tone];
  const sp = sweep * 140 - 20;
  const fill =
    sweep >= 0
      ? `linear-gradient(105deg, ${mid} 0%, ${mid} ${sp - 10}%, #FFFFFF ${sp}%, ${mid} ${sp + 10}%, ${lo} 100%)`
      : `linear-gradient(180deg, ${hi} 0%, ${mid} 45%, ${lo} 100%)`;
  const glowCss = `drop-shadow(0 0 ${30 * glow}px ${mid}88) drop-shadow(0 0 ${80 * glow}px ${mid}44)`;

  if (ASSETS.officialLogo) {
    return (
      <div style={{ width, display: "flex", justifyContent: "center", filter: glowCss }}>
        <Img src={staticFile(ASSETS.officialLogo)} style={{ width: width * 0.7 }} />
      </div>
    );
  }

  const fs = width * 0.3;
  return (
    <div style={{ width, display: "flex", flexDirection: "column", alignItems: "center", filter: glowCss }}>
      <div style={{ display: "flex", alignItems: "center", gap: width * 0.04 }}>
        <svg width={fs * 0.82} height={fs * 0.82} viewBox="0 0 100 100">
          <defs>
            <linearGradient id={`lg-${tone}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={hi} />
              <stop offset="0.5" stopColor={mid} />
              <stop offset="1" stopColor={lo} />
            </linearGradient>
          </defs>
          <path d="M50 3 L97 50 L50 97 L3 50 Z" fill="none" stroke={`url(#lg-${tone})`} strokeWidth="6" />
          <path d="M50 22 L78 50 L50 78 L22 50 Z" fill={`url(#lg-${tone})`} />
          <path d="M50 36 L64 50 L50 64 L36 50 Z" fill="#050505" />
          <rect x="0" y="47.5" width="100" height="5" fill="#050505" />
        </svg>
        <div
          style={{
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: fs,
            lineHeight: 0.9,
            letterSpacing: "0.06em",
            backgroundImage: fill,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          NAVI
        </div>
      </div>
      {showTagline ? (
        <div
          style={{
            marginTop: width * 0.03,
            fontFamily: DISPLAY,
            fontWeight: 300,
            fontSize: width * 0.034,
            letterSpacing: "0.9em",
            color: hi,
            opacity: 0.75,
            paddingLeft: "0.9em",
          }}
        >
          NATUS VINCERE
        </div>
      ) : null}
    </div>
  );
};

type RevealProps = {
  /** локальные секунды */
  appearAt: number;
  sweepAt?: number;
  tone?: LogoTone;
  width?: number;
  scaleFrom?: number;
  scaleTo?: number;
  scaleDur?: number;
  flicker?: boolean;
  showTagline?: boolean;
};

/** Проявление логотипа: мерцание «включения», медленный наезд, световой блик. */
export const LogoReveal: React.FC<RevealProps> = ({
  appearAt,
  sweepAt = appearAt + 2,
  tone = "yellow",
  width = 900,
  scaleFrom = 0.9,
  scaleTo = 1.1,
  scaleDur = 5,
  flicker = true,
  showTagline = true,
}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const lt = t - appearAt;
  if (lt < 0) return null;
  let opacity = interpolate(lt, [0, 1.2], [0, 1], { ...clamp, easing: ease.out });
  if (flicker && lt < 0.6) opacity *= random(`fl${frame}`) > 0.45 ? 1 : 0.15;
  const scale = interpolate(lt, [0, scaleDur], [scaleFrom, scaleTo], { ...clamp, easing: ease.cine });
  const sweep = interpolate(t, [sweepAt, sweepAt + 1.4], [0, 1], clamp);
  const glow = 0.35 + 0.5 * interpolate(t, [sweepAt, sweepAt + 0.7, sweepAt + 1.6], [0, 1, 0.4], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: `translate(-50%,-50%) scale(${scale})`,
        opacity,
      }}
    >
      <LogoMark tone={tone} sweep={t >= sweepAt && t <= sweepAt + 1.4 ? sweep : -1} glow={glow} width={width} showTagline={showTagline} />
    </div>
  );
};
