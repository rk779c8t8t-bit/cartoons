import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Person} from './characters/Person';
import * as M from './characters/models';

/** Model sheet — every era of the one character, side by side (for consistency checks). */
export const CharacterSheet: React.FC = () => {
	const row1: [keyof typeof M, string, any, any][] = [
		['MARSHALL_KID', '1972', 'smile', 'idle'],
		['MARSHALL_TEEN', '80-е', 'neutral', 'hold'],
		['EMINEM_1999', '1999', 'smirk', 'idle'],
		['SLIM_SHADY', 'SHADY', 'grin', 'mic'],
		['EMINEM_8MILE', '2002', 'angry', 'micPoint'],
	];
	const row2: [keyof typeof M, string, any, any][] = [
		['EMINEM_DARK', '2008', 'sad', 'pockets'],
		['EMINEM_2010', '2010', 'rap', 'micUp'],
		['EMINEM_MODERN', '2013+', 'neutral', 'idle'],
		['EMINEM_HOF', '2022', 'smile', 'wave'],
		['DR_DRE', 'DRE', 'neutral', 'pointOut'],
	];
	if (true) return (
		<AbsoluteFill style={{background: '#2a2838'}}>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920">
				<Person look={M.EMINEM_1999} x={300} y={1900} scale={1.15} expression="smirk" pose="idle" />
				<Person look={M.SLIM_SHADY} x={820} y={1900} scale={0.9} expression="rap" pose="mic" />
			</svg>
		</AbsoluteFill>
	);
	return (
		<AbsoluteFill style={{background: '#2a2838'}}>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920">
				{[row1, row2].map((row, r) =>
					row.map(([k, label, ex, pose], i) => (
						<g key={k}>
							<Person look={(M as any)[k]} x={110 + i * 215} y={880 + r * 900} scale={0.36} expression={ex} pose={pose} talking={ex === 'rap'} />
							<text x={110 + i * 215} y={930 + r * 900} fill="#fff" fontSize={28} textAnchor="middle" fontFamily="sans-serif">{label}</text>
						</g>
					)),
				)}
				
			</svg>
		</AbsoluteFill>
	);
};
