import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {INK, Person} from '../characters/Person';
import {EMINEM_2010, EMINEM_CAP, EMINEM_DARK, EMINEM_HOF, EMINEM_MODERN, SLIM_SHADY} from '../characters/models';
import {AdColumn, Album, AlbumDefs, City, Crowd, Rain, Sky, Speaker, Spotlights, Stage, Street, StreetLamp, Svg, Tombstone, rand} from '../props';
import {F, T, W} from '../timing';
import {Banner, Camera, clamp, easeOut, FONT, GOLD, Headline, Pill, RED, Stamp, textShadow, usePop, YearTag} from '../ui';

const at = (t0: number) => (s: number) => F(s) - F(t0);

/* ============ SCENE 5 — HARD TIMES (55.6 – 70.6) ============ */

/** 5a+b — the dark years: rain, a dim room, the stamps of crisis. */
export const S5Dark: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fAdd = L(W('Зависимость,'));
	const tv = (frame * 7) % 13;
	return (
		<AbsoluteFill style={{filter: 'saturate(0.35)'}}>
			<Camera dur={L(W('В', 0, 62))} from={{s: 1.0, y: 0}} to={{s: 1.22, y: 120}} originY={0.42} shake={frame > fAdd ? 1.5 : 0}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#1b1d26" />
					{/* window with rain */}
					<rect x={540} y={420} width={420} height={560} fill="#0e1220" stroke={INK} strokeWidth={10} />
					<svg x={540} y={420} width={420} height={560} viewBox="0 0 1080 1440" overflow="hidden">
						<Rain n={70} color="#8fa3c8" />
					</svg>
					<line x1={750} y1={420} x2={750} y2={980} stroke={INK} strokeWidth={10} />
					<line x1={540} y1={700} x2={960} y2={700} stroke={INK} strokeWidth={10} />
					{/* lamp */}
					<g transform="translate(180,1360)">
						<rect x={-60} y={0} width={120} height={140} fill="#2a2a33" stroke={INK} strokeWidth={5} />
						<rect x={-8} y={-240} width={16} height={240} fill="#444" />
						<path d="M -80,-240 L 80,-240 L 50,-330 L -50,-330 Z" fill="#7a6a4a" stroke={INK} strokeWidth={5} />
						<ellipse cx={0} cy={-200} rx={260} ry={300} fill="#ffcf7a" opacity={0.1} />
					</g>
					{/* TV static */}
					<g transform="translate(830,1360)">
						<rect x={-150} y={-200} width={300} height={220} rx={16} fill="#2a2a33" stroke={INK} strokeWidth={6} />
						<rect x={-125} y={-178} width={250} height={170} fill="#888" />
						{Array.from({length: 14}).map((_, i) => (
							<rect key={i} x={-125} y={-178 + i * 12} width={250} height={6} fill={(i + tv) % 3 ? '#bbb' : '#555'} opacity={0.8} />
						))}
						<rect x={-60} y={20} width={120} height={160} fill="#22222a" />
					</g>
					<rect x={-100} y={1500} width={1300} height={500} fill="#15161d" />
					{/* crumpled paper */}
					{[[280, 1580], [420, 1650], [690, 1620], [760, 1700], [210, 1720]].map(([x, y], i) => (
						<path key={i} d={`M ${x - 30},${y} l 20,-28 l 30,10 l 14,26 l -22,22 l -30,-6 z`} fill="#d9d6cc" stroke={INK} strokeWidth={3} />
					))}
					<Person look={EMINEM_DARK} x={480} y={1800} scale={1.02} expression={frame > fAdd ? 'closed' : 'sad'} pose={frame > fAdd ? 'head' : 'pockets'} lookY={0.7} blinkSeed={9} />
				</Svg>
			</Camera>
			<YearTag year="2005" roll={[2005, 2009, 0, L(62.2)]} />
			<Headline title="ТЯЖЁЛЫЕ ИСПЫТАНИЯ" at={0} size={92} top={190} />
			<Stamp text="ЗАВИСИМОСТЬ" at={fAdd} x={300} y={520} rot={-8} size={70} />
			<Stamp text="ЛИЧНЫЕ ПРОБЛЕМЫ" at={L(W('личные'))} x={600} y={700} rot={5} size={60} />
			<Stamp text="КРИЗИС" at={L(W('кризис.'))} x={330} y={880} rot={-4} size={90} />
		</AbsoluteFill>
	);
};

