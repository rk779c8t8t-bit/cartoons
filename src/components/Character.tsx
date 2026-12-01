import React from 'react';
import {C} from '../lib/theme';

/**
 * One consistent cartoon hero, drawn in flat 2D (thick outlines, round head, freckles),
 * with "looks" for every period of the story. Same proportions, same face — only age,
 * hair and clothes change, so Marshall is always recognisable.
 *
 * Coordinate space: viewBox 0 0 400 820, feet on y≈800.
 */

export type Look =
  | 'kid'        // 1970s–80s: little Marshall, brown hair, striped tee
  | 'teen'       // late 80s–1996: brown hair, grey hoodie
  | 'early'      // 1996–97 battles: beanie, grey hoodie
  | 'shady'      // 1999–2002: bleached buzz, white tee
  | 'rabbit'     // 8 Mile: dark beanie, grey-blue hoodie
  | 'dark'       // 2005–2008: hood up, tired
  | 'modern'     // 2010+: dark buzz, black hoodie, stubble
  | 'modern2024' // 2024: dark buzz, grey stubble, black cap
  | 'dre'        // producer
  | 'man' | 'woman' | 'man2'; // extras (parents, politicians, fans)

export type Pose =
  | 'stand' | 'wave' | 'mic' | 'cheer' | 'shrug' | 'point' | 'cross' | 'sad'
  | 'walk' | 'hold' | 'write' | 'fist' | 'thumbs' | 'listen' | 'handshake' | 'rapfast';

export type Face = 'neutral' | 'smile' | 'happy' | 'grin' | 'sad' | 'angry' | 'shock' | 'focus' | 'talk' | 'shout';

type LookCfg = {
  skin: string; hair?: string; hairStyle: 'buzz' | 'short' | 'none' | 'bun' | 'long';
  hat?: {type: 'beanie' | 'cap' | 'hood'; color: string};
  top: 'hoodie' | 'tee' | 'tank' | 'stripe' | 'suit' | 'dress';
  topColor: string; topShade: string; pants: string; shoes: string;
  beard?: string; glasses?: boolean; freckles?: boolean; brow?: string;
};

const LOOKS: Record<Look, LookCfg> = {
  kid: {skin: C.skin, hair: '#7a5034', hairStyle: 'short', top: 'stripe', topColor: '#3f6fb5', topShade: '#f1efe8', pants: '#47506b', shoes: '#f4f4f4', freckles: true, brow: '#6b4630'},
  teen: {skin: C.skin, hair: '#6b4630', hairStyle: 'short', top: 'hoodie', topColor: '#6c6f7d', topShade: '#585b68', pants: '#2f3346', shoes: '#f4f4f4', freckles: true, brow: '#5a3b28'},
  early: {skin: C.skin, hair: '#6b4630', hairStyle: 'buzz', hat: {type: 'beanie', color: '#9c3b35'}, top: 'hoodie', topColor: '#5f6372', topShade: '#4e5160', pants: '#2c2f40', shoes: '#f4f4f4', freckles: true, brow: '#5a3b28'},
  shady: {skin: C.skin, hair: '#f6e7a1', hairStyle: 'buzz', top: 'tee', topColor: '#f7f7f2', topShade: '#dedcd2', pants: '#3b4a70', shoes: '#f4f4f4', freckles: true, brow: '#d9c27a'},
  rabbit: {skin: C.skin, hair: '#c9b27a', hairStyle: 'buzz', hat: {type: 'beanie', color: '#2b2d38'}, top: 'hoodie', topColor: '#55606f', topShade: '#454f5d', pants: '#2a2d3a', shoes: '#d9d4c8', freckles: true, brow: '#b69a5c'},
  dark: {skin: '#e8c3a4', hair: '#3a2c24', hairStyle: 'buzz', hat: {type: 'hood', color: '#33343f'}, top: 'hoodie', topColor: '#33343f', topShade: '#282933', pants: '#22232c', shoes: '#b9b6ad', freckles: true, brow: '#3a2c24'},
  modern: {skin: C.skin, hair: '#3b2c25', hairStyle: 'buzz', top: 'hoodie', topColor: '#3d3d4b', topShade: '#30303c', pants: '#4f5a73', shoes: '#f4f4f4', beard: '#5a463c', freckles: true, brow: '#3b2c25'},
  modern2024: {skin: C.skin, hair: '#3b2c25', hairStyle: 'buzz', hat: {type: 'cap', color: '#24242c'}, top: 'hoodie', topColor: '#45454f', topShade: '#373741', pants: '#4f5a73', shoes: '#f4f4f4', beard: '#8b8076', freckles: true, brow: '#3b2c25'},
  dre: {skin: '#8a5a3c', hair: '#1c1714', hairStyle: 'buzz', top: 'tee', topColor: '#1e1f26', topShade: '#15161b', pants: '#2b2b33', shoes: '#f4f4f4', beard: '#1c1714', glasses: true, brow: '#1c1714'},
  man: {skin: '#efc6a6', hair: '#5a4a3a', hairStyle: 'short', top: 'suit', topColor: '#3c4258', topShade: '#e9e6de', pants: '#30354a', shoes: '#2a2420', brow: '#4a3a2a'},
  man2: {skin: '#c98e68', hair: '#2a211c', hairStyle: 'short', top: 'hoodie', topColor: '#7a3e4c', topShade: '#64323e', pants: '#2c3040', shoes: '#f4f4f4', brow: '#2a211c'},
  woman: {skin: '#f3cdb0', hair: '#b5793f', hairStyle: 'long', top: 'dress', topColor: '#7a8a5a', topShade: '#68774c', pants: '#4a4f62', shoes: '#3a302a', brow: '#8a5a2f'},
};

