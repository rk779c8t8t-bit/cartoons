import React from 'react';
import {C, H, W} from '../lib/theme';
import {rand} from '../lib/anim';

/** Animated flat-2D locations. Every background is full-frame SVG 1080×1920. */

const O = C.ink;
const Full: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute', inset: 0, ...style}}>{children}</svg>
);

export const Sky: React.FC<{top?: string; bottom?: string; stars?: boolean; t: number; moon?: boolean}> = ({top = C.night1, bottom = C.night2, stars = true, t, moon}) => (
  <Full>
    <defs>
      <linearGradient id={`sky${top}${bottom}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#sky${top}${bottom})`} />
    {stars && Array.from({length: 70}).map((_, i) => (
      <circle key={i} cx={rand(i) * W} cy={rand(i + 99) * 1100} r={1.5 + rand(i + 7) * 2.5} fill="#fff"
        opacity={0.25 + 0.6 * Math.abs(Math.sin(t * (0.6 + rand(i + 3)) + i))} />
    ))}
    {moon && <g><circle cx={820} cy={330} r={70} fill="#f3ecd0" opacity={0.95} /><circle cx={845} cy={315} r={14} fill="#ddd3b0" /><circle cx={800} cy={355} r={9} fill="#ddd3b0" /></g>}
  </Full>
);

/** Detroit-like night skyline with flickering windows; `pan` scrolls horizontally (px). */
export const City: React.FC<{t: number; pan?: number; horizon?: number; tint?: string; lit?: number}> = ({t, pan = 0, horizon = 1300, tint = '#22203a', lit = 0.45}) => {
  const layers = [
    {n: 12, w: 150, hMin: 300, hMax: 750, col: '#2b2946', speed: 0.3, seed: 1},
    {n: 10, w: 190, hMin: 220, hMax: 560, col: tint, speed: 0.6, seed: 50},
  ];
  return (
    <Full>
      {layers.map((L, li) => (
        <g key={li} transform={`translate(${-((pan * L.speed) % (L.n * L.w))},0)`}>
          {[0, 1].map((rep) => Array.from({length: L.n}).map((_, i) => {
            const bw = L.w * (0.7 + rand(i + L.seed) * 0.5);
            const bh = L.hMin + rand(i * 3 + L.seed) * (L.hMax - L.hMin);
            const bx = (i + rep * L.n) * L.w;
            const by = horizon - bh;
            const cols = Math.floor(bw / 38), rows = Math.floor(bh / 52);
            return (
              <g key={`${rep}-${i}`}>
                <rect x={bx} y={by} width={bw} height={bh + 10} fill={L.col} />
                {rand(i + 5) > 0.6 && <rect x={bx + bw / 2 - 4} y={by - 60} width={8} height={60} fill={L.col} />}
                {Array.from({length: cols * rows}).map((_, k) => {
                  const r = rand(k * 7 + i * 13 + L.seed);
                  if (r > lit) return null;
                  const on = Math.sin(t * 0.7 + k + i) > -0.9;
                  return <rect key={k} x={bx + 12 + (k % cols) * 38} y={by + 18 + Math.floor(k / cols) * 52} width={20} height={28}
                    fill={li === 0 ? '#e7b75a' : '#ffd36b'} opacity={on ? (li === 0 ? 0.45 : 0.85) : 0.1} />;
                })}
              </g>
            );
          }))}
        </g>
      ))}
    </Full>
  );
};

