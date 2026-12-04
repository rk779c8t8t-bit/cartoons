// Scene order and transitions (fragment seconds). Cuts sit on vocal / beat boundaries.
//  0.00– 3.30  street      «…на часах почти семь вечера / пьём пиво с пацанами»
//  3.30–11.38  supper      «это Тайная вечеря … жизнь скоротечна»
// 11.38–12.90  gold        «Gold on my wrist»
// 12.90–17.55  stage1      «я юморист / пошутил не так / blacklist»
// 17.55–23.85  city        «Государева немилость … цензура для артиста»
// 23.85–29.95  stage2      chorus #2, CENSORED mouth, BLACKLIST stamps
// 29.95–36.20  dossier     «Государева немилость … цензура для артиста» #2
// 36.20–39.50  pause       musical break, «тук-тук»
// 39.50–60.00  roof        drop + outro, final look into the camera, cut to black at 59.02
import { street } from './scenes/s1_street.js';
import { supper } from './scenes/s2_supper.js';
import { gold } from './scenes/s3_gold.js';
import { stage1, stage2 } from './scenes/stage.js';
import { city } from './scenes/s5_city.js';
import { dossier } from './scenes/s7_dossier.js';
import { pause } from './scenes/s8_break.js';
import { roof, END_CUT } from './scenes/s9_roof.js';

export const SCENES = [street, supper, gold, stage1, city, stage2, dossier, pause, roof];
export { END_CUT };
export const TRANSITIONS = [
  { at: 3.3, dur: 0.36, type: 'whip', dir: 1 },
  { at: 11.38, dur: 0.3, type: 'flash', color: '#ffe9a8' },
  { at: 12.9, dur: 0.24, type: 'flash', color: '#ffffff' },
  { at: 17.55, dur: 0.5, type: 'iris', x: 540, y: 900 },
  { at: 23.85, dur: 0.3, type: 'flash', color: '#ffd34d' },
  { at: 29.95, dur: 0.4, type: 'bars' },
  { at: 39.5, dur: 0.3, type: 'flash', color: '#ffffff' },
];
