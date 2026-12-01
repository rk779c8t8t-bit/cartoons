import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {INK} from './characters/Person';
import {clamp, FONT} from './ui';

export const rand = (seed: number) => {
	let t = seed + 0x6d2b79f5;
	return () => {
		t = (t + 0x6d2b79f5) | 0;
		let r = Math.imul(t ^ (t >>> 15), 1 | t);
		r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
		return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
	};
};

export const Svg: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
	<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, ...style}}>
		{children}
	</svg>
);

// ---------- sky & city ----------
export const Sky: React.FC<{top: string; bottom: string; stars?: number; moon?: boolean; h?: number}> = ({top, bottom, stars = 40, moon = false, h = 1920}) => {
	const frame = useCurrentFrame();
	const r = rand(3);
	const id = `sky${top.replace('#', '')}${bottom.replace('#', '')}`;
	return (
		<g>
			<defs>
				<linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor={top} />
					<stop offset="1" stopColor={bottom} />
				</linearGradient>
			</defs>
			<rect x={-200} y={-200} width={1480} height={h + 400} fill={`url(#${id})`} />
			{Array.from({length: stars}).map((_, i) => {
				const x = r() * 1080;
				const y = r() * h * 0.55;
				const tw = 0.4 + 0.6 * Math.abs(Math.sin(frame / 14 + i));
				return <circle key={i} cx={x} cy={y} r={r() * 2.2 + 0.8} fill="#fff" opacity={tw * 0.8} />;
			})}
			{moon ? (
				<g>
					<circle cx={820} cy={330} r={70} fill="#f3ecd2" opacity={0.95} />
					<circle cx={820} cy={330} r={110} fill="#f3ecd2" opacity={0.08} />
				</g>
			) : null}
		</g>
	);
};

/** Row of buildings with lit windows; a few flicker. */
export const City: React.FC<{seed?: number; base: number; color: string; dark?: string; minH?: number; maxH?: number; lit?: number; windowColor?: string}> = ({
	seed = 1,
	base,
	color,
	dark = '#000',
	minH = 300,
	maxH = 800,
	lit = 0.35,
	windowColor = '#f5c968',
}) => {
	const frame = useCurrentFrame();
	const r = rand(seed);
	const blds: React.ReactNode[] = [];
	let x = -60;
	let i = 0;
	while (x < 1140) {
		const w = 130 + r() * 150;
		const h = minH + r() * (maxH - minH);
		const top = base - h;
		const wins: React.ReactNode[] = [];
		const cols = Math.floor((w - 30) / 38);
		const rows = Math.floor((h - 40) / 52);
		for (let c = 0; c < cols; c++) {
			for (let rr = 0; rr < rows; rr++) {
				const on = r() < lit;
				const fl = r() < 0.04 ? Math.sin(frame / 3 + c * 7 + rr) > 0.3 : true;
				if (on && fl) wins.push(<rect key={`${c}-${rr}`} x={x + 20 + c * 38} y={top + 30 + rr * 52} width={20} height={30} fill={windowColor} opacity={0.75 + r() * 0.25} />);
			}
		}
		blds.push(
			<g key={i++}>
				<rect x={x} y={top} width={w} height={h + 400} fill={color} stroke={dark} strokeWidth={4} />
				{r() < 0.35 ? <rect x={x + w * 0.6} y={top - 40} width={18} height={40} fill={color} stroke={dark} strokeWidth={3} /> : null}
				{wins}
			</g>,
		);
		x += w - 4;
	}
	return <g>{blds}</g>;
};