export const Street: React.FC<{t: number; pan?: number; y?: number; lamps?: boolean}> = ({pan = 0, y = 1380, lamps = true}) => (
  <Full>
    <rect x={0} y={y - 60} width={W} height={60} fill="#3b3a4a" />
    <rect x={0} y={y} width={W} height={H - y} fill="#2a2935" />
    <rect x={0} y={y - 66} width={W} height={10} fill="#4c4b5e" />
    {Array.from({length: 8}).map((_, i) => {
      const x = ((i * 300 - pan) % 2400 + 2400) % 2400 - 300;
      return <rect key={i} x={x} y={y + 210} width={160} height={18} rx={4} fill="#d9d5c8" opacity={0.7} />;
    })}
    {lamps && Array.from({length: 4}).map((_, i) => {
      const x = ((i * 520 - pan * 0.9) % 2080 + 2080) % 2080 - 200;
      return (
        <g key={'l' + i}>
          <polygon points={`${x + 40},${y - 520} ${x - 80},${y - 60} ${x + 160},${y - 60}`} fill="#ffe7a0" opacity={0.12} />
          <rect x={x + 34} y={y - 540} width={12} height={480} fill="#1f1e29" />
          <rect x={x + 10} y={y - 552} width={60} height={20} rx={8} fill="#1f1e29" />
          <circle cx={x + 40} cy={y - 530} r={12} fill="#ffe7a0" />
        </g>
      );
    })}
  </Full>
);

/** Concert / battle stage in the style of the reference (truss, colour lights, speakers, crowd lights). */
export const Stage: React.FC<{t: number; color?: string; floor?: number; crowd?: boolean; big?: boolean; beat?: number}> = ({t, color = C.purple, floor = 1420, crowd = true, big, beat = 2}) => {
  const lights = ['#ff5f6d', '#ffd166', '#5fd3ff', '#ffd166', '#ff5f6d', '#9b7bff'];
  return (
    <Full>
      <rect width={W} height={H} fill="#17131f" />
      <rect x={30} y={420} width={W - 60} height={floor - 420} fill={color} />
      <rect x={30} y={floor - 260} width={W - 60} height={260} fill="#000" opacity={0.15} />
      {/* back hills like the reference */}
      <path d={`M30,${floor - 210} L180,${floor - 300} L330,${floor - 230} L520,${floor - 320} L700,${floor - 220} L880,${floor - 300} L1050,${floor - 230} L1050,${floor} L30,${floor} Z`} fill="#000" opacity={0.18} />
      {/* light beams */}
      {[200, 540, 880].map((x, i) => (
        <polygon key={i} points={`${x},470 ${x - 140 + Math.sin(t * 1.3 + i) * 80},${floor} ${x + 140 + Math.sin(t * 1.3 + i) * 80},${floor}`} fill="#fff" opacity={0.07} />
      ))}
      {/* truss */}
      <rect x={20} y={410} width={W - 40} height={34} fill="#1d1b26" />
      <rect x={20} y={410} width={34} height={floor - 410} fill="#1d1b26" />
      <rect x={W - 54} y={410} width={34} height={floor - 410} fill="#1d1b26" />
      {lights.map((c, i) => {
        const on = Math.sin(t * Math.PI * beat + i * 1.3) > -0.3;
        return <g key={i}><circle cx={110 + i * 172} cy={466} r={16} fill={c} opacity={on ? 1 : 0.35} /><circle cx={110 + i * 172} cy={466} r={34} fill={c} opacity={on ? 0.25 : 0} /></g>;
      })}
      {/* speakers */}
      {[60, W - 200].map((x, i) => (
        <g key={i}>
          <rect x={x} y={floor - 330} width={140} height={330} rx={8} fill="#22212b" stroke="#111" strokeWidth={4} />
          <circle cx={x + 70} cy={floor - 250} r={44} fill="#15141b" />
          <circle cx={x + 70} cy={floor - 100} r={52} fill="#15141b" />
        </g>
      ))}
      <rect x={0} y={floor} width={W} height={60} fill="#3a2c3f" />
      <rect x={0} y={floor + 60} width={W} height={H - floor - 60} fill="#0e0c14" />
      {crowd && <CrowdRow t={t} y={floor + (big ? 120 : 200)} n={big ? 13 : 9} scale={big ? 1.2 : 1} phones />}
    </Full>
  );
};

