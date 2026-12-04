import React from "react";

export type Pose = "stand" | "raise" | "headDown" | "seatedBack";

const BODY: Record<Exclude<Pose, "seatedBack">, string> = {
  stand:
    "M62 108 Q100 96 138 108 L162 124 Q172 130 172 145 L178 280 Q179 292 170 292 L164 292 L156 175 L150 175 L148 300 L146 490 L112 490 L104 320 L96 320 L88 490 L54 490 L52 300 L50 175 L44 175 L36 292 L30 292 Q21 292 22 280 L28 145 Q28 130 38 124 Z",
  raise:
    "M62 108 Q100 96 138 108 L150 112 L170 40 Q174 28 184 32 Q192 36 188 48 L166 130 L152 180 L148 300 L146 490 L112 490 L104 320 L96 320 L88 490 L54 490 L52 300 L48 180 L34 130 L12 48 Q8 36 16 32 Q26 28 30 40 L50 112 Z",
  headDown:
    "M58 118 Q100 104 142 118 L162 134 Q172 140 172 155 L176 280 Q177 292 168 292 L162 292 L156 185 L150 185 L148 300 L146 490 L112 490 L104 320 L96 320 L88 490 L54 490 L52 300 L50 185 L44 185 L38 292 L32 292 Q23 292 24 280 L28 155 Q28 140 38 134 Z",
};

type Props = {
  pose?: Pose;
  height?: number;
  color?: string;
  rim?: string;
  rimStrength?: number;
  style?: React.CSSProperties;
};

/**
 * Обобщённый силуэт игрока. Намеренно без лиц и черт конкретных людей —
 * это художественный образ, а не изображение реального человека.
 */
export const Silhouette: React.FC<Props> = ({ pose = "stand", height = 420, color = "#050505", rim = "#FFD98A", rimStrength = 1, style }) => {
  const w = height * 0.4;
  if (pose === "seatedBack") {
    return (
      <svg width={height * 0.8} height={height} viewBox="0 0 320 400" style={{ overflow: "visible", ...style }}>
        <ellipse cx="160" cy="70" rx="40" ry="46" fill={color} />
        {/* наушники */}
        <path d="M112 72 Q112 18 160 16 Q208 18 208 72" fill="none" stroke={color} strokeWidth="12" />
        <rect x="104" y="60" width="18" height="34" rx="8" fill={color} />
        <rect x="198" y="60" width="18" height="34" rx="8" fill={color} />
        {/* спинка кресла и плечи */}
        <path d="M70 150 Q160 110 250 150 L262 400 L58 400 Z" fill={color} />
        <path d="M95 120 Q160 92 225 120 L240 175 L80 175 Z" fill={color} />
        <path
          d="M70 150 Q160 110 250 150"
          fill="none"
          stroke={rim}
          strokeOpacity={0.5 * rimStrength}
          strokeWidth="3"
        />
        <path d="M120 70 Q120 28 160 24 Q200 28 200 70" fill="none" stroke={rim} strokeOpacity={0.45 * rimStrength} strokeWidth="3" />
      </svg>
    );
  }
  const headY = pose === "headDown" ? 82 : 60;
  const headX = 100;
  return (
    <svg
      width={w}
      height={height}
      viewBox="0 0 200 500"
      style={{
        overflow: "visible",
        filter: `drop-shadow(0 0 ${6 * rimStrength}px ${rim}) drop-shadow(0 0 ${22 * rimStrength}px ${rim}66)`,
        ...style,
      }}
    >
      <ellipse cx={headX} cy={headY} rx="30" ry="35" fill={color} stroke={rim} strokeOpacity={0.45 * rimStrength} strokeWidth={2.5} />
      <rect x="88" y={headY + 25} width="24" height="22" fill={color} />
      <path d={BODY[pose]} fill={color} stroke={rim} strokeOpacity={0.45 * rimStrength} strokeWidth={2.5} />
    </svg>
  );
};

/** Профиль головы в наушниках, подсвеченный монитором (без черт лица). */
export const ProfileHead: React.FC<{ size?: number; rim?: string; flip?: boolean; down?: number }> = ({
  size = 600,
  rim = "#6FB2FF",
  flip = false,
  down = 0,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 300 300"
    style={{ transform: `${flip ? "scaleX(-1)" : ""} rotate(${down}deg)`, overflow: "visible" }}
  >
    <defs>
      <linearGradient id="rimg" x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stopColor={rim} stopOpacity="0.9" />
        <stop offset="0.12" stopColor={rim} stopOpacity="0.15" />
        <stop offset="0.3" stopColor="#000" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path
      id="head"
      d="M150 40 Q215 40 228 100 Q232 118 238 128 L252 150 Q256 158 246 160 L238 162 Q240 178 234 186 Q238 196 230 200 Q232 214 220 218 Q200 222 188 218 L184 250 L190 300 L70 300 L86 240 Q66 214 66 160 Q66 40 150 40 Z"
      fill="#030406"
    />
    <path
      d="M150 40 Q215 40 228 100 Q232 118 238 128 L252 150 Q256 158 246 160 L238 162 Q240 178 234 186 Q238 196 230 200 Q232 214 220 218 Q200 222 188 218 L184 250 L190 300 L70 300 L86 240 Q66 214 66 160 Q66 40 150 40 Z"
      fill="url(#rimg)"
    />
    <path d="M150 40 Q215 40 228 100 Q232 118 238 128 L252 150" fill="none" stroke={rim} strokeWidth="2.5" strokeOpacity="0.85" />
    {/* наушники */}
    <path d="M92 120 Q110 30 190 46" fill="none" stroke="#08090c" strokeWidth="16" strokeLinecap="round" />
    <ellipse cx="120" cy="150" rx="34" ry="44" fill="#0a0c10" />
    <ellipse cx="120" cy="150" rx="34" ry="44" fill="none" stroke={rim} strokeOpacity="0.35" strokeWidth="2" />
    <path d="M140 178 Q190 210 226 196" fill="none" stroke="#0a0c10" strokeWidth="6" />
  </svg>
);