/** 5c — 2010 comeback: a door opens into light, the RECOVERY poster on the column. */
export const S5Recovery: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const sat = interpolate(frame, [0, 50], [0.3, 1], clamp);
	const door = interpolate(frame, [0, 18], [0, 1], {...clamp, easing: easeOut});
	const fRec = L(W('Recovery.'));
	const p = usePop(fRec - 6, 11);
	return (
		<AbsoluteFill style={{filter: `saturate(${sat})`}}>
			<Camera dur={L(W('Он', 0, 66))} from={{s: 1.1}} to={{s: 1.0}}>
				<Svg>
					<AlbumDefs />
					<Sky top="#33476b" bottom="#e9c58a" stars={0} />
					<City seed={33} base={1380} color="#4b5570" dark="#2a3044" minH={300} maxH={700} lit={0.1} windowColor="#fff2c8" />
					<Street y={1380} color="#3a3d4a" wet={false} />
					{/* sunrise beam */}
					<polygon points={`300,1400 ${300 - 600 * door},-100 ${300 + 600 * door},-100`} fill="#fff4c8" opacity={0.18} />
					<AdColumn x={830} y={1560} w={300} h={900} color="#3f4a5c">
						<g transform={`translate(830,${1030}) scale(${p})`}>
							<Album kind="recovery" x={0} y={0} size={270} />
						</g>
						<text x={830} y={1330} fill="#1b1820" fontFamily={FONT} fontWeight={700} fontSize={44} textAnchor="middle" opacity={p}>
							EMINEM · 2010
						</text>
					</AdColumn>
					<Person look={EMINEM_2010} x={360} y={1860} scale={1.12} expression="smirk" pose="pockets" lookX={0.3} />
				</Svg>
			</Camera>
			<YearTag year="2010" at={0} />
			<Headline title="ВОЗВРАЩЕНИЕ" at={4} size={110} top={190} />
			<Banner year="2010" text="COMEBACK" at={fRec} top={1410} />
		</AbsoluteFill>
	);
};

/** 5d — rising again on stage; the "written off" headline gets stamped. */
export const S5Rise: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fOff = L(W('списали'));
	const paperIn = interpolate(frame, [fOff - 14, fOff - 2], [-900, 0], {...clamp, easing: easeOut});
	return (
		<AbsoluteFill>
			<Camera dur={L(T.hardEnd)} from={{s: 1.0}} to={{s: 1.08}}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#141225" />
					<Spotlights colors={['#ffe9b0', '#b0d8ff']} n={3} opacity={0.2} />
					<Stage y={1460} />
					<Speaker x={120} y={1470} />
					<Speaker x={960} y={1470} />
					<Person look={EMINEM_2010} x={540} y={1580} scale={0.92} expression="rap" talking pose="micUp" bob={8} />
					<Crowd y={1730} rows={3} hands={0.7} energy={1.2} />
				</Svg>
			</Camera>
			<YearTag year="2010" at={-12} />
			{/* newspaper */}
			<div style={{position: 'absolute', top: 210, left: 120, right: 120, transform: `translateX(${paperIn}px) rotate(-3deg)`, background: '#ece6d6', border: '5px solid #16141a', padding: '14px 26px', boxShadow: '0 12px 0 rgba(0,0,0,0.45)'}}>
				<div style={{fontFamily: FONT, fontWeight: 500, fontSize: 30, color: '#333', borderBottom: '3px solid #333'}}>DETROIT NEWS · 2010</div>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 70, color: '#16141a', lineHeight: 1.05, marginTop: 6}}>ЭМИНЕМ СПИСАН СО СЧЕТОВ?</div>
			</div>
			<Stamp text="ОН ВЕРНУЛСЯ!" at={L(W('со', 0, 69))} x={540} y={330} rot={-8} size={88} />
		</AbsoluteFill>
	);
};

/* ============ SCENE 6 — NEW ERA (70.6 – 81.7) ============ */

