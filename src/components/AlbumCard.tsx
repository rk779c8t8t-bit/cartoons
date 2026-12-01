import React from 'react';
import {C, FONT, MARKER} from '../lib/theme';
import {clamp, pop} from '../lib/anim';

/**
 * Stylised album cards. These are ORIGINAL illustrations that only carry the album title and year —
 * they intentionally do not reproduce the real cover art.
 */
export type AlbumId = 'infinite' | 'sslp' | 'mmlp' | 'show' | 'recovery' | 'mmlp2' | 'revival' | 'kamikaze' | 'mtbmb' | 'tdoss' | 'lose' | 'rapgod';

const ALB: Record<AlbumId, {title: string; year: string; bg: string; fg: string}> = {
  infinite: {title: 'INFINITE', year: '1996', bg: '#2f5a4a', fg: '#f3e7c4'},
  sslp: {title: 'THE SLIM SHADY LP', year: '1999', bg: '#3a4f9a', fg: '#ffe07a'},
  mmlp: {title: 'THE MARSHALL MATHERS LP', year: '2000', bg: '#b99a6a', fg: '#2a1f18'},
  show: {title: 'THE EMINEM SHOW', year: '2002', bg: '#8e1f2b', fg: '#ffe7b0'},
  recovery: {title: 'RECOVERY', year: '2010', bg: '#d9d4c4', fg: '#1d1b26'},
  mmlp2: {title: 'THE MARSHALL MATHERS LP 2', year: '2013', bg: '#2a3350', fg: '#ffd36b'},
  revival: {title: 'REVIVAL', year: '2017', bg: '#e8e2d4', fg: '#1f3a6b'},
  kamikaze: {title: 'KAMIKAZE', year: '2018', bg: '#8fb6cf', fg: '#1d1b26'},
  mtbmb: {title: 'MUSIC TO BE MURDERED BY', year: '2020', bg: '#1d1b22', fg: '#e94b4b'},
  tdoss: {title: 'THE DEATH OF SLIM SHADY', year: '2024', bg: '#3c3a45', fg: '#f2f0ea'},
  lose: {title: 'LOSE YOURSELF', year: '2002', bg: '#2b2733', fg: '#ffcf3f'},
  rapgod: {title: 'RAP GOD', year: '2013', bg: '#14141a', fg: '#ffcf3f'},
};

