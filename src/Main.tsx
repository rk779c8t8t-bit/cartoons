import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {SHOTS, DATE_CARDS, ShotCfg} from './data/SceneConfig';
import {CameraMovement} from './components/CameraMovement';
import {Subtitle} from './components/Subtitle';
import {HookTitle} from './components/HookTitle';
import {DateCard, LocationPill, YearBadge} from './components/YearBadge';
import {Grain} from './components/Background';
import {Voiceover} from './audio/Voiceover';
import {Music} from './audio/Music';
import {SoundEffects} from './audio/SoundEffects';
import {SHOT_COMPONENTS} from './scenes';
import {clamp, cue} from './lib/anim';
import {ensureFonts} from './lib/fonts';
import {FONT} from './lib/theme';

ensureFonts();

const TR = 0.3; // transition length, s

const yearAt = (s: ShotCfg, t: number): {year: string; since: number} | null => {
  if (!s.year) return null;
  if (typeof s.year === 'string') return {year: s.year, since: s.a};
  let cur = s.year[0];
  for (const y of s.year) if (t >= y.at) cur = y;
  return {year: cur.year, since: Math.max(s.a, cur.at)};
};

const ShotView: React.FC<{s: ShotCfg; t: number}> = ({s, t}) => {
  const Comp = SHOT_COMPONENTS[s.id];
  return (
    <CameraMovement t={t} a={s.a} b={s.b} cam={s.cam}>
      {Comp ? <Comp t={t} a={s.a} b={s.b} /> : (
        <AbsoluteFill style={{background: '#222', color: '#fff', fontFamily: FONT, fontSize: 80, justifyContent: 'center', alignItems: 'center'}}>{s.id}</AbsoluteFill>
      )}
    </CameraMovement>
  );
};

export const Main: React.FC<{offset?: number; audio?: boolean}> = ({offset = 0, audio = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps + offset;
  const idx = Math.max(0, SHOTS.findIndex((s) => t >= s.a && t < s.b));
  const shot = SHOTS[idx] ?? SHOTS[SHOTS.length - 1];
  const prev = idx > 0 ? SHOTS[idx - 1] : null;
  const k = clamp((t - shot.a) / TR);
  const inTr = prev && k < 1 && shot.transition !== 'cut';
  const tr = shot.transition ?? 'fade';

  let style: React.CSSProperties = {};
  if (inTr) {
    if (tr === 'fade') style = {opacity: k};
    if (tr === 'zoom') style = {opacity: k, transform: `scale(${1.18 - 0.18 * k})`};
    if (tr === 'wipe') style = {clipPath: `inset(0 0 0 ${(1 - k) * 100}%)`};
  }

  // year badge: find when the current label first appeared (it may span several shots)
  const y = yearAt(shot, t);
  let since = y?.since ?? 0;
  if (y) for (let i = idx - 1; i >= 0; i--) {
    const py = yearAt(SHOTS[i], SHOTS[i].b - 0.01);
    if (py && py.year === y.year) since = SHOTS[i].a; else break;
  }
  let placeSince = shot.a;
  for (let i = idx - 1; i >= 0 && shot.place && SHOTS[i].place === shot.place; i--) placeSince = SHOTS[i].a;

  const fadeEnd = clamp((t - 165.6) / 2.2);

  return (
    <AbsoluteFill style={{background: '#0d0c12', overflow: 'hidden'}}>
      {inTr && prev && <AbsoluteFill><ShotView s={prev} t={t} /></AbsoluteFill>}
      <AbsoluteFill style={style}><ShotView s={shot} t={t} /></AbsoluteFill>
      {inTr && tr === 'wipe' && (
        <div style={{position: 'absolute', top: 0, bottom: 0, width: 40, left: `${(1 - k) * 100}%`, marginLeft: -20, background: '#0d0c12', boxShadow: '0 0 40px #000'}} />
      )}
      {inTr && tr === 'flash' && <AbsoluteFill style={{background: '#fff', opacity: 1 - k}} />}

      <Grain t={t} />
      {y && <YearBadge year={y.year} t={t} since={since} />}
      {shot.place && <LocationPill text={shot.place} t={t} since={placeSince} />}
      {DATE_CARDS.map((d) => <DateCard key={d.year} year={d.text} label={d.label} t={t} at={cue(d.year, d.near)} />)}
      <HookTitle t={t} />
      <Subtitle t={t} />
      {fadeEnd > 0 && <AbsoluteFill style={{background: '#000', opacity: fadeEnd * 0.85}} />}

      {audio && (
        <>
          {offset === 0 ? <Voiceover /> : null}
          {offset === 0 ? <Music /> : null}
          <SoundEffects offset={offset} />
        </>
      )}
    </AbsoluteFill>
  );
};