/** 6a — 2013 Rap God: a storm of words. */
export const S6RapGod: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const r = rand(77);
	const words = ['RAP', 'GOD', 'FLOW', 'BARS', 'SPEED', 'RHYME', 'WORDS', '1560', 'FAST', 'SHADY', 'MIC', 'BEAT'];
	return (
		<AbsoluteFill>
			<Camera dur={30} from={{s: 1.15}} to={{s: 1.0}} shake={3}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#1a0d0f" />
					{Array.from({length: 30}).map((_, i) => (
						<line key={i} x1={540} y1={900} x2={540 + Math.cos(i / 4.77) * 1600} y2={900 + Math.sin(i / 4.77) * 1600} stroke="#4a1a1c" strokeWidth={30} />
					))}
					{Array.from({length: 26}).map((_, i) => {
						const a = r() * Math.PI * 2;
						const sp = 18 + r() * 20;
						const d = ((frame + r() * 40) * sp) % 900;
						return (
							<text key={i} x={540 + Math.cos(a) * d} y={880 + Math.sin(a) * d} fill={i % 3 ? '#fff' : GOLD} opacity={Math.min(1, d / 200)} fontFamily={FONT} fontWeight={700} fontSize={30 + d / 14} textAnchor="middle">
								{words[i % words.length]}
							</text>
						);
					})}
					<Person look={EMINEM_MODERN} x={540} y={1860} scale={1.05} expression="rap" talking pose="mic" bob={6} />
				</Svg>
			</Camera>
			<YearTag year="2013" at={0} />
			<Headline title="RAP GOD" sub="1560 СЛОВ ЗА 6 МИНУТ" at={0} size={150} top={180} subColor={GOLD} />
		</AbsoluteFill>
	);
};

/** 6b — 2018 Kamikaze: a plane drags the album banner across the sky. */
export const S6Kamikaze: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const px = interpolate(frame, [0, 32], [1300, -500]);
	return (
		<AbsoluteFill>
			<Camera dur={32} from={{s: 1.0, y: 0}} to={{s: 1.05, y: -20}}>
				<Svg>
					<AlbumDefs />
					<Sky top="#4f7da6" bottom="#bcd6e6" stars={0} />
					{[[200, 500], [760, 380], [500, 760]].map(([x, y], i) => (
						<g key={i} fill="#fff" opacity={0.85} transform={`translate(${x - frame * (1 + i)},${y})`}>
							<ellipse cx={0} cy={0} rx={130} ry={44} />
							<ellipse cx={60} cy={-30} rx={80} ry={50} />
							<ellipse cx={-60} cy={-16} rx={70} ry={40} />
						</g>
					))}
					<g transform={`translate(${px},640)`}>
						<path d="M 0,0 L 180,-20 L 200,0 L 180,20 Z" fill="#d8d8dc" stroke={INK} strokeWidth={5} />
						<path d="M 70,-6 L 120,-90 L 150,-90 L 130,0 Z M 70,6 L 120,80 L 150,80 L 130,0 Z" fill="#c9c9ce" stroke={INK} strokeWidth={4} />
						<path d="M 170,-14 L 205,-50 L 215,-50 L 200,-6 Z" fill="#c9c9ce" stroke={INK} strokeWidth={4} />
						<line x1={200} y1={0} x2={300} y2={0} stroke="#555" strokeWidth={3} />
						<rect x={300} y={-60} width={520} height={120} fill={RED} stroke={INK} strokeWidth={5} />
						<text x={560} y={30} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={90} textAnchor="middle">
							KAMIKAZE
						</text>
					</g>
					<path d="M -100,1500 Q 540,1400 1200,1500 L 1200,1920 L -100,1920 Z" fill="#6f8a6a" />
					<g transform="translate(860,1380) rotate(-8)">
						<Album kind="kamikaze" x={0} y={0} size={240} />
					</g>
					<Person look={EMINEM_CAP} x={420} y={1880} scale={1.0} expression="smirk" pose="pointOut" lookX={0.5} lookY={-0.7} />
				</Svg>
			</Camera>
			<YearTag year="2018" at={0} />
			<Pill text="АЛЬБОМ-СЮРПРИЗ · KAMIKAZE" at={2} top={190} />
		</AbsoluteFill>
	);
};

/** 6c — millions of fans: phone lights and a running counter. */
export const S6Fans: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const n = Math.round(interpolate(frame, [0, 40], [1, 100], {...clamp, easing: easeOut}));
	return (
		<AbsoluteFill>
			<Camera dur={50} from={{s: 1.1}} to={{s: 1.0}}>
				<Svg>
					<rect x={-100} y={-100} width={1300} height={2200} fill="#0e0d18" />
					{Array.from({length: 160}).map((_, i) => {
						const r = rand(i + 9);
						const x = r() * 1080;
						const y = 500 + r() * 1300;
						return <circle key={i} cx={x} cy={y + Math.sin(frame / 6 + i) * 6} r={3 + (y / 1800) * 6} fill="#fff6c8" opacity={0.4 + 0.5 * Math.abs(Math.sin(frame / 9 + i))} />;
					})}
					<Crowd y={1600} rows={4} hands={0.8} lights scale={1.1} />
				</Svg>
			</Camera>
			<YearTag year="2018" at={-12} />
			<div style={{position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 700}}>
				<div style={{fontSize: 150, color: GOLD, textShadow, lineHeight: 1.05, whiteSpace: 'nowrap'}}>{n} 000 000+</div>
				<div style={{fontSize: 70, color: '#fff', textShadow}}>ПОКЛОННИКОВ ПО ВСЕМУ МИРУ</div>
			</div>
		</AbsoluteFill>
	);
};

