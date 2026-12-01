import React from 'react';
import {Character} from '../components/Character';
import {Sky, Spotlight, Studio, Vignette} from '../components/Background';
import {AlbumCard} from '../components/AlbumCard';
import {Flash, Place, Speedometer, Sticker, Svg} from '../components/Props';
import {clamp, cue, lerp, pop, rand} from '../lib/anim';
import {C, H, W} from '../lib/theme';
import {Layer, Rays, ShotFn, Smoke, Sparkles} from './common';

const O = C.ink;

/** 1:50–2:21 — 2013–2020 albums, Rap God, Rock & Roll Hall of Fame (2022), The Death of Slim Shady (2024) */

const Albums: ShotFn = ({t}) => {
  const cards = [
    {id: 'mmlp2' as const, at: cue('The', 110.7), x: 400, y: 560, r: -6},
    {id: 'revival' as const, at: cue('Revival', 112.6), x: 790, y: 590, r: 5},
    {id: 'kamikaze' as const, at: cue('Kamikaze', 113.3), x: 560, y: 930, r: 4},
    {id: 'mtbmb' as const, at: cue('Music', 114.2), x: 880, y: 980, r: -5},
  ];
  return (
    <>
      <Studio t={t} glow="#2a3350" />
      <Layer z={3}><Character look="modern" t={t} x={210} y={1440} scale={0.82} pose="point" face="smile" /></Layer>
      <Layer z={4}>{cards.map((c) => <AlbumCard key={c.id} id={c.id} t={t} at={c.at} x={c.x} y={c.y} size={320} rot={c.r} vinyl={false} />)}</Layer>
      <Vignette strength={0.4} />
    </>
  );
};

const FLY = ['РИФМА', 'ФЛОУ', 'СЛОГ', 'БИТ', 'ТЕМП', 'РИТМ', 'СЛОВО', 'ПАНЧ', 'БАРЫ', 'СКОРОСТЬ'];