export const StreetLamp: React.FC<{x: number; y: number; h?: number; flicker?: boolean; glow?: string}> = ({x, y, h = 700, flicker, glow = '#ffd98a'}) => {
	const frame = useCurrentFrame();
	const on = flicker ? (Math.sin(frame * 0.9) > -0.85 && frame % 47 > 2 ? 1 : 0.25) : 1;
	return (
		<g>
			<ellipse cx={x + 60} cy={y} rx={220} ry={50} fill={glow} opacity={0.12 * on} />
			<path d={`M ${x - 110},${y - h + 70} L ${x + 230},${y} L ${x - 110},${y}`} fill={glow} opacity={0} />
			<polygon points={`${x + 78},${y - h + 72} ${x + 230},${y} ${x - 70},${y}`} fill={glow} opacity={0.07 * on} />
			<rect x={x - 9} y={y - h} width={18} height={h} fill="#2b2a33" stroke={INK} strokeWidth={4} />
			<path d={`M ${x},${y - h + 10} Q ${x + 10},${y - h - 40} ${x + 70},${y - h - 30}`} stroke="#2b2a33" strokeWidth={14} fill="none" />
			<path d={`M ${x + 40},${y - h - 30} L ${x + 110},${y - h - 30} L ${x + 96},${y - h + 2} L ${x + 54},${y - h + 2} Z`} fill="#2b2a33" stroke={INK} strokeWidth={4} />
			<ellipse cx={x + 75} cy={y - h + 6} rx={22} ry={8} fill={glow} opacity={on} />
			<circle cx={x + 75} cy={y - h + 10} r={70} fill={glow} opacity={0.18 * on} />
		</g>
	);
};

export const Rain: React.FC<{n?: number; color?: string; speed?: number; snow?: boolean}> = ({n = 90, color = '#b8c4e0', speed = 1, snow = false}) => {
	const frame = useCurrentFrame();
	const r = rand(11);
	return (
		<g opacity={snow ? 0.85 : 0.45}>
			{Array.from({length: n}).map((_, i) => {
				const x0 = r() * 1180 - 50;
				const sp = (snow ? 2 + r() * 2 : 38 + r() * 20) * speed;
				const off = r() * 2000;
				const y = ((frame * sp + off) % 2100) - 100;
				const x = snow ? x0 + Math.sin(frame / 20 + i) * 20 : x0 - y * 0.12;
				return snow ? <circle key={i} cx={x} cy={y} r={2 + r() * 4} fill="#fff" /> : <line key={i} x1={x} y1={y} x2={x - 6} y2={y + 46} stroke={color} strokeWidth={2.5} />;
			})}
		</g>
	);
};

/** Sidewalk + road, the reference's dark street floor. */
export const Street: React.FC<{y: number; color?: string; wet?: boolean}> = ({y, color = '#24232c', wet = true}) => (
	<g>
		<rect x={-200} y={y} width={1480} height={1920 - y + 400} fill={color} />
		<rect x={-200} y={y} width={1480} height={16} fill="#3a3945" />
		{wet
			? [0.25, 0.55, 0.8].map((k, i) => <ellipse key={i} cx={200 + i * 330} cy={y + 120 + i * 40} rx={120} ry={12} fill="#6c7aa0" opacity={0.18} />)
			: null}
	</g>
);

/** Advertising column (reference signature prop) with posters as children. */
export const AdColumn: React.FC<{x: number; y: number; w?: number; h?: number; children?: React.ReactNode; color?: string}> = ({x, y, w = 330, h = 900, children, color = '#3c4a3e'}) => (
	<g>
		<ellipse cx={x} cy={y} rx={w * 0.62} ry={26} fill="#000" opacity={0.35} />
		<rect x={x - w / 2 - 14} y={y - 50} width={w + 28} height={50} rx={10} fill={color} stroke={INK} strokeWidth={5} />
		<rect x={x - w / 2} y={y - h} width={w} height={h - 50} fill="#cfc6ae" stroke={INK} strokeWidth={5} />
		<g>{children}</g>
		<path d={`M ${x - w / 2 - 22},${y - h} Q ${x},${y - h - 60} ${x + w / 2 + 22},${y - h} Z`} fill={color} stroke={INK} strokeWidth={5} />
		<path d={`M ${x - w / 2 - 22},${y - h} L ${x + w / 2 + 22},${y - h} L ${x + w / 2 + 14},${y - h + 24} L ${x - w / 2 - 14},${y - h + 24} Z`} fill={color} stroke={INK} strokeWidth={5} />
		<path d={`M ${x},${y - h - 40} L ${x},${y - h - 90}`} stroke={INK} strokeWidth={6} />
		<circle cx={x} cy={y - h - 96} r={10} fill={color} stroke={INK} strokeWidth={4} />
		<rect x={x - w / 2} y={y - h + 24} width={w * 0.12} height={h - 74} fill="#000" opacity={0.15} />
		<rect x={x + w / 2 - w * 0.14} y={y - h + 24} width={w * 0.14} height={h - 74} fill="#000" opacity={0.25} />
	</g>
);

