import React from 'react';
import {Character} from '../components/Character';
import {City, Room, Sky, SmallTown, Street, Vignette} from '../components/Background';
import {Boombox, Bubble, Car, Notes, Place, StormCloud, Sticker, Svg} from '../components/Props';
import {clamp, cue, lerp, pop} from '../lib/anim';
import {C} from '../lib/theme';
import {Layer, Rays, ShotFn} from './common';

const O = C.ink;

/** 0:21–0:38 — 1972, St. Joseph → Detroit → hard childhood → he finds rap */

const Baby: React.FC = () => (
  <Svg w={260} h={220} vb="0 0 260 220">
    <path d="M30,120 Q130,40 230,120 Q230,200 130,205 Q30,200 30,120 Z" fill="#cfe3f2" stroke={O} strokeWidth={7} />
    <circle cx={130} cy={92} r={52} fill={C.skin} stroke={O} strokeWidth={7} />
    <path d="M118,48 Q130,30 140,48" stroke={O} strokeWidth={5} fill="none" />
    <path d="M110,92 Q115,86 120,92 M140,92 Q145,86 150,92" stroke={O} strokeWidth={5} fill="none" strokeLinecap="round" />
    <ellipse cx={130} cy={112} rx={8} ry={5} fill="#c56a6a" />
    <ellipse cx={98} cy={106} rx={10} ry={6} fill={C.cheek} opacity={0.6} /><ellipse cx={162} cy={106} rx={10} ry={6} fill={C.cheek} opacity={0.6} />
  </Svg>
);