const RapGod: ShotFn = ({t, a}) => {
  const tGod = cue('Rap', 118.0);
  const tSpeed = cue('скорость', 120.2);
  const v = clamp((t - tSpeed + 0.6) / 1.2);
  return (
    <>
      <Rays t={t} c1="#0f0f18" c2="#1f1f33" n={30} speed={90} cy={900} />
      {/* flying words = speed */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {Array.from({length: 18}).map((_, i) => {
          const sp = 900 + rand(i) * 900;
          const x = W + 300 - ((t * sp + rand(i + 3) * 2000) % (W + 700));
          const y = 300 + rand(i + 8) * 1100;
          return <text key={i} x={x} y={y} fontFamily="Oswald" fontWeight={700} fontSize={40 + rand(i + 1) * 40} fill="#fff" opacity={0.18 + rand(i + 2) * 0.25}>{FLY[i % FLY.length]}</text>;
        })}
      </svg>
      <Layer z={3}><Character look="modern" t={t} x={540} y={1430} scale={0.92} pose="rapfast" face="focus" talking /></Layer>
      <Layer z={4}>
        <AlbumCard id="rapgod" t={t} at={tGod} x={820} y={560} size={300} rot={6} vinyl={false} />
        <Place x={260} y={560} t={t} at={tSpeed - 0.6}><Speedometer v={v} w={330} /></Place>
        <Place x={540} y={1250} t={t} at={cue('технику', 120.8)} rot={-3}><Sticker text="техника 100%" size={46} bg={C.gold} /></Place>
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

const HallOfFame: ShotFn = ({t}) => {
  const tIn = cue('включают', 124.3);
  return (
    <>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <rect width={W} height={H} fill="#2b2033" />
        {[60, 300, 640, 880].map((x, i) => (
          <g key={i}><rect x={x} y={420} width={140} height={1010} fill="#d8cfbf" stroke={O} strokeWidth={8} />
            {[0, 1, 2].map((k) => <line key={k} x1={x + 35 + k * 35} y1={440} x2={x + 35 + k * 35} y2={1410} stroke="#b9ae9a" strokeWidth={6} />)}
            <rect x={x - 20} y={400} width={180} height={40} fill="#e8e0d0" stroke={O} strokeWidth={6} /><rect x={x - 20} y={1410} width={180} height={30} fill="#e8e0d0" stroke={O} strokeWidth={6} /></g>
        ))}
        <rect x={0} y={1440} width={W} height={H} fill="#6a1f2b" />
        <rect x={0} y={1440} width={W} height={20} fill="#3a1018" />
      </svg>
      <Spotlight opacity={0.35} width={560} floor={1440} />
      <Layer z={2}>
        <div style={{position: 'absolute', left: 130, top: 460, width: 820, background: 'linear-gradient(#ffe27a,#c99412)', border: `8px solid ${O}`, borderRadius: 16, padding: '14px 10px', textAlign: 'center', fontFamily: 'Oswald', fontWeight: 700, color: O}}>
          <div style={{fontSize: 46}}>ROCK & ROLL HALL OF FAME</div>
          <div style={{fontSize: 34}}>2022</div>
        </div>
      </Layer>
      <Layer z={3}><Character look="modern" t={t} x={540} y={1450} pose={t > tIn ? 'cheer' : 'stand'} face={t > tIn ? 'happy' : 'smile'} /></Layer>
      <Layer z={4}>
        <Place x={830} y={1080} t={t} at={tIn + 0.2} rot={6}><Sticker text="★ EMINEM ★" size={52} /></Place>
        {t > tIn && <Sparkles t={t} n={26} />}
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

const Year2024: ShotFn = ({t, a}) => {
  const come = clamp((t - a - 0.2) / 1.8);
  return (
    <>
      <Sky t={t} top="#07070c" bottom="#1a1426" />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1430, bottom: 0, background: '#09080d'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 540px 1000px, rgba(200,200,255,0.35), rgba(0,0,0,0) 45%)'}} />
      <Layer z={3}>
        <div style={{position: 'absolute', inset: 0, transformOrigin: '540px 1430px', transform: `scale(${0.75 + come * 0.25})`, opacity: 0.4 + come * 0.6}}>
          <Character look="modern2024" t={t} x={540} y={1430} pose="walk" face="focus" />
        </div>
      </Layer>
      <Smoke t={t} at={a} x={540} y={1380} color="#2a2838" size={1.4} />
      <Vignette strength={0.7} />
    </>
  );
};

const FaceOff: ShotFn = ({t, a}) => {
  const tShady = cue('Slim', 130.8);
  const tAlb = cue('Death', 133.3) - 0.15;
  const split = pop(t, a + 0.1, 14, 150);
  return (
    <>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <polygon points={`0,0 ${620 * split},0 ${460 * split},${H} 0,${H}`} fill="#3a4f9a" />
        <polygon points={`${W},0 ${W - (W - 620) * split},0 ${W - (W - 460) * split},${H} ${W},${H}`} fill="#1c1c26" />
        <polygon points={`0,1430 ${W},1430 ${W},${H} 0,${H}`} fill="#0e0d14" opacity={0.85} />
      </svg>
      <Layer z={3}>
        <Character look="shady" t={t} x={260} y={1430} scale={0.85} pose={t > tShady ? 'point' : 'stand'} face="grin" />
        <Character look="modern2024" t={t} x={820} y={1430} scale={0.85} flip pose="cross" face="focus" />
      </Layer>
      <Layer z={4}>
        <Place x={540} y={960} t={t} at={tShady}><div style={{fontFamily: 'Oswald', fontWeight: 700, fontSize: 170, color: C.gold, WebkitTextStroke: `12px ${O}`, paintOrder: 'stroke fill', transform: 'rotate(-8deg)'}}>VS</div></Place>
        <AlbumCard id="tdoss" t={t} at={tAlb} x={540} y={600} size={400} rot={-3} />
      </Layer>
      <Flash t={t} at={tAlb} dur={0.25} />
      <Vignette strength={0.45} />
    </>
  );
};

const AlterEgo: ShotFn = ({t}) => {
  const tEgo = cue('альтер', 137.1);
  const tChar = cue('персонажу', 138.2);
  const tFame = cue('мировая', 140.2);
  const flash = clamp((t - tChar) / 0.5);
  return (
    <>
      <Studio t={t} glow="#3b2c4e" />
      {/* mirror */}
      <Layer z={2}>
        <div style={{position: 'absolute', left: 560, top: 560, width: 440, height: 880, borderRadius: '220px 220px 30px 30px', background: '#c9a24a', border: `10px solid ${O}`, padding: 26, boxSizing: 'border-box'}}>
          <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: '200px 200px 14px 14px', overflow: 'hidden', background: `linear-gradient(135deg, #9fc3d9, #5f7f9f)`, border: `6px solid ${O}`}}>
            <div style={{position: 'absolute', inset: 0, background: `rgba(255,224,122,${0.5 * flash})`}} />
            <Character look="shady" t={t} x={194} y={900} scale={0.95} flip pose={t > tEgo ? 'point' : 'stand'} face="grin" talking={t > tEgo && t < tEgo + 1} shadow={false} />
            <div style={{position: 'absolute', left: -40, top: 0, width: 80, height: '100%', background: 'rgba(255,255,255,0.35)', transform: `rotate(20deg) translateX(${(t * 120) % 600}px)`}} />
          </div>
        </div>
      </Layer>
      <Layer z={3}><Character look="modern2024" t={t} x={300} y={1440} pose={t > tFame ? 'fist' : 'stand'} face={t > tEgo ? 'smile' : 'focus'} /></Layer>
      <Layer z={4}>
        <Place x={290} y={540} t={t} at={tChar} rot={-8} scale={1.5}><AlbumMini /></Place>
        {t > tFame && <Sparkles t={t} n={22} />}
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

const AlbumMini: React.FC = () => (
  <div style={{background: '#f3ecd8', border: `6px solid ${O}`, borderRadius: 10, padding: '10px 20px', fontFamily: 'Oswald', fontWeight: 700, color: O, fontSize: 40, textAlign: 'center', boxShadow: '0 10px 0 rgba(0,0,0,0.3)', filter: 'sepia(0.5)'}}>
    <div style={{fontSize: 30, color: '#8a6a3a'}}>ВСЁ НАЧАЛОСЬ В</div>1999
  </div>
);

export const ModernEraShots = {Albums, RapGod, HallOfFame, Year2024, FaceOff, AlterEgo};