export const Poster: React.FC<{
	x: number;
	y: number;
	w: number;
	h: number;
	bg: string;
	title: string;
	sub?: string;
	small?: string;
	color?: string;
	subColor?: string;
	rot?: number;
	titleSize?: number;
	children?: React.ReactNode;
}> = ({x, y, w, h, bg, title, sub, small, color = '#f4efe2', subColor = '#e8b03c', rot = 0, titleSize, children}) => (
	<g transform={`rotate(${rot},${x + w / 2},${y + h / 2})`}>
		<rect x={x} y={y} width={w} height={h} fill={bg} stroke={INK} strokeWidth={4} />
		<rect x={x + 8} y={y + 8} width={w - 16} height={h - 16} fill="none" stroke={color} strokeWidth={2} opacity={0.35} />
		{children}
		<text x={x + w / 2} y={y + h * 0.3} fill={color} fontFamily={FONT} fontWeight={700} fontSize={titleSize ?? w * 0.17} textAnchor="middle">
			{title}
		</text>
		{sub ? (
			<text x={x + w / 2} y={y + h * 0.3 + (titleSize ?? w * 0.17) * 0.95} fill={subColor} fontFamily={FONT} fontWeight={700} fontSize={(titleSize ?? w * 0.17) * 0.62} textAnchor="middle">
				{sub}
			</text>
		) : null}
		{small ? (
			<text x={x + w / 2} y={y + h - 18} fill={color} opacity={0.8} fontFamily={FONT} fontWeight={500} fontSize={w * 0.075} textAnchor="middle">
				{small}
			</text>
		) : null}
	</g>
);

// ---------- crowd & stage ----------
export const Crowd: React.FC<{y: number; rows?: number; color?: string; seed?: number; hands?: number; lights?: boolean; scale?: number; energy?: number}> = ({
	y,
	rows = 3,
	color = '#0f0e14',
	seed = 5,
	hands = 0.4,
	lights = false,
	scale = 1,
	energy = 1,
}) => {
	const frame = useCurrentFrame();
	const r = rand(seed);
	const out: React.ReactNode[] = [];
	for (let row = 0; row < rows; row++) {
		const s = scale * (0.75 + row * 0.25);
		const yy = y + row * 70 * scale;
		const shade = row === rows - 1 ? color : row === 0 ? '#2a2836' : '#1b1a24';
		for (let i = 0; i < 14; i++) {
			const x = -40 + i * 86 + (row % 2) * 43 + r() * 20;
			const ph = r() * 6;
			const bob = Math.abs(Math.sin(frame / 6 + ph)) * 12 * energy;
			const up = r() < hands;
			const handY = Math.sin(frame / 5 + ph) * 16 * energy;
			out.push(
				<g key={`${row}-${i}`} transform={`translate(${x},${yy - bob}) scale(${s})`}>
					{up ? <path d={`M 18,-40 L 34,${-150 + handY} M -18,-40 L -30,${-140 - handY}`} stroke={shade} strokeWidth={18} strokeLinecap="round" /> : null}
					{up && lights && r() < 0.5 ? <circle cx={34} cy={-160 + handY} r={7} fill="#fff6c8" /> : null}
					<circle cx={0} cy={-86} r={34} fill={shade} />
					<path d="M -55,0 Q -55,-60 0,-60 Q 55,-60 55,0 L 55,200 L -55,200 Z" fill={shade} />
				</g>,
			);
		}
	}
	return <g>{out}</g>;
};

