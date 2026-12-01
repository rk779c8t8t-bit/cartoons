import React from 'react';
import {C, H, W} from '../lib/theme';
import {rand} from '../lib/anim';

export type ShotProps = {t: number; a: number; b: number};
export type ShotFn = React.FC<ShotProps>;

const O = C.ink;

/** Rotating comic-book burst behind a subject */
export const Rays: React.FC<{t: number; c1?: string; c2?: string; cx?: number; cy?: number; n?: number; speed?: number}> = ({t, c1 = '#2a1f45', c2 = '#3b2a60', cx = 540, cy = 900, n = 18, speed = 12}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    <rect width={W} height={H} fill={c1} />
    <g transform={`translate(${cx},${cy}) rotate(${t * speed})`}>
      {Array.from({length: n}).map((_, i) => {
        const a1 = (i / n) * Math.PI * 2, a2 = ((i + 0.5) / n) * Math.PI * 2;
        return <polygon key={i} points={`0,0 ${Math.cos(a1) * 2400},${Math.sin(a1) * 2400} ${Math.cos(a2) * 2400},${Math.sin(a2) * 2400}`} fill={c2} />;
      })}
    </g>
  </svg>
);

export const Smoke: React.FC<{t: number; at: number; x: number; y: number; color?: string; size?: number}> = ({t, at, x, y, color = '#d9d6e6', size = 1}) => {
  const k = t - at;
  if (k < 0 || k > 1.6) return null;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, zIndex: 8}}>
      {Array.from({length: 12}).map((_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        const d = (60 + k * 260) * size;
        return <circle key={i} cx={x + Math.cos(ang) * d} cy={y + Math.sin(ang) * d * 0.6} r={(90 - k * 40) * size} fill={color} opacity={Math.max(0, 0.9 - k * 0.6)} stroke={O} strokeWidth={5} strokeOpacity={Math.max(0, 0.6 - k * 0.5)} />;
      })}
    </svg>
  );
};

export const Confetti: React.FC<{t: number; at: number; n?: number}> = ({t, at, n = 60}) => {
  const k = t - at;
  if (k < 0) return null;
  const cols = ['#ffcf3f', '#ff3b3b', '#5fd3ff', '#9b7bff', '#ffffff', '#5fd38a'];
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, zIndex: 9, pointerEvents: 'none'}}>
      {Array.from({length: n}).map((_, i) => {
        const x = rand(i) * W + Math.sin(k * 3 + i) * 40;
        const y = -60 + k * (500 + rand(i + 5) * 500) - rand(i + 9) * 300;
        return <rect key={i} x={x} y={y} width={18} height={28} fill={cols[i % cols.length]} transform={`rotate(${k * 300 + i * 40} ${x + 9} ${y + 14})`} />;
      })}
    </svg>
  );
};

export const CameraFlashes: React.FC<{t: number; from: number; to: number; n?: number}> = ({t, from, to, n = 10}) => {
  if (t < from || t > to) return null;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, zIndex: 12, pointerEvents: 'none'}}>
      {Array.from({length: n}).map((_, i) => {
        const at = from + rand(i) * (to - from);
        const k = (t - at) / 0.18;
        if (k < 0 || k > 1) return null;
        const x = 80 + rand(i + 3) * (W - 160), y = 300 + rand(i + 7) * 1100;
        return <g key={i} opacity={1 - k}><circle cx={x} cy={y} r={30 + k * 120} fill="#fff" opacity={0.5} />
          <polygon points={`${x},${y - 90} ${x + 14},${y - 14} ${x + 90},${y} ${x + 14},${y + 14} ${x},${y + 90} ${x - 14},${y + 14} ${x - 90},${y} ${x - 14},${y - 14}`} fill="#fff" /></g>;
      })}
    </svg>
  );
};

export const Sparkles: React.FC<{t: number; n?: number; color?: string; area?: [number, number, number, number]}> = ({t, n = 20, color = '#ffe7a0', area = [0, 300, W, 1300]}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    {Array.from({length: n}).map((_, i) => {
      const x = area[0] + rand(i) * area[2], y = area[1] + rand(i + 11) * area[3];
      const s = Math.max(0, Math.sin(t * 2.5 + i * 1.7)) * (10 + rand(i + 2) * 14);
      return <polygon key={i} points={`${x},${y - s * 2} ${x + s * 0.4},${y - s * 0.4} ${x + s * 2},${y} ${x + s * 0.4},${y + s * 0.4} ${x},${y + s * 2} ${x - s * 0.4},${y + s * 0.4} ${x - s * 2},${y} ${x - s * 0.4},${y - s * 0.4}`} fill={color} />;
    })}
  </svg>
);

export const Layer: React.FC<{children: React.ReactNode; z?: number; style?: React.CSSProperties}> = ({children, z = 1, style}) => (
  <div style={{position: 'absolute', inset: 0, zIndex: z, ...style}}>{children}</div>
);
