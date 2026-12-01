import {PersonLook} from './Person';

/**
 * Base character models. Every scene reuses these — the face, proportions and
 * style never change, only hair/outfit per era.
 */

const SKIN = {skin: '#f3cba8', skinShade: '#dfa882'};
const ADULT = {legLen: 300, torsoLen: 330, halfW: 118, headScale: 1};

const EM_BASE = {
	...SKIN,
	...ADULT,
	eyeColor: '#3d9be0',
	shoes: '#f4f4f6',
	browWeight: 12,
} as const;

/** 1999 — the hook model: platinum buzz cut, grey hoodie, baggy jeans. */
export const EMINEM_1999: PersonLook = {
	...EM_BASE,
	hair: 'buzz',
	hairColor: '#f6e9a8',
	hairShade: '#d8c27a',
	top: 'hoodie',
	topColor: '#6f7380',
	topShade: '#5a5d69',
	innerColor: '#e9e9ef',
	pants: '#3b4a6b',
	pantsShade: '#2e3a55',
	beard: 'none',
};

/** Slim Shady alter ego — platinum, white tank top, chain. */
export const SLIM_SHADY: PersonLook = {
	...EMINEM_1999,
	top: 'tank',
	topColor: '#f5f5f7',
	topShade: '#dcdce2',
	chain: true,
	pants: '#2f3b57',
};

/** Before the transformation — Marshall Mathers, natural brown hair. */
export const MARSHALL_PLAIN: PersonLook = {
	...EMINEM_1999,
	hairColor: '#8a6a45',
	hairShade: '#6c5134',
	top: 'tee',
	topColor: '#f1f1f4',
	topShade: '#d9d9e0',
};

/** 2000–2003 — white tee, platinum. */
export const EMINEM_2000: PersonLook = {
	...EMINEM_1999,
	top: 'tee',
	topColor: '#f3f3f6',
	topShade: '#d6d6de',
	chain: true,
};

/** 8 Mile set — grey hoodie + dark knit cap. */
export const EMINEM_8MILE: PersonLook = {
	...EMINEM_1999,
	hairColor: '#c9a86a',
	topColor: '#7b7f8a',
	topShade: '#62656f',
	cap: {color: '#2a2d36', backwards: true},
};

/** 2005–2008 — the dark years: brown hair, stubble, black hoodie. */
export const EMINEM_DARK: PersonLook = {
	...EMINEM_1999,
	hairColor: '#6b5238',
	hairShade: '#4e3b28',
	beard: 'stubble',
	beardColor: '#4a3a2a',
	top: 'hoodie',
	topColor: '#2c2e36',
	topShade: '#22232a',
	pants: '#2a2f3c',
};

/** 2010 Recovery — dark buzz, white tee, clean. */
export const EMINEM_2010: PersonLook = {
	...EMINEM_DARK,
	beard: 'none',
	top: 'tee',
	topColor: '#f3f3f6',
	topShade: '#d6d6de',
	pants: '#3a4560',
};

/** 2013+ — modern: dark hair, beard, black hoodie, chain. */
export const EMINEM_MODERN: PersonLook = {
	...EMINEM_DARK,
	hairColor: '#4a3a2b',
	hairShade: '#33281e',
	beard: 'full',
	beardColor: '#3e3127',
	top: 'hoodie',
	topColor: '#1f2028',
	topShade: '#17181e',
	innerColor: '#bfc3cc',
	chain: true,
	pants: '#23262f',
};

/** Kamikaze era — modern with a cap. */
export const EMINEM_CAP: PersonLook = {
	...EMINEM_MODERN,
	cap: {color: '#16171c'},
};

/** Hall of Fame 2022 — jacket over black tee. */
export const EMINEM_HOF: PersonLook = {
	...EMINEM_MODERN,
	top: 'jacket',
	topColor: '#24262e',
	topShade: '#1b1c22',
	innerColor: '#14151a',
	chain: false,
};

/** Little Marshall — same face, child proportions. */
export const MARSHALL_KID: PersonLook = {
	...SKIN,
	legLen: 170,
	torsoLen: 205,
	halfW: 84,
	headScale: 0.9,
	eyeColor: '#3d9be0',
	hair: 'kidMop',
	hairColor: '#b58d57',
	hairShade: '#8f6c3e',
	top: 'striped',
	topColor: '#d6493f',
	topShade: '#f0e6d2',
	pants: '#4a5f8a',
	pantsShade: '#3a4b70',
	shoes: '#f0f0f2',
	browWeight: 10,
};

/** Teen Marshall (80s/early 90s) — hoodie, brown-blond hair. */
export const MARSHALL_TEEN: PersonLook = {
	...EMINEM_1999,
	legLen: 255,
	torsoLen: 285,
	halfW: 104,
	headScale: 0.95,
	hair: 'buzz',
	hairColor: '#a7834f',
	hairShade: '#86663a',
	topColor: '#3d5a86',
	topShade: '#324b70',
	pants: '#41506e',
};

/** Dr. Dre — mentor: sunglasses, goatee, black tee. */
export const DR_DRE: PersonLook = {
	skin: '#8a5a3c',
	skinShade: '#744a30',
	legLen: 315,
	torsoLen: 345,
	halfW: 136,
	headScale: 1.02,
	eyeColor: '#3a2618',
	hair: 'shortDark',
	hairColor: '#1d1a1a',
	hairShade: '#111',
	beard: 'goatee',
	beardColor: '#2a2422',
	glasses: true,
	top: 'tee',
	topColor: '#1f2026',
	topShade: '#15161b',
	pants: '#2b2f3a',
	pantsShade: '#21242c',
	shoes: '#1c1c22',
	browWeight: 12,
};