export const Spotlights: React.FC<{y?: number; colors?: string[]; n?: number; speed?: number; opacity?: number}> = ({y = -40, colors = ['#fff3c4'], n = 3, speed = 1, opacity = 0.22}) => {
	const frame = useCurrentFrame();
	return (
		<g style={{mixBlendMode: 'screen'}}>
			{Array.from({length: n}).map((_, i) => {
				const x = (1080 / (n + 1)) * (i + 1);
				const a = Math.sin(frame / (28 / speed) + i * 1.9) * 22;
				return (
					<g key={i} transform={`rotate(${a},${x},${y})`}>
						<polygon points={`${x - 26},${y} ${x + 26},${y} ${x + 260},${y + 1700} ${x - 260},${y + 1700}`} fill={colors[i % colors.length]} opacity={opacity} />
					</g>
				);
			})}
		</g>
	);
};

export const Stage: React.FC<{y: number; color?: string; lip?: string}> = ({y, color = '#2a2230', lip = '#3c3244'}) => (
	<g>
		<rect x={-200} y={y} width={1480} height={400} fill={color} />
		<rect x={-200} y={y} width={1480} height={22} fill={lip} stroke={INK} strokeWidth={4} />
		{Array.from({length: 9}).map((_, i) => (
			<line key={i} x1={i * 135} y1={y + 22} x2={i * 135 - 60} y2={y + 400} stroke="#000" strokeWidth={3} opacity={0.25} />
		))}
	</g>
);

export const Speaker: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
	const frame = useCurrentFrame();
	const pump = 1 + Math.abs(Math.sin(frame / 3.3)) * 0.06;
	return (
		<g transform={`translate(${x},${y}) scale(${s})`}>
			<rect x={-80} y={-260} width={160} height={260} rx={8} fill="#1c1b22" stroke={INK} strokeWidth={5} />
			<circle cx={0} cy={-80} r={52 * pump} fill="#2e2d36" stroke="#000" strokeWidth={6} />
			<circle cx={0} cy={-80} r={18} fill="#111" />
			<circle cx={0} cy={-195} r={30} fill="#2e2d36" stroke="#000" strokeWidth={5} />
		</g>
	);
};

// ---------- albums as physical objects ----------
export type AlbumKind = 'slim' | 'mmlp' | 'show' | 'recovery' | 'kamikaze' | 'death' | 'raptape';

