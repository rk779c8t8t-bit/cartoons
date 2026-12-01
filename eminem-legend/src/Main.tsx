import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {S1Hook, S2Born, S2Move, S2Poverty, S2Rap} from './scenes/S1S2';
import {SHOTS_LATE, SFX_LATE} from './scenes/registry';
import {F, T, W} from './timing';
import {Captions, FilmLook, ShotIn} from './ui';

type Shot = {t0: number; t1: number; C: React.FC<{t0: number}>; enter?: 'push' | 'left' | 'right' | 'up' | 'none'};

const SHOTS: Shot[] = [
	{t0: 0, t1: T.hookEnd, C: S1Hook as React.FC<{t0: number}>, enter: 'none'},
	{t0: T.hookEnd, t1: W('Позже'), C: S2Born, enter: 'push'},
	{t0: W('Позже'), t1: W('Бедность,'), C: S2Move, enter: 'left'},
	{t0: W('Бедность,'), t1: W('Единственное,'), C: S2Poverty, enter: 'push'},
	{t0: W('Единственное,'), t1: T.childEnd, C: S2Rap, enter: 'up'},
	...SHOTS_LATE,
];

/** Sound effects, each placed on a story beat from the voiceover. [file, time(s), volume] */
const SFX: [string, number, number][] = [
	['impact', 0.0, 0.55],
	['flash', W('Это'), 0.35],
	['riser', 11.2, 0.45],
	['scratch', 12.2, 0.5],
	['whoosh', W('Позже') - 0.15, 0.5],
	['stamp', W('Бедность,'), 0.7],
	['stamp', W('проблемы'), 0.6],
	['stamp', W('борьба.'), 0.7],
	['impact', W('РЭП.'), 0.8],
	...SFX_LATE,
];

export const Main: React.FC = () => (
	<AbsoluteFill style={{background: '#0d0c12'}}>
		{SHOTS.map(({t0, t1, C, enter}, i) => (
			<Sequence key={i} from={F(t0)} durationInFrames={F(t1) - F(t0)} name={`shot ${i + 1} @${t0.toFixed(2)}s`}>
				<ShotIn kind={enter ?? 'push'}>
					<C t0={t0} />
				</ShotIn>
			</Sequence>
		))}
		<FilmLook />
		{/* soft dark band so lower captions stay readable without covering the picture */}
		<AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0) 76%, rgba(0,0,0,0.5) 84%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0) 96%)', pointerEvents: 'none'}} />
		<Captions />
		{/* voiceover: untouched — original speed, no trimming */}
		<Audio src={staticFile('audio/voiceover.mp3')} volume={1} />
		{/* original beat, already ducked under the voice by scripts/make_music.py */}
		<Audio src={staticFile('audio/music.wav')} volume={0.5} />
		{SFX.map(([name, t, v], i) => (
			<Sequence key={`sfx${i}`} from={Math.max(0, F(t))} durationInFrames={F(4)} name={`sfx ${name}`}>
				<Audio src={staticFile(`audio/sfx/${name}.wav`)} volume={v} />
			</Sequence>
		))}
	</AbsoluteFill>
);

export const TOTAL_FRAMES = F(T.total);
