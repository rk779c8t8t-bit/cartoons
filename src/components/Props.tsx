import React from 'react';
import {C, FONT, MARKER} from '../lib/theme';
import {clamp, pop, rand} from '../lib/anim';

const O = C.ink;

/** Positions a child at (x,y) centre with a springy pop-in at `at` (and optional exit at `out`). */
export const Place: React.FC<{x: number; y: number; t: number; at?: number; out?: number; rot?: number; scale?: number; children: React.ReactNode; z?: number; from?: 'pop' | 'left' | 'right' | 'top' | 'bottom' | 'none'}> = ({x, y, t, at = -99, out, rot = 0, scale = 1, children, z = 5, from = 'pop'}) => {
  if (t < at) return null;
  const p = from === 'none' ? 1 : pop(t, at, 12, 170);
  const o = out !== undefined ? clamp((t - out) / 0.3) : 0;
  if (o >= 1) return null;
  let tx = 0, ty = 0, s = 1;
  if (from === 'pop') s = 0.2 + 0.8 * p;
  if (from === 'left') tx = (1 - p) * -900;
  if (from === 'right') tx = (1 - p) * 900;
  if (from === 'top') ty = (1 - p) * -1200;
  if (from === 'bottom') ty = (1 - p) * 1200;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, zIndex: z, opacity: (from === 'pop' ? clamp(p * 2) : 1) * (1 - o),
      transform: `translate(${tx}px,${ty}px) rotate(${rot + (from === 'pop' ? (1 - p) * 15 : 0)}deg) scale(${s * scale * (1 - o * 0.3)})`}}>
      <div style={{position: 'absolute', transform: 'translate(-50%,-50%)'}}>{children}</div>
    </div>
  );
};

export const Svg: React.FC<{w: number; h: number; vb?: string; children: React.ReactNode}> = ({w, h, vb, children}) => (
  <svg width={w} height={h} viewBox={vb ?? `0 0 ${w} ${h}`} style={{overflow: 'visible', display: 'block'}}>{children}</svg>
);

export const Newspaper: React.FC<{head: string; sub?: string; mast?: string; w?: number}> = ({head, sub, mast = 'DAILY NEWS', w = 460}) => (
  <div style={{width: w, background: '#ece6d6', border: `6px solid ${O}`, borderRadius: 6, padding: 18, boxShadow: '0 14px 0 rgba(0,0,0,0.35)', fontFamily: FONT, color: O}}>
    <div style={{fontFamily: 'serif', fontWeight: 900, fontSize: w * 0.085, textAlign: 'center', borderBottom: `4px double ${O}`, paddingBottom: 4, letterSpacing: 2}}>{mast}</div>
    <div style={{fontWeight: 700, fontSize: w * 0.095, lineHeight: 1.05, textTransform: 'uppercase', marginTop: 10}}>{head}</div>
    <div style={{display: 'flex', gap: 10, marginTop: 10}}>
      <div style={{width: '42%', height: w * 0.24, background: '#b9b2a0', border: `3px solid ${O}`}} />
      <div style={{flex: 1}}>
        {sub && <div style={{fontWeight: 600, fontSize: w * 0.045, lineHeight: 1.1, marginBottom: 6}}>{sub}</div>}
        {[0, 1, 2, 3].map((i) => <div key={i} style={{height: 7, background: '#9b9484', marginBottom: 8, width: `${90 - i * 12}%`}} />)}
      </div>
    </div>
  </div>
);

export const Stamp: React.FC<{text: string; color?: string; size?: number}> = ({text, color = '#d4343c', size = 70}) => (
  <div style={{border: `8px solid ${color}`, color, fontFamily: FONT, fontWeight: 700, fontSize: size, padding: '4px 26px', borderRadius: 12, textTransform: 'uppercase', letterSpacing: 3, background: 'rgba(255,255,255,0.08)', whiteSpace: 'nowrap'}}>{text}</div>
);