/** Stylised album sleeve (original artwork, not a copy of the real cover) with a vinyl peeking out. */
export const Album: React.FC<{kind: AlbumKind; x: number; y: number; size?: number; vinylOut?: number; rot?: number; glow?: boolean}> = ({kind, x, y, size = 300, vinylOut = 0, rot = 0, glow}) => {
	const frame = useCurrentFrame();
	const S = size;
	const meta: Record<AlbumKind, {bg: string; t1: string; t2: string; c: string; accent: string}> = {
		slim: {bg: '#1d3b5c', t1: 'THE SLIM SHADY', t2: 'LP', c: '#f4efe2', accent: '#e9c24a'},
		mmlp: {bg: '#3b3d45', t1: 'THE MARSHALL', t2: 'MATHERS LP', c: '#f4efe2', accent: '#d9d4c4'},
		show: {bg: '#7a1d24', t1: 'THE EMINEM', t2: 'SHOW', c: '#f8e9c6', accent: '#e8b03c'},
		recovery: {bg: '#c9c4b5', t1: 'RECOVERY', t2: '', c: '#1f1e22', accent: '#5f6b7a'},
		kamikaze: {bg: '#6b8fae', t1: 'KAMIKAZE', t2: '', c: '#fbfbfb', accent: '#d64a3a'},
		death: {bg: '#16161c', t1: 'THE DEATH OF', t2: 'SLIM SHADY', c: '#efe8d8', accent: '#9b1c22'},
		raptape: {bg: '#26313c', t1: 'MIXTAPE', t2: '', c: '#fff', accent: '#e8b03c'},
	};
	const m = meta[kind];
	const art = (() => {
		switch (kind) {
			case 'slim':
				return (
					<g>
						<rect x={0} y={S * 0.55} width={S} height={S * 0.45} fill="#122a44" />
						<path d={`M ${S * 0.1},${S * 0.6} L ${S * 0.9},${S * 0.6} L ${S * 0.82},${S * 0.66} L ${S * 0.18},${S * 0.66} Z`} fill="#4a3727" />
						{[0.25, 0.45, 0.65, 0.8].map((k) => (
							<rect key={k} x={S * k} y={S * 0.66} width={S * 0.02} height={S * 0.2} fill="#4a3727" />
						))}
						<circle cx={S * 0.78} cy={S * 0.22} r={S * 0.08} fill="#f3ecd2" opacity={0.85} />
					</g>
				);
			case 'mmlp':
				return (
					<g>
						<rect x={S * 0.22} y={S * 0.42} width={S * 0.56} height={S * 0.46} fill="#5a4d42" />
						<path d={`M ${S * 0.16},${S * 0.44} L ${S * 0.5},${S * 0.26} L ${S * 0.84},${S * 0.44} Z`} fill="#2c2a30" />
						<rect x={S * 0.44} y={S * 0.64} width={S * 0.12} height={S * 0.24} fill="#1d1b20" />
						<rect x={S * 0.28} y={S * 0.52} width={S * 0.1} height={S * 0.08} fill="#e9c97a" />
						<rect x={S * 0.18} y={S * 0.86} width={S * 0.64} height={S * 0.05} fill="#3e3a38" />
					</g>
				);
			case 'show':
				return (
					<g>
						<path d={`M 0,0 L ${S * 0.3},0 Q ${S * 0.2},${S * 0.5} ${S * 0.26},${S} L 0,${S} Z`} fill="#a62a33" />
						<path d={`M ${S},0 L ${S * 0.7},0 Q ${S * 0.8},${S * 0.5} ${S * 0.74},${S} L ${S},${S} Z`} fill="#a62a33" />
						<ellipse cx={S * 0.5} cy={S * 0.86} rx={S * 0.2} ry={S * 0.05} fill="#f8e9c6" opacity={0.5} />
					</g>
				);
			case 'recovery':
				return (
					<g>
						<path d={`M ${S * 0.42},${S} L ${S * 0.5},${S * 0.45} L ${S * 0.58},${S} Z`} fill="#6c6a66" />
						<rect x={0} y={S * 0.44} width={S} height={S * 0.02} fill="#8f8a7d" />
					</g>
				);
			case 'kamikaze':
				return (
					<g>
						<path d={`M ${S * 0.2},${S * 0.6} L ${S * 0.85},${S * 0.42} L ${S * 0.82},${S * 0.48} L ${S * 0.25},${S * 0.64} Z`} fill="#e2e2e2" />
						<path d={`M ${S * 0.5},${S * 0.52} L ${S * 0.4},${S * 0.36} L ${S * 0.48},${S * 0.35} L ${S * 0.6},${S * 0.5} Z`} fill="#cfcfcf" />
						<path d={`M ${S * 0.2},${S * 0.6} q -30,10 -60,40`} stroke="#555" strokeWidth={6} fill="none" opacity={0.6} />
					</g>
				);
			case 'death':
				return (
					<g>
						<path d={`M ${S * 0.32},${S * 0.9} L ${S * 0.32},${S * 0.5} Q ${S * 0.5},${S * 0.3} ${S * 0.68},${S * 0.5} L ${S * 0.68},${S * 0.9} Z`} fill="#4a4a52" />
						<text x={S * 0.5} y={S * 0.66} fill="#c9c4b5" fontFamily={FONT} fontWeight={700} fontSize={S * 0.07} textAnchor="middle">
							R.I.P.
						</text>
					</g>
				);
			default:
				return null;
		}
	})();
	return (
		<g transform={`translate(${x},${y}) rotate(${rot})`}>
			{glow ? <circle cx={0} cy={0} r={S * 0.85} fill="#ffe7a0" opacity={0.18 + 0.06 * Math.sin(frame / 6)} /> : null}
			{vinylOut > 0 ? (
				<g transform={`translate(${vinylOut * S * 0.45},0) rotate(${frame * 6})`}>
					<circle r={S * 0.47} fill="#111" stroke={INK} strokeWidth={4} />
					{[0.4, 0.32, 0.25].map((k) => (
						<circle key={k} r={S * k} fill="none" stroke="#2b2b2b" strokeWidth={2} />
					))}
					<circle r={S * 0.14} fill={m.accent} />
					<circle r={S * 0.02} fill="#000" />
				</g>
			) : null}
			<g transform={`translate(${-S / 2},${-S / 2})`}>
				<rect width={S} height={S} fill={m.bg} stroke={INK} strokeWidth={6} />
				{art}
				<rect x={S * 0.06} y={S * 0.06} width={S * 0.88} height={S * 0.22} fill="rgba(0,0,0,0.0)" />
				<text x={S / 2} y={S * 0.17} fill={m.c} fontFamily={FONT} fontWeight={700} fontSize={S * (m.t2 ? 0.105 : 0.15)} textAnchor="middle" style={{letterSpacing: 1}}>
					{m.t1}
				</text>
				{m.t2 ? (
					<text x={S / 2} y={S * 0.29} fill={m.accent} fontFamily={FONT} fontWeight={700} fontSize={S * 0.105} textAnchor="middle">
						{m.t2}
					</text>
				) : null}
				<text x={S * 0.92} y={S * 0.95} fill={m.c} opacity={0.75} fontFamily={FONT} fontWeight={500} fontSize={S * 0.05} textAnchor="end">
					EMINEM
				</text>
				<rect width={S} height={S} fill="url(#albumSheen)" opacity={0.25} />
			</g>
		</g>
	);
};

