import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {INK, Person} from '../characters/Person';
import {EMINEM_1999, MARSHALL_KID, MARSHALL_TEEN} from '../characters/models';
import {AdColumn, Bills, Boombox, City, Notebook, Poster, Rain, Sky, Street, StreetLamp, Svg} from '../props';
import {F, W} from '../timing';
import {Camera, clamp, FONT, Headline, Pill, RED, Stamp, YearTag} from '../ui';

const at = (t0: number) => (s: number) => F(s) - F(t0);

/* ============ SCENE 1 — HOOK (0:00 – 12.9) ============ */
export const S1Hook: React.FC = () => {
	const frame = useCurrentFrame();
	const L = at(0);
	const fEtoEminem = L(W('Это'));
	const fGreatest = L(W('рэперов'));
	const fBut = L(W('Но'));
	const fRewind = L(11.55);
	const smirk = frame >= fEtoEminem;
	const withMic = frame >= fGreatest - 4 && frame < fBut;
	const desat = interpolate(frame, [fBut, fBut + 30], [0, 0.75], clamp);
	const rewind = interpolate(frame, [fRewind, F(12.94)], [0, 1], clamp);
	// passing car
	const carX = interpolate(frame, [F(4.6), F(7.4)], [-500, 1500], clamp);
	const spot = interpolate(frame, [fGreatest - 6, fGreatest + 4, fBut - 4, fBut + 6], [0, 1, 1, 0], clamp);

	return (
		<AbsoluteFill style={{filter: `saturate(${1 - desat}) brightness(${1 - desat * 0.25})`}}>
			<Camera dur={F(12.94)} from={{s: 1.0, y: 0}} to={{s: 1.2, y: -40}} originY={0.55}>
				<Svg>
					<Sky top="#0e0d1d" bottom="#2b2442" stars={50} moon />
					<City seed={4} base={1330} color="#1a1928" dark="#0d0c14" minH={350} maxH={900} lit={0.22} />
					<City seed={9} base={1420} color="#24222f" dark="#111018" minH={260} maxH={620} lit={0.3} />
					<Street y={1420} />
					{/* passing car headlights */}
					<g transform={`translate(${carX},1470)`}>
						<path d="M -160,0 L -140,-60 L -60,-90 L 80,-90 L 140,-50 L 170,-40 L 170,10 L -160,10 Z" fill="#14131a" stroke={INK} strokeWidth={4} />
						<circle cx={-100} cy={14} r={26} fill="#0a0a0d" />
						<circle cx={110} cy={14} r={26} fill="#0a0a0d" />
						<polygon points="170,-24 520,-90 520,60" fill="#fff2c2" opacity={0.22} />
						<circle cx={166} cy={-24} r={10} fill="#fff6d6" />
					</g>
					<StreetLamp x={70} y={1440} h={760} flicker />
					<AdColumn x={830} y={1560} w={300} h={930}>
						<Poster x={692} y={690} w={276} h={300} bg="#2a1f33" title="RAP BATTLE" sub="THE SHELTER" small="ДЕТРОЙТ · КАЖДУЮ СУББОТУ" titleSize={52} />
						<Poster x={692} y={1000} w={276} h={250} bg="#7a1d24" title="OPEN MIC" sub="8 MILE RD" small="ВХОД $5" titleSize={56} />
						<Poster x={692} y={1260} w={276} h={180} bg="#e2d6b8" color="#1b1820" subColor="#7a1d24" title="EMINEM" sub="LIVE" titleSize={58} rot={-2} />
					</AdColumn>
					<Rain snow n={70} />
					{/* spotlight on "величайших рэперов" */}
					<polygon points="320,-20 480,-20 700,1900 100,1900" fill="#fff3c4" opacity={0.22 * spot} />
					<Person
						look={EMINEM_1999}
						x={390}
						y={1880}
						scale={1.24}
						expression={withMic ? 'smirk' : smirk ? 'smirk' : frame >= fBut ? 'sad' : 'neutral'}
						pose={withMic ? 'micPoint' : frame >= fBut ? 'pockets' : 'idle'}
						lookX={frame < fEtoEminem ? 0.2 : frame >= fBut ? -0.5 : 0}
						lookY={frame >= fBut ? 0.6 : 0}
					/>
				</Svg>
			</Camera>
			{/* rewind glitch towards 1972 */}
			{rewind > 0 ? (
				<AbsoluteFill style={{pointerEvents: 'none'}}>
					{Array.from({length: 7}).map((_, i) => {
						const y = ((frame * 47 + i * 311) % 1920) | 0;
						return <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y, height: 10 + (i % 3) * 14, background: 'rgba(255,255,255,0.18)', transform: `translateX(${Math.sin(frame + i) * 40}px)`}} />;
					})}
					<AbsoluteFill style={{background: `rgba(20,16,30,${rewind * 0.45})`}} />
					<div style={{position: 'absolute', top: 1480, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 90, color: '#fff', opacity: 0.85 * Math.min(1, rewind * 3), letterSpacing: 6}}>
						◀◀ REWIND
					</div>
				</AbsoluteFill>
			) : null}
			{/* overlays — visible from frame 0 */}
			<div style={{opacity: interpolate(frame, [fBut - 2, fBut + 10], [1, 0], clamp)}}>
				<Headline title="EMINEM" sub="КАК ПАРЕНЬ ИЗ ДЕТРОЙТА ПОКОРИЛ МИР?" at={-30} subAt={-30} size={168} top={176} />
			</div>
			<YearTag year="1999" at={F(1.9)} roll={frame >= fRewind ? [1999, 1972, fRewind, F(12.9)] : undefined} />
			<div style={{opacity: interpolate(frame, [fBut - 2, fBut + 10], [1, 0], clamp)}}>
				<Pill text="ДЕТРОЙТ · МИЧИГАН" at={F(2.4)} top={566} />
			</div>
		</AbsoluteFill>
	);
};