export const Sticker: React.FC<{text: string; bg?: string; fg?: string; size?: number}> = ({text, bg = C.gold, fg = O, size = 56}) => (
  <div style={{background: bg, color: fg, border: `6px solid ${O}`, fontFamily: FONT, fontWeight: 700, fontSize: size, padding: '6px 26px', borderRadius: 16, textTransform: 'uppercase', boxShadow: '0 10px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>{text}</div>
);

export const ProtestSign: React.FC<{text: string; color?: string; t: number; seed?: number}> = ({text, color = '#f2ead6', t, seed = 0}) => (
  <div style={{transform: `rotate(${Math.sin(t * 6 + seed) * 6}deg) translateY(${Math.abs(Math.sin(t * 6 + seed)) * -14}px)`, transformOrigin: '50% 100%'}}>
    <div style={{width: 300, background: color, border: `7px solid ${O}`, borderRadius: 8, padding: '18px 10px', fontFamily: FONT, fontWeight: 700, fontSize: 50, color: '#b8262f', textAlign: 'center', lineHeight: 1.05}}>{text}</div>
    <div style={{width: 22, height: 260, background: '#8a6240', border: `6px solid ${O}`, margin: '-4px auto 0'}} />
  </div>
);

export const TV: React.FC<{t: number; children?: React.ReactNode; banner?: string; w?: number}> = ({t, children, banner, w = 420}) => (
  <div style={{width: w, height: w * 0.78, background: '#2c2a33', border: `8px solid ${O}`, borderRadius: 26, padding: 18, position: 'relative', boxShadow: '0 14px 0 rgba(0,0,0,0.4)'}}>
    <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 14, overflow: 'hidden', background: '#3d5a8a', border: `5px solid ${O}`}}>
      {children}
      {banner && <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, background: '#c8333a', color: '#fff', fontFamily: FONT, fontWeight: 700, fontSize: w * 0.075, padding: '4px 10px', whiteSpace: 'nowrap'}}>{banner}</div>}
      <div style={{position: 'absolute', inset: 0, background: `repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0 3px, transparent 3px 6px)`, transform: `translateY(${(t * 40) % 6}px)`}} />
    </div>
    <div style={{position: 'absolute', left: '30%', top: -60, width: 6, height: 60, background: O, transform: 'rotate(-25deg)'}} />
    <div style={{position: 'absolute', right: '30%', top: -60, width: 6, height: 60, background: O, transform: 'rotate(25deg)'}} />
  </div>
);

