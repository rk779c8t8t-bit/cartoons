import {CAPTION_WORDS} from './data/captions';
import {FPS} from './ui';

/** Start time (s) of the n-th spoken occurrence of a word — keeps visuals locked to the voiceover. */
export const W = (word: string, nth = 0, after = 0): number => {
	const norm = (s: string) => s.toLowerCase().replace(/[.,?!…«»—]/g, '');
	const hits = CAPTION_WORDS.filter((w) => w.s >= after && norm(w.t) === norm(word));
	if (!hits[nth]) throw new Error(`word not found: ${word} #${nth} after ${after}`);
	return hits[nth].s;
};
export const F = (s: number) => Math.round(s * FPS);

/** Scene boundaries (seconds), taken from the real voiceover. */
export const T = {
	hookEnd: 12.94, // "1972 год." starts
	childEnd: 26.4, // "1999 год."
	breakEnd: 39.94, // "2000 год."
	goldenEnd: 55.62, // "Но за славой..."
	hardEnd: 70.58, // "Rap God."
	newEraEnd: 81.7, // "От рэп-баттла..."
	voEnd: 93.73,
	total: 95.0,
};