export const AlbumDefs: React.FC = () => (
	<defs>
		<linearGradient id="albumSheen" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stopColor="#fff" stopOpacity={0.6} />
			<stop offset="0.4" stopColor="#fff" stopOpacity={0} />
		</linearGradient>
	</defs>
);

// ---------- misc props ----------
export const Oscar: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
	const frame = useCurrentFrame();
	const shine = interpolate((frame % 60) / 60, [0, 0.3, 0.6], [-120, 120, 120], clamp);
	return (
		<g transform={`translate(${x},${y}) scale(${s})`}>
			<defs>
				<linearGradient id="gold" x1="0" x2="1">
					<stop offset="0" stopColor="#b8862b" />
					<stop offset="0.5" stopColor="#ffe08a" />
					<stop offset="1" stopColor="#b8862b" />
				</linearGradient>
				<clipPath id="oscarClip">
					<path d="M -36,-306 Q 0,-318 36,-306 L 38,-262 Q 32,-210 24,-150 L 20,-60 L -20,-60 L -24,-150 Q -32,-210 -38,-262 Z" />
				</clipPath>
			</defs>
			<rect x={-80} y={-60} width={160} height={30} fill="#1d1b20" stroke={INK} strokeWidth={4} />
			<rect x={-95} y={-30} width={190} height={30} fill="#2a2830" stroke={INK} strokeWidth={4} />
			<path d="M -36,-306 Q 0,-318 36,-306 L 38,-262 Q 32,-210 24,-150 L 20,-60 L -20,-60 L -24,-150 Q -32,-210 -38,-262 Z" fill="url(#gold)" stroke={INK} strokeWidth={4} />
			<g clipPath="url(#oscarClip)">
				<rect x={shine - 15} y={-370} width={30} height={330} fill="#fff" opacity={0.55} transform={`rotate(20,${shine},-200)`} />
			</g>
			<circle cx={0} cy={-334} r={22} fill="url(#gold)" stroke={INK} strokeWidth={4} />
			<rect x={-10} y={-318} width={20} height={14} fill="url(#gold)" />
			<path d="M -34,-262 Q 0,-238 34,-262" stroke="#8a6420" strokeWidth={6} fill="none" />
			<line x1={0} y1={-250} x2={0} y2={-66} stroke="#8a6420" strokeWidth={4} />
			<path d="M -20,-150 L 20,-150" stroke="#8a6420" strokeWidth={3} />
		</g>
	);
};

