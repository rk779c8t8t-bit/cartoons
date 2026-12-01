import React from 'react';
import {Character} from '../components/Character';
import {City, Sky, Spotlight, Stage, Street, Vignette} from '../components/Background';
import {Flash, NameTape, PhoneCard, Place, ProtestSign, Stamp, TV, Wordmark, Notes} from '../components/Props';
import {cue, lerp, pop, clamp} from '../lib/anim';
import {C} from '../lib/theme';
import {Layer, ShotFn, Rays} from './common';

/** 0:00–0:21 — "Его ненавидели родители…" → "…знает его как Эминема." */

const IntroHate: ShotFn = ({t}) => {
  const tParents = cue('ненавидели', 0.4);
  const tPol = cue('критиковали', 2.3);
  const tBan = cue('запрещали', 4.7);
  const pose = t > tBan ? 'shrug' : 'stand';
  return (
    <>
      <Sky t={t} />
      <City t={t} pan={t * 30} />
      <Street t={t} pan={t * 40} y={1400} />
      {/* angry parents with signs */}
      <Layer z={2}>
        <Place x={0} y={0} t={t} at={tParents} from="bottom">
          <Character look="woman" t={t} x={170} y={1440} scale={0.78} face="angry" talking pose="fist" seed={1} />
          <Character look="man" t={t} x={920} y={1440} scale={0.8} face="shout" talking pose="point" flip seed={2} />
          <div style={{position: 'absolute', left: 30, top: 700}}><ProtestSign t={t} text="ВЫКЛЮЧИ ЭТО!" /></div>
          <div style={{position: 'absolute', left: 760, top: 690}}><ProtestSign t={t} seed={2} text="STOP SHADY" color="#f6dcd0" /></div>

        </Place>
      </Layer>
      {/* hero: Slim Shady era look */}
      <Layer z={3}>
        <Character look="shady" t={t} x={540} y={1430} scale={0.95} pose={pose} face={t > tBan ? 'grin' : 'neutral'} />
      </Layer>
      {/* politician on TV */}
      <Layer z={4}>
        <Place x={250} y={560} t={t} at={tPol} rot={-5}>
          <TV t={t} w={340} banner="«ЭТА МУЗЫКА ОПАСНА!»">
            <div style={{position: 'absolute', inset: 0, background: '#4a6a9a'}} />
            <Character look="man" t={t} x={150} y={330} scale={0.42} talking face="angry" pose="point" shadow={false} />
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, background: '#6b4a32', borderTop: `5px solid ${C.ink}`}} />
          </TV>
        </Place>
        {/* banned stamp on a CD */}
        <Place x={820} y={600} t={t} at={tBan - 0.1} rot={10}>
          <div style={{position: 'relative', width: 300, height: 300}}>
            <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(#d9dde6, #9aa3b5, #eef0f5, #a8b0c0, #d9dde6)', border: `7px solid ${C.ink}`}} />
            <div style={{position: 'absolute', inset: '40%', borderRadius: '50%', background: '#1d1b26'}} />
          </div>
        </Place>
        <Place x={820} y={600} t={t} at={tBan + 0.08} rot={-14} scale={1.0}>
          <Stamp text="ЗАПРЕЩЕНО" size={60} />
        </Place>
      </Layer>
      <Vignette />
    </>
  );
};

const PHONES = [
  {x: 170, y: 640, s: 'WITHOUT ME'}, {x: 900, y: 600, s: 'LOSE YOURSELF'}, {x: 150, y: 1060, s: 'STAN'},
  {x: 930, y: 1040, s: 'MOCKING-BIRD'}, {x: 330, y: 500, s: 'THE REAL SLIM SHADY'}, {x: 760, y: 480, s: 'SING FOR THE MOMENT'},
  {x: 120, y: 1320, s: 'NOT AFRAID'}, {x: 960, y: 1330, s: 'TILL I COLLAPSE'},
];

const IntroMillions: ShotFn = ({t}) => {
  const tM = cue('миллионы', 5.9);
  const tAgain = cue('снова', 8.3);
  return (
    <>
      <Stage t={t} big />
      <Layer z={3}><Character look="shady" t={t} x={540} y={1420} pose="mic" face="talk" talking /></Layer>
      <Layer z={5}>
        {PHONES.map((p, i) => (
          <Place key={i} x={p.x} y={p.y} t={t} at={(i < 4 ? tM : tAgain - 0.4) + (i % 4) * 0.22} scale={0.85}>
            <PhoneCard title={p.s} t={t} seed={i * 1.7} />
          </Place>
        ))}
      </Layer>
      <Vignette strength={0.5} />
    </>
  );
};

const IntroStory: ShotFn = ({t, a}) => {
  const tChange = cue('изменить', 12.4);
  const tFit = cue('обязательно', 13.7);
  const crowdX = (i: number) => 1200 - (t - tFit) * 260 + i * 150;
  return (
    <>
      <Sky t={t} />
      <City t={t} pan={(t - a) * 140} lit={0.55} />
      <Street t={t} pan={(t - a) * 420} y={1400} />
      {/* identical grey people walking one way… */}
      {t > tFit - 0.2 && (
        <Layer z={2} style={{opacity: clamp((t - tFit + 0.2) / 0.4), filter: 'grayscale(1) brightness(0.8)'}}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Character key={i} look="man" t={t} x={crowdX(i)} y={1320} scale={0.5} pose="walk" face="neutral" flip shadow={false} blink={false} />
          ))}
        </Layer>
      )}
      {/* …while he walks his own way */}
      <Layer z={3}><Character look="modern" t={t} x={520} y={1440} pose="walk" face={t > tChange ? 'smile' : 'neutral'} /></Layer>
      {t > tChange && <Layer z={4} style={{opacity: clamp((t - tChange) / 0.3)}}><Notes t={t} x={560} y={700} color={C.gold} /></Layer>}
      <Vignette />
    </>
  );
};

const IntroName: ShotFn = ({t, a}) => {
  const tName = cue('Маршалл', 17.0);
  const tEm = cue('Эминема', 19.6);
  const spot = clamp((t - a - 0.2) / 0.4);
  return (
    <>
      {t < tEm ? <Sky t={t} top="#0c0b14" bottom="#1d1830" /> : <Rays t={t} c1="#2a1838" c2="#3d2352" cy={1000} />}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1430, bottom: 0, background: '#0d0b13'}} />
      <Spotlight opacity={0.4 * spot} width={520} />
      <Layer z={3}><Character look="modern" t={t} x={540} y={1430} pose="cross" face={t > tEm ? 'grin' : 'focus'} /></Layer>
      <Layer z={5}>
        <Place x={540} y={470} t={t} at={tName} out={tEm - 0.05}><NameTape text="Маршалл Мэтерс" size={80} /></Place>
        {t >= tEm && (
          <div style={{position: 'absolute', left: 0, right: 0, top: 380, display: 'flex', justifyContent: 'center',
            transform: `scale(${2.2 - 1.2 * pop(t, tEm, 9, 220)})`, opacity: clamp((t - tEm) / 0.08)}}>
            <Wordmark size={200} color={C.gold} />
          </div>
        )}
      </Layer>
      <Flash t={t} at={tEm} dur={0.3} />
      <Vignette />
    </>
  );
};

export const IntroShots = {IntroHate, IntroMillions, IntroStory, IntroName};
