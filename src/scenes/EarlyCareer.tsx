import React from 'react';
import {Character, Cassette} from '../components/Character';
import {Room, Stage, Studio, Vignette} from '../components/Background';
import {AlbumCard} from '../components/AlbumCard';
import {Medal, Place, Sticker, Svg} from '../components/Props';
import {clamp, cue, lerp, pop, rand} from '../lib/anim';
import {C, W} from '../lib/theme';
import {Layer, Sparkles, ShotFn} from './common';

const O = C.ink;

/** 0:38–0:57 — Infinite (1996), never giving up, Rap Olympics (1997), the demo reaches Dr. Dre */

const RecordShop: React.FC<{t: number}> = () => (
  <svg width={W} height={1920} style={{position: 'absolute', inset: 0}}>
    <rect width={W} height={1920} fill="#3d3446" />
    {[0, 1, 2].map((r) => (
      <g key={r}>
        <rect x={40} y={420 + r * 260} width={1000} height={24} fill="#5a3b2b" stroke={O} strokeWidth={5} />
        {Array.from({length: 22}).map((_, i) => (
          <rect key={i} x={50 + i * 45} y={420 + r * 260 - 150 - rand(i + r * 30) * 40} width={36} height={150 + rand(i + r * 30) * 40}
            fill={['#c8333a', '#3f6fb5', '#ffcf3f', '#2f5a4a', '#e9e2cf', '#9b7bff'][(i + r) % 6]} stroke={O} strokeWidth={4} />
        ))}
      </g>
    ))}
    <rect x={0} y={1180} width={W} height={260} fill="#5a3b2b" stroke={O} strokeWidth={8} />
    <rect x={0} y={1180} width={W} height={30} fill="#6d4a35" />
    <rect x={0} y={1440} width={W} height={480} fill="#2a2330" />
    <g transform="translate(830,140) rotate(4)"><rect width={200} height={90} rx={10} fill="#c8333a" stroke={O} strokeWidth={6} /><text x={100} y={64} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={50} fill="#fff">RECORDS</text></g>
  </svg>
);

const DownChart: React.FC<{p: number}> = ({p}) => (
  <Svg w={380} h={280} vb="0 0 380 280">
    <rect x={4} y={4} width={372} height={272} rx={16} fill="#f3ecd8" stroke={O} strokeWidth={7} />
    <path d="M30,60 L120,120 L190,100 L260,190 L340,240" stroke={C.red} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={100} strokeDasharray="100" strokeDashoffset={100 * (1 - p)} />
    <text x={190} y={50} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={34} fill={O}>ПРОДАЖИ</text>
  </Svg>
);

const Infinite: ShotFn = ({t, a}) => {
  const tAlb = cue('альбом', 41.8);
  const tFail = cue('Успеха', 43.1);
  return (
    <>
      <RecordShop t={t} />
      <Layer z={3}><Character look="teen" t={t} x={340} y={1440} pose={t > tAlb ? 'point' : 'stand'} face={t > tFail ? 'sad' : t > tAlb ? 'happy' : 'smile'} flip={false} /></Layer>
      <Layer z={4}>
        <AlbumCard id="infinite" t={t} at={tAlb} x={720} y={760} size={400} rot={5} out={tFail + 0.9} />
        <Place x={760} y={720} t={t} at={tFail + 0.25}><DownChart p={clamp((t - tFail - 0.3) / 0.8)} /></Place>
        <Place x={760} y={1000} t={t} at={tFail + 0.6} rot={-6}><Sticker text="почти никто не купил" size={40} bg="#f3ecd8" /></Place>
      </Layer>
      <Vignette strength={0.5} />
    </>
  );
};

