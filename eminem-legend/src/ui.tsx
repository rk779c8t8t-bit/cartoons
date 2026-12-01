import React from 'react';
import {
	AbsoluteFill,
	continueRender,
	delayRender,
	Easing,
	interpolate,
	spring,
	staticFile,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import {CAPTION_WORDS, CaptionWord} from './data/captions';

export const FPS = 30;
export const sec = (s: number) => Math.round(s * FPS);
export const FONT = 'Oswald, Impact, sans-serif';
export const RED = '#ff3b3b';
export const GOLD = '#ffd23f';
export const PAPER = '#efe2bf';

// ---------- fonts (local files, Cyrillic + Latin) ----------
if (typeof window !== 'undefined' && typeof FontFace !== 'undefined') {
	const handle = delayRender('fonts');
	const faces = [
		['500', 'oswald-cyrillic-500-normal.woff2', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'],
		['700', 'oswald-cyrillic-700-normal.woff2', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'],
		['500', 'oswald-latin-500-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215'],
		['700', 'oswald-latin-700-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215'],
	];
	Promise.all(
		faces.map(([w, f, range]) => {
			const ff = new FontFace('Oswald', `url(${staticFile(`fonts/${f}`)}) format('woff2')`, {weight: w, unicodeRange: range});
			return ff.load().then((l) => document.fonts.add(l));
		}),
	)
		.then(() => continueRender(handle))
		.catch((e) => {
			console.error(e);
			continueRender(handle);
		});
}

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

/** 0→1 pop with overshoot, starting at frame `at` (absolute in current sequence). */
export const usePop = (at: number, damping = 11) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - at, fps, config: {damping, stiffness: 170, mass: 0.7}});
};

export const textShadow = '0 6px 0 rgba(0,0,0,0.55), 0 0 26px rgba(0,0,0,0.65), 0 2px 4px rgba(0,0,0,0.9)';

// ---------- the paper year tag at the top (reference signature) ----------
export const YearTag: React.FC<{year: string; at?: number; prev?: string; roll?: [number, number, number, number]}> = ({year, at = 0, roll}) => {
	const frame = useCurrentFrame();
	const p = usePop(at, 9);
	let label = year;
	if (roll) {
		// roll from a -> b between frames [f0, f1]
		const [a, b, f0, f1] = roll;
		const v = interpolate(frame, [f0, f1], [a, b], {...clamp, easing: Easing.inOut(Easing.cubic)});
		label = String(Math.round(v));
	}
	return (
		<div
			style={{
				position: 'absolute',
				top: 58,
				left: 0,
				right: 0,
				display: 'flex',
				justifyContent: 'center',
				transform: `scale(${interpolate(p, [0, 1], [0.4, 1])}) rotate(${interpolate(p, [0, 1], [-14, -2])}deg)`,
				opacity: Math.min(1, p * 2),
			}}
		>
			<div style={{position: 'relative', padding: '4px 30px 2px', background: PAPER, clipPath: 'polygon(2% 8%, 9% 0, 22% 6%, 38% 1%, 55% 7%, 71% 0, 86% 6%, 98% 2%, 100% 40%, 97% 70%, 100% 96%, 84% 100%, 66% 94%, 48% 100%, 30% 95%, 14% 100%, 1% 94%, 3% 60%, 0 32%)', boxShadow: '0 8px 18px rgba(0,0,0,0.5)'}}>
				<span style={{fontFamily: FONT, fontWeight: 700, fontSize: 76, color: '#1d1a17', letterSpacing: 1, lineHeight: 1.12, display: 'block'}}>{label}</span>
			</div>
		</div>
	);
};