/** 6d — 2022 Rock & Roll Hall of Fame (stylised glass pyramid building). */
export const S6HallOfFame: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fHall = L(W('Зал'));
	return (
		<AbsoluteFill>
			<Camera dur={L(W('А', 0, 78))} from={{s: 1.12, y: 60}} to={{s: 1.0, y: 0}}>
				<Svg>
					<Sky top="#0f1530" bottom="#3a2f5c" stars={50} />
					{/* glass pyramid */}
					<g transform="translate(540,1300)">
						<polygon points="-520,0 0,-760 520,0" fill="#5c7ab0" stroke={INK} strokeWidth={8} />
						{Array.from({length: 9}).map((_, i) => (
							<line key={i} x1={-520 + i * 130} y1={0} x2={0} y2={-760} stroke="#c9dcff" strokeWidth={3} opacity={0.5} />
						))}
						{Array.from({length: 6}).map((_, i) => {
							const y = -120 * (i + 1);
							const w = 520 * (1 - (i + 1) / 6.33);
							return <line key={`h${i}`} x1={-w} y1={y} x2={w} y2={y} stroke="#c9dcff" strokeWidth={3} opacity={0.5} />;
						})}
						<polygon points="-520,0 0,-760 0,0" fill="#fff" opacity={0.06 + 0.04 * Math.sin(frame / 8)} />
						<rect x={-300} y={-500} width={600} height={130} fill="#16141a" stroke={GOLD} strokeWidth={6} />
						<text x={0} y={-455} fill={GOLD} fontFamily={FONT} fontWeight={700} fontSize={40} textAnchor="middle">
							ROCK & ROLL
						</text>
						<text x={0} y={-390} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={66} textAnchor="middle">
							HALL OF FAME
						</text>
					</g>
					<rect x={-100} y={1300} width={1300} height={700} fill="#2a2838" />
					<rect x={-100} y={1300} width={1300} height={16} fill="#45425a" />
					{/* red carpet */}
					<polygon points="420,1300 660,1300 900,1920 180,1920" fill="#a3202c" />
					<Person look={EMINEM_HOF} x={540} y={1880} scale={0.95} expression="smile" pose="wave" />
					{frame > fHall
						? Array.from({length: 46}).map((_, i) => {
								const t = frame - fHall;
								const x = (i * 83) % 1080;
								const y = -60 + t * (11 + (i % 5) * 3) - (i % 9) * 70;
								return <rect key={i} x={x + Math.sin(t / 5 + i) * 30} y={y} width={18} height={10} fill={['#ffd23f', '#ff3b3b', '#fff', '#6be3ff'][i % 4]} transform={`rotate(${t * 9 + i * 20},${x},${y})`} />;
							})
						: null}
				</Svg>
			</Camera>
			<YearTag year="2022" at={0} />
			<Banner year="2022" text="HALL OF FAME" at={fHall} top={300} />
		</AbsoluteFill>
	);
};