export const PhoneCard: React.FC<{title: string; t: number; seed?: number; w?: number}> = ({title, t, seed = 0, w = 190}) => (
  <div style={{width: w, height: w * 1.7, background: '#15151c', border: `6px solid ${O}`, borderRadius: 24, padding: 10, boxShadow: '0 10px 0 rgba(0,0,0,0.35)', transform: `rotate(${Math.sin(seed) * 12}deg)`}}>
    <div style={{background: '#262633', height: '100%', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
      <div style={{fontFamily: FONT, fontWeight: 700, color: '#ddd', fontSize: w * 0.09}}>EMINEM</div>
      <div style={{fontFamily: FONT, fontWeight: 700, color: C.red, fontSize: w * 0.13, textAlign: 'center', lineHeight: 1}}>{title}</div>
      <div style={{width: w * 0.36, height: w * 0.36, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{width: 0, height: 0, borderLeft: `${w * 0.12}px solid ${O}`, borderTop: `${w * 0.075}px solid transparent`, borderBottom: `${w * 0.075}px solid transparent`, marginLeft: 6}} />
      </div>
      <div style={{width: '76%', height: 6, background: '#444', borderRadius: 3}}><div style={{width: `${(t * 20 + seed * 30) % 100}%`, height: '100%', background: C.red, borderRadius: 3}} /></div>
    </div>
  </div>
);

export const Car: React.FC<{t: number; color?: string; w?: number; face?: boolean}> = ({t, color = '#6d8fb3', w = 420}) => {
  const b = Math.sin(t * 20) * 2;
  return (
    <Svg w={w} h={w * 0.55} vb="0 0 420 230">
      <g transform={`translate(0,${b})`}>
        <path d="M30,150 L40,105 Q60,95 110,92 L150,50 Q170,36 230,36 L290,38 Q320,40 340,90 L390,100 Q410,105 410,150 Z" fill={color} stroke={O} strokeWidth={7} strokeLinejoin="round" />
        <path d="M160,58 L225,52 L228,92 L130,94 Z" fill="#cfe3f2" fillOpacity={0.35} stroke={O} strokeWidth={5} />
        <path d="M240,52 L285,54 Q305,58 318,92 L242,92 Z" fill="#cfe3f2" fillOpacity={0.35} stroke={O} strokeWidth={5} />
        <rect x={385} y={115} width={20} height={16} rx={4} fill="#ffe7a0" />
      </g>
      {[110, 320].map((cx) => (
        <g key={cx} transform={`translate(${cx},160) rotate(${t * 720})`}>
          <circle r={38} fill="#1f1e26" stroke={O} strokeWidth={6} /><circle r={15} fill="#bbb" /><line x1={-15} y1={0} x2={15} y2={0} stroke={O} strokeWidth={4} />
        </g>
      ))}
    </Svg>
  );
};

export const Globe: React.FC<{t: number; r?: number}> = ({t, r = 260}) => {
  const sh = (t * 60) % 400;
  return (
    <Svg w={r * 2} h={r * 2} vb="-130 -130 260 260">
      <defs><clipPath id="gclip"><circle r={120} /></clipPath></defs>
      <circle r={124} fill="#3d7fb8" stroke={O} strokeWidth={8} />
      <g clipPath="url(#gclip)">
        {[-400, 0].map((o) => (
          <g key={o} transform={`translate(${o + sh - 200},0)`} fill="#6fb07a" stroke={O} strokeWidth={4}>
            <path d="M-60,-80 Q-10,-100 10,-60 Q30,-20 -10,0 Q-40,20 -60,60 Q-90,20 -80,-20 Z" />
            <path d="M60,-40 Q110,-60 130,-10 Q120,40 80,70 Q50,40 60,-40 Z" />
            <path d="M160,-90 Q200,-100 230,-60 Q210,-30 170,-40 Z" />
            <path d="M260,10 Q300,0 320,40 Q290,90 250,60 Z" />
          </g>
        ))}
      </g>
      <ellipse rx={124} ry={40} fill="none" stroke="#fff" strokeOpacity={0.15} strokeWidth={3} />
      <circle cx={-50} cy={-50} r={30} fill="#fff" opacity={0.12} />
    </Svg>
  );
};

export const RoadSign: React.FC<{text: string; w?: number}> = ({text, w = 420}) => (
  <div style={{width: w, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{width: w, background: '#2f7a46', border: `7px solid ${O}`, borderRadius: 14, padding: '14px 0', boxShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>
      <div style={{border: '4px solid #fff', borderRadius: 8, margin: '0 14px', color: '#fff', fontFamily: FONT, fontWeight: 700, fontSize: w * 0.17, textAlign: 'center'}}>{text}</div>
    </div>
    <div style={{width: 22, height: 300, background: '#8b8b94', border: `6px solid ${O}`}} />
  </div>
);

export const Clapper: React.FC<{t: number; at: number; title?: string; w?: number}> = ({t, at, title = '8 MILE', w = 360}) => {
  const close = t < at + 0.35 ? -28 + clamp((t - at) / 0.35) * 28 : 0;
  return (
    <Svg w={w} h={w * 0.85} vb="0 0 360 300">
      <g transform={`rotate(${close} 20 90)`}>
        <rect x={20} y={50} width={320} height={40} fill="#f2f2f2" stroke={O} strokeWidth={6} />
        {[0, 1, 2, 3, 4].map((i) => <polygon key={i} points={`${40 + i * 64},50 ${72 + i * 64},50 ${52 + i * 64},90 ${20 + i * 64},90`} fill={O} />)}
      </g>
      <rect x={20} y={96} width={320} height={190} fill="#25242c" stroke={O} strokeWidth={6} />
      <text x={180} y={190} textAnchor="middle" fill="#fff" fontFamily={MARKER} fontSize={56}>{title}</text>
      <text x={60} y={256} fill="#aaa" fontFamily={FONT} fontSize={26}>SCENE 1</text>
      <text x={210} y={256} fill="#aaa" fontFamily={FONT} fontSize={26}>TAKE 1</text>
    </Svg>
  );
};

export const Medal: React.FC<{text?: string; w?: number}> = ({text = '2', w = 200}) => (
  <Svg w={w} h={w * 1.5} vb="0 0 200 300">
    <polygon points="50,0 90,0 120,130 80,130" fill="#c8333a" stroke={O} strokeWidth={6} />
    <polygon points="150,0 110,0 80,130 120,130" fill="#3f6fb5" stroke={O} strokeWidth={6} />
    <circle cx={100} cy={200} r={80} fill="#c9ccd6" stroke={O} strokeWidth={7} />
    <circle cx={100} cy={200} r={58} fill="none" stroke="#8d909c" strokeWidth={5} />
    <text x={100} y={236} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={100} fill={O}>{text}</text>
  </Svg>
);

export const PillBottle: React.FC<{w?: number; rot?: number}> = ({w = 120, rot = 0}) => (
  <Svg w={w} h={w * 1.5} vb="0 0 120 180">
    <g transform={`rotate(${rot} 60 90)`}>
      <rect x={16} y={10} width={88} height={34} rx={6} fill="#f2f2f2" stroke={O} strokeWidth={6} />
      <rect x={22} y={44} width={76} height={126} rx={10} fill="#e98a2c" opacity={0.92} stroke={O} strokeWidth={6} />
      <rect x={22} y={80} width={76} height={50} fill="#f6f1e4" stroke={O} strokeWidth={4} />
    </g>
  </Svg>
);

export const Calendar: React.FC<{year: string; w?: number}> = ({year, w = 300}) => (
  <div style={{width: w, background: '#f4efe3', border: `7px solid ${O}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 12px 0 rgba(0,0,0,0.35)'}}>
    <div style={{height: w * 0.18, background: '#4a5a7a', borderBottom: `6px solid ${O}`}} />
    <div style={{fontFamily: FONT, fontWeight: 700, fontSize: w * 0.34, color: '#4a5a7a', textAlign: 'center', lineHeight: 1.2}}>{year}</div>
  </div>
);

export const Speedometer: React.FC<{v: number; w?: number}> = ({v, w = 360}) => {
  const a = -120 + v * 240;
  return (
    <Svg w={w} h={w * 0.7} vb="-180 -170 360 250">
      <path d="M-150,40 A160,160 0 1 1 150,40" fill="#1d1b26" stroke={O} strokeWidth={10} />
      <path d="M-130,30 A140,140 0 1 1 130,30" fill="none" stroke="#3a3946" strokeWidth={22} />
      <path d="M-130,30 A140,140 0 1 1 130,30" fill="none" stroke={v > 0.8 ? C.red : C.gold} strokeWidth={22} strokeDasharray={`${v * 560} 1000`} />
      <g transform={`rotate(${a})`}><polygon points="-8,0 8,0 0,-120" fill={C.red} stroke={O} strokeWidth={3} /></g>
      <circle r={18} fill="#ddd" stroke={O} strokeWidth={5} />
      <text x={0} y={70} textAnchor="middle" fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={36}>СЛОВ/СЕК</text>
    </Svg>
  );
};

export const Boombox: React.FC<{t: number; w?: number}> = ({t, w = 380}) => {
  const p = 1 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.12;
  return (
    <Svg w={w} h={w * 0.6} vb="0 0 380 230">
      <path d="M90,40 Q190,-10 290,40" stroke={O} strokeWidth={12} fill="none" />
      <rect x={10} y={40} width={360} height={180} rx={24} fill="#c9343f" stroke={O} strokeWidth={7} />
      {[90, 290].map((cx) => <g key={cx} transform={`translate(${cx},135) scale(${p})`}><circle r={60} fill="#22212b" stroke={O} strokeWidth={6} /><circle r={24} fill="#3a3946" /></g>)}
      <rect x={150} y={80} width={80} height={50} rx={6} fill="#2c2c36" stroke={O} strokeWidth={5} />
    </Svg>
  );
};

export const Notes: React.FC<{t: number; x: number; y: number; n?: number; color?: string}> = ({t, x, y, n = 6, color = '#fff'}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const life = (t * 0.6 + i / n) % 1;
      const nx = x + Math.sin(life * 6 + i) * 80 + (i - n / 2) * 30;
      const ny = y - life * 420;
      return (
        <div key={i} style={{position: 'absolute', left: nx, top: ny, fontSize: 70 + rand(i) * 30, color, opacity: Math.sin(life * Math.PI), fontFamily: 'serif', textShadow: `3px 3px 0 ${O}`}}>{i % 2 ? '♪' : '♫'}</div>
      );
    })}
  </>
);

export const StormCloud: React.FC<{t: number; w?: number; lightning?: boolean}> = ({t, w = 360, lightning = true}) => {
  const flash = lightning && Math.sin(t * 9) > 0.92;
  return (
    <Svg w={w} h={w * 0.8} vb="0 0 360 290">
      {flash && <polygon points="170,140 130,220 165,220 140,290 220,190 180,190 205,140" fill={C.gold} stroke={O} strokeWidth={5} />}
      <g fill="#4a4c5e" stroke={O} strokeWidth={6}>
        <circle cx={110} cy={110} r={70} /><circle cx={200} cy={80} r={80} /><circle cx={270} cy={120} r={62} />
        <rect x={60} y={110} width={260} height={70} rx={35} />
      </g>
      <g fill="#4a4c5e"><rect x={66} y={110} width={248} height={64} rx={30} /></g>
    </Svg>
  );
};

/** EMINEM wordmark (generic heavy type, mirrored first E as a stylistic nod) */
export const Wordmark: React.FC<{size?: number; color?: string; stroke?: string}> = ({size = 190, color = '#f6f3ec', stroke = O}) => (
  <div style={{fontFamily: FONT, fontWeight: 700, fontSize: size, color, letterSpacing: size * 0.04, lineHeight: 1, WebkitTextStroke: `${size * 0.04}px ${stroke}`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.06}px 0 rgba(0,0,0,0.45)`, whiteSpace: 'nowrap'}}>
    <span style={{display: 'inline-block', transform: 'scaleX(-1)'}}>E</span>MINEM
  </div>
);

export const NameTape: React.FC<{text: string; size?: number; rot?: number; bg?: string}> = ({text, size = 64, rot = -3, bg = C.paper}) => (
  <div style={{background: bg, color: O, fontFamily: FONT, fontWeight: 700, fontSize: size, padding: '8px 30px 12px', transform: `rotate(${rot}deg)`, boxShadow: '0 10px 0 rgba(0,0,0,0.3)', whiteSpace: 'nowrap', textTransform: 'uppercase'}}>{text}</div>
);

export const Flash: React.FC<{t: number; at: number; dur?: number; color?: string}> = ({t, at, dur = 0.25, color = '#fff'}) => {
  if (t < at || t > at + dur) return null;
  return <div style={{position: 'absolute', inset: 0, background: color, opacity: 1 - (t - at) / dur, zIndex: 40}} />;
};

export const Bubble: React.FC<{text: string; size?: number}> = ({text, size = 54}) => (
  <div style={{background: '#fff', border: `6px solid ${O}`, borderRadius: 40, padding: '10px 26px', fontFamily: FONT, fontWeight: 700, fontSize: size, color: O, boxShadow: '0 8px 0 rgba(0,0,0,0.3)', whiteSpace: 'nowrap'}}>{text}</div>
);
