import React from 'react';
import {Character} from '../components/Character';
import {Spotlight, Studio, Vignette} from '../components/Background';
import {AlbumCard} from '../components/AlbumCard';
import {Flash, Newspaper, Place, Sticker} from '../components/Props';
import {cue} from '../lib/anim';
import {C} from '../lib/theme';
import {Layer, Rays, ShotFn, Smoke} from './common';

/** 0:57–1:10 — The Slim Shady LP (1999) and the birth of Slim Shady */

const SlimLP: ShotFn = ({t}) => {
  const tOut = cue('выходит', 59.2);
  const tInd = cue('индустрия', 61.9);
  return (
    <>
      <Studio t={t} glow="#3a4f9a" />
      <Spotlight opacity={0.25} width={600} />
      <Layer z={3}><Character look="shady" t={t} x={540} y={1440} scale={0.85} pose={t > tInd ? 'cross' : 'point'} face={t > tInd ? 'grin' : 'smile'} /></Layer>
      <Layer z={5}>
        <AlbumCard id="sslp" t={t} at={tOut} x={540} y={555} size={370} rot={-3} out={tInd - 0.2} />
        <Place x={300} y={600} t={t} at={tInd} rot={-10} from="left"><Newspaper head="Кто такой Slim Shady?" mast="DETROIT NEWS" w={420} /></Place>
        <Place x={790} y={740} t={t} at={cue('никогда', 62.8)} rot={8} from="right"><Newspaper head="Скандал в эфире!" mast="DAILY NEWS" w={400} /></Place>
        <Place x={540} y={470} t={t} at={cue('прежней', 63.8)} rot={-3} from="top"><Newspaper head="Рэп уже не будет прежним" mast="MUSIC WEEKLY" w={460} /></Place>
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

const ShadyAppears: ShotFn = ({t, a}) => {
  const tPop = a + 0.35;
  return (
    <>
      <Rays t={t} c1="#2a1f55" c2="#3b2d78" cy={1000} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1430, bottom: 0, background: '#16122a'}} />
      <Smoke t={t} at={tPop - 0.1} x={540} y={1150} />
      <Layer z={3}>
        {t >= tPop && (
          <div style={{position: 'absolute', inset: 0, transformOrigin: '540px 1430px', transform: `scale(${Math.min(1, 0.3 + (t - tPop) * 4)})`}}>
            <Character look="shady" t={t} x={540} y={1430} pose={t > cue('непредсказ', 68.4) ? 'shrug' : 'point'} face="grin" />
          </div>
        )}
      </Layer>
      <Layer z={5}>
        <Place x={290} y={560} t={t} at={cue('дерзкий', 66.2)} rot={-10}><Sticker text="дерзкий" size={62} bg={C.gold} /></Place>
        <Place x={790} y={760} t={t} at={cue('провокац', 66.8)} rot={8}><Sticker text="провокационный" size={52} bg="#ff5f6d" fg="#fff" /></Place>
        <Place x={330} y={960} t={t} at={cue('непредсказ', 68.4)} rot={-5}><Sticker text="непредсказуемый" size={52} bg="#f6f3ec" /></Place>
      </Layer>
      <Flash t={t} at={tPop} dur={0.2} color="#ffe07a" />
      <Vignette strength={0.4} />
    </>
  );
};

export const SlimShadyShots = {SlimLP, ShadyAppears};