type Ang = {la1: number; la2: number; ra1: number; ra2: number; ll: number; rl: number; tilt: number; bob: number};

const TAU = Math.PI * 2;

function poseAngles(pose: Pose, t: number): Ang {
  const breath = Math.sin(t * TAU * 0.5) * 2;
  const base: Ang = {la1: 16, la2: -4, ra1: -16, ra2: 4, ll: 4, rl: -4, tilt: Math.sin(t * TAU * 0.25) * 2, bob: breath};
  const beat = Math.sin(t * TAU * 1.5);
  switch (pose) {
    case 'wave':
      return {...base, ra1: -150 + Math.sin(t * TAU * 2) * 12, ra2: -20 + Math.sin(t * TAU * 2) * 20};
    case 'mic':
      return {...base, ra1: -28, ra2: 150, la1: 35 + beat * 14, la2: -40 + beat * 22, bob: Math.abs(beat) * 6, tilt: beat * 3};
    case 'rapfast': {
      const b = Math.sin(t * TAU * 4);
      return {...base, ra1: -28, ra2: 150, la1: 45 + b * 25, la2: -60 + b * 35, bob: Math.abs(b) * 8, tilt: b * 4};
    }
    case 'cheer':
      return {...base, la1: 160 + beat * 8, la2: 10, ra1: -160 - beat * 8, ra2: -10, bob: Math.abs(beat) * 10};
    case 'shrug':
      return {...base, la1: 40, la2: -90, ra1: -40, ra2: 90, tilt: 6};
    case 'point':
      return {...base, ra1: -100, ra2: -5};
    case 'cross':
      return {...base, la1: 25, la2: -125, ra1: -25, ra2: 125};
    case 'sad':
      return {...base, la1: 4, la2: 0, ra1: -4, ra2: 0, tilt: 10, bob: breath * 0.5};
    case 'walk': {
      const s = Math.sin(t * TAU * 1.6);
      return {...base, la1: 14 + s * 14, la2: -10, ra1: -14 - s * 14, ra2: 10, ll: -s * 22, rl: s * 22, bob: Math.abs(Math.cos(t * TAU * 1.6)) * 10};
    }
    case 'hold':
      return {...base, la1: 25, la2: -95, ra1: -25, ra2: 95};
    case 'write':
      return {...base, ra1: -30, ra2: 100 + Math.sin(t * TAU * 3) * 10, la1: 30, la2: -95, tilt: 8};
    case 'fist':
      return {...base, ra1: -165, ra2: -5, bob: Math.abs(beat) * 5};
    case 'thumbs':
      return {...base, ra1: -60, ra2: 85};
    case 'listen':
      return {...base, la1: 40, la2: -140, ra1: -40, ra2: 140, tilt: beat * 4, bob: Math.abs(beat) * 4};
    case 'handshake':
      return {...base, ra1: -55, ra2: -25};
    default:
      return base;
  }
}