const Art: React.FC<{id: AlbumId}> = ({id}) => {
  const O = C.ink;
  switch (id) {
    case 'infinite':
      return <path d="M60,100 C60,60 110,60 150,100 C190,140 240,140 240,100 C240,60 190,60 150,100 C110,140 60,140 60,100 Z" fill="none" stroke="#f3e7c4" strokeWidth={16} />;
    case 'sslp':
      return (<g><circle cx={150} cy={100} r={70} fill="#ffe07a" stroke={O} strokeWidth={6} />
        <path d="M110,115 Q150,160 195,105 Q150,128 110,115 Z" fill="#fff" stroke={O} strokeWidth={5} />
        <circle cx={125} cy={80} r={8} fill={O} /><circle cx={175} cy={80} r={8} fill={O} /><path d="M165,62 L192,54" stroke={O} strokeWidth={6} /></g>);
    case 'mmlp':
      return (<g><rect x={80} y={80} width={140} height={90} fill="#e7d8b8" stroke={O} strokeWidth={6} /><polygon points="66,82 150,30 234,82" fill="#5a3b2b" stroke={O} strokeWidth={6} />
        <rect x={135} y={120} width={30} height={50} fill="#5a3b2b" /><rect x={95} y={100} width={28} height={24} fill="#3a3a44" /><rect x={178} y={100} width={28} height={24} fill="#3a3a44" /></g>);
    case 'show':
      return (<g><path d="M30,20 L150,20 Q120,110 140,190 L30,190 Z" fill="#c9343f" stroke={O} strokeWidth={6} /><path d="M270,20 L150,20 Q180,110 160,190 L270,190 Z" fill="#c9343f" stroke={O} strokeWidth={6} />
        <circle cx={150} cy={120} r={18} fill="#ffe7b0" /></g>);
    case 'recovery':
      return (<g><polygon points="150,60 60,190 240,190" fill="#8a8578" /><line x1={150} y1={70} x2={150} y2={190} stroke="#f2f0ea" strokeWidth={6} strokeDasharray="14 12" />
        <circle cx={150} cy={58} r={26} fill="#ffcf3f" /></g>);
    case 'mmlp2':
      return (<g><rect x={80} y={90} width={140} height={90} fill="#3a4466" stroke="#ffd36b" strokeWidth={5} /><polygon points="66,92 150,40 234,92" fill="#1b2136" stroke="#ffd36b" strokeWidth={5} />
        <rect x={100} y={110} width={26} height={22} fill="#ffd36b" /><circle cx={240} cy={40} r={16} fill="#f3ecd0" /></g>);
    case 'revival':
      return (<g>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={50} y={40 + i * 30} width={200} height={15} fill={i % 2 ? '#e8e2d4' : '#b23b3b'} />)}<rect x={50} y={40} width={80} height={75} fill="#1f3a6b" /></g>);
    case 'kamikaze':
      return <path d="M40,120 L260,90 L240,110 L170,112 L120,160 L100,160 L130,114 L70,118 L56,140 L44,140 Z" fill="#2b2b33" stroke={O} strokeWidth={4} />;
    case 'mtbmb':
      return (<g><circle cx={150} cy={105} r={78} fill="#111" stroke="#e94b4b" strokeWidth={6} /><circle cx={150} cy={105} r={50} fill="none" stroke="#333" strokeWidth={3} /><circle cx={150} cy={105} r={18} fill="#e94b4b" /></g>);
    case 'tdoss':
      return (<g><path d="M90,190 L90,80 Q150,20 210,80 L210,190 Z" fill="#8a8794" stroke={O} strokeWidth={6} />
        <text x={150} y={120} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill={O}>R.I.P.</text>
        <text x={150} y={158} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={22} fill={O}>SHADY</text>
        <rect x={40} y={186} width={220} height={14} fill="#4f6b3f" /></g>);
    case 'lose':
      return (<g><rect x={70} y={30} width={160} height={170} rx={6} fill="#f3ecd8" stroke={O} strokeWidth={5} />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M86,${60 + i * 24} q30,-8 60,0 t60,0`} stroke="#3b4b8a" strokeWidth={3} fill="none" />)}</g>);
    case 'rapgod':
      return <path d="M170,20 L90,120 L145,120 L120,200 L210,90 L155,90 Z" fill="#ffcf3f" stroke={O} strokeWidth={6} strokeLinejoin="round" />;
  }
};

export const AlbumCard: React.FC<{id: AlbumId; t: number; at: number; x?: number; y?: number; size?: number; rot?: number; out?: number; vinyl?: boolean}> = ({id, t, at, x = 540, y = 700, size = 520, rot = -4, out, vinyl = true}) => {
  if (t < at) return null;
  const a = ALB[id];
  const p = pop(t, at, 11, 170);
  const o = out !== undefined ? clamp((t - out) / 0.35) : 0;
  const vin = vinyl ? clamp((t - at - 0.25) / 0.5) : 0;
  return (
    <div style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size,
      transform: `scale(${(0.2 + 0.8 * p) * (1 - o * 0.5)}) rotate(${rot + (1 - p) * 25}deg) translateY(${o * 400}px)`, opacity: clamp(p * 2) * (1 - o), zIndex: 10}}>
      {vinyl && (
        <div style={{position: 'absolute', top: size * 0.06, left: size * 0.06 + vin * size * 0.36, width: size * 0.88, height: size * 0.88, borderRadius: '50%',
          background: 'repeating-radial-gradient(circle, #111 0 6px, #1e1e24 6px 9px)', border: `6px solid ${C.ink}`, transform: `rotate(${t * 200}deg)`}}>
          <div style={{position: 'absolute', inset: '36%', borderRadius: '50%', background: a.fg, border: `5px solid ${C.ink}`}} />
        </div>
      )}
      <div style={{position: 'absolute', inset: 0, background: a.bg, border: `8px solid ${C.ink}`, borderRadius: 14, boxShadow: '0 20px 0 rgba(0,0,0,0.35)', overflow: 'hidden'}}>
        <svg viewBox="0 0 300 220" style={{position: 'absolute', left: '8%', top: '8%', width: '84%'}}>
          <Art id={id} />
        </svg>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: size * 0.07, textAlign: 'center', fontFamily: MARKER, color: a.fg,
          fontSize: size * (a.title.length > 18 ? 0.075 : 0.105), lineHeight: 1.05, padding: '0 6%'}}>{a.title}</div>
        <div style={{position: 'absolute', right: 14, top: 12, fontFamily: FONT, fontWeight: 700, fontSize: size * 0.06, color: a.fg, opacity: 0.85}}>{a.year}</div>
      </div>
    </div>
  );
};