/** 6e — 2024 The Death of Slim Shady: a tombstone… and Shady climbs back out. */
export const S6Death: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fRise = L(W('Slim', 0, 79));
	const rise = interpolate(frame, [fRise - 10, fRise + 16], [0, 1], {...clamp, easing: easeOut});
	return (
		<AbsoluteFill>
			<Camera dur={L(T.newEraEnd)} from={{s: 1.0}} to={{s: 1.1, y: 40}}>
				<Svg>
					<AlbumDefs />
					<Sky top="#07070f" bottom="#1d2238" stars={70} moon />
					<path d="M -100,1250 Q 300,1180 600,1240 T 1200,1220 L 1200,1920 L -100,1920 Z" fill="#141826" />
					{/* dead trees + crosses */}
					<path d="M 120,1260 L 120,900 M 120,1000 L 60,920 M 120,960 L 190,880" stroke="#0b0c14" strokeWidth={18} fill="none" strokeLinecap="round" />
					{[860, 980].map((x) => (
						<path key={x} d={`M ${x},1290 L ${x},1170 M ${x - 40},1210 L ${x + 40},1210`} stroke="#2b2f40" strokeWidth={16} />
					))}
					<rect x={-100} y={1500} width={1300} height={500} fill="#10131c" />
					{/* Shady rising from behind the stone */}
					<svg x={0} y={0} width={1080} height={1440} viewBox="0 0 1080 1440" overflow="hidden">
						<Person look={SLIM_SHADY} x={620} y={1440 + 700 * (1 - rise)} scale={0.9} expression="grin" pose="micPoint" opacity={0.85} />
					</svg>
					<Tombstone x={620} y={1560} s={1.05} lines={['R.I.P.', 'SLIM SHADY', '1999 – 2024']} />
					<g transform="translate(860,1640) rotate(10)">
						<Album kind="death" x={0} y={0} size={220} />
					</g>
					<Person look={EMINEM_MODERN} x={250} y={1880} scale={0.95} expression={rise > 0.5 ? 'surprised' : 'neutral'} pose="pockets" lookX={0.9} />
					{/* ground fog */}
					{[0, 1, 2].map((i) => (
						<ellipse key={i} cx={((frame * (2 + i) + i * 400) % 1600) - 260} cy={1560 + i * 60} rx={420} ry={60} fill="#9aa6c8" opacity={0.1} />
					))}
				</Svg>
			</Camera>
			<YearTag year="2024" at={0} />
			<Banner year="2024" text="SLIM SHADY RETURNS" at={fRise} top={300} color={RED} />
		</AbsoluteFill>
	);
};

/* ============ SCENE 7 — FINALE (81.7 – end) ============ */

export const Stadium: React.FC<{energy?: number; screenText?: string}> = ({energy = 1, screenText = 'EMINEM'}) => {
	const frame = useCurrentFrame();
	return (
		<g>
			<rect x={-300} y={-300} width={1700} height={2600} fill="#07060e" />
			{/* tiers with phone lights */}
			{[0, 1, 2, 3].map((tier) => (
				<g key={tier}>
					<path d={`M -300,${520 + tier * 170} Q 540,${430 + tier * 170} 1400,${520 + tier * 170} L 1400,${640 + tier * 170} Q 540,${550 + tier * 170} -300,${640 + tier * 170} Z`} fill={['#0f0d1c', '#141226', '#19162e', '#1e1a36'][tier]} />
					{Array.from({length: 60}).map((_, i) => {
						const x = -280 + i * 29 + (tier % 2) * 14;
						const yb = 560 + tier * 170 + Math.pow((x - 540) / 840, 2) * 90;
						return <circle key={i} cx={x} cy={yb + Math.sin(frame / 7 + i + tier) * 5} r={3 + tier} fill={(i + tier) % 6 === 0 ? '#9fd6ff' : '#fff2c0'} opacity={0.35 + 0.5 * Math.abs(Math.sin(frame / 10 + i * 1.3))} />;
					})}
				</g>
			))}
			{/* LED screen */}
			<rect x={190} y={180} width={700} height={300} rx={10} fill="#120f1e" stroke="#33304a" strokeWidth={8} />
			<text x={540} y={385} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={170} textAnchor="middle" opacity={0.85 + 0.15 * Math.sin(frame / 4)} style={{filter: 'drop-shadow(0 0 20px #ff3b3b)'}}>
				{screenText}
			</text>
			<Spotlights colors={['#ff3b3b', '#ffe9b0', '#6be3ff', '#ffe9b0']} n={4} opacity={0.18 * energy} speed={1.4} />
			<Stage y={1380} color="#1a1724" lip="#3a3550" />
			{/* pyro columns */}
			{[60, 1020].map((x, i) => {
				const h = 260 + Math.abs(Math.sin(frame / 3 + i)) * 160 * energy;
				return (
					<g key={x}>
						<path d={`M ${x - 50},1390 Q ${x},${1390 - h * 1.2} ${x + 50},1390 Z`} fill="#ff8a2a" opacity={0.8} />
						<path d={`M ${x - 26},1390 Q ${x},${1390 - h * 0.8} ${x + 26},1390 Z`} fill="#ffe27a" />
					</g>
				);
			})}
		</g>
	);
};

