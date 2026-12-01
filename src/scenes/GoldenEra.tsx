import React from 'react';
import {Character, Statue} from '../components/Character';
import {City, Room, Sky, Spotlight, Stage, Street, Vignette} from '../components/Background';
import {AlbumCard} from '../components/AlbumCard';
import {Clapper, Globe, Newspaper, Place, RoadSign, Sticker, Svg} from '../components/Props';
import {clamp, cue, lerp, pop} from '../lib/anim';
import {C, H, W} from '../lib/theme';
import {CameraFlashes, Layer, Rays, ShotFn, Sparkles} from './common';

const O = C.ink;

/** 1:10–1:31 — MMLP (2000), The Eminem Show (2002), 8 Mile + Lose Yourself, the Oscar (2003) */

const MMLP: ShotFn = ({t, a}) => {
  const tAlb = cue('The', 71.4);
  const tHit = cue('мировым', 73.0);
  const land = a + 1.9;
  const drop = pop(t, land, 10, 160);
  const pins = [{x: 380, y: 1090, s: 'LONDON'}, {x: 720, y: 1060, s: 'TOKYO'}, {x: 300, y: 1290, s: 'BERLIN'}, {x: 790, y: 1300, s: 'SYDNEY'}];
  return (
    <>
      <Sky t={t} top="#0d1030" bottom="#2b2156" />
      <Layer z={2}><div style={{position: 'absolute', left: 540 - 380, top: 940}}><Globe t={t} r={380} /></div></Layer>
      <Layer z={3}>
        {t > land && <Character look="shady" t={t} x={540} y={945 - (1 - drop) * 900} scale={0.62} pose={t > tHit ? 'cheer' : 'wave'} face="happy" />}
      </Layer>
      <Layer z={4}>
        <AlbumCard id="mmlp" t={t} at={tAlb} x={830} y={640} size={320} rot={6} />
        {pins.map((p, i) => (
          <Place key={i} x={p.x} y={p.y} t={t} at={tHit + i * 0.15}><Sticker text={`★ ${p.s}`} size={30} /></Place>
        ))}
        <Place x={240} y={640} t={t} at={tHit + 0.2} rot={-8}><Sticker text="мировой хит" size={50} bg="#ff5f6d" fg="#fff" /></Place>
      </Layer>
      <Vignette strength={0.4} />
    </>
  );
};

const Curtain: React.FC<{p: number; side: 'l' | 'r'}> = ({p, side}) => (
  <div style={{position: 'absolute', top: 0, bottom: 0, width: W / 2 + 40, [side === 'l' ? 'left' : 'right']: -p * (W / 2 - 80),
    background: 'repeating-linear-gradient(90deg, #8e1f2b 0 60px, #a8293a 60px 100px, #7a1824 100px 120px)', borderRight: side === 'l' ? `8px solid ${O}` : undefined, borderLeft: side === 'r' ? `8px solid ${O}` : undefined, zIndex: 6}} />
);

const EminemShow: ShotFn = ({t, a}) => {
  const tOut = cue('Выходит', 76.1);
  const open = clamp((t - a - 0.6) / 1.0);
  return (
    <>
      <Stage t={t} color="#5a2a3a" />
      <Spotlight opacity={0.4} x={400} width={480} />
      <Layer z={3}><Character look="shady" t={t} x={400} y={1420} pose="wave" face="happy" /></Layer>
      <Curtain p={open} side="l" /><Curtain p={open} side="r" />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 380, background: 'repeating-linear-gradient(90deg, #8e1f2b 0 60px, #a8293a 60px 100px)', borderBottom: `10px solid ${O}`, zIndex: 7, borderRadius: '0 0 40% 40% / 0 0 30% 30%'}} />
      <Layer z={8}><AlbumCard id="show" t={t} at={tOut} x={790} y={880} size={340} rot={6} /></Layer>
    </>
  );
};