const ChildBorn: ShotFn = ({t}) => {
  const tBorn = cue('рождается', 23.9);
  const lit = clamp((t - tBorn + 0.3) / 0.4);
  return (
    <>
      <SmallTown t={t} litWindow={lit} />
      <Layer z={3}>
        <Place x={638} y={900} t={t} at={tBorn} scale={0.9}><Baby /></Place>
        <Place x={638} y={760} t={t} at={tBorn + 0.6}><Sticker text="17 октября 1972" size={44} /></Place>
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

const MapCard: React.FC<{t: number; a: number}> = ({t, a}) => {
  const p = clamp((t - a - 0.3) / 1.6);
  return (
    <Svg w={760} h={360} vb="0 0 760 360">
      <rect x={6} y={6} width={748} height={348} rx={18} fill="#efe6cf" stroke={O} strokeWidth={8} />
      <path d="M40,300 Q160,240 220,270 T420,230 T720,120" stroke="#c9b892" strokeWidth={30} fill="none" />
      <circle cx={140} cy={260} r={20} fill="#c8333a" stroke={O} strokeWidth={5} />
      <text x={140} y={320} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={34} fill={O}>МИССУРИ</text>
      <circle cx={630} cy={110} r={20} fill="#c8333a" stroke={O} strokeWidth={5} />
      <text x={630} y={70} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={34} fill={O}>ДЕТРОЙТ</text>
      <path d="M140,260 C280,320 420,90 630,110" stroke={O} strokeWidth={8} fill="none" pathLength={1000} strokeDasharray="1000" strokeDashoffset={1000 * (1 - p)} />
      <g transform={`translate(${140 + (630 - 140) * p},${260 - 150 * p - Math.sin(p * Math.PI) * 60})`}><circle r={16} fill={C.gold} stroke={O} strokeWidth={5} /></g>
    </Svg>
  );
};

const ChildMove: ShotFn = ({t, a}) => (
  <>
    <Sky t={t} top="#3a5f8f" bottom="#e9b88f" stars={false} />
    <City t={t} pan={(t - a) * 260} lit={0.2} tint="#3b3e5a" />
    <Street t={t} pan={(t - a) * 900} y={1400} lamps={false} />
    <Layer z={3}>
      <div style={{position: 'absolute', left: lerp(t, a, a + 2.8, 120, 380) - 210, top: 1170}}>
        <div style={{position: 'relative'}}>
          {/* little Marshall looking out of the window (drawn behind the car body) */}
          <Character look="kid" t={t} x={345} y={250} scale={0.34} face="smile" shadow={false} />
          <div style={{position: 'absolute', left: 0, top: 0}}><Car t={t} w={520} color="#8a6f4e" /></div>
        </div>
      </div>
    </Layer>
    <Layer z={4}><Place x={540} y={640} t={t} at={a + 0.2}><MapCard t={t} a={a} /></Place></Layer>
    <Vignette strength={0.4} />
  </>
);

const Wallet: React.FC = () => (
  <Svg w={260} h={200} vb="0 0 260 200">
    <path d="M20,60 L240,60 L240,180 L20,180 Z" fill="#7a4e2e" stroke={O} strokeWidth={7} strokeLinejoin="round" />
    <path d="M20,60 L130,20 L240,60" fill="#956039" stroke={O} strokeWidth={7} strokeLinejoin="round" />
    <text x={130} y={145} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={64} fill="#f3e7c4">$0</text>
  </Svg>
);

const ChildHard: ShotFn = ({t}) => {
  const tMoney = cue('денег', 31.4);
  const tProb = cue('вокруг', 32.7);
  return (
    <>
      <Room t={t} wall="#4d4458" rain />
      <Layer z={2}>
        {/* half-open door with shouting */}
        <div style={{position: 'absolute', left: 40, top: 760, width: 220, height: 660, background: '#2a2230', border: `8px solid ${O}`}} />
        <div style={{position: 'absolute', left: 40, top: 760, width: 120, height: 660, background: '#6b4a3a', border: `8px solid ${O}`, transform: 'skewY(-8deg)', transformOrigin: 'left'}} />
      </Layer>
      <Layer z={3}><Character look="kid" t={t} x={560} y={1440} scale={1.25} pose={t > tProb ? 'sad' : 'stand'} face={t > tMoney ? 'sad' : 'neutral'} /></Layer>
      <Layer z={4}>
        <Place x={850} y={1030} t={t} at={tMoney} rot={8}><Wallet /></Place>
        {t > tMoney + 0.2 && <div style={{position: 'absolute', left: 870 + Math.sin(t * 5) * 40, top: 860 - (t - tMoney) * 60}}><Svg w={70} h={50} vb="0 0 70 50"><ellipse cx={18} cy={20} rx={16} ry={14 * Math.abs(Math.sin(t * 20))} fill="#bdb6a6" stroke={O} strokeWidth={3} /><ellipse cx={52} cy={20} rx={16} ry={14 * Math.abs(Math.sin(t * 20))} fill="#bdb6a6" stroke={O} strokeWidth={3} /><ellipse cx={35} cy={26} rx={6} ry={14} fill="#6b6458" /></Svg></div>}
        <Place x={560} y={560} t={t} at={tProb}><StormCloud t={t} w={380} /></Place>
        <Place x={210} y={700} t={t} at={tProb + 0.3} rot={-8}><Bubble text="!!!" size={64} /></Place>
        <Place x={300} y={590} t={t} at={tProb + 0.7} rot={6}><Bubble text="#@$%!" size={54} /></Place>
      </Layer>
      <Vignette strength={0.6} />
    </>
  );
};

const ChildFinds: ShotFn = ({t, a}) => {
  const tFind = cue('находит', 35.1);
  const tLife = cue('изменит', 36.0);
  const glow = clamp((t - tFind) / 0.6);
  return (
    <>
      <Room t={t} wall="#4d4458" />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 780px 1250px, rgba(255,207,63,${0.45 * glow}) 0%, rgba(255,207,63,0) 55%)`}} />
      <Layer z={3}><Character look="teen" t={t} x={430} y={1440} pose={t > tLife ? 'listen' : 'stand'} face={t > tLife ? 'happy' : t > tFind ? 'shock' : 'sad'} /></Layer>
      <Layer z={4}>
        <Place x={800} y={1310} t={t} at={tFind - 0.2}><Boombox t={t} w={360} /></Place>
        {t > tFind && <div style={{opacity: glow}}><Notes t={t} x={800} y={1150} color={C.gold} n={7} /></div>}
        <Place x={790} y={640} t={t} at={tFind + 0.4} rot={-6}><div style={{background: '#2c2c36', border: `6px solid ${O}`, borderRadius: 12, padding: '10px 22px', color: '#f3e7c4', fontFamily: "'Permanent Marker'", fontSize: 50}}>HIP-HOP</div></Place>
      </Layer>
      <Vignette strength={0.5} />
    </>
  );
};

const RapWord: ShotFn = ({t, a}) => {
  const p = pop(t, a + 0.05, 8, 220);
  return (
    <>
      <Rays t={t} c1="#1b1426" c2="#c8333a" n={22} speed={40} cy={820} />
      <Layer z={3}>
        <div style={{position: 'absolute', left: 540, top: 820, transform: `translate(-50%,-50%) translateY(${(1 - p) * -900}px) rotate(${-20 + p * 20}deg) scale(1.7)`}}>
          <Svg w={200} h={420} vb="0 0 200 420">
            <rect x={70} y={170} width={60} height={240} rx={26} fill="#2b2b33" stroke={O} strokeWidth={8} />
            <circle cx={100} cy={100} r={86} fill="#b9bcc8" stroke={O} strokeWidth={8} />
            <path d="M40,60 L160,140 M40,140 L160,60 M100,14 L100,186 M14,100 L186,100" stroke={O} strokeOpacity={0.35} strokeWidth={6} />
          </Svg>
        </div>
      </Layer>
    </>
  );
};

export const ChildhoodShots = {ChildBorn, ChildMove, ChildHard, ChildFinds, RapWord};
