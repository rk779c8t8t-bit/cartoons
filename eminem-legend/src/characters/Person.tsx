import React from 'react';
import {useCurrentFrame} from 'remotion';

/**
 * One parametric cartoon body, used for every character model.
 * Origin (0,0) = between the feet; the figure extends upwards (negative y).
 * Flat colours + dark outline, front view — same principle as the reference.
 */

export const INK = '#1b1820';

export type Expression =
	| 'neutral'
	| 'smirk'
	| 'smile'
	| 'grin'
	| 'rap'
	| 'sad'
	| 'angry'
	| 'surprised'
	| 'closed';

export type Top = 'hoodie' | 'tank' | 'tee' | 'jacket' | 'striped' | 'suit';
export type HairStyle = 'buzz' | 'kidMop' | 'shortDark' | 'bald' | 'none';

export type PersonLook = {
	skin: string;
	skinShade: string;
	hair: HairStyle;
	hairColor: string;
	hairShade: string;
	eyeColor: string;
	beard?: 'none' | 'stubble' | 'goatee' | 'full';
	beardColor?: string;
	glasses?: boolean;
	top: Top;
	topColor: string;
	topShade: string;
	innerColor?: string; // tee under jacket / hoodie strings
	pants: string;
	pantsShade: string;
	shoes: string;
	cap?: {color: string; backwards?: boolean} | null;
	chain?: boolean;
	hoodUp?: boolean;
	// proportions
	legLen: number;
	torsoLen: number;
	halfW: number;
	headScale: number;
	browWeight?: number;
};

export type ArmPose = {a1: number; a2: number; mic?: boolean; item?: React.ReactNode};

export const POSES: Record<string, {l: ArmPose; r: ArmPose}> = {
	idle: {l: {a1: 6, a2: -4}, r: {a1: 6, a2: -4}},
	hands: {l: {a1: 10, a2: -8}, r: {a1: 10, a2: -8}},
	mic: {l: {a1: 8, a2: -6}, r: {a1: 38, a2: -172, mic: true}},
	micPoint: {l: {a1: 70, a2: -40}, r: {a1: 38, a2: -172, mic: true}},
	micUp: {l: {a1: 150, a2: -10}, r: {a1: 38, a2: -172, mic: true}},
	pointOut: {l: {a1: 8, a2: -6}, r: {a1: 95, a2: -10}},
	wave: {l: {a1: 8, a2: -6}, r: {a1: 140, a2: -30}},
	bothUp: {l: {a1: 155, a2: -15}, r: {a1: 155, a2: -15}},
	hold: {l: {a1: 30, a2: -110}, r: {a1: 30, a2: -110}},
	holdR: {l: {a1: 8, a2: -6}, r: {a1: 25, a2: -100}},
	head: {l: {a1: 20, a2: -150}, r: {a1: 20, a2: -150}},
	shake: {l: {a1: 8, a2: -6}, r: {a1: 70, a2: 20}},
	pockets: {l: {a1: 2, a2: 14}, r: {a1: 2, a2: 14}},
};

type Props = {
	look: PersonLook;
	x?: number;
	y?: number;
	scale?: number;
	expression?: Expression;
	pose?: keyof typeof POSES | {l: ArmPose; r: ArmPose};
	lookX?: number; // pupil offset -1..1
	lookY?: number;
	blinkSeed?: number;
	talking?: boolean; // animate mouth (rap)
	bob?: number; // body bob amplitude in px (rapping / dancing)
	flip?: boolean;
	opacity?: number;
	tint?: string; // optional overlay tint (e.g. ghost)
	filter?: string;
};

const sleeveRect = (w: number, len: number) => `M ${-w / 2},0 L ${w / 2},0 L ${w / 2 - 3},${len} L ${-w / 2 + 3},${len} Z`;