export const Clapper: React.FC<{x: number; y: number; s?: number; open?: number; text?: string}> = ({x, y, s = 1, open = 0, text = '8 MILE'}) => (
	<g transform={`translate(${x},${y}) scale(${s})`}>
		<rect x={-150} y={-10} width={300} height={190} fill="#1b1a20" stroke={INK} strokeWidth={6} />
		<text x={0} y={80} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={64} textAnchor="middle">
			{text}
		</text>
		<text x={0} y={150} fill="#bbb" fontFamily={FONT} fontWeight={500} fontSize={30} textAnchor="middle">
			ДУБЛЬ 1 · СЦЕНА 8
		</text>
		<g transform={`rotate(${-open * 28},-150,-10)`}>
			<rect x={-150} y={-60} width={300} height={50} fill="#fff" stroke={INK} strokeWidth={6} />
			{[0, 1, 2, 3, 4].map((i) => (
				<path key={i} d={`M ${-140 + i * 62},-60 L ${-110 + i * 62},-60 L ${-140 + i * 62},-10 L ${-170 + i * 62},-10 Z`} fill="#1b1a20" />
			))}
		</g>
	</g>
);

export const FilmCamera: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
	const frame = useCurrentFrame();
	return (
		<g transform={`translate(${x},${y}) scale(${s})`}>
			<path d="M -10,0 L -90,330 M 10,0 L 90,330 M 0,0 L 0,330" stroke="#2a2830" strokeWidth={14} />
			<rect x={-120} y={-150} width={210} height={140} rx={10} fill="#2c2b33" stroke={INK} strokeWidth={6} />
			<rect x={90} y={-120} width={70} height={80} fill="#1b1a20" stroke={INK} strokeWidth={6} />
			{[-60, 40].map((cx, i) => (
				<g key={i} transform={`translate(${cx},-210) rotate(${frame * 8})`}>
					<circle r={62} fill="#2c2b33" stroke={INK} strokeWidth={6} />
					{[0, 72, 144, 216, 288].map((a) => (
						<circle key={a} cx={Math.cos((a * Math.PI) / 180) * 34} cy={Math.sin((a * Math.PI) / 180) * 34} r={11} fill="#111" />
					))}
				</g>
			))}
			<circle cx={-100} cy={-120} r={9} fill={frame % 30 < 15 ? '#ff3b3b' : '#5a1a1a'} />
		</g>
	);
};

export const Tombstone: React.FC<{x: number; y: number; s?: number; lines: string[]}> = ({x, y, s = 1, lines}) => (
	<g transform={`translate(${x},${y}) scale(${s})`}>
		<ellipse cx={0} cy={0} rx={240} ry={26} fill="#000" opacity={0.4} />
		<path d="M -170,0 L -170,-330 Q 0,-470 170,-330 L 170,0 Z" fill="#6b6b74" stroke={INK} strokeWidth={6} />
		<path d="M -150,-20 L -150,-320 Q 0,-440 150,-320" fill="none" stroke="#8a8a94" strokeWidth={6} />
		{lines.map((l, i) => (
			<text key={i} x={0} y={-300 + i * 70} fill={i === 1 ? '#f2eee4' : '#d7d3c9'} fontFamily={FONT} fontWeight={700} fontSize={i === 1 ? 66 : 44} textAnchor="middle">
				{l}
			</text>
		))}
		<path d="M -80,-60 l 30,-10 l 20,12 M 60,-90 l 30,14" stroke="#4d4d55" strokeWidth={5} fill="none" />
	</g>
);