const fk = (x: number, y: number, a1: number, a2: number, l1: number, l2: number) => {
  const r1 = (a1 * Math.PI) / 180;
  const r2 = ((a1 + a2) * Math.PI) / 180;
  const ex = x - Math.sin(r1) * l1;
  const ey = y + Math.cos(r1) * l1;
  return {ex, ey, hx: ex - Math.sin(r2) * l2, hy: ey + Math.cos(r2) * l2};
};

const O = C.ink;

const Tube: React.FC<{d: string; color: string; w: number}> = ({d, color, w}) => (
  <>
    <path d={d} stroke={O} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d={d} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>
);

export type CharacterProps = {
  look: Look;
  pose?: Pose;
  face?: Face;
  t: number;               // seconds (absolute timeline time is fine)
  talking?: boolean;
  x: number;               // feet centre, px in the 1080×1920 frame
  y: number;
  scale?: number;
  flip?: boolean;
  blink?: boolean;
  seed?: number;
  holding?: 'mic' | 'cassette' | 'notebook' | 'trophy' | 'none';
  opacity?: number;
  shadow?: boolean;
  tint?: string; // optional colour overlay (silhouette / flashback)
};

export const Character: React.FC<CharacterProps> = ({
  look, pose = 'stand', face = 'neutral', t, talking = false, x, y, scale = 1, flip = false,
  blink = true, seed = 0, holding, opacity = 1, shadow = true, tint,
}) => {
  const L = LOOKS[look];
  const isKid = look === 'kid';
  const a = poseAngles(pose, t + seed * 0.37);
  const hold = holding ?? (pose === 'mic' || pose === 'rapfast' ? 'mic' : 'none');
  const k = isKid ? 0.72 : 1;
  const sc = scale * k;
  const S = 400 * sc;
  // blink every ~3.3s for 0.12s
  const bt = (t + seed * 1.3 + 1.1) % 3.3; // offset so nobody blinks on frame 0 (thumbnail)
  const closed = blink && bt < 0.12;

  // skeleton
  const shY = 330 - a.bob;
  const lSh = {x: 128, y: shY}, rSh = {x: 272, y: shY};
  const l1 = 118, l2 = 112;
  const la = fk(lSh.x, lSh.y, a.la1, a.la2, l1, l2);
  const ra = fk(rSh.x, rSh.y, a.ra1, a.ra2, l1, l2);
  const hipY = 560 - a.bob * 0.6;
  const lLeg = fk(168, hipY, a.ll, 0, 110, 115);
  const rLeg = fk(232, hipY, a.rl, 0, 110, 115);
  const sleeve = L.top === 'tee' || L.top === 'tank' || L.top === 'stripe' ? 'short' : 'long';
  const armColor = L.topColor;

  const arm = (sh: {x: number; y: number}, p: ReturnType<typeof fk>) => {
    if (sleeve === 'short') {
      const mx = sh.x + (p.ex - sh.x) * 0.45, my = sh.y + (p.ey - sh.y) * 0.45;
      return (
        <g>
          <Tube d={`M${sh.x},${sh.y} L${p.ex},${p.ey} L${p.hx},${p.hy}`} color={L.skin} w={36} />
          <Tube d={`M${sh.x},${sh.y} L${mx},${my}`} color={L.top === 'stripe' ? L.topColor : armColor} w={50} />
        </g>
      );
    }
    return <Tube d={`M${sh.x},${sh.y} L${p.ex},${p.ey} L${p.hx},${p.hy}`} color={armColor} w={46} />;
  };
  const hand = (p: ReturnType<typeof fk>) => (
    <circle cx={p.hx} cy={p.hy} r={23} fill={L.skin} stroke={O} strokeWidth={6} />
  );

  // mouth
  const talkOpen = talking ? 4 + 16 * Math.abs(Math.sin(t * 17.3) * Math.sin(t * 6.1 + 1)) : 0;
  const mouthY = 262;
  let mouth: React.ReactNode;
  const f = talking && (face === 'neutral' || face === 'talk' || face === 'focus' || face === 'smile') ? 'talk' : face;
  switch (f) {
    case 'smile':
      mouth = <path d="M172,252 Q200,282 228,252" stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />; break;
    case 'happy':
      mouth = <path d="M168,248 Q200,300 232,248 Z" fill="#7a2a2a" stroke={O} strokeWidth={6} strokeLinejoin="round" />; break;
    case 'grin':
      mouth = (<g><path d="M165,250 Q205,292 240,240 Q205,262 165,250 Z" fill="#fff" stroke={O} strokeWidth={6} strokeLinejoin="round" />
        <line x1={185} y1={256} x2={186} y2={266} stroke={O} strokeWidth={3} /><line x1={205} y1={258} x2={206} y2={270} stroke={O} strokeWidth={3} /><line x1={223} y1={252} x2={224} y2={262} stroke={O} strokeWidth={3} /></g>); break;
    case 'sad':
      mouth = <path d="M176,270 Q200,250 224,270" stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />; break;
    case 'angry':
      mouth = <path d="M174,266 L226,262" stroke={O} strokeWidth={7} strokeLinecap="round" />; break;
    case 'shock':
      mouth = <ellipse cx={200} cy={mouthY + 4} rx={14} ry={18} fill="#5a1f22" stroke={O} strokeWidth={6} />; break;
    case 'shout':
      mouth = <ellipse cx={200} cy={mouthY + 4} rx={20} ry={14 + talkOpen * 0.6} fill="#5a1f22" stroke={O} strokeWidth={6} />; break;
    case 'talk':
      mouth = talkOpen > 6
        ? <ellipse cx={200} cy={mouthY} rx={16} ry={talkOpen * 0.7} fill="#5a1f22" stroke={O} strokeWidth={6} />
        : <path d="M182,262 Q200,268 218,262" stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />;
      break;
    default:
      mouth = <path d="M182,262 Q200,268 218,262" stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />;
  }

  // eyes
  const eyeY = 205;
  let eyes: React.ReactNode;
  if (face === 'happy' || (face === 'grin' && !closed && false)) {
    eyes = (<g stroke={O} strokeWidth={7} fill="none" strokeLinecap="round"><path d="M146,210 Q160,192 174,210" /><path d="M226,210 Q240,192 254,210" /></g>);
  } else if (closed) {
    eyes = (<g stroke={O} strokeWidth={6} strokeLinecap="round"><line x1={148} y1={eyeY} x2={172} y2={eyeY} /><line x1={228} y1={eyeY} x2={252} y2={eyeY} /></g>);
  } else if (face === 'shock') {
    eyes = (<g><circle cx={160} cy={eyeY} r={17} fill="#fff" stroke={O} strokeWidth={5} /><circle cx={240} cy={eyeY} r={17} fill="#fff" stroke={O} strokeWidth={5} /><circle cx={160} cy={eyeY} r={7} fill={O} /><circle cx={240} cy={eyeY} r={7} fill={O} /></g>);
  } else {
    const ry = face === 'focus' || face === 'angry' ? 9 : 13;
    eyes = (<g fill={O}><ellipse cx={160} cy={eyeY} rx={9} ry={ry} /><ellipse cx={240} cy={eyeY} rx={9} ry={ry} />
      <circle cx={163} cy={eyeY - 5} r={3} fill="#fff" /><circle cx={243} cy={eyeY - 5} r={3} fill="#fff" /></g>);
  }
  const browCol = L.brow ?? O;
  let brows: React.ReactNode = (<g stroke={browCol} strokeWidth={8} strokeLinecap="round"><line x1={145} y1={172} x2={175} y2={170} /><line x1={225} y1={170} x2={255} y2={172} /></g>);
  if (face === 'angry' || face === 'focus' || face === 'shout') brows = (<g stroke={browCol} strokeWidth={9} strokeLinecap="round"><line x1={143} y1={165} x2={176} y2={180} /><line x1={224} y1={180} x2={257} y2={165} /></g>);
  if (face === 'sad') brows = (<g stroke={browCol} strokeWidth={8} strokeLinecap="round"><line x1={145} y1={180} x2={175} y2={168} /><line x1={225} y1={168} x2={255} y2={180} /></g>);
  if (face === 'grin') brows = (<g stroke={browCol} strokeWidth={8} strokeLinecap="round"><line x1={143} y1={176} x2={176} y2={172} /><line x1={224} y1={164} x2={257} y2={158} /></g>);
  if (face === 'shock') brows = (<g stroke={browCol} strokeWidth={8} strokeLinecap="round"><line x1={143} y1={160} x2={175} y2={156} /><line x1={225} y1={156} x2={257} y2={160} /></g>);

  // hair / hats
  const hairNode = (() => {
    const out: React.ReactNode[] = [];
    if (L.hairStyle === 'buzz' && L.hair)
      out.push(<path key="h" d="M86,196 C76,34 324,34 314,196 C304,164 268,140 200,138 C134,140 98,164 86,196 Z" fill={L.hair} stroke={O} strokeWidth={6} strokeLinejoin="round" />);
    if (L.hairStyle === 'short' && L.hair)
      out.push(<path key="h" d="M80,200 C70,60 330,50 322,196 C312,168 300,150 286,140 L270,160 L258,132 L236,150 L222,124 L200,148 L182,124 L166,150 L150,130 L134,158 L118,142 C100,160 88,176 80,200 Z" fill={L.hair} stroke={O} strokeWidth={6} strokeLinejoin="round" />);
    if (L.hairStyle === 'long' && L.hair)
      out.push(<path key="h" d="M84,200 C70,50 330,50 316,200 C306,160 280,130 200,126 C120,130 94,160 84,200 Z" fill={L.hair} stroke={O} strokeWidth={6} strokeLinejoin="round" />);
    if (L.hat?.type === 'beanie')
      out.push(<g key="b"><path d="M82,176 C78,40 322,40 318,176 Z" fill={L.hat.color} stroke={O} strokeWidth={6} strokeLinejoin="round" />
        <rect x={74} y={150} width={252} height={44} rx={18} fill={L.hat.color} stroke={O} strokeWidth={6} />
        <g stroke={O} strokeOpacity={0.25} strokeWidth={4}>{[110, 140, 170, 200, 230, 260, 290].map((v) => <line key={v} x1={v} y1={156} x2={v} y2={188} />)}</g></g>);
    if (L.hat?.type === 'cap')
      out.push(<g key="c"><path d="M84,170 C80,50 320,50 316,170 Z" fill={L.hat.color} stroke={O} strokeWidth={6} strokeLinejoin="round" />
        <path d="M80,170 Q200,150 322,170 L334,184 Q200,170 68,184 Z" fill={L.hat.color} stroke={O} strokeWidth={6} strokeLinejoin="round" /></g>);
    return out;
  })();

  const hoodBack = L.hat?.type === 'hood'
    ? <path d="M60,250 C40,40 360,40 340,250 C340,330 60,330 60,250 Z" fill={L.hat.color} stroke={O} strokeWidth={6} />
    : null;
  const hoodFront = L.hat?.type === 'hood'
    ? <path d="M70,240 C60,70 340,70 330,240 L316,240 C318,110 82,110 84,240 Z" fill={L.topShade} stroke={O} strokeWidth={6} strokeLinejoin="round" />
    : null;

  // torso
  const torso = (() => {
    const y0 = shY - 22;
    const body = `M118,${y0} Q200,${y0 - 18} 282,${y0} Q300,${y0 + 8} 296,${y0 + 60} L290,${hipY + 10} Q200,${hipY + 24} 110,${hipY + 10} L104,${y0 + 60} Q100,${y0 + 8} 118,${y0} Z`;
    const parts: React.ReactNode[] = [<path key="b" d={body} fill={L.topColor} stroke={O} strokeWidth={6} strokeLinejoin="round" />];
    if (L.top === 'hoodie') {
      parts.push(<path key="p" d={`M140,${hipY - 70} L260,${hipY - 70} L276,${hipY - 4} L124,${hipY - 4} Z`} fill={L.topShade} stroke={O} strokeWidth={5} strokeLinejoin="round" />);
      parts.push(<g key="s" stroke={O} strokeWidth={5} strokeLinecap="round"><line x1={182} y1={y0 + 20} x2={180} y2={y0 + 90} /><line x1={218} y1={y0 + 20} x2={220} y2={y0 + 90} /></g>);
      parts.push(<rect key="cuff" x={112} y={hipY - 8} width={176} height={22} rx={8} fill={L.topShade} stroke={O} strokeWidth={5} />);
    }
    if (L.top === 'tee' || L.top === 'tank') {
      parts.push(<path key="n" d={`M168,${y0 - 6} Q200,${y0 + 30} 232,${y0 - 6}`} fill={L.skin} stroke={O} strokeWidth={5} />);
    }
    if (L.top === 'stripe') {
      for (let i = 0; i < 4; i++) parts.push(<rect key={'st' + i} x={108} y={y0 + 40 + i * 52} width={184} height={20} fill={L.topShade} />);
      parts.push(<path key="o" d={body} fill="none" stroke={O} strokeWidth={6} strokeLinejoin="round" />);
    }
    if (L.top === 'suit') {
      parts.push(<path key="sh" d={`M175,${y0 - 4} L200,${y0 + 60} L225,${y0 - 4} Z`} fill={L.topShade} stroke={O} strokeWidth={4} />);
      parts.push(<path key="tie" d={`M195,${y0 + 6} L205,${y0 + 6} L212,${y0 + 110} L200,${y0 + 126} L188,${y0 + 110} Z`} fill="#a33a3a" stroke={O} strokeWidth={4} />);
    }
    if (L.top === 'dress') {
      parts.push(<path key="sk" d={`M110,${hipY - 20} L290,${hipY - 20} L320,${hipY + 120} L80,${hipY + 120} Z`} fill={L.topColor} stroke={O} strokeWidth={6} strokeLinejoin="round" />);
    }
    return parts;
  })();

  const shoe = (p: ReturnType<typeof fk>, dir: number) => (
    <path d={`M${p.hx - 26 * dir},${p.hy - 8} Q${p.hx - 30 * dir},${p.hy + 20} ${p.hx},${p.hy + 22} L${p.hx + 46 * dir},${p.hy + 22} Q${p.hx + 54 * dir},${p.hy + 4} ${p.hx + 18 * dir},${p.hy - 8} Z`}
      fill={L.shoes} stroke={O} strokeWidth={6} strokeLinejoin="round" />
  );

  const prop = (() => {
    if (hold === 'mic') {
      const hx = ra.hx, hy = ra.hy;
      const ang = Math.atan2(250 - hy, 205 - hx);
      const deg = (ang * 180) / Math.PI;
      return (<g transform={`translate(${hx},${hy}) rotate(${deg})`}>
        <rect x={-10} y={-11} width={70} height={22} rx={8} fill="#2b2b33" stroke={O} strokeWidth={5} />
        <circle cx={70} cy={0} r={20} fill="#b9bcc8" stroke={O} strokeWidth={5} />
        <path d="M58,-12 L82,12 M58,12 L82,-12" stroke={O} strokeOpacity={0.4} strokeWidth={3} />
      </g>);
    }
    if (hold === 'cassette') {
      const cx = (la.hx + ra.hx) / 2, cy = (la.hy + ra.hy) / 2 - 20;
      return <g transform={`translate(${cx},${cy})`}><Cassette label="DEMO" /></g>;
    }
    if (hold === 'notebook') {
      const cx = (la.hx + ra.hx) / 2, cy = (la.hy + ra.hy) / 2 - 10;
      return (<g transform={`translate(${cx},${cy}) rotate(-8)`}>
        <rect x={-70} y={-50} width={140} height={100} rx={6} fill="#f3ecd8" stroke={O} strokeWidth={5} />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={-56} x2={56} y1={-28 + i * 20} y2={-28 + i * 20} stroke="#8aa0c8" strokeWidth={3} />)}
      </g>);
    }
    if (hold === 'trophy') {
      return <g transform={`translate(${ra.hx},${ra.hy - 120})`}><Statue h={150} /></g>;
    }
    return null;
  })();

  return (
    <svg
      viewBox="0 0 400 820"
      width={S}
      height={S * 2.05}
      style={{position: 'absolute', left: x - S / 2, top: y - S * 2.05 + 10 * sc, overflow: 'visible', opacity}}
    >
      <g transform={flip ? 'translate(400,0) scale(-1,1)' : undefined}>
        {shadow && <ellipse cx={200} cy={806} rx={140} ry={18} fill="#000" opacity={0.28} />}
        {/* legs */}
        <Tube d={`M168,${hipY} L${lLeg.hx},${lLeg.hy - 10}`} color={L.pants} w={58} />
        <Tube d={`M232,${hipY} L${rLeg.hx},${rLeg.hy - 10}`} color={L.pants} w={58} />
        {shoe(lLeg, -1)}
        {shoe(rLeg, 1)}
        {/* arms behind for cross pose */}
        <g transform={`rotate(${a.tilt * 0.3} 200 ${hipY})`}>
          {torso}
          {pose !== 'cross' && arm(lSh, la)}
          {pose !== 'cross' && hand(la)}
          <g transform={`rotate(${a.tilt} 200 300)`}>
            {hoodBack}
            {/* ears */}
            <circle cx={88} cy={212} r={22} fill={L.skin} stroke={O} strokeWidth={6} />
            <circle cx={312} cy={212} r={22} fill={L.skin} stroke={O} strokeWidth={6} />
            {/* head */}
            <ellipse cx={200} cy={200} rx={114} ry={118} fill={L.skin} stroke={O} strokeWidth={6} />
            {L.beard && <path d="M98,220 C110,320 290,320 302,220 C290,262 250,290 200,290 C150,290 110,262 98,220 Z" fill={L.beard} opacity={0.55} />}
            {L.freckles && (
              <g fill="#c98767">{[[138, 238], [150, 246], [128, 248], [262, 238], [250, 246], [272, 248]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={3.2} />)}</g>
            )}
            <ellipse cx={132} cy={240} rx={18} ry={10} fill={C.cheek} opacity={0.45} />
            <ellipse cx={268} cy={240} rx={18} ry={10} fill={C.cheek} opacity={0.45} />
            {hairNode}
            {eyes}
            {brows}
            {L.glasses && (<g><rect x={130} y={186} width={60} height={36} rx={12} fill="#15151a" stroke={O} strokeWidth={5} /><rect x={210} y={186} width={60} height={36} rx={12} fill="#15151a" stroke={O} strokeWidth={5} /><line x1={190} y1={198} x2={210} y2={198} stroke={O} strokeWidth={6} /></g>)}
            {L.beard && look === 'dre' && <path d="M178,280 Q200,300 222,280 L216,300 Q200,312 184,300 Z" fill={L.beard} />}
            {mouth}
            {hoodFront}
          </g>
          {pose === 'cross' ? (
            <g>
              <Tube d={`M128,${shY} L150,${shY + 150} L268,${shY + 130}`} color={armColor} w={46} />
              <Tube d={`M272,${shY} L250,${shY + 150} L132,${shY + 130}`} color={armColor} w={46} />
            </g>
          ) : (
            <>{arm(rSh, ra)}{hand(ra)}</>
          )}
          {prop}
          {tint && <rect x={-50} y={-50} width={500} height={900} fill={tint} style={{mixBlendMode: 'multiply'}} />}
        </g>
      </g>
    </svg>
  );
};