/** Big headline (white) + optional red sub-line, under the year tag. */
export const Headline: React.FC<{title: string; sub?: string; at?: number; subAt?: number; size?: number; top?: number; subColor?: string}> = ({
	title,
	sub,
	at = 0,
	subAt,
	size = 104,
	top = 190,
	subColor = RED,
}) => {
	const p = usePop(at, 12);
	const p2 = usePop(subAt ?? at + 6, 12);
	return (
		<div style={{position: 'absolute', top, left: 40, right: 40, textAlign: 'center', fontFamily: FONT, textTransform: 'uppercase'}}>
			<div
				style={{
					fontWeight: 700,
					fontSize: size,
					lineHeight: 1.02,
					color: '#fff',
					textShadow,
					transform: `scale(${interpolate(p, [0, 1], [1.6, 1])})`,
					opacity: Math.min(1, p * 1.5),
				}}
			>
				{title}
			</div>
			{sub ? (
				<div
					style={{
						fontWeight: 700,
						fontSize: size * 0.5,
						lineHeight: 1.1,
						marginTop: 10,
						color: subColor,
						textShadow,
						transform: `translateY(${interpolate(p2, [0, 1], [30, 0])}px)`,
						opacity: Math.min(1, p2 * 1.5),
					}}
				>
					{sub}
				</div>
			) : null}
		</div>
	);
};

/** Small rounded location / date pill (reference: "ЛЕНИНСКИЙ ПРОСПЕКТ · 25.02"). */
export const Pill: React.FC<{text: string; at?: number; top?: number}> = ({text, at = 0, top = 176}) => {
	const p = usePop(at, 14);
	return (
		<div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: Math.min(1, p * 2), transform: `translateY(${interpolate(p, [0, 1], [-20, 0])}px)`}}>
			<div style={{background: '#f4f1ea', color: '#17151a', fontFamily: FONT, fontWeight: 700, fontSize: 34, padding: '6px 26px 8px', borderRadius: 40, border: '4px solid #17151a', textTransform: 'uppercase', letterSpacing: 0.5, boxShadow: '0 6px 14px rgba(0,0,0,0.45)'}}>
				{text}
			</div>
		</div>
	);
};

/** Red rubber stamp text slamming in (reference: "ОТМЕНЁН"). */
export const Stamp: React.FC<{text: string; at: number; x: number; y: number; rot?: number; size?: number; color?: string}> = ({text, at, x, y, rot = -8, size = 64, color = RED}) => {
	const frame = useCurrentFrame();
	if (frame < at) return null;
	const t = frame - at;
	const s = interpolate(t, [0, 4, 7], [2.6, 0.92, 1], clamp);
	const o = interpolate(t, [0, 3], [0, 1], clamp);
	return (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, opacity: o}}>
			<div style={{fontFamily: FONT, fontWeight: 700, fontSize: size, color, border: `6px solid ${color}`, borderRadius: 10, padding: '0 18px', textTransform: 'uppercase', whiteSpace: 'nowrap', background: 'rgba(30,10,12,0.35)', boxShadow: '0 0 0 3px rgba(0,0,0,0.25)', letterSpacing: 2}}>
				{text}
			</div>
		</div>
	);
};