export const CrowdRow: React.FC<{t: number; y: number; n?: number; scale?: number; phones?: boolean; color?: string; hands?: number}> = ({t, y, n = 9, scale = 1, phones, color = '#0b0a10', hands = 0.5}) => (
  <g>
    {Array.from({length: n}).map((_, i) => {
      const x = (i + 0.5) * (W / n) + (rand(i) - 0.5) * 30;
      const bob = Math.abs(Math.sin(t * Math.PI * 2 + i * 0.9)) * 12;
      const r = 46 * scale;
      const up = rand(i + 40) < hands;
      return (
        <g key={i} transform={`translate(${x},${y - bob})`}>
          {up && <rect x={r * 0.4} y={-r * 3.4} width={r * 0.4} height={r * 2.6} rx={r * 0.2} fill={color} transform={`rotate(${10 + Math.sin(t * 3 + i) * 8})`} />}
          {phones && up && rand(i + 3) > 0.4 && <rect x={r * 0.36} y={-r * 3.9} width={r * 0.5} height={r * 0.75} rx={5} fill="#cfe6ff" opacity={0.9} transform={`rotate(${10 + Math.sin(t * 3 + i) * 8})`} />}
          <circle cx={0} cy={-r * 1.3} r={r} fill={color} />
          <rect x={-r * 1.3} y={-r * 0.4} width={r * 2.6} height={r * 3} rx={r} fill={color} />
        </g>
      );
    })}
  </g>
);

export const CrowdLayer: React.FC<{t: number; y?: number; rows?: number}> = ({t, y = 1700, rows = 3}) => (
  <Full>
    {Array.from({length: rows}).map((_, r) => (
      <g key={r} opacity={1 - r * 0.25} transform={`translate(${r % 2 ? 40 : 0},${-r * 90})`}>
        <CrowdRow t={t + r * 0.3} y={y} n={10 + r * 2} scale={1 - r * 0.15} phones hands={0.6} color={r === 0 ? '#08070c' : '#141220'} />
      </g>
    )).reverse()}
  </Full>
);

/** Small-town houses (St. Joseph, Missouri) */
export const SmallTown: React.FC<{t: number; dusk?: boolean; litWindow?: number}> = ({t, dusk = true, litWindow = 0}) => {
  const houses = [
    {x: -40, w: 300, h: 260, roof: '#7b3b3b', wall: '#c9a27c'},
    {x: 300, w: 470, h: 360, roof: '#3e4b6b', wall: '#d8c3a0'},
    {x: 820, w: 300, h: 240, roof: '#5b4a3b', wall: '#a7b59a'},
  ];
  const ground = 1380;
  return (
    <Full>
      <defs>
        <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dusk ? '#2b2850' : '#7ec3e6'} /><stop offset="0.7" stopColor={dusk ? '#c86b5a' : '#e9f3f6'} /><stop offset="1" stopColor={dusk ? '#f2b06b' : '#ffffff'} />
        </linearGradient>
      </defs>
      <rect width={W} height={ground} fill="url(#dusk)" />
      {/* trees */}
      {[120, 700, 980].map((x, i) => (
        <g key={i} transform={`translate(${x},${ground - 380}) rotate(${Math.sin(t + i) * 1.2})`}>
          <rect x={-14} y={150} width={28} height={230} fill="#3a2a22" />
          <circle cx={0} cy={120} r={110} fill="#2f4a3a" /><circle cx={-60} cy={170} r={70} fill="#2a4234" /><circle cx={60} cy={170} r={70} fill="#2a4234" />
        </g>
      ))}
      {houses.map((h, i) => (
        <g key={i}>
          <rect x={h.x} y={ground - h.h} width={h.w} height={h.h} fill={h.wall} stroke={O} strokeWidth={6} />
          <polygon points={`${h.x - 30},${ground - h.h} ${h.x + h.w / 2},${ground - h.h - 170} ${h.x + h.w + 30},${ground - h.h}`} fill={h.roof} stroke={O} strokeWidth={6} strokeLinejoin="round" />
          <rect x={h.x + h.w / 2 - 40} y={ground - 150} width={80} height={150} fill="#5a3b2b" stroke={O} strokeWidth={5} />
          {[0.18, 0.72].map((p, k) => {
            const lit = i === 1 && k === 1 ? litWindow : 0.15;
            return (
              <g key={k}>
                <rect x={h.x + h.w * p - 45} y={ground - h.h + 60} width={90} height={90} fill="#ffd97a" opacity={0.25 + lit * 0.75} stroke={O} strokeWidth={5} />
                <line x1={h.x + h.w * p} y1={ground - h.h + 60} x2={h.x + h.w * p} y2={ground - h.h + 150} stroke={O} strokeWidth={4} />
              </g>
            );
          })}
        </g>
      ))}
      <rect x={0} y={ground} width={W} height={H - ground} fill="#3f5a3c" />
      <rect x={0} y={ground + 90} width={W} height={120} fill="#8a8578" />
      <rect x={0} y={ground + 210} width={W} height={H} fill="#2d3f2b" />
    </Full>
  );
};