export const Phone: React.FC<{x: number; y: number; s?: number; rot?: number; children?: React.ReactNode}> = ({x, y, s = 1, rot = 0, children}) => (
	<g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
		<rect x={-110} y={-200} width={220} height={400} rx={28} fill="#16151b" stroke={INK} strokeWidth={6} />
		<rect x={-96} y={-176} width={192} height={352} rx={14} fill="#25232d" />
		{children}
	</g>
);

export const Bills: React.FC<{x: number; y: number; n?: number}> = ({x, y, n = 4}) => (
	<g>
		{Array.from({length: n}).map((_, i) => (
			<g key={i} transform={`translate(${x + i * 34},${y - i * 18}) rotate(${-12 + i * 9})`}>
				<rect x={-90} y={-60} width={180} height={120} fill="#f3efe4" stroke={INK} strokeWidth={4} />
				<rect x={-70} y={-40} width={90} height={10} fill="#9a958a" />
				<rect x={-70} y={-18} width={140} height={6} fill="#c4bfb4" />
				<rect x={-70} y={-4} width={120} height={6} fill="#c4bfb4" />
				<text x={40} y={40} fill="#c0392b" fontFamily={FONT} fontWeight={700} fontSize={26}>
					$$$
				</text>
			</g>
		))}
	</g>
);

export const Boombox: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
	const frame = useCurrentFrame();
	const p = 1 + Math.abs(Math.sin(frame / 3.3)) * 0.08;
	return (
		<g transform={`translate(${x},${y}) scale(${s})`}>
			<path d="M -150,-170 Q 0,-250 150,-170" stroke="#333" strokeWidth={14} fill="none" />
			<rect x={-200} y={-170} width={400} height={170} rx={16} fill="#3a3842" stroke={INK} strokeWidth={6} />
			{[-120, 120].map((cx) => (
				<g key={cx}>
					<circle cx={cx} cy={-80} r={58 * p} fill="#1d1c22" stroke="#000" strokeWidth={5} />
					<circle cx={cx} cy={-80} r={20} fill="#555" />
				</g>
			))}
			<rect x={-50} y={-140} width={100} height={60} rx={6} fill="#22212a" stroke="#000" strokeWidth={4} />
			<circle cx={-22} cy={-110} r={12} fill="#888" />
			<circle cx={22} cy={-110} r={12} fill="#888" />
		</g>
	);
};

export const Notebook: React.FC<{x: number; y: number; s?: number; lines?: number; rot?: number; scribble?: number}> = ({x, y, s = 1, lines = 7, rot = -6, scribble = 1}) => (
	<g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
		<rect x={-130} y={-170} width={260} height={340} fill="#f6f1e3" stroke={INK} strokeWidth={5} />
		{Array.from({length: lines}).map((_, i) => (
			<g key={i}>
				<line x1={-110} y1={-120 + i * 40} x2={110} y2={-120 + i * 40} stroke="#a9c4e0" strokeWidth={2} />
				<path d={`M -100,${-128 + i * 40} q 20,-10 40,0 t 40,0 t 40,0 t 40,0`} stroke="#2d2d3a" strokeWidth={4} fill="none" strokeDasharray={`${200 * Math.max(0, Math.min(1, scribble * lines - i))} 400`} />
			</g>
		))}
		<line x1={-90} y1={-170} x2={-90} y2={170} stroke="#e08a8a" strokeWidth={2} />
	</g>
);
