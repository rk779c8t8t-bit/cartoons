import React from "react";
import { interpolate } from "remotion";
import { clamp } from "../lib/time";

type Props = {
  size?: number;
  /** 0 — золото, 1 — холодный выцветший металл */
  coldness?: number;
  /** прогресс трещин 0..1 */
  crack?: number;
  shine?: number;
  style?: React.CSSProperties;
};

const CRACKS = [
  "M100 36 L96 58 L104 74 L92 96 L99 118 L88 140",
  "M104 74 L124 82 L132 104 L150 112",
  "M92 96 L70 104 L60 124 L44 128",
  "M99 118 L118 132 L114 152",
  "M60 50 L70 66 L64 80",
  "M140 44 L132 62 L142 76 L136 92",
  "M88 140 L96 160 L90 178",
  "M132 104 L128 124 L140 140",
];

/** Обобщённый чемпионский кубок (не копия реального трофея). */
export const Trophy: React.FC<Props> = ({ size = 520, coldness = 0, crack = 0, shine = 0.5, style }) => {
  const c = (gold: string, cold: string) => (coldness > 0.5 ? cold : gold);
  const g1 = c("#FFF3C4", "#D7E3EF");
  const g2 = c("#E9B949", "#7F95AD");
  const g3 = c("#7A4C0E", "#24313F");
  return (
    <svg width={size} height={size * 1.3} viewBox="0 0 200 260" style={{ overflow: "visible", ...style }}>
      <defs>
        <linearGradient id="tg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={g3} />
          <stop offset="0.28" stopColor={g2} />
          <stop offset={0.42 + shine * 0.1} stopColor={g1} />
          <stop offset="0.62" stopColor={g2} />
          <stop offset="1" stopColor={g3} />
        </linearGradient>
        <radialGradient id="tglow" cx="0.5" cy="0.35" r="0.6">
          <stop offset="0" stopColor={c("#FFD77A", "#8FB6E0")} stopOpacity="0.55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="90" rx="150" ry="140" fill="url(#tglow)" opacity={1 - coldness * 0.6} />
      {/* ручки */}
      <path d="M38 40 Q0 44 6 84 Q12 118 62 128" fill="none" stroke="url(#tg)" strokeWidth="9" />
      <path d="M162 40 Q200 44 194 84 Q188 118 138 128" fill="none" stroke="url(#tg)" strokeWidth="9" />
      {/* чаша */}
      <path d="M30 26 L170 26 Q170 120 112 150 L88 150 Q30 120 30 26 Z" fill="url(#tg)" />
      <ellipse cx="100" cy="26" rx="70" ry="9" fill={g1} opacity="0.85" />
      <ellipse cx="100" cy="27" rx="62" ry="6" fill={g3} opacity="0.7" />
      {/* ножка и база */}
      <path d="M90 150 L110 150 L106 190 L94 190 Z" fill="url(#tg)" />
      <ellipse cx="100" cy="190" rx="26" ry="6" fill="url(#tg)" />
      <path d="M62 204 L138 204 L146 246 L54 246 Z" fill="url(#tg)" />
      <rect x="50" y="244" width="100" height="10" fill={g3} />
      <rect x="70" y="214" width="60" height="18" fill="#000" opacity="0.35" />
      {/* трещины */}
      {crack > 0
        ? CRACKS.map((d, i) => {
            const p = interpolate(crack, [i * 0.08, i * 0.08 + 0.35], [0, 1], clamp);
            return (
              <g key={i}>
                <path d={d} fill="none" stroke="#000" strokeWidth={2.8} strokeDasharray="200" strokeDashoffset={200 * (1 - p)} />
                <path
                  d={d}
                  fill="none"
                  stroke={coldness > 0.5 ? "#BFE0FF" : "#FFF7D0"}
                  strokeWidth={0.9}
                  strokeOpacity={0.9}
                  strokeDasharray="200"
                  strokeDashoffset={200 * (1 - p)}
                  transform="translate(1,-0.5)"
                />
              </g>
            );
          })
        : null}
    </svg>
  );
};