/** Inside a small, poor house: wallpaper, window with night, bed, poster */
export const Room: React.FC<{t: number; wall?: string; night?: boolean; rain?: boolean; dark?: number}> = ({t, wall = '#5c4f6b', night = true, rain, dark = 0}) => (
  <Full>
    <rect width={W} height={H} fill={wall} />
    {Array.from({length: 14}).map((_, i) => <rect key={i} x={i * 80} y={0} width={36} height={1420} fill="#000" opacity={0.05} />)}
    {/* window */}
    <g>
      <rect x={640} y={380} width={320} height={380} fill={night ? '#1b1d36' : '#8fc7e6'} stroke={O} strokeWidth={10} />
      {night && Array.from({length: 10}).map((_, i) => <circle key={i} cx={660 + rand(i) * 280} cy={400 + rand(i + 9) * 200} r={3} fill="#fff" opacity={0.7} />)}
      {rain && Array.from({length: 26}).map((_, i) => {
        const yy = ((t * 900 + rand(i) * 380) % 380);
        return <line key={i} x1={650 + rand(i + 2) * 300} y1={380 + yy} x2={640 + rand(i + 2) * 300} y2={410 + yy} stroke="#9fb6d9" strokeWidth={3} opacity={0.7} />;
      })}
      <line x1={800} y1={380} x2={800} y2={760} stroke={O} strokeWidth={8} />
      <line x1={640} y1={570} x2={960} y2={570} stroke={O} strokeWidth={8} />
    </g>
    {/* poster */}
    <g transform="rotate(-4 220 560)">
      <rect x={110} y={420} width={220} height={290} fill="#d9cfb5" stroke={O} strokeWidth={6} />
      <circle cx={220} cy={520} r={60} fill="#2b2b33" /><circle cx={220} cy={520} r={16} fill="#c94b4b" />
      <rect x={140} y={620} width={160} height={16} fill="#2b2b33" /><rect x={160} y={650} width={120} height={12} fill="#2b2b33" />
    </g>
    <rect x={0} y={1420} width={W} height={H - 1420} fill="#3a2d27" />
    {Array.from({length: 8}).map((_, i) => <rect key={i} x={i * 140} y={1420} width={6} height={H} fill="#000" opacity={0.15} />)}
    <rect x={0} y={1410} width={W} height={16} fill="#2a201c" />
    {dark > 0 && <rect width={W} height={H} fill="#070814" opacity={dark} />}
  </Full>
);