/** Short big label like "2002 — 8 MILE" (bottom-third banner). */
export const Banner: React.FC<{year?: string; text: string; at: number; top?: number; color?: string}> = ({year, text, at, top = 1430, color = GOLD}) => {
	const p = usePop(at, 12);
	const frame = useCurrentFrame();
	if (frame < at) return null;
	return (
		<div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`, opacity: Math.min(1, p * 1.6)}}>
			<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 66, color: '#141216', background: color, padding: '2px 30px 6px', transform: 'rotate(-2deg)', textTransform: 'uppercase', boxShadow: '0 10px 0 rgba(0,0,0,0.45)', whiteSpace: 'nowrap'}}>
				{year ? <span style={{marginRight: 14}}>{year} —</span> : null}
				{text}
			</div>
		</div>
	);
};

// ---------- dynamic Russian captions, word-by-word, locked to the voiceover ----------
type Chunk = {words: CaptionWord[]; s: number; e: number};

const buildChunks = (): Chunk[] => {
	const chunks: Chunk[] = [];
	let cur: CaptionWord[] = [];
	const flush = () => {
		if (cur.length) chunks.push({words: cur, s: cur[0].s, e: cur[cur.length - 1].e});
		cur = [];
	};
	for (const w of CAPTION_WORDS) {
		const len = cur.reduce((a, x) => a + x.t.length + 1, 0) + w.t.length;
		if (cur.length >= 3 || (cur.length && len > 19)) flush();
		cur.push(w);
		if (w.end) flush();
	}
	flush();
	// each chunk stays until the next one starts (max +0.5s)
	return chunks.map((c, i) => ({...c, e: Math.min(chunks[i + 1]?.s ?? c.e + 0.6, c.e + 0.5)}));
};
const CHUNKS = buildChunks();

export const Captions: React.FC<{offset?: number; top?: number}> = ({offset = 0, top = 1590}) => {
	const frame = useCurrentFrame();
	const t = frame / FPS - offset;
	const chunk = CHUNKS.find((c) => t >= c.s - 0.05 && t < c.e);
	if (!chunk) return null;
	const local = t - chunk.s;
	const pop = interpolate(local, [0, 0.12], [0.86, 1], {...clamp, easing: easeOut});
	return (
		<div style={{position: 'absolute', top, left: 50, right: 50, textAlign: 'center', transform: `scale(${pop})`}}>
			<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 82, lineHeight: 1.08, textTransform: 'uppercase', letterSpacing: 1}}>
				{chunk.words.map((w, i) => {
					const said = t >= w.s - 0.04;
					const color = said ? (w.red ? RED : '#ffffff') : 'rgba(205,205,215,0.55)';
					return (
						<span key={i} style={{color, textShadow, WebkitTextStroke: '2px rgba(0,0,0,0.6)', marginRight: i < chunk.words.length - 1 ? 22 : 0, display: 'inline-block', transform: `translateY(${said ? 0 : 4}px)`}}>
							{w.t}
						</span>
					);
				})}
			</div>
		</div>
	);
};

// ---------- camera: smooth push / pan across a shot ----------
export const Camera: React.FC<{
	children: React.ReactNode;
	dur: number; // frames
	from?: {x?: number; y?: number; s?: number; r?: number};
	to?: {x?: number; y?: number; s?: number; r?: number};
	shake?: number;
	originY?: number;
}> = ({children, dur, from = {}, to = {}, shake = 0, originY = 0.6}) => {
	const frame = useCurrentFrame();
	const k = interpolate(frame, [0, dur], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
	const lerp = (a = 0, b = a) => a + (b - a) * k;
	const s = lerp(from.s ?? 1, to.s ?? from.s ?? 1);
	const x = lerp(from.x ?? 0, to.x ?? from.x ?? 0) + (shake ? Math.sin(frame * 1.7) * shake : 0);
	const y = lerp(from.y ?? 0, to.y ?? from.y ?? 0) + (shake ? Math.cos(frame * 2.3) * shake : 0);
	const r = lerp(from.r ?? 0, to.r ?? from.r ?? 0);
	return (
		<AbsoluteFill style={{transform: `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`, transformOrigin: `50% ${originY * 100}%`}}>{children}</AbsoluteFill>
	);
};

/** Shot entrance: quick push-in so cuts feel kinetic, not like a slideshow. */
export const ShotIn: React.FC<{children: React.ReactNode; kind?: 'push' | 'left' | 'right' | 'up' | 'none'}> = ({children, kind = 'push'}) => {
	const frame = useCurrentFrame();
	const k = interpolate(frame, [0, 9], [0, 1], {...clamp, easing: easeOut});
	const tr =
		kind === 'push'
			? `scale(${1.12 - 0.12 * k})`
			: kind === 'left'
				? `translateX(${(1 - k) * 260}px)`
				: kind === 'right'
					? `translateX(${-(1 - k) * 260}px)`
					: kind === 'up'
						? `translateY(${(1 - k) * 300}px)`
						: 'none';
	return <AbsoluteFill style={{transform: tr, filter: kind !== 'none' && k < 1 ? `blur(${(1 - k) * 6}px)` : undefined}}>{children}</AbsoluteFill>;
};

/** Grain + vignette pass over everything. */
export const FilmLook: React.FC<{vignette?: number}> = ({vignette = 0.55}) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${vignette}) 100%)`}} />
			<svg width={1080} height={1920} style={{position: 'absolute', opacity: 0.09, mixBlendMode: 'overlay'}}>
				<filter id="grain">
					<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 12} />
				</filter>
				<rect width="1080" height="1920" filter="url(#grain)" />
			</svg>
		</AbsoluteFill>
	);
};