/* ============ SCENE 2 — CHILDHOOD (12.94 – 26.4) ============ */

/** 2a — born in Missouri, 1972: the family house, a crib in the lit window. */
export const S2Born: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fName = L(W('Маршалл'));
	return (
		<AbsoluteFill>
			<Camera dur={L(W('Позже'))} from={{s: 1.0}} to={{s: 1.14, y: 40}} originY={0.5}>
				<Svg>
					<Sky top="#1d1b3a" bottom="#5a3d5e" stars={60} moon />
					{/* hills */}
					<path d="M -100,1250 Q 250,1130 560,1220 T 1200,1180 L 1200,1920 L -100,1920 Z" fill="#2b2c3e" />
					<path d="M -100,1380 Q 300,1300 700,1360 T 1200,1340 L 1200,1920 L -100,1920 Z" fill="#33344a" />
					{/* house */}
					<g transform="translate(540,1420)">
						<rect x={-330} y={-420} width={660} height={420} fill="#8b6a52" stroke={INK} strokeWidth={6} />
						{Array.from({length: 9}).map((_, i) => (
							<line key={i} x1={-330} y1={-380 + i * 44} x2={330} y2={-380 + i * 44} stroke="#6f5340" strokeWidth={4} />
						))}
						<path d="M -380,-410 L 0,-680 L 380,-410 Z" fill="#4a3a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
						<rect x={160} y={-640} width={60} height={130} fill="#5a4040" stroke={INK} strokeWidth={5} />
						{/* window with crib */}
						<rect x={-260} y={-330} width={250} height={200} fill="#ffd98a" stroke={INK} strokeWidth={6} />
						<rect x={-260} y={-330} width={250} height={200} fill="#ffb84d" opacity={0.25 + 0.05 * Math.sin(frame / 8)} />
						<g>
							<rect x={-220} y={-210} width={170} height={70} fill="#fff" stroke={INK} strokeWidth={4} />
							{[0, 1, 2, 3, 4, 5].map((i) => (
								<line key={i} x1={-210 + i * 30} y1={-250} x2={-210 + i * 30} y2={-140} stroke={INK} strokeWidth={4} />
							))}
							<line x1={-220} y1={-250} x2={-50} y2={-250} stroke={INK} strokeWidth={5} />
							<circle cx={-150} cy={-232} r={22} fill="#f3cba8" stroke={INK} strokeWidth={4} />
							<path d="M -175,-215 Q -150,-195 -110,-215 L -110,-200 L -175,-200 Z" fill="#7fb2e5" stroke={INK} strokeWidth={3} />
						</g>
						<line x1={-135} y1={-330} x2={-135} y2={-130} stroke={INK} strokeWidth={5} />
						{/* door + porch */}
						<rect x={60} y={-260} width={130} height={260} fill="#4a2f22" stroke={INK} strokeWidth={6} />
						<circle cx={170} cy={-130} r={8} fill="#e6c25a" />
						<circle cx={250} cy={-300} r={14} fill="#ffe7a0" />
						<circle cx={250} cy={-300} r={60} fill="#ffe7a0" opacity={0.2} />
						<rect x={-360} y={-10} width={720} height={30} fill="#5a4a40" stroke={INK} strokeWidth={5} />
					</g>
					{/* mailbox */}
					<g transform="translate(930,1520)">
						<rect x={-8} y={-140} width={16} height={140} fill="#3a2a22" />
						<rect x={-80} y={-210} width={160} height={80} rx={30} fill="#9aa5b1" stroke={INK} strokeWidth={5} />
						<text x={0} y={-158} fill="#1b1820" fontFamily={FONT} fontWeight={700} fontSize={34} textAnchor="middle">
							MATHERS
						</text>
						<rect x={70} y={-230} width={10} height={50} fill="#d33" />
					</g>
					<path d="M -100,1460 L 1200,1460 L 1200,1920 L -100,1920 Z" fill="#26283a" />
				</Svg>
			</Camera>
			<YearTag year="1972" at={-20} />
			<Headline title="МАРШАЛЛ МЭТЕРС" sub="РОДИЛСЯ 17 ОКТЯБРЯ 1972" at={fName} size={96} top={190} />
			<Pill text="СЕНТ-ДЖОЗЕФ · МИССУРИ" at={L(W('Миссури.')) - 6} top={420} />
		</AbsoluteFill>
	);
};