/** Recording studio: acoustic panels, console, monitors, glass booth */
export const Studio: React.FC<{t: number; glow?: string}> = ({t, glow = '#5a3d8a'}) => (
  <Full>
    <rect width={W} height={H} fill="#2a2433" />
    {Array.from({length: 5}).map((_, c) => Array.from({length: 4}).map((_, r) => (
      <rect key={`${c}-${r}`} x={40 + c * 205} y={300 + r * 150} width={180} height={128} rx={8} fill={(c + r) % 2 ? '#3b3248' : '#352d42'} />
    )))}
    <rect x={260} y={330} width={560} height={420} rx={10} fill={glow} opacity={0.55} stroke={O} strokeWidth={10} />
    <rect x={260} y={330} width={560} height={420} rx={10} fill="none" stroke="#9a8fb2" strokeWidth={4} />
    <circle cx={540} cy={470} r={70} fill="#000" opacity={0.15} />
    {/* console */}
    <path d="M60,1180 L1020,1180 L1060,1420 L20,1420 Z" fill="#1f1c27" stroke={O} strokeWidth={8} />
    {Array.from({length: 22}).map((_, i) => {
      const lv = 0.5 + 0.5 * Math.sin(t * 5 + i * 0.7);
      return (
        <g key={i}>
          <rect x={110 + i * 39} y={1220} width={12} height={120} fill="#0f0e14" />
          <rect x={102 + i * 39} y={1220 + lv * 100} width={28} height={16} rx={3} fill="#cfcfd8" />
          <circle cx={116 + i * 39} cy={1205} r={6} fill={i % 3 ? '#5fd38a' : '#ffcf3f'} opacity={0.6 + lv * 0.4} />
        </g>
      );
    })}
    {/* monitors */}
    {[90, 860].map((x, i) => (
      <g key={i}><rect x={x} y={930} width={130} height={240} rx={10} fill="#16151c" stroke={O} strokeWidth={6} />
        <circle cx={x + 65} cy={1000} r={34} fill="#2a2933" /><circle cx={x + 65} cy={1105} r={40} fill="#2a2933" />
        <circle cx={x + 65} cy={1105} r={14 + Math.abs(Math.sin(t * 6)) * 5} fill="#3e3c4a" /></g>
    ))}
    <rect x={0} y={1420} width={W} height={H - 1420} fill="#191621" />
  </Full>
);

export const Rain: React.FC<{t: number; n?: number; opacity?: number}> = ({t, n = 80, opacity = 0.5}) => (
  <Full style={{pointerEvents: 'none'}}>
    {Array.from({length: n}).map((_, i) => {
      const x = rand(i) * (W + 200) - 100;
      const sp = 1400 + rand(i + 1) * 800;
      const y = ((t * sp + rand(i + 2) * H) % (H + 100)) - 100;
      return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 70} stroke="#a9c0e6" strokeWidth={3} opacity={opacity} />;
    })}
  </Full>
);

export const Spotlight: React.FC<{x?: number; opacity?: number; width?: number; color?: string; floor?: number}> = ({x = 540, opacity = 0.35, width = 360, color = '#fff6d8', floor = 1420}) => (
  <Full style={{pointerEvents: 'none'}}>
    <defs>
      <linearGradient id={`spot${color}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color} stopOpacity={0.9} /><stop offset="1" stopColor={color} stopOpacity={0.2} />
      </linearGradient>
    </defs>
    <polygon points={`${x - 40},0 ${x + 40},0 ${x + width / 2},${floor} ${x - width / 2},${floor}`} fill={`url(#spot${color})`} opacity={opacity} />
    <ellipse cx={x} cy={floor} rx={width / 2} ry={40} fill={color} opacity={opacity * 0.8} />
  </Full>
);

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.65}) => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)`}} />
);

/** subtle animated paper grain, like hand-made 2D animation */
export const Grain: React.FC<{t: number}> = ({t}) => {
  const f = Math.floor(t * 12) % 4;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.07, mixBlendMode: 'overlay'}}>
      <filter id={`grain${f}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f} /></filter>
      <rect width={W} height={H} filter={`url(#grain${f})`} />
    </svg>
  );
};
