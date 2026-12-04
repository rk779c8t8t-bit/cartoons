import React from "react";
import { random } from "remotion";

/** Игровое место: монитор + кресло (вид со спины или спереди). */
export const GamingDesk: React.FC<{
  x: number;
  y: number;
  scale?: number;
  screenOn?: number; // 0..1
  screenColor?: string;
  chair?: boolean;
}> = ({ x, y, scale = 1, screenOn = 0, screenColor = "110,170,255", chair = true }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `scale(${scale})`, transformOrigin: "50% 100%" }}>
    <svg width="360" height="420" viewBox="0 0 360 420" style={{ overflow: "visible" }}>
      {/* свечение экрана */}
      <defs>
        <radialGradient id={`sg-${x}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={`rgb(${screenColor})`} stopOpacity={0.35 * screenOn} />
          <stop offset="1" stopColor={`rgb(${screenColor})`} stopOpacity="0" />
        </radialGradient>
      </defs>
      {screenOn > 0 ? <ellipse cx="180" cy="110" rx="300" ry="220" fill={`url(#sg-${x})`} /> : null}
      {/* монитор */}
      <rect x="40" y="30" width="280" height="160" rx="6" fill="#0b0d11" stroke="#1d222b" strokeWidth="4" />
      <rect x="50" y="40" width="260" height="140" fill={screenOn > 0 ? `rgba(${screenColor},${0.55 * screenOn})` : "#030405"} />
      <rect x="170" y="190" width="20" height="40" fill="#0b0d11" />
      <rect x="120" y="228" width="120" height="8" fill="#0b0d11" />
      {/* стол */}
      <rect x="-40" y="236" width="440" height="14" fill="#07080a" />
      <rect x="-30" y="250" width="12" height="170" fill="#050607" />
      <rect x="378" y="250" width="12" height="170" fill="#050607" />
      {chair ? (
        <g>
          <path d="M110 150 Q180 120 250 150 L262 330 Q180 350 98 330 Z" fill="#0a0b0e" />
          <path d="M110 150 Q180 120 250 150" fill="none" stroke={`rgba(${screenColor},0.35)`} strokeWidth="3" />
          <rect x="120" y="330" width="120" height="22" rx="8" fill="#08090b" />
          <rect x="174" y="352" width="12" height="50" fill="#060607" />
          <path d="M130 410 L180 400 L230 410" stroke="#060607" strokeWidth="8" fill="none" />
        </g>
      ) : null}
    </svg>
  </div>
);

/** Ряд игровых мест; мониторы гаснут по одному после offFrom. */
export const DeskRow: React.FC<{ t: number; offFrom?: number; cold?: boolean; count?: number }> = ({ t, offFrom = 0.5, cold = true, count = 5 }) => (
  <>
    {new Array(count).fill(0).map((_, i) => {
      const offAt = offFrom + i * 0.45 + random(`off${i}`) * 0.2;
      const flick = t > offAt - 0.25 && t < offAt ? (random(`fl${Math.floor(t * 30)}${i}`) > 0.5 ? 1 : 0.2) : 1;
      const on = t < offAt ? 0.8 * flick : 0;
      return (
        <GamingDesk key={i} x={-80 + i * 420} y={420} scale={1.05} screenOn={on} screenColor={cold ? "110,170,255" : "255,200,120"} />
      );
    })}
  </>
);
