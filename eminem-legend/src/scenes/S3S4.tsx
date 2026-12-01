import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {INK, Person} from '../characters/Person';
import {DR_DRE, EMINEM_1999, EMINEM_2000, EMINEM_8MILE, MARSHALL_PLAIN, SLIM_SHADY} from '../characters/models';
import {Album, AlbumDefs, Clapper, Crowd, FilmCamera, Oscar, Poster, Sky, Speaker, Spotlights, Stage, Svg} from '../props';
import {F, W} from '../timing';
import {Banner, Camera, clamp, easeOut, FONT, GOLD, Headline, Pill, RED, Stamp, textShadow, usePop, YearTag} from '../ui';

const at = (t0: number) => (s: number) => F(s) - F(t0);

export const BrickWall: React.FC<{color?: string; mortar?: string; y0?: number; y1?: number}> = ({color = '#4a2a28', mortar = '#2a1716', y0 = -100, y1 = 1500}) => (
	<g>
		<rect x={-100} y={y0} width={1300} height={y1 - y0} fill={mortar} />
		{Array.from({length: Math.ceil((y1 - y0) / 56)}).map((_, r) =>
			Array.from({length: 10}).map((__, c) => (
				<rect key={`${r}-${c}`} x={-100 + c * 140 + (r % 2) * 70} y={y0 + r * 56} width={132} height={48} fill={color} opacity={0.82 + ((r * 7 + c * 3) % 5) * 0.04} />
			)),
		)}
	</g>
);