/** 2b — moving to Detroit: the family car on the night road, boxes on the roof. */
export const S2Move: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const bump = Math.sin(frame / 2.2) * 3;
	const sign = interpolate(frame, [0, L(19.6)], [1300, -300], clamp);
	return (
		<AbsoluteFill>
			<Camera dur={L(19.8)} from={{s: 1.06, x: 20}} to={{s: 1.0, x: -20}}>
				<Svg>
					<Sky top="#141327" bottom="#3d2c4a" stars={40} />
					<g transform={`translate(${-(frame * 4) % 400},0)`}>
						<City seed={21} base={1250} color="#1c1b2a" dark="#0e0d15" minH={200} maxH={520} lit={0.25} />
					</g>
					<rect x={-100} y={1250} width={1300} height={700} fill="#202029" />
					<rect x={-100} y={1250} width={1300} height={14} fill="#3a3945" />
					{Array.from({length: 8}).map((_, i) => (
						<rect key={i} x={((i * 260 - frame * 28) % 2080) + 1200 - 1300} y={1540} width={130} height={16} fill="#e8d36a" opacity={0.85} />
					))}
					{/* road sign */}
					<g transform={`translate(${sign},1250)`}>
						<rect x={-6} y={-60} width={12} height={360} fill="#888" />
						<rect x={-170} y={-260} width={340} height={200} rx={14} fill="#2d6b3a" stroke="#fff" strokeWidth={8} />
						<text x={0} y={-170} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={70} textAnchor="middle">
							DETROIT
						</text>
						<text x={0} y={-95} fill="#fff" fontFamily={FONT} fontWeight={500} fontSize={44} textAnchor="middle">
							8 MILE RD →
						</text>
					</g>
					{/* car */}
					<g transform={`translate(560,${1500 + bump})`}>
						<rect x={-210} y={-300} width={360} height={60} fill="#b89b6a" stroke={INK} strokeWidth={5} />
						<rect x={-180} y={-345} width={140} height={48} fill="#c9a97a" stroke={INK} strokeWidth={5} />
						<rect x={-20} y={-340} width={120} height={42} fill="#a88a5e" stroke={INK} strokeWidth={5} />
						<path d="M -320,-40 L -300,-140 L -230,-240 L 160,-240 L 250,-140 L 330,-120 L 340,-20 L -320,-20 Z" fill="#7d4b3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
						<path d="M -215,-225 L -270,-140 L -40,-140 L -40,-225 Z" fill="#9fc2d8" stroke={INK} strokeWidth={5} />
						<path d="M -10,-225 L -10,-140 L 220,-140 L 150,-225 Z" fill="#9fc2d8" stroke={INK} strokeWidth={5} />
						{/* little Marshall in the back window */}
						<svg x={-270} y={-228} width={232} height={90} viewBox="-116 -1030 232 90" overflow="hidden">
							<Person look={MARSHALL_KID} x={0} y={-500} scale={0.95} expression="sad" lookX={0.6} />
						</svg>
						<rect x={-320} y={-80} width={660} height={22} fill="#5c3529" />
						{[-200, 210].map((cx) => (
							<g key={cx} transform={`translate(${cx},-10) rotate(${frame * 20})`}>
								<circle r={62} fill="#16151b" stroke={INK} strokeWidth={5} />
								<circle r={26} fill="#8a8a92" />
								<rect x={-4} y={-26} width={8} height={52} fill="#55555c" />
							</g>
						))}
						<circle cx={325} cy={-95} r={14} fill="#fff6d6" />
						<polygon points="330,-95 760,-180 760,20" fill="#fff2c2" opacity={0.18} />
					</g>
				</Svg>
			</Camera>
			<YearTag year="1980-Е" at={-12} />
			<Headline title="ПЕРЕЕЗД В ДЕТРОЙТ" at={2} size={92} top={190} />
		</AbsoluteFill>
	);
};