export const Person: React.FC<Props> = ({
	look,
	x = 0,
	y = 0,
	scale = 1,
	expression = 'neutral',
	pose = 'idle',
	lookX = 0,
	lookY = 0,
	blinkSeed = 0,
	talking = false,
	bob = 0,
	flip = false,
	opacity = 1,
	filter,
}) => {
	const frame = useCurrentFrame();
	const P = typeof pose === 'string' ? POSES[pose] : pose;
	const L = look.legLen;
	const T = look.torsoLen;
	const W = look.halfW;
	const hs = look.headScale;
	const hipY = -(L + 26);
	const shY = hipY - T;
	const HR = 132 * hs;
	const headY = shY - 18 - HR;
	const upper = T * 0.46;
	const fore = T * 0.44;
	const armW = W * 0.5;
	const sw = 5.5; // outline width

	// idle life: breathing + optional bob
	const breathe = Math.sin((frame + blinkSeed * 13) / 22) * 2.2;
	const bobY = bob ? -Math.abs(Math.sin(frame / 5.5)) * bob : 0;

	// blink every ~3.3s, 4 frames
	const cycle = (frame + blinkSeed * 37) % 100;
	const blink = cycle < 4 ? [0.55, 0.1, 0.1, 0.55][cycle] : 1;

	const sleeveColor =
		look.top === 'tank' ? look.skin : look.top === 'striped' ? look.topColor : look.topColor;
	const foreColor = look.top === 'tank' || look.top === 'tee' || look.top === 'striped' ? look.skin : sleeveColor;
	const upperColor = look.top === 'tank' ? look.skin : sleeveColor;

	const arm = (side: 'l' | 'r', p: ArmPose) => {
		const sx = side === 'l' ? -W + armW * 0.42 : W - armW * 0.42;
		const mirror = side === 'r' ? -1 : 1;
		const handR = armW * 0.42;
		return (
			<g transform={`translate(${sx},${shY + 22}) scale(${mirror},1)`}>
				<g transform={`rotate(${p.a1})`}>
					<path d={sleeveRect(armW, upper + 10)} fill={upperColor} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
					{look.top === 'tee' || look.top === 'striped' ? (
						<path d={sleeveRect(armW + 6, upper * 0.55)} fill={look.topColor} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
					) : null}
					<circle cx={0} cy={upper} r={armW / 2 - 1} fill={upperColor} />
					<g transform={`translate(0,${upper}) rotate(${p.a2})`}>
						<path d={sleeveRect(armW - 4, fore)} fill={foreColor} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
						<circle cx={0} cy={0} r={armW / 2 - 2.5} fill={foreColor} />
						{look.top === 'hoodie' || look.top === 'jacket' || look.top === 'suit' ? (
							<rect x={-armW / 2 + 1} y={fore - 16} width={armW - 2} height={16} rx={5} fill={look.topShade} stroke={INK} strokeWidth={sw - 1} />
						) : null}
						{p.mic ? (
							<g transform={`translate(0,${fore + handR * 0.6})`}>
								<rect x={-11} y={0} width={22} height={86} rx={9} fill="#2b2b33" stroke={INK} strokeWidth={4} />
								<circle cx={0} cy={104} r={26} fill="#9ea3ad" stroke={INK} strokeWidth={4.5} />
								<path d="M -18,94 L 18,94 M -22,106 L 22,106 M -16,118 L 16,118 M -6,80 L -6,128 M 8,80 L 8,128" stroke="#5b5f68" strokeWidth={3} />
							</g>
						) : null}
						{p.item ? <g transform={`translate(0,${fore + handR})`}>{p.item}</g> : null}
						<circle cx={0} cy={fore + handR * 0.55} r={handR} fill={look.skin} stroke={INK} strokeWidth={sw} />
						<path d={`M ${-handR * 0.5},${fore + handR * 0.4} q ${handR * 0.5},${handR * 0.35} ${handR},0`} stroke={INK} strokeWidth={3} fill="none" opacity={0.55} />
					</g>
				</g>
			</g>
		);
	};

	// ---------- face ----------
	const ex = 44 * hs;
	const ey = headY + 4 * hs;
	const eyeRx = 27 * hs;
	const eyeRy = 23 * hs * (expression === 'closed' ? 0.08 : blink);
	const px = lookX * 8 * hs;
	const py = lookY * 6 * hs;
	const bw = look.browWeight ?? 13;

	const browTilt = {
		neutral: 9,
		smirk: 10,
		smile: 4,
		grin: 6,
		rap: 16,
		sad: -12,
		angry: 20,
		surprised: -8,
		closed: 4,
	}[expression];

	const mouthY = headY + 74 * hs;
	const rapOpen = talking ? 0.35 + 0.65 * Math.abs(Math.sin(frame / 2.6)) : 1;
	const mouth = (() => {
		const m = hs;
		switch (expression) {
			case 'smirk':
				return <path d={`M ${-30 * m},${mouthY + 2} Q ${0},${mouthY + 10 * m} ${34 * m},${mouthY - 12 * m}`} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />;
			case 'smile':
				return <path d={`M ${-34 * m},${mouthY - 6} Q 0,${mouthY + 24 * m} ${34 * m},${mouthY - 6}`} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />;
			case 'grin':
				return (
					<g>
						<path d={`M ${-40 * m},${mouthY - 10} Q 0,${mouthY + 40 * m} ${40 * m},${mouthY - 10} Z`} fill="#7a1f2b" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
						<path d={`M ${-34 * m},${mouthY - 6} L ${34 * m},${mouthY - 6} L ${28 * m},${mouthY + 4 * m} L ${-28 * m},${mouthY + 4 * m} Z`} fill="#fff" />
					</g>
				);
			case 'rap':
			case 'surprised': {
				const h = (expression === 'rap' ? 30 : 24) * m * rapOpen;
				return (
					<g>
						<ellipse cx={4 * m} cy={mouthY + 2} rx={(expression === 'rap' ? 26 : 16) * m} ry={Math.max(4, h)} fill="#5e1622" stroke={INK} strokeWidth={5.5} />
						{expression === 'rap' && h > 12 ? <rect x={-14 * m} y={mouthY + 2 - h + 4} width={36 * m} height={8 * m} rx={3} fill="#fff" /> : null}
					</g>
				);
			}
			case 'sad':
				return <path d={`M ${-26 * m},${mouthY + 10} Q 0,${mouthY - 10 * m} ${26 * m},${mouthY + 10}`} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />;
			case 'angry':
				return <path d={`M ${-30 * m},${mouthY + 4} L ${30 * m},${mouthY}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />;
			case 'closed':
				return <path d={`M ${-22 * m},${mouthY} Q 0,${mouthY + 6} ${22 * m},${mouthY}`} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />;
			default:
				return <path d={`M ${-24 * m},${mouthY} Q ${2 * m},${mouthY + 5 * m} ${26 * m},${mouthY - 3 * m}`} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />;
		}
	})();

	const hairPath = (() => {
		const r = HR;
		const top = headY - r * 1.04;
		if (look.hair === 'buzz' || look.hair === 'shortDark') {
			const hl = headY - r * 0.52; // hairline
			return `M ${-r * 0.93},${headY - r * 0.05} C ${-r * 1.0},${headY - r * 0.75} ${-r * 0.6},${top} 0,${top} C ${r * 0.6},${top} ${r * 1.0},${headY - r * 0.75} ${r * 0.93},${headY - r * 0.05} L ${r * 0.86},${headY - r * 0.2} C ${r * 0.8},${hl} ${r * 0.45},${hl - r * 0.06} 0,${hl - r * 0.02} C ${-r * 0.45},${hl - r * 0.06} ${-r * 0.8},${hl} ${-r * 0.86},${headY - r * 0.2} Z`;
		}
		if (look.hair === 'kidMop') {
			const hl = headY - r * 0.34;
			return `M ${-r * 1.0},${headY + r * 0.05} C ${-r * 1.12},${headY - r * 0.8} ${-r * 0.6},${top - r * 0.08} 0,${top - r * 0.08} C ${r * 0.6},${top - r * 0.08} ${r * 1.12},${headY - r * 0.8} ${r * 1.0},${headY + r * 0.05} L ${r * 0.88},${headY - r * 0.1} L ${r * 0.7},${hl} L ${r * 0.45},${hl - r * 0.1} L ${r * 0.2},${hl + r * 0.02} L ${-r * 0.05},${hl - r * 0.1} L ${-r * 0.3},${hl + r * 0.03} L ${-r * 0.55},${hl - r * 0.08} L ${-r * 0.75},${hl + r * 0.02} L ${-r * 0.88},${headY - r * 0.1} Z`;
		}
		return '';
	})();

	const face = (
		<g>
			{/* neck */}
			<rect x={-W * 0.3} y={shY - 40} width={W * 0.6} height={60} fill={look.skinShade} stroke={INK} strokeWidth={sw} />
			{/* ears */}
			<ellipse cx={-HR * 0.9} cy={headY + 8 * hs} rx={22 * hs} ry={30 * hs} fill={look.skin} stroke={INK} strokeWidth={sw} />
			<ellipse cx={HR * 0.9} cy={headY + 8 * hs} rx={22 * hs} ry={30 * hs} fill={look.skin} stroke={INK} strokeWidth={sw} />
			{/* head: slightly squared jaw */}
			<path
				d={`M ${-HR * 0.9},${headY - HR * 0.2} C ${-HR * 0.95},${headY - HR * 1.1} ${HR * 0.95},${headY - HR * 1.1} ${HR * 0.9},${headY - HR * 0.2} C ${HR * 0.92},${headY + HR * 0.55} ${HR * 0.55},${headY + HR * 0.98} 0,${headY + HR * 1.0} C ${-HR * 0.55},${headY + HR * 0.98} ${-HR * 0.92},${headY + HR * 0.55} ${-HR * 0.9},${headY - HR * 0.2} Z`}
				fill={look.skin}
				stroke={INK}
				strokeWidth={sw}
			/>
			{/* jaw shading */}
			<path d={`M ${-HR * 0.7},${headY + HR * 0.55} C ${-HR * 0.4},${headY + HR * 0.92} ${HR * 0.4},${headY + HR * 0.92} ${HR * 0.7},${headY + HR * 0.55} C ${HR * 0.4},${headY + HR * 1.0} ${-HR * 0.4},${headY + HR * 1.0} ${-HR * 0.7},${headY + HR * 0.55} Z`} fill={look.skinShade} opacity={0.6} />
			{look.beard && look.beard !== 'none' ? (
				<g opacity={look.beard === 'stubble' ? 0.38 : 0.95}>
					<path
						d={
							look.beard === 'goatee'
								? `M ${-HR * 0.32},${mouthY - 22 * hs} Q 0,${mouthY - 36 * hs} ${HR * 0.32},${mouthY - 22 * hs} L ${HR * 0.3},${mouthY + 6} Q ${HR * 0.28},${headY + HR * 1.02} 0,${headY + HR * 1.04} Q ${-HR * 0.28},${headY + HR * 1.02} ${-HR * 0.3},${mouthY + 6} Z`
								: `M ${-HR * 0.88},${headY + HR * 0.05} C ${-HR * 0.9},${headY + HR * 0.6} ${-HR * 0.55},${headY + HR * 1.02} 0,${headY + HR * 1.04} C ${HR * 0.55},${headY + HR * 1.02} ${HR * 0.9},${headY + HR * 0.6} ${HR * 0.88},${headY + HR * 0.05} C ${HR * 0.7},${headY + HR * 0.35} ${HR * 0.4},${mouthY - 30 * hs} 0,${mouthY - 34 * hs} C ${-HR * 0.4},${mouthY - 30 * hs} ${-HR * 0.7},${headY + HR * 0.35} ${-HR * 0.88},${headY + HR * 0.05} Z`
						}
						fill={look.beardColor ?? '#3b2e25'}
					/>
					{look.beard !== 'stubble' ? <ellipse cx={2} cy={mouthY + 2} rx={30 * hs} ry={12 * hs} fill={look.skin} /> : null}
				</g>
			) : null}
			{/* hair */}
			{hairPath ? <path d={hairPath} fill={look.hairColor} stroke={INK} strokeWidth={sw} strokeLinejoin="round" /> : null}
			{look.hair === 'buzz' ? (
				<g stroke={look.hairShade} strokeWidth={4} strokeLinecap="round" opacity={0.8}>
					{[-0.55, -0.3, -0.05, 0.2, 0.45].map((k, i) => (
						<path key={i} d={`M ${k * HR},${headY - HR * 0.6} l ${6 * hs},${-18 * hs}`} />
					))}
					<path d={`M ${-HR * 0.5},${headY - HR * 0.86} Q 0,${headY - HR * 0.98} ${HR * 0.5},${headY - HR * 0.86}`} stroke="#fffbe8" strokeWidth={7} opacity={0.6} fill="none" />
				</g>
			) : null}
			{/* eyes */}
			{[-1, 1].map((s) => (
				<g key={s}>
					<ellipse cx={s * ex} cy={ey} rx={eyeRx} ry={Math.max(1.5, eyeRy)} fill="#fff" stroke={INK} strokeWidth={4.5} />
					{eyeRy > 6 ? (
						<g>
							<circle cx={s * ex + px} cy={ey + py + 2} r={Math.min(13 * hs, eyeRy * 0.75)} fill={look.eyeColor} />
							<circle cx={s * ex + px} cy={ey + py + 2} r={Math.min(6.5 * hs, eyeRy * 0.4)} fill={INK} />
							<circle cx={s * ex + px + 4 * hs} cy={ey + py - 3} r={3.2 * hs} fill="#fff" />
						</g>
					) : null}
					{/* heavy upper lid — the intense look */}
					{expression !== 'surprised' && eyeRy > 6 ? (
						<path
							d={`M ${s * ex - eyeRx - 2},${ey - eyeRy * 0.42 - (s === -1 ? 0 : 0)} Q ${s * ex},${ey - eyeRy * 1.2} ${s * ex + eyeRx + 2},${ey - eyeRy * 0.42} L ${s * ex + eyeRx + 2},${ey - eyeRy - 6} L ${s * ex - eyeRx - 2},${ey - eyeRy - 6} Z`}
							fill={look.skin}
							stroke="none"
						/>
					) : null}
					{expression !== 'surprised' && eyeRy > 6 ? (
						<path d={`M ${s * ex - eyeRx - 2},${ey - eyeRy * 0.42} Q ${s * ex},${ey - eyeRy * 1.2} ${s * ex + eyeRx + 2},${ey - eyeRy * 0.42}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
					) : null}
					{/* brow */}
					<path
						d={`M ${s * (ex + eyeRx + 6)},${ey - 40 * hs - (s === 1 ? 0 : 0) - browTilt * 0.5 * hs} L ${s * (ex - eyeRx + 2)},${ey - 40 * hs + browTilt * 0.5 * hs}`}
						stroke={look.hair === 'buzz' ? '#b8995a' : look.hair === 'bald' ? INK : look.hairShade}
						strokeWidth={bw * hs}
						strokeLinecap="round"
					/>
				</g>
			))}
			{look.glasses ? (
				<g>
					<path d={`M ${-ex - 40 * hs},${ey - 22 * hs} L ${-8 * hs},${ey - 22 * hs} Q ${-10 * hs},${ey + 28 * hs} ${-ex},${ey + 26 * hs} Q ${-ex - 40 * hs},${ey + 22 * hs} ${-ex - 40 * hs},${ey - 22 * hs} Z`} fill="#15131a" stroke={INK} strokeWidth={4} />
					<path d={`M ${ex + 40 * hs},${ey - 22 * hs} L ${8 * hs},${ey - 22 * hs} Q ${10 * hs},${ey + 28 * hs} ${ex},${ey + 26 * hs} Q ${ex + 40 * hs},${ey + 22 * hs} ${ex + 40 * hs},${ey - 22 * hs} Z`} fill="#15131a" stroke={INK} strokeWidth={4} />
					<path d={`M ${-8 * hs},${ey - 18 * hs} L ${8 * hs},${ey - 18 * hs} M ${-ex - 40 * hs},${ey - 18 * hs} L ${-HR * 0.9},${ey - 14 * hs} M ${ex + 40 * hs},${ey - 18 * hs} L ${HR * 0.9},${ey - 14 * hs}`} stroke={INK} strokeWidth={5} />
					<path d={`M ${-ex - 26 * hs},${ey - 12 * hs} l ${16 * hs},0`} stroke="#fff" strokeWidth={4} opacity={0.5} />
					<path d={`M ${ex - 6 * hs},${ey - 12 * hs} l ${16 * hs},0`} stroke="#fff" strokeWidth={4} opacity={0.5} />
				</g>
			) : null}
			{/* nose */}
			<path d={`M ${-2 * hs},${ey + 18 * hs} Q ${-12 * hs},${ey + 44 * hs} ${-4 * hs},${ey + 48 * hs} Q ${6 * hs},${ey + 50 * hs} ${12 * hs},${ey + 44 * hs}`} stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={0.8} />
			{mouth}
			{look.cap ? (
				<g>
					<path d={`M ${-HR * 0.98},${headY - HR * 0.3} C ${-HR * 1.02},${headY - HR * 1.15} ${HR * 1.02},${headY - HR * 1.15} ${HR * 0.98},${headY - HR * 0.3} Z`} fill={look.cap.color} stroke={INK} strokeWidth={sw} />
					{look.cap.backwards ? (
						<rect x={-HR * 0.35} y={headY - HR * 0.42} width={HR * 0.7} height={HR * 0.14} rx={6} fill={look.cap.color} stroke={INK} strokeWidth={4} />
					) : (
						<path d={`M ${-HR * 1.0},${headY - HR * 0.3} Q 0,${headY - HR * 0.1} ${HR * 1.0},${headY - HR * 0.3} L ${HR * 0.9},${headY - HR * 0.42} L ${-HR * 0.9},${headY - HR * 0.42} Z`} fill={look.cap.color} stroke={INK} strokeWidth={sw} />
					)}
					<circle cx={0} cy={headY - HR * 1.02} r={8} fill={look.cap.color} stroke={INK} strokeWidth={4} />
				</g>
			) : null}
			{look.hoodUp ? (
				<path
					d={`M ${-HR * 1.12},${shY + 10} C ${-HR * 1.3},${headY - HR * 0.6} ${-HR * 0.9},${headY - HR * 1.32} 0,${headY - HR * 1.32} C ${HR * 0.9},${headY - HR * 1.32} ${HR * 1.3},${headY - HR * 0.6} ${HR * 1.12},${shY + 10} L ${HR * 0.8},${shY - 10} C ${HR * 0.98},${headY - HR * 0.4} ${HR * 0.8},${headY - HR * 1.02} 0,${headY - HR * 1.06} C ${-HR * 0.8},${headY - HR * 1.02} ${-HR * 0.98},${headY - HR * 0.4} ${-HR * 0.8},${shY - 10} Z`}
					fill={look.topColor}
					stroke={INK}
					strokeWidth={sw}
					strokeLinejoin="round"
				/>
			) : null}
		</g>
	);

	// ---------- body ----------
	const hem = hipY + 14;
	const torsoPath = `M ${-W + 6},${shY + 4} Q ${-W - 2},${shY + 8} ${-W + 2},${shY + 40} L ${-W + 8},${hem} Q 0,${hem + 16} ${W - 8},${hem} L ${W - 2},${shY + 40} Q ${W + 2},${shY + 8} ${W - 6},${shY + 4} Q 0,${shY - 14} ${-W + 6},${shY + 4} Z`;

	const legW = W * 0.68;
	const leg = (s: number) => {
		const x0 = s === -1 ? -legW - 6 : 6;
		return (
			<path
				d={`M ${x0 + (s === -1 ? 8 : -2)},${hipY} L ${x0 + legW + (s === -1 ? 2 : -8)},${hipY} L ${x0 + legW + (s === 1 ? 6 : -4)},-24 L ${x0 + (s === -1 ? -6 : 4)},-24 Z`}
				fill={look.pants}
				stroke={INK}
				strokeWidth={sw}
				strokeLinejoin="round"
			/>
		);
	};
	const shoe = (s: number) => (
		<g>
			<path d={`M ${s * 12},-36 L ${s * (legW + 22)},-36 Q ${s * (legW + 38)},-30 ${s * (legW + 34)},-4 L ${s * 8},-4 Q ${s * 4},-20 ${s * 12},-36 Z`} fill={look.shoes} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
			<path d={`M ${s * 10},-12 L ${s * (legW + 34)},-12`} stroke={INK} strokeWidth={3.5} opacity={0.5} />
		</g>
	);

	const torsoDetail = (() => {
		switch (look.top) {
			case 'hoodie':
				return (
					<g>
						{!look.hoodUp ? (
							<path d={`M ${-W * 0.62},${shY + 6} Q 0,${shY + 70} ${W * 0.62},${shY + 6} Q ${W * 0.5},${shY - 28} 0,${shY - 26} Q ${-W * 0.5},${shY - 28} ${-W * 0.62},${shY + 6} Z`} fill={look.topShade} stroke={INK} strokeWidth={sw} />
						) : null}
						<path d={`M ${-14},${shY + 40} l -4,${T * 0.3} M ${14},${shY + 40} l 4,${T * 0.3}`} stroke={look.innerColor ?? '#e8e8ee'} strokeWidth={5} strokeLinecap="round" />
						<path d={`M ${-W * 0.55},${hem - T * 0.3} L ${W * 0.55},${hem - T * 0.3} L ${W * 0.65},${hem - 8} L ${-W * 0.65},${hem - 8} Z`} fill={look.topShade} stroke={INK} strokeWidth={sw - 1} strokeLinejoin="round" />
						<rect x={-W + 8} y={hem - 22} width={2 * W - 16} height={22} rx={6} fill={look.topShade} stroke={INK} strokeWidth={sw - 1} />
					</g>
				);
			case 'tank':
				return (
					<g>
						<path d={`M ${-W * 0.5},${shY + 2} Q 0,${shY + 70} ${W * 0.5},${shY + 2}`} fill={look.skin} stroke={INK} strokeWidth={sw} />
						<path d={`M ${-W - 2},${shY + 30} Q ${-W * 0.62},${shY + 40} ${-W * 0.6},${shY + 2} L ${-W + 6},${shY + 2} Z M ${W + 2},${shY + 30} Q ${W * 0.62},${shY + 40} ${W * 0.6},${shY + 2} L ${W - 6},${shY + 2} Z`} fill={look.skin} />
					</g>
				);
			case 'tee':
				return <path d={`M ${-W * 0.42},${shY - 2} Q 0,${shY + 42} ${W * 0.42},${shY - 2}`} fill={look.skinShade} stroke={INK} strokeWidth={sw} />;
			case 'striped':
				return (
					<g>
						{[0.2, 0.42, 0.64, 0.86].map((k) => (
							<rect key={k} x={-W + 4} y={shY + T * k} width={2 * W - 8} height={T * 0.09} fill={look.topShade} />
						))}
						<path d={`M ${-W * 0.42},${shY - 2} Q 0,${shY + 40} ${W * 0.42},${shY - 2}`} fill={look.skinShade} stroke={INK} strokeWidth={sw} />
					</g>
				);
			case 'jacket':
			case 'suit':
				return (
					<g>
						<path d={`M ${-W * 0.36},${shY - 4} L ${W * 0.36},${shY - 4} L ${W * 0.22},${hem} L ${-W * 0.22},${hem} Z`} fill={look.innerColor ?? '#ececf2'} stroke={INK} strokeWidth={sw - 1} />
						<path d={`M ${-W * 0.36},${shY - 4} L ${-W * 0.1},${shY + T * 0.45} L ${-W * 0.2},${hem + 4} M ${W * 0.36},${shY - 4} L ${W * 0.1},${shY + T * 0.45} L ${W * 0.2},${hem + 4}`} stroke={INK} strokeWidth={sw} fill="none" strokeLinejoin="round" />
						{look.top === 'suit' ? <path d={`M 0,${shY + 6} l -12,${T * 0.12} l 12,${T * 0.5} l 12,${-T * 0.5} Z`} fill="#1a1a22" /> : null}
					</g>
				);
			default:
				return null;
		}
	})();

	return (
		<g
			transform={`translate(${x},${y}) scale(${flip ? -scale : scale},${scale})`}
			opacity={opacity}
			style={filter ? {filter} : undefined}
		>
			{/* ground shadow */}
			<ellipse cx={0} cy={-4} rx={W * 1.45} ry={20} fill="#000" opacity={0.35} />
			{leg(-1)}
			{leg(1)}
			{shoe(-1)}
			{shoe(1)}
			<g transform={`translate(0,${bobY}) scale(1,${1 + breathe / 600})`} style={{transformOrigin: `0px ${hipY}px`}}>
				{/* back arms drawn first when bent across body */}
				{arm('l', P.l)}
				<path d={torsoPath} fill={look.top === 'tank' ? '#f5f5f7' : look.topColor} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
				{torsoDetail}
				{look.chain ? (
					<g>
						<path d={`M ${-W * 0.42},${shY + 6} Q 0,${shY + T * 0.42} ${W * 0.42},${shY + 6}`} stroke="#e6c25a" strokeWidth={7} fill="none" strokeDasharray="10 4" />
						<rect x={-12} y={shY + T * 0.3} width={24} height={30} rx={4} fill="#e6c25a" stroke={INK} strokeWidth={3} />
					</g>
				) : null}
				<g transform={`translate(0,${breathe * 0.4})`}>{face}</g>
				{arm('r', P.r)}
			</g>
		</g>
	);
};