/** Floating name tag above a character (reference: "13 ЛЕТ" tag). */
export const NameTag: React.FC<{x: number; y: number; text: string; at: number; color?: string}> = ({x, y, text, at: a, color = GOLD}) => {
	const p = usePop(a, 10);
	return (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${p})`}}>
			<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 40, background: color, color: '#16141a', padding: '2px 18px 4px', borderRadius: 8, border: '4px solid #16141a', whiteSpace: 'nowrap'}}>{text}</div>
		</div>
	);
};

/* ============ SCENE 3 — BREAKTHROUGH (26.4 – 39.9) ============ */

/** 3a — basement rap battle. */
export const S3Battle: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const neon = frame % 40 < 2 ? 0.4 : 1;
	return (
		<AbsoluteFill>
			<Camera dur={F(2.3)} from={{s: 1.18, y: 60}} to={{s: 1.05, y: 20}}>
				<Svg>
					<BrickWall />
					<rect x={-100} y={-100} width={1300} height={2200} fill="#1a0c16" opacity={0.45} />
					{/* neon sign */}
					<g opacity={neon}>
						<text x={540} y={560} fill="#ff4fa3" fontFamily={FONT} fontWeight={700} fontSize={130} textAnchor="middle" style={{filter: 'drop-shadow(0 0 18px #ff4fa3)'}}>
							THE SHELTER
						</text>
						<text x={540} y={650} fill="#6be3ff" fontFamily={FONT} fontWeight={500} fontSize={60} textAnchor="middle" style={{filter: 'drop-shadow(0 0 12px #6be3ff)'}}>
							RAP BATTLE · DETROIT
						</text>
					</g>
					<Spotlights colors={['#ffd1f0', '#c7f3ff']} n={2} opacity={0.18} />
					<Stage y={1520} />
					<Speaker x={110} y={1530} />
					<Speaker x={970} y={1530} />
					<Person look={EMINEM_1999} x={540} y={1620} scale={0.95} expression="rap" talking pose="micPoint" bob={8} />
					<Crowd y={1760} rows={3} hands={0.6} />
				</Svg>
			</Camera>
			<YearTag year="1999" at={0} />
			<Pill text="ПОДВАЛЬНЫЙ РЭП-БАТТЛ" at={6} top={190} />
		</AbsoluteFill>
	);
};

/** 3b — meeting Dr. Dre in the studio; The Slim Shady LP rises out of the console. */
export const S3Dre: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fAlbum = L(W('The', 0, 28));
	const p = usePop(fAlbum, 12);
	return (
		<AbsoluteFill>
			<Camera dur={L(W('Мир', 0, 30))} from={{s: 1.0}} to={{s: 1.08, y: -30}}>
				<Svg>
					<AlbumDefs />
					<rect x={-100} y={-100} width={1300} height={2200} fill="#1d2230" />
					{/* acoustic foam */}
					{Array.from({length: 9}).map((_, r) =>
						Array.from({length: 8}).map((__, c) => (
							<rect key={`${r}${c}`} x={20 + c * 132} y={260 + r * 110} width={120} height={98} fill={(r + c) % 2 ? '#262c3d' : '#2b3246'} stroke="#151925" strokeWidth={4} />
						)),
					)}
					{/* studio window w/ glow */}
					<rect x={330} y={420} width={420} height={260} fill="#3a5a7a" stroke={INK} strokeWidth={8} opacity={0.9} />
					<rect x={330} y={420} width={420} height={260} fill="#9fd6ff" opacity={0.12 + 0.04 * Math.sin(frame / 6)} />
					<Person look={EMINEM_1999} x={760} y={1700} scale={0.92} expression="smirk" pose={frame > fAlbum ? 'pointOut' : 'shake'} flip lookX={-0.6} blinkSeed={2} />
					<Person look={DR_DRE} x={300} y={1720} scale={0.92} expression="smile" pose="shake" lookX={0.6} blinkSeed={5} />
					{/* mixing console */}
					<path d="M -60,1560 L 1140,1560 L 1180,1920 L -100,1920 Z" fill="#2a2a33" stroke={INK} strokeWidth={6} />
					{Array.from({length: 22}).map((_, i) => {
						const h = 20 + Math.abs(Math.sin(frame / 4 + i)) * 40;
						return <rect key={i} x={40 + i * 46} y={1640 - h} width={14} height={h} fill={i % 5 === 0 ? RED : '#57e389'} opacity={0.85} />;
					})}
					{Array.from({length: 22}).map((_, i) => (
						<g key={i}>
							<rect x={44 + i * 46} y={1680} width={6} height={110} fill="#111" />
							<rect x={36 + i * 46} y={1700 + ((i * 37) % 70)} width={22} height={16} rx={3} fill="#d8d8de" />
						</g>
					))}
					{/* the album rising */}
					<g transform={`translate(540,${interpolate(p, [0, 1], [1900, 1080])}) scale(${0.6 + 0.4 * p})`} opacity={p > 0.01 ? 1 : 0}>
						<Album kind="slim" x={0} y={0} size={420} vinylOut={p} glow />
					</g>
				</Svg>
			</Camera>
			<YearTag year="1999" at={-12} />
			<Pill text="ЛОС-АНДЖЕЛЕС · СТУДИЯ" at={0} top={190} />
			<NameTag x={300} y={720} text="DR. DRE" at={L(W('Дре')) - 8} />
			<NameTag x={760} y={760} text="EMINEM" at={L(W('Дре')) - 2} color="#f4f1ea" />
		</AbsoluteFill>
	);
};

/** 3c — Marshall Mathers becomes Slim Shady (dressing-room mirror, flash). */
export const S3Shady: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fFlash = L(W('безумного,')) - 4;
	const fName = L(W('Слим'));
	const transformed = frame >= fFlash;
	const flash = interpolate(frame, [fFlash - 2, fFlash, fFlash + 10], [0, 1, 0], clamp);
	const spin = interpolate(frame, [fFlash - 8, fFlash + 2], [1, 0], clamp);
	return (
		<AbsoluteFill>
			<Camera dur={L(W('И', 0, 37))} from={{s: 1.0}} to={{s: 1.1}} shake={transformed && frame < fFlash + 12 ? 6 : 0}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#2e2233" />
					{/* dressing-room mirror with bulbs */}
					<rect x={170} y={330} width={740} height={1050} rx={20} fill="#1f2a36" stroke="#c9b27a" strokeWidth={18} />
					<rect x={200} y={360} width={680} height={990} fill="#3d5266" opacity={0.6} />
					<path d="M 260,400 L 420,400 L 300,700 Z" fill="#fff" opacity={0.07} />
					{Array.from({length: 7}).map((_, i) => (
						<g key={i}>
							<circle cx={150} cy={400 + i * 150} r={24} fill="#ffe9a8" />
							<circle cx={930} cy={400 + i * 150} r={24} fill="#ffe9a8" />
							<circle cx={150} cy={400 + i * 150} r={50} fill="#ffe9a8" opacity={0.15} />
							<circle cx={930} cy={400 + i * 150} r={50} fill="#ffe9a8" opacity={0.15} />
						</g>
					))}
					<rect x={-100} y={1500} width={1300} height={500} fill="#20171f" />
					{/* peroxide bottle */}
					<g transform="translate(900,1520)">
						<rect x={-40} y={-150} width={80} height={150} rx={14} fill="#f4f4f4" stroke={INK} strokeWidth={5} />
						<rect x={-18} y={-190} width={36} height={44} fill="#3d6fd1" stroke={INK} strokeWidth={4} />
						<text x={0} y={-60} fill="#1b1820" fontFamily={FONT} fontWeight={700} fontSize={26} textAnchor="middle">
							BLEACH
						</text>
					</g>
					<g transform={`translate(540,0) scale(${0.3 + 0.7 * (transformed ? 1 : spin)},1) translate(-540,0)`}>
						<Person look={transformed ? SLIM_SHADY : MARSHALL_PLAIN} x={540} y={1760} scale={1.05} expression={transformed ? 'grin' : 'neutral'} pose={transformed ? 'micPoint' : 'idle'} talking={false} />
					</g>
				</Svg>
			</Camera>
			<AbsoluteFill style={{background: '#fff', opacity: flash}} />
			<YearTag year="1999" at={-12} />
			{/* name swap: MARSHALL MATHERS → SLIM SHADY */}
			<div style={{position: 'absolute', top: 190, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 700}}>
				<div style={{fontSize: 84, color: transformed ? 'rgba(255,255,255,0.55)' : '#fff', textShadow, textDecoration: transformed ? 'line-through' : 'none', textDecorationColor: RED, textDecorationThickness: 10}}>MARSHALL MATHERS</div>
				{frame >= fName ? (
					<div style={{fontSize: 140, color: RED, textShadow, transform: `scale(${interpolate(frame, [fName, fName + 6], [1.8, 1], clamp)}) rotate(-3deg)`, lineHeight: 1.1}}>SLIM SHADY</div>
				) : null}
			</div>
			<Stamp text="БЕЗУМНЫЙ" at={L(W('безумного,'))} x={240} y={1500} rot={-10} size={62} color={GOLD} />
			<Stamp text="ДЕРЗКИЙ" at={L(W('дерзкого'))} x={840} y={1430} rot={8} size={62} color={GOLD} />
			<Stamp text="ПРОВОКАЦИОННЫЙ" at={L(W('провокационного'))} x={540} y={1640} rot={-3} size={62} color={GOLD} />
		</AbsoluteFill>
	);
};

/** 3d — world star: paparazzi flashes, magazine covers, spinning globe. */
export const S3Star: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const flashes = [6, 14, 21, 30, 38, 47, 55, 63, 71];
	const covers = [
		{x: 150, y: 620, r: -12, t: 'STAR', s: 'ГОДА', c: '#c23b30', d: 0},
		{x: 930, y: 560, r: 10, t: '№1', s: 'В МИРЕ', c: '#1f6f8b', d: 6},
		{x: 170, y: 1040, r: 8, t: 'GRAMMY', s: 'ПОБЕДА', c: '#e8b03c', d: 12},
		{x: 920, y: 1000, r: -9, t: 'HIT', s: 'ПАРАД', c: '#6a3fa0', d: 18},
	];
	return (
		<AbsoluteFill>
			<Camera dur={F(2.9)} from={{s: 1.12}} to={{s: 1.0}}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#14122a" />
					{Array.from({length: 18}).map((_, i) => (
						<polygon key={i} points={`540,900 ${540 + Math.cos(i / 2.86 + frame / 40) * 1500},${900 + Math.sin(i / 2.86 + frame / 40) * 1500} ${540 + Math.cos((i + 0.5) / 2.86 + frame / 40) * 1500},${900 + Math.sin((i + 0.5) / 2.86 + frame / 40) * 1500}`} fill="#2a2550" opacity={0.7} />
					))}
					{/* globe */}
					<g transform="translate(540,880)">
						<circle r={300} fill="#2c6fb3" stroke={INK} strokeWidth={8} />
						<g opacity={0.9}>
							{[0, 1, 2].map((i) => (
								<path key={i} d={`M ${-260 + ((frame * 6 + i * 260) % 780) - 130},-120 q 60,-80 140,-20 q 40,60 -20,120 q -80,40 -120,-20 z`} fill="#4fae6a" />
							))}
						</g>
						<ellipse rx={300} ry={110} fill="none" stroke="#9ccaf0" strokeWidth={4} opacity={0.5} />
						<line x1={0} y1={-300} x2={0} y2={300} stroke="#9ccaf0" strokeWidth={4} opacity={0.5} />
					</g>
					{covers.map((c, i) => {
						const k = interpolate(frame, [c.d, c.d + 8], [0, 1], clamp);
						return (
							<g key={i} transform={`translate(${c.x},${c.y}) rotate(${c.r}) scale(${k})`}>
								<rect x={-120} y={-160} width={240} height={320} fill={c.c} stroke={INK} strokeWidth={6} />
								<text x={0} y={-80} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={64} textAnchor="middle">
									{c.t}
								</text>
								<text x={0} y={-30} fill="#fff" opacity={0.85} fontFamily={FONT} fontWeight={500} fontSize={30} textAnchor="middle">
									{c.s}
								</text>
								<circle cx={0} cy={80} r={56} fill="#f3cba8" stroke={INK} strokeWidth={4} />
								<path d="M -54,70 Q -50,10 0,14 Q 50,10 54,70 Q 30,40 0,42 Q -30,40 -54,70 Z" fill="#f6e9a8" stroke={INK} strokeWidth={4} />
							</g>
						);
					})}
					<Person look={SLIM_SHADY} x={540} y={1840} scale={1.0} expression="grin" pose="wave" />
					{flashes.map((f, i) => {
						const o = interpolate(frame, [f, f + 1, f + 5], [0, 1, 0], clamp);
						const x = [160, 900, 300, 820, 120, 960, 420, 700, 540][i];
						const y = [1500, 1440, 1700, 1650, 1300, 1250, 1500, 1520, 1380][i];
						return (
							<g key={i} opacity={o}>
								<circle cx={x} cy={y} r={120} fill="#fff" opacity={0.5} />
								<circle cx={x} cy={y} r={40} fill="#fff" />
							</g>
						);
					})}
				</Svg>
			</Camera>
			<YearTag year="1999" at={-12} />
			<Headline title="МИРОВАЯ ЗВЕЗДА" at={L0(t0)(W('мировой'))} size={100} top={190} />
			<Banner year="1999" text="SLIM SHADY" at={10} top={1380} />
		</AbsoluteFill>
	);
};
const L0 = at;

/* ============ SCENE 4 — GOLDEN ERA (39.9 – 55.6) ============ */

/** 4a — 2000: The Marshall Mathers LP in a record-store window. */
export const S4MMLP: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fAlb = L(W('The', 0, 41));
	const p = usePop(fAlb, 11);
	return (
		<AbsoluteFill>
			<Camera dur={L(W('2002'))} from={{s: 1.08, x: 30}} to={{s: 1.0, x: -20}}>
				<Svg>
					<AlbumDefs />
					<Sky top="#121a2c" bottom="#22304a" stars={0} />
					<rect x={-100} y={200} width={1300} height={1300} fill="#5a3b2e" />
					{/* shop sign */}
					<rect x={80} y={290} width={920} height={150} fill="#1f1b22" stroke={INK} strokeWidth={8} />
					<text x={540} y={400} fill="#ffd23f" fontFamily={FONT} fontWeight={700} fontSize={96} textAnchor="middle" style={{filter: 'drop-shadow(0 0 10px #ffb000)'}}>
						RECORD STORE
					</text>
					{/* window */}
					<rect x={90} y={470} width={900} height={960} fill="#2c3d55" stroke={INK} strokeWidth={10} />
					<rect x={90} y={470} width={900} height={960} fill="#ffe7a0" opacity={0.15} />
					{/* shelves of records */}
					{[0, 1, 2].map((r) => (
						<g key={r}>
							<rect x={110} y={1040 + r * 130} width={860} height={14} fill="#3a2a22" />
							{Array.from({length: 14}).map((_, i) => (
								<rect key={i} x={120 + i * 60} y={940 + r * 130} width={50} height={100} fill={['#c23b30', '#1f6f8b', '#e8b03c', '#3d3d48', '#6a3fa0'][(i + r) % 5]} stroke={INK} strokeWidth={3} />
							))}
						</g>
					))}
					<g transform={`translate(540,${interpolate(p, [0, 1], [760, 700])}) scale(${p})`}>
						<Album kind="mmlp" x={0} y={0} size={400} vinylOut={0.7} glow />
						<g transform="translate(150,-170) rotate(14)">
							<circle r={70} fill={RED} stroke={INK} strokeWidth={5} />
							<text y={18} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={56} textAnchor="middle">
								№1
							</text>
						</g>
					</g>
					<rect x={-100} y={1500} width={1300} height={500} fill="#2a2a33" />
					<rect x={-100} y={1490} width={1300} height={20} fill="#3c3c46" />
					<Person look={EMINEM_2000} x={540} y={1900} scale={0.86} expression="smirk" pose="pockets" lookX={0.1} />
				</Svg>
			</Camera>
			<YearTag year="2000" at={0} />
			<Pill text="РЕКОРД ПРОДАЖ · 1.7 МЛН ЗА НЕДЕЛЮ" at={L(W('The', 0, 41))} top={190} />
		</AbsoluteFill>
	);
};

/** 4b — 2002: THE EMINEM SHOW — curtains open on a theatre stage. */
export const S4Show: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const open = interpolate(frame, [8, 30], [0, 1], {...clamp, easing: easeOut});
	return (
		<AbsoluteFill>
			<Camera dur={L(W('фильм'))} from={{s: 1.05}} to={{s: 1.0}}>
				<Svg>
					<AlbumDefs />
					<rect x={-100} y={-100} width={1300} height={2200} fill="#1a0f14" />
					<Spotlights colors={['#ffe9b0']} n={1} opacity={0.3 * open} />
					<Stage y={1520} color="#3a2026" lip="#5a2b32" />
					<Person look={EMINEM_2000} x={540} y={1640} scale={0.92} expression="grin" pose="micUp" />
					<g transform={`translate(840,1380) rotate(8) scale(${open})`}>
						<Album kind="show" x={0} y={0} size={260} />
					</g>
					{/* curtains */}
					<g transform={`translate(${-open * 520},0)`}>
						<rect x={-100} y={220} width={660} height={1400} fill="#8e1f2a" />
						{Array.from({length: 7}).map((_, i) => (
							<rect key={i} x={-90 + i * 95} y={220} width={30} height={1400} fill="#6c151f" />
						))}
					</g>
					<g transform={`translate(${open * 520},0)`}>
						<rect x={520} y={220} width={660} height={1400} fill="#8e1f2a" />
						{Array.from({length: 7}).map((_, i) => (
							<rect key={i} x={540 + i * 95} y={220} width={30} height={1400} fill="#6c151f" />
						))}
					</g>
					{/* marquee */}
					<rect x={40} y={190} width={1000} height={160} rx={18} fill="#2a1a1e" stroke="#e8b03c" strokeWidth={10} />
					{Array.from({length: 22}).map((_, i) => (
						<circle key={i} cx={70 + i * 45} cy={200} r={9} fill={(i + Math.floor(frame / 4)) % 3 === 0 ? '#fff6c8' : '#a8862a'} />
					))}
					{Array.from({length: 22}).map((_, i) => (
						<circle key={`b${i}`} cx={70 + i * 45} cy={342} r={9} fill={(i + Math.floor(frame / 4)) % 3 === 1 ? '#fff6c8' : '#a8862a'} />
					))}
					<text x={540} y={312} fill="#fff6dc" fontFamily={FONT} fontWeight={700} fontSize={92} textAnchor="middle">
						THE EMINEM SHOW
					</text>
				</Svg>
			</Camera>
			<YearTag year="2002" at={0} />
		</AbsoluteFill>
	);
};

/** 4c — 2002: the 8 Mile film set — clapperboard, camera, Rabbit's hoodie & cap. */
export const S48Mile: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fClap = L(W('«8'));
	const clap = interpolate(frame, [fClap - 10, fClap - 2, fClap], [0, 1, 0], clamp);
	return (
		<AbsoluteFill>
			<Camera dur={L(W('А', 0, 47))} from={{s: 1.0, x: -20}} to={{s: 1.08, x: 20}}>
				<Svg>
					<Sky top="#1c1a26" bottom="#3a3444" stars={0} />
					<rect x={-100} y={-100} width={1300} height={1700} fill="#24222c" />
					{/* backdrop: factory / Detroit set */}
					{Array.from({length: 5}).map((_, i) => (
						<rect key={i} x={i * 240 - 40} y={600} width={200} height={900} fill="#2f2c38" stroke="#18161d" strokeWidth={6} />
					))}
					
					{/* set lights */}
					<g transform="translate(120,700)">
						<rect x={-10} y={0} width={20} height={800} fill="#222" />
						<rect x={-70} y={-80} width={140} height={110} rx={10} fill="#333" stroke={INK} strokeWidth={5} />
						<polygon points="70,-60 900,600 900,1000 70,30" fill="#fff6d0" opacity={0.12} />
					</g>
					<rect x={-100} y={1500} width={1300} height={500} fill="#1d1b22" />
					<FilmCamera x={880} y={1250} s={0.95} />
					{/* director chair */}
					<g transform="translate(200,1700)">
						<rect x={-90} y={-160} width={180} height={60} fill="#1c1b22" stroke={INK} strokeWidth={5} />
						<text x={0} y={-115} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={36} textAnchor="middle">
							8 MILE
						</text>
						<rect x={-90} y={-80} width={180} height={20} fill="#6b4a35" />
						<path d="M -80,-60 L 80,60 M 80,-60 L -80,60" stroke="#6b4a35" strokeWidth={12} />
					</g>
					<Person look={EMINEM_8MILE} x={540} y={1820} scale={0.98} expression="angry" pose="micPoint" talking={false} />
					<Clapper x={290} y={560} s={0.85} open={clap} />
				</Svg>
			</Camera>
			<YearTag year="2002" at={-12} />
			<Pill text="ФИЛЬМ «8 МИЛЯ» · СЪЁМОЧНАЯ ПЛОЩАДКА" at={0} top={190} />
			<Banner year="2002" text="8 MILE" at={fClap} top={1420} />
		</AbsoluteFill>
	);
};

/** 4d — 2003: the Oscar for "Lose Yourself". */
export const S4Oscar: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fOscar = L(W('«Оскар».'));
	const rise = interpolate(frame, [0, 24], [200, 0], {...clamp});
	return (
		<AbsoluteFill>
			<Camera dur={L(W('Он', 0, 51))} from={{s: 1.0}} to={{s: 1.12, y: 40}} originY={0.45}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#170f18" />
					{Array.from({length: 24}).map((_, i) => (
						<rect key={i} x={i * 50 - 40} y={0} width={46} height={1520} fill={i % 2 ? '#3d1720' : '#4a1c27'} />
					))}
					<Spotlights colors={['#fff0b8']} n={1} opacity={0.35} speed={0.4} />
					<Stage y={1520} color="#2a1a14" lip="#c9a24a" />
					<g transform={`translate(0,${rise})`}>
						<rect x={430} y={1300} width={220} height={220} fill="#2a2830" stroke={INK} strokeWidth={6} />
						<Oscar x={540} y={1300} s={2.1} />
						<circle cx={540} cy={900} r={260} fill="#ffe7a0" opacity={0.08 + 0.05 * Math.sin(frame / 5)} />
					</g>
					<Person look={EMINEM_2000} x={850} y={1830} scale={0.8} expression="surprised" pose="hands" lookX={-0.8} lookY={-0.6} />
					{/* sheet "Lose Yourself" */}
					<g transform="translate(190,1500) rotate(-10)">
						<rect x={-120} y={-160} width={240} height={300} fill="#f6f1e3" stroke={INK} strokeWidth={5} />
						<text x={0} y={-110} fill="#1b1820" fontFamily={FONT} fontWeight={700} fontSize={34} textAnchor="middle">
							LOSE YOURSELF
						</text>
						{[0, 1, 2, 3, 4].map((i) => (
							<g key={i}>
								<line x1={-100} y1={-70 + i * 40} x2={100} y2={-70 + i * 40} stroke="#555" strokeWidth={2} />
								<circle cx={-70 + ((i * 53) % 150)} cy={-76 + i * 40} r={8} fill="#222" />
							</g>
						))}
					</g>
					{/* confetti */}
					{frame > fOscar
						? Array.from({length: 40}).map((_, i) => {
								const t = frame - fOscar;
								const x = (i * 97) % 1080;
								const y = -50 + t * (12 + (i % 5) * 3) - (i % 7) * 60;
								return <rect key={i} x={x + Math.sin(t / 5 + i) * 30} y={y} width={18} height={10} fill={['#ffd23f', '#ff3b3b', '#fff', '#57e389'][i % 4]} transform={`rotate(${t * 9 + i * 20},${x},${y})`} />;
							})
						: null}
				</Svg>
			</Camera>
			<YearTag year="2003" at={0} />
			<Pill text="ЛУЧШАЯ ПЕСНЯ · «LOSE YOURSELF»" at={L(W('Lose'))} top={190} />
			<Banner year="2003" text="OSCAR" at={fOscar} top={300} />
		</AbsoluteFill>
	);
};

/** 4e — conquering Hollywood: hills at sunset with the big letters. */
export const S4Hollywood: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const letters = 'HOLLYWOOD'.split('');
	return (
		<AbsoluteFill>
			<Camera dur={L(55.62)} from={{s: 1.15, y: 80}} to={{s: 1.0, y: 0}}>
				<Svg>
					<Sky top="#3b2a5c" bottom="#f08a4b" stars={0} />
					<circle cx={540} cy={1060} r={190} fill="#ffcf6b" opacity={0.95} />
					<path d="M -100,1000 Q 200,700 520,880 Q 800,640 1200,900 L 1200,1920 L -100,1920 Z" fill="#5a3c4a" />
					{letters.map((ch, i) => {
						const k = interpolate(frame, [4 + i * 2, 10 + i * 2], [0, 1], clamp);
						return (
							<g key={i} transform={`translate(${120 + i * 100},${830 - Math.sin((i / 8) * Math.PI) * 70}) scale(1,${k})`}>
								<text x={0} y={0} fill="#f4efe2" fontFamily={FONT} fontWeight={700} fontSize={120} textAnchor="middle" stroke={INK} strokeWidth={3}>
									{ch}
								</text>
							</g>
						);
					})}
					<path d="M -100,1300 Q 300,1150 640,1280 Q 900,1180 1200,1260 L 1200,1920 L -100,1920 Z" fill="#3a2838" />
					{/* palms */}
					{[90, 990].map((px, i) => (
						<g key={i} transform={`translate(${px},1500)`}>
							<path d="M 0,0 Q 20,-300 -10,-560" stroke="#2a1d26" strokeWidth={26} fill="none" />
							{[0, 60, 120, 180, 240, 300].map((a) => (
								<path key={a} d={`M -10,-560 q ${Math.cos((a * Math.PI) / 180) * 120},${-60 + Math.sin((a * Math.PI) / 180) * 40} ${Math.cos((a * Math.PI) / 180) * 220},${60 + Math.sin((a * Math.PI) / 180) * 60}`} stroke="#2a1d26" strokeWidth={22} fill="none" strokeLinecap="round" transform={`rotate(${Math.sin(frame / 20 + a) * 3},-10,-560)`} />
							))}
						</g>
					))}
					<Person look={EMINEM_2000} x={540} y={1860} scale={0.98} expression="smirk" pose="micUp" />
				</Svg>
			</Camera>
			<YearTag year="2003" at={-12} />
			<Headline title="ПОКОРИЛ ГОЛЛИВУД" at={L(W('Голливуд.')) - 4} size={98} top={190} subColor={GOLD} />
		</AbsoluteFill>
	);
};
