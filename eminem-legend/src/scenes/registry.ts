import React from 'react';
import {T, W} from '../timing';
import {S3Battle, S3Dre, S3Shady, S3Star, S48Mile, S4Hollywood, S4MMLP, S4Oscar, S4Show} from './S3S4';
import {S5Dark, S5Recovery, S5Rise, S6Death, S6Fans, S6HallOfFame, S6Kamikaze, S6RapGod, S7Legend, S7Stadium} from './S5S7';

type Enter = 'push' | 'left' | 'right' | 'up' | 'none';

/** Shots for scenes 3–7. Every cut sits on a word of the real voiceover. */
export const SHOTS_LATE: {t0: number; t1: number; C: React.FC<{t0: number}>; enter?: Enter}[] = [
	// SCENE 3 — breakthrough
	{t0: T.childEnd, t1: W('После'), C: S3Battle, enter: 'push'},
	{t0: W('После'), t1: W('Мир', 0, 30), C: S3Dre, enter: 'left'},
	{t0: W('Мир', 0, 30), t1: W('И', 0, 37), C: S3Shady, enter: 'push'},
	{t0: W('И', 0, 37), t1: T.breakEnd, C: S3Star, enter: 'up'},
	// SCENE 4 — golden era
	{t0: T.breakEnd, t1: W('2002'), C: S4MMLP, enter: 'left'},
	{t0: W('2002'), t1: W('фильм'), C: S4Show, enter: 'push'},
	{t0: W('фильм'), t1: W('А', 0, 47), C: S48Mile, enter: 'right'},
	{t0: W('А', 0, 47), t1: W('Он', 0, 51), C: S4Oscar, enter: 'up'},
	{t0: W('Он', 0, 51), t1: T.goldenEnd, C: S4Hollywood, enter: 'left'},
	// SCENE 5 — hard times
	{t0: T.goldenEnd, t1: W('В', 0, 62), C: S5Dark, enter: 'none'},
	{t0: W('В', 0, 62), t1: W('Он', 0, 66), C: S5Recovery, enter: 'push'},
	{t0: W('Он', 0, 66), t1: T.hardEnd, C: S5Rise, enter: 'up'},
	// SCENE 6 — new era (fast cuts)
	{t0: T.hardEnd, t1: W('Kamikaze.'), C: S6RapGod, enter: 'push'},
	{t0: W('Kamikaze.'), t1: W('Миллионы'), C: S6Kamikaze, enter: 'left'},
	{t0: W('Миллионы'), t1: W('В', 0, 74), C: S6Fans, enter: 'right'},
	{t0: W('В', 0, 74), t1: W('А', 0, 78), C: S6HallOfFame, enter: 'push'},
	{t0: W('А', 0, 78), t1: T.newEraEnd, C: S6Death, enter: 'up'},
	// SCENE 7 — finale
	{t0: T.newEraEnd, t1: W('Он', 0, 85), C: S7Stadium, enter: 'push'},
	{t0: W('Он', 0, 85), t1: T.total, C: S7Legend, enter: 'none'},
];

export const SFX_LATE: [string, number, number][] = [
	['scratch', T.childEnd - 0.1, 0.55],
	['cheer', T.childEnd + 0.1, 0.4],
	['whoosh', W('После') - 0.15, 0.45],
	['riser', W('безумного,') - 1.4, 0.4],
	['impact', W('безумного,') - 0.13, 0.7],
	['stamp', W('дерзкого'), 0.45],
	['stamp', W('провокационного'), 0.45],
	['flash', W('И', 0, 37) + 0.2, 0.35],
	['flash', W('И', 0, 37) + 0.95, 0.3],
	['flash', W('мировой') + 0.1, 0.35],
	['whoosh', T.breakEnd - 0.15, 0.5],
	['impact', W('2002') - 0.05, 0.4],
	['whoosh', W('фильм') - 0.15, 0.45],
	['stamp', W('«8'), 0.6],
	['riser', W('«Оскар».') - 1.5, 0.35],
	['impact', W('«Оскар».'), 0.75],
	['cheer', W('«Оскар».') + 0.05, 0.35],
	['whoosh', W('Он', 0, 51) - 0.15, 0.45],
	['impact', T.goldenEnd, 0.5],
	['stamp', W('Зависимость,'), 0.6],
	['stamp', W('личные'), 0.55],
	['stamp', W('кризис.'), 0.65],
	['riser', W('В', 0, 62) - 1.4, 0.35],
	['impact', W('Recovery.'), 0.55],
	['cheer', W('Он', 0, 66), 0.4],
	['stamp', W('со', 0, 69), 0.65],
	['scratch', T.hardEnd - 0.15, 0.5],
	['whoosh', W('Kamikaze.') - 0.12, 0.55],
	['whoosh', W('Миллионы') - 0.12, 0.45],
	['cheer', W('Миллионы'), 0.4],
	['impact', W('Зал'), 0.5],
	['whoosh', W('А', 0, 78) - 0.12, 0.45],
	['impact', W('Slim', 0, 79), 0.5],
	['riser', T.newEraEnd - 1.5, 0.4],
	['cheer', T.newEraEnd, 0.5],
	['cheer', W('Он', 0, 85) + 1.5, 0.35],
	['impact', W('Marshall', 0, 89), 0.45],
	['impact', W('Slim', 0, 90), 0.45],
	['impact', W('Эминем.', 0, 91), 0.6],
	['impact', W('Легенда.'), 0.9],
	['cheer', W('Легенда.') + 0.1, 0.5],
];