/** 2c — poverty: a bare room, leaking roof, unpaid bills stamped red. */
export const S2Poverty: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const swing = Math.sin(frame / 14) * 6;
	const drip = (frame % 24) / 24;
	return (
		<AbsoluteFill>
			<Camera dur={L(22.9)} from={{s: 1.12, y: -30}} to={{s: 1.0, y: 0}}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#3a3340" />
					{/* peeling wallpaper stripes */}
					{Array.from({length: 12}).map((_, i) => (
						<rect key={i} x={i * 100} y={0} width={40} height={1500} fill="#433b4a" />
					))}
					<path d="M 760,500 L 900,470 L 880,640 L 820,600 Z" fill="#5a4f5f" stroke={INK} strokeWidth={4} />
					<path d="M 140,900 q 40,-60 90,-10 q 30,40 -20,70 z" fill="#2b2530" />
					<rect x={-100} y={1500} width={1300} height={500} fill="#2a2329" />
					<rect x={-100} y={1500} width={1300} height={14} fill="#1b161b" />
					{/* window with night */}
					<rect x={620} y={560} width={300} height={360} fill="#151424" stroke={INK} strokeWidth={8} />
					<line x1={770} y1={560} x2={770} y2={920} stroke={INK} strokeWidth={8} />
					<line x1={620} y1={740} x2={920} y2={740} stroke={INK} strokeWidth={8} />
					<path d="M 640,600 l 60,60 M 700,600 l -40,70" stroke="#9aa" strokeWidth={3} opacity={0.5} />
					{/* hanging bulb */}
					<g transform={`rotate(${swing},400,-20)`}>
						<line x1={400} y1={-20} x2={400} y2={380} stroke="#111" strokeWidth={4} />
						<circle cx={400} cy={400} r={24} fill="#ffe7a0" />
						<circle cx={400} cy={400} r={180} fill="#ffe7a0" opacity={0.1} />
					</g>
					{/* mattress */}
					<rect x={60} y={1520} width={420} height={70} rx={14} fill="#8c8a99" stroke={INK} strokeWidth={5} />
					<rect x={80} y={1500} width={110} height={40} rx={14} fill="#c9c6d6" stroke={INK} strokeWidth={4} />
					{/* bucket + drip */}
					<g transform="translate(860,1610)">
						<path d="M -60,-90 L 60,-90 L 48,0 L -48,0 Z" fill="#7d8796" stroke={INK} strokeWidth={5} />
						<circle cx={0} cy={-900 + drip * 820} r={8} fill="#9cc7f0" />
					</g>
					<Bills x={560} y={1700} n={4} />
					<Person look={MARSHALL_KID} x={300} y={1800} scale={1.25} expression="sad" lookY={0.5} lookX={-0.3} pose="pockets" blinkSeed={3} />
				</Svg>
			</Camera>
			<YearTag year="1980-Е" at={-12} />
			<Pill text="ДЕТРОЙТ · 8 MILE" at={-6} top={190} />
			<Stamp text="БЕДНОСТЬ" at={L(W('Бедность,'))} x={300} y={420} rot={-9} size={78} />
			<Stamp text="ПРОБЛЕМЫ" at={L(W('проблемы'))} x={720} y={560} rot={7} size={70} />
			<Stamp text="БОРЬБА" at={L(W('борьба.'))} x={420} y={740} rot={-4} size={86} />
		</AbsoluteFill>
	);
};

