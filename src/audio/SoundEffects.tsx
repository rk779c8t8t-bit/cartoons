import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import {SFX} from '../data/Timeline';

export const SoundEffects: React.FC<{offset?: number}> = ({offset = 0}) => {
  const {fps, durationInFrames} = useVideoConfig();
  return (
    <>
      {SFX.map((s, i) => {
        const from = Math.round((s.at - offset) * fps);
        if (from >= durationInFrames || from + (s.dur ?? 4) * fps < 0) return null;
        const len = s.dur ? Math.round(s.dur * fps) : undefined;
        return (
          <Sequence key={i} from={from} durationInFrames={len} layout="none">
            <Audio src={staticFile(`audio/sfx/${s.file}`)} volume={(f) => {
              // gentle fades so nothing jumps
              const fi = Math.min(1, f / 6);
              const fo = len ? Math.min(1, (len - f) / 12) : 1;
              return s.vol * fi * Math.max(0, fo);
            }} />
          </Sequence>
        );
      })}
    </>
  );
};