/** 7a — from a Detroit battle to world stadiums: pull back from the mic to a sea of lights. */
export const S7Stadium: React.FC<{t0: number}> = ({t0}) => {
	const L = at(t0);
	return (
		<AbsoluteFill>
			<Camera dur={L(W('Он', 0, 85))} from={{s: 2.2, y: 380}} to={{s: 1.0, y: 0}} originY={0.62}>
				<Svg>
					<Stadium />
					<Person look={EMINEM_MODERN} x={540} y={1520} scale={0.82} expression="rap" talking pose="micUp" bob={6} />
					<Crowd y={1720} rows={4} hands={0.8} lights scale={1.05} energy={1.3} />
				</Svg>
			</Camera>
			<YearTag year="2024" at={-12} />
			<Pill text="ОТ ПОДВАЛА В ДЕТРОЙТЕ — ДО СТАДИОНОВ" at={6} top={190} />
		</AbsoluteFill>
	);
};

/** 7b+c — modern Eminem with young Slim Shady beside him; the title stack and THE LEGEND. */
export const S7Legend: React.FC<{t0: number}> = ({t0}) => {
	const frame = useCurrentFrame();
	const L = at(t0);
	const fMM = L(W('Marshall', 0, 89));
	const fSS = L(W('Slim', 0, 90));
	const fEm = L(W('Эминем.', 0, 91));
	const fLeg = L(W('Легенда.'));
	const dim = interpolate(frame, [fMM - 10, fMM + 10], [0, 0.55], clamp);
	const legend = interpolate(frame, [fLeg, fLeg + 5], [2.2, 1], clamp);
	const shakeAmt = frame >= fLeg && frame < fLeg + 10 ? 10 : 0;
	const line = (txt: string, f: number, size: number, color: string, extra: React.CSSProperties = {}) => {
		if (frame < f) return <div style={{height: size * 1.08}} />;
		const k = interpolate(frame, [f, f + 6], [0, 1], {...clamp, easing: easeOut});
		return <div style={{fontSize: size, color, textShadow, lineHeight: 1.08, opacity: k, transform: `translateY(${(1 - k) * 40}px) scale(${1 + (1 - k) * 0.3})`, ...extra}}>{txt}</div>;
	};
	return (
		<AbsoluteFill>
			<Camera dur={L(T.total)} from={{s: 1.0}} to={{s: 1.1, y: 30}} shake={shakeAmt}>
				<Svg>
					<Stadium energy={1.3} screenText="" />
					<Person look={SLIM_SHADY} x={290} y={1560} scale={0.78} expression="grin" pose="micUp" bob={5} opacity={0.95} />
					<Person look={EMINEM_MODERN} x={760} y={1580} scale={0.85} expression="smile" pose="micPoint" blinkSeed={4} />
					<Crowd y={1760} rows={4} hands={0.85} lights scale={1.05} energy={1.4} seed={8} />
					{/* fireworks */}
					{[0, 1, 2, 3].map((i) => {
						const t = (frame + i * 17) % 50;
						const cx = [220, 860, 540, 380][i];
						const cy = [300, 340, 160, 420][i];
						return (
							<g key={i} opacity={interpolate(t, [0, 8, 50], [0, 1, 0], clamp)}>
								{Array.from({length: 14}).map((_, j) => (
									<line key={j} x1={cx} y1={cy} x2={cx + Math.cos(j / 2.23) * t * 5} y2={cy + Math.sin(j / 2.23) * t * 5} stroke={['#ffd23f', '#ff3b3b', '#6be3ff', '#fff'][i]} strokeWidth={5} strokeLinecap="round" />
								))}
							</g>
						);
					})}
				</Svg>
			</Camera>
			<AbsoluteFill style={{background: `rgba(5,4,10,${dim})`}} />
			<YearTag year="2024" at={-12} />
			{frame < fMM ? <Headline title="ИЗМЕНИЛ ХИП-ХОП" sub="НАВСЕГДА" at={0} size={110} top={190} subColor={GOLD} /> : null}
			<div style={{position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 700, textTransform: 'uppercase'}}>
				{line('MARSHALL MATHERS', fMM, 96, '#fff')}
				{line('SLIM SHADY', fSS, 110, RED)}
				{line('EMINEM', fEm, 220, '#fff', {letterSpacing: 6})}
			</div>
			{frame >= fLeg ? (
				<div style={{position: 'absolute', top: 1310, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${legend}) rotate(-3deg)`}}>
					<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 150, background: GOLD, color: '#141216', padding: '0 40px 8px', boxShadow: '0 14px 0 rgba(0,0,0,0.5)'}}>THE LEGEND.</div>
				</div>
			) : null}
		</AbsoluteFill>
	);
};
