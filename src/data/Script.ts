import {WORDS} from '../lib/anim';
import {SHOTS} from './SceneConfig';

/** Full narration text exactly as heard in the voiceover (from word-level recognition). */
export const SCRIPT = WORDS.map((w) => w.w).join(' ');
/** Narration per shot */
export const SCRIPT_BY_SHOT = SHOTS.map((s) => ({id: s.id, a: s.a, b: s.b, text: s.narration}));