const EightMile: ShotFn = ({t, a}) => {
  const tFilm = cue('снимается', 78.8);
  return (
    <>
      <Sky t={t} top="#283048" bottom="#6b5a6e" stars={false} />
      <City t={t} pan={(t - a) * 40} lit={0.3} tint="#2d2a40" />
      <Street t={t} y={1410} pan={(t - a) * 30} />
      <Layer z={2}><div style={{position: 'absolute', left: 60, top: 700}}><RoadSign text="8 MILE RD" w={360} /></div></Layer>
      <Layer z={3}><Character look="rabbit" t={t} x={600} y={1440} pose={t > tFilm + 0.4 ? 'mic' : 'walk'} holding={t > tFilm + 0.4 ? 'mic' : 'none'} face={t > tFilm + 0.4 ? 'focus' : 'neutral'} talking={t > tFilm + 0.4} /></Layer>
      <Layer z={4}>
        <Place x={820} y={560} t={t} at={tFilm} rot={8}><Clapper t={t} at={tFilm + 0.05} /></Place>
      </Layer>
      {/* film frame */}
      {t > tFilm && <div style={{position: 'absolute', inset: 30, border: '6px solid rgba(255,255,255,0.5)', borderRadius: 20, zIndex: 9, opacity: clamp((t - tFilm) / 0.3)}}>
        <div style={{position: 'absolute', right: 30, top: 300, display: 'flex', alignItems: 'center', gap: 10, color: '#fff', fontFamily: 'Oswald', fontWeight: 700, fontSize: 40}}>
          <div style={{width: 26, height: 26, borderRadius: 13, background: Math.sin(t * 8) > 0 ? C.red : 'transparent'}} />REC</div>
      </div>}
      <Vignette strength={0.55} />
    </>
  );
};

const LoseYourself: ShotFn = ({t}) => {
  const tSong = cue('Lose', 82.3);
  return (
    <>
      <Room t={t} wall="#2f2b3c" dark={0.3} night />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 560px 1100px, rgba(255,220,140,0.4), rgba(0,0,0,0) 45%)'}} />
      <Layer z={3}><Character look="rabbit" t={t} x={330} y={1440} pose="write" holding="notebook" face="focus" /></Layer>
      <Layer z={4}>
        <AlbumCard id="lose" t={t} at={tSong} x={770} y={760} size={360} rot={5} vinyl={false} />
        {t > tSong && <Sparkles t={t} n={12} area={[240, 380, 600, 520]} color={C.gold} />}
      </Layer>
      <Vignette strength={0.6} />
    </>
  );
};

const Oscar: ShotFn = ({t, a}) => {
  const tPrize = cue('премию', 85.9);
  const rise = pop(t, a + 0.3, 12, 120);
  return (
    <>
      <Rays t={t} c1="#3a0f1a" c2="#5a1a2a" cy={900} speed={8} />
      <Spotlight opacity={0.45} width={700} />
      <Layer z={3}>
        <div style={{position: 'absolute', left: 540, top: 1430 + (1 - rise) * 700}}>
          <svg width={400} height={760} viewBox="-200 -740 400 760" style={{position: 'absolute', left: -200, top: -740, overflow: 'visible'}}>
            <circle cx={0} cy={-420} r={240} fill="#ffe27a" opacity={0.18 + 0.08 * Math.sin(t * 4)} />
            <Statue h={700} />
          </svg>
        </div>
      </Layer>
      <Layer z={4}><Sparkles t={t} n={30} /></Layer>
      <CameraFlashes t={t} from={tPrize - 0.2} to={a + 4} n={14} />
      <Layer z={5}><Place x={540} y={540} t={t} at={cue('Оскар', 86.3)}><Sticker text="«Оскар» · Lose Yourself" size={54} /></Place></Layer>
      <Vignette strength={0.5} />
    </>
  );
};

const OscarNews: ShotFn = ({t, a}) => {
  const tFirst = cue('впервые', 87.8);
  const tBest = cue('лучшую', 89.6);
  return (
    <>
      <Stage t={t} color="#4a1a2a" crowd={false} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1480, bottom: 0, background: '#120d16'}} />
      <Layer z={3}><Character look="rabbit" t={t} x={330} y={1440} pose="fist" holding="trophy" face="happy" /></Layer>
      <Layer z={4}>
        <Place x={760} y={620} t={t} at={a + 0.2} rot={6} from="right"><Newspaper head="Первый «Оскар» в истории рэпа" mast="HOLLYWOOD DAILY" w={440} sub="Lose Yourself — лучшая песня" /></Place>
        <Place x={780} y={1060} t={t} at={tFirst} rot={-6}><Sticker text="впервые!" size={64} bg={C.gold} /></Place>
        <Place x={760} y={1200} t={t} at={tBest} rot={4}><Sticker text="Best Original Song" size={40} bg="#f6f3ec" /></Place>
      </Layer>
      <CameraFlashes t={t} from={a} to={a + 4.4} n={12} />
      <Vignette strength={0.5} />
    </>
  );
};

export const GoldenEraShots = {MMLP, EminemShow, EightMile, LoseYourself, Oscar, OscarNews};