export const Cassette: React.FC<{label?: string; color?: string}> = ({label = 'DEMO', color = '#e9e2cf'}) => (
  <g>
    <rect x={-80} y={-50} width={160} height={100} rx={10} fill="#2c2c36" stroke={O} strokeWidth={6} />
    <rect x={-66} y={-38} width={132} height={46} rx={6} fill={color} stroke={O} strokeWidth={4} />
    <text x={0} y={-6} textAnchor="middle" fontFamily="'Permanent Marker'" fontSize={22} fill="#b23b3b">{label}</text>
    <circle cx={-34} cy={24} r={12} fill="#f0f0f0" stroke={O} strokeWidth={4} />
    <circle cx={34} cy={24} r={12} fill="#f0f0f0" stroke={O} strokeWidth={4} />
  </g>
);

/** Generic golden award statue (not a trademark design) */
export const Statue: React.FC<{h?: number}> = ({h = 300}) => {
  const s = h / 300;
  return (
    <g transform={`scale(${s}) translate(-50,-300)`}>
      <defs>
        <linearGradient id="gold" x1="0" x2="1">
          <stop offset="0" stopColor="#b8860b" /><stop offset="0.45" stopColor="#ffe27a" /><stop offset="1" stopColor="#c99412" />
        </linearGradient>
      </defs>
      <rect x={10} y={250} width={80} height={46} rx={6} fill="#2a2a30" stroke={O} strokeWidth={5} />
      <rect x={22} y={232} width={56} height={22} rx={4} fill="url(#gold)" stroke={O} strokeWidth={5} />
      <path d="M50,20 C66,20 70,44 62,58 C80,66 80,96 74,128 L68,232 L32,232 L26,128 C20,96 20,66 38,58 C30,44 34,20 50,20 Z" fill="url(#gold)" stroke={O} strokeWidth={5} strokeLinejoin="round" />
      <path d="M30,88 L70,88 M34,120 L66,120" stroke="#9a6d0a" strokeWidth={4} />
    </g>
  );
};