const Grind: ShotFn = ({t, a}) => {
  const n = Math.floor((t - a) * 3);
  return (
    <>
      <Room t={t} wall="#353048" dark={0.25} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 600px 1050px, rgba(255,220,140,0.45), rgba(0,0,0,0) 40%)'}} />
      {/* desk */}
      <Layer z={4}>
        <div style={{position: 'absolute', left: 280, top: 1200, width: 720, height: 40, background: '#6d4a35', border: `7px solid ${O}`, borderRadius: 6}} />
        <div style={{position: 'absolute', left: 320, top: 1240, width: 30, height: 200, background: '#5a3b2b', border: `6px solid ${O}`}} />
        <div style={{position: 'absolute', left: 930, top: 1240, width: 30, height: 200, background: '#5a3b2b', border: `6px solid ${O}`}} />
        {/* lamp */}
        <div style={{position: 'absolute', left: 820, top: 980}}>
          <Svg w={180} h={230} vb="0 0 180 230"><rect x={70} y={200} width={80} height={20} fill="#2b2b33" stroke={O} strokeWidth={5} /><line x1={110} y1={200} x2={80} y2={90} stroke={O} strokeWidth={10} /><path d="M20,110 L80,60 L120,110 Z" fill="#c8333a" stroke={O} strokeWidth={6} strokeLinejoin="round" /></Svg>
        </div>
        {/* crumpled pages */}
        {Array.from({length: Math.min(n, 7)}).map((_, i) => (
          <div key={i} style={{position: 'absolute', left: 100 + rand(i) * 860, top: 1380 + rand(i + 4) * 60, width: 70, height: 60, borderRadius: '45%', background: '#efe9d8', border: `5px solid ${O}`, transform: `rotate(${i * 50}deg)`}} />
        ))}
      </Layer>
      <Layer z={3}><Character look="teen" t={t} x={560} y={1440} pose="write" face="focus" holding="notebook" /></Layer>
      <Layer z={5}>
        <Place x={560} y={560} t={t} at={cue('собирается', 45.4)} rot={-4}><Sticker text="не сдаваться" size={56} bg={C.gold} /></Place>
      </Layer>
      <Vignette strength={0.6} />
    </>
  );
};

const Olympics: ShotFn = ({t}) => {
  const tSecond = cue('второе', 49.7);
  return (
    <>
      <Stage t={t} color="#2c3f7a" />
      <Layer z={2}>
        <div style={{position: 'absolute', left: 140, top: 520, width: 800, padding: '10px 0', background: '#1d1b26', border: `6px solid ${C.gold}`, borderRadius: 14, color: C.gold, fontFamily: "'Permanent Marker'", fontSize: 64, textAlign: 'center'}}>RAP OLYMPICS '97</div>
      </Layer>
      <Layer z={3}><Character look="early" t={t} x={540} y={1420} pose={t > tSecond + 0.4 ? 'fist' : 'mic'} holding="mic" face={t > tSecond + 0.4 ? 'happy' : 'talk'} talking={t < tSecond + 0.4} /></Layer>
      <Layer z={4}>
        <Place x={820} y={820} t={t} at={tSecond} from="top"><Medal text="2" w={220} /></Place>
        <Place x={260} y={860} t={t} at={tSecond + 0.35} rot={-8}><Sticker text="2-е место" size={60} /></Place>
      </Layer>
      <Vignette strength={0.5} />
    </>
  );
};

const Dre: ShotFn = ({t}) => {
  const tTape = cue('демозапись', 52.7);
  const tLand = cue('попадает', 53.3) + 0.25;
  const tSee = cue('видит', 55.2);
  const tSpec = cue('особенное', 56.2);
  const fp = clamp((t - tTape) / (tLand - tTape));
  const tx = 300 + (760 - 300) * fp, ty = 1080 - Math.sin(fp * Math.PI) * 380 + (fp > 0.99 ? 0 : 0);
  return (
    <>
      <Studio t={t} />
      <Layer z={3}>
        <Character look="early" t={t} x={280} y={1440} scale={0.92} pose={t < tTape ? 'hold' : t > tSpec ? 'thumbs' : 'stand'} face={t > tSee ? 'happy' : 'neutral'} holding={t < tTape ? 'cassette' : 'none'} />
        <Character look="dre" t={t} x={780} y={1440} scale={0.98} flip pose={t > tSpec ? 'thumbs' : t > tLand ? 'listen' : 'stand'} face={t > tSee ? (t > tSpec ? 'happy' : 'shock') : 'neutral'} seed={3} />
      </Layer>
      <Layer z={5}>
        {t > tTape && t < tLand + 0.2 && <div style={{position: 'absolute', left: tx, top: ty, transform: `translate(-50%,-50%) rotate(${fp * 540}deg)`}}><Svg w={170} h={110} vb="-85 -55 170 110"><Cassette /></Svg></div>}
        <Place x={780} y={560} t={t} at={tSee} scale={1.2}><div style={{fontFamily: 'Oswald', fontWeight: 700, fontSize: 160, color: C.gold, WebkitTextStroke: `10px ${O}`, paintOrder: 'stroke fill'}}>!</div></Place>
        {t > tSpec - 0.2 && <Sparkles t={t} n={18} area={[560, 520, 460, 700]} />}
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

export const EarlyCareerShots = {Infinite, Grind, Olympics, Dre};