/** 2d — the one thing he's good at: rap. Teen Marshall, boombox, rhyme notebook. */
export const S2Rap: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fRap = L(W('РЭП.'));
	const hit = frame >= fRap;
	const flash = interpolate(frame, [fRap, fRap + 8], [0.8, 0], clamp);
	const k = interpolate(frame, [fRap, fRap + 6], [2.4, 1], clamp);
	return (
		<AbsoluteFill>
			<Camera dur={L(26.4)} from={{s: 1.0}} to={{s: 1.1}} shake={hit ? 4 : 0}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#2d3046" />
					{Array.from({length: 8}).map((_, i) => (
						<rect key={i} x={i * 140} y={0} width={60} height={1500} fill="#30344b" />
					))}
					<rect x={-100} y={1480} width={1300} height={500} fill="#3a2c2a" />
					{/* posters on wall */}
					<Poster x={90} y={380} w={260} h={360} bg="#c23b30" title="HIP-HOP" sub="LIVE '88" titleSize={64} rot={-4} />
					<Poster x={700} y={330} w={280} h={330} bg="#1f6f8b" title="BREAK" sub="BEATS" titleSize={66} rot={5} />
					<Poster x={400} y={300} w={230} h={270} bg="#e8b03c" color="#1b1820" subColor="#7a1d24" title="MC" sub="BATTLE" titleSize={70} rot={-1} />
					{/* desk with notebook */}
					<rect x={620} y={1260} width={400} height={30} fill="#6b4a35" stroke={INK} strokeWidth={5} />
					<rect x={650} y={1290} width={24} height={220} fill="#5a3d2b" />
					<rect x={960} y={1290} width={24} height={220} fill="#5a3d2b" />
					<Notebook x={820} y={1140} s={0.7} rot={-10} scribble={interpolate(frame, [0, fRap], [0.1, 1], clamp)} />
					<Boombox x={240} y={1600} s={0.9} />
					<Person look={MARSHALL_TEEN} x={560} y={1800} scale={1.1} expression={hit ? 'rap' : 'neutral'} talking={hit} pose={hit ? 'micUp' : 'hold'} lookX={hit ? 0 : 0.7} lookY={hit ? 0 : 0.5} bob={hit ? 10 : 0} />
				</Svg>
			</Camera>
			<AbsoluteFill style={{background: '#fff', opacity: flash}} />
			<YearTag year="1980-Е" at={-12} />
			<Headline title={hit ? '' : 'ЕДИНСТВЕННЫЙ ТАЛАНТ'} at={0} size={84} top={190} />
			{hit ? (
				<div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 260, color: RED, transform: `scale(${k}) rotate(-4deg)`, textShadow: '0 12px 0 rgba(0,0,0,0.6)'}}>
					РЭП
				</div>
			) : null}
		</AbsoluteFill>
	);
};
