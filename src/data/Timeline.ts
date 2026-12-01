import {SHOTS} from './SceneConfig';
import {cue} from '../lib/anim';

/**
 * Sound design + music timeline (seconds). Effects are placed on visual events, kept quiet
 * so they never compete with the narrator.
 */
export type Sfx = {file: string; at: number; vol: number; dur?: number};

const whooshes: Sfx[] = SHOTS.filter((s) => s.transition === 'flash' || s.transition === 'wipe')
  .filter((s) => s.a > 0)
  .map((s) => ({file: 'whoosh.wav', at: s.a - 0.35, vol: 0.22}));

export const SFX: Sfx[] = [
  ...whooshes,
  {file: 'city.wav', at: 0, vol: 0.18, dur: 5.6},
  {file: 'crowd.wav', at: 5.6, vol: 0.22, dur: 4.2},
  {file: 'city.wav', at: 9.75, vol: 0.2, dur: 6},
  {file: 'car.wav', at: 10.5, vol: 0.18},
  {file: 'boom.wav', at: cue('Эминема', 19.6), vol: 0.55},
  {file: 'vinyl.wav', at: 20.9, vol: 0.25, dur: 9},
  {file: 'car.wav', at: 26.8, vol: 0.3},
  {file: 'car.wav', at: 28.0, vol: 0.22},
  {file: 'vinyl.wav', at: 29.55, vol: 0.18, dur: 8},
  {file: 'boom.wav', at: cue('Рэп.', 37.7), vol: 0.5},
  {file: 'crowd.wav', at: 46.95, vol: 0.22, dur: 5.4},
  {file: 'applause.wav', at: cue('второе', 49.7), vol: 0.25},
  {file: 'click.wav', at: cue('попадает', 53.3), vol: 0.5},
  {file: 'click.wav', at: cue('попадает', 53.3) + 0.12, vol: 0.4},
  {file: 'boom.wav', at: cue('Slim', 59.9), vol: 0.35},
  {file: 'shutter.wav', at: cue('индустрия', 61.9), vol: 0.35},
  {file: 'shutter.wav', at: cue('никогда', 62.8), vol: 0.35},
  {file: 'shutter.wav', at: cue('прежней', 63.8), vol: 0.35},
  {file: 'boom.wav', at: 64.85, vol: 0.45},
  {file: 'whoosh.wav', at: cue('дерзкий', 66.2) - 0.1, vol: 0.2},
  {file: 'whoosh.wav', at: cue('провокац', 66.8) - 0.1, vol: 0.2},
  {file: 'whoosh.wav', at: cue('непредсказ', 68.4) - 0.1, vol: 0.2},
  {file: 'applause.wav', at: 75.6, vol: 0.2},
  {file: 'city.wav', at: 77.55, vol: 0.18, dur: 3.1},
  {file: 'click.wav', at: cue('снимается', 78.8) + 0.35, vol: 0.6},
  {file: 'shutter.wav', at: cue('премию', 85.9), vol: 0.35},
  {file: 'shutter.wav', at: cue('премию', 85.9) + 0.4, vol: 0.3},
  {file: 'shutter.wav', at: cue('Оскар', 86.3) + 0.2, vol: 0.35},
  {file: 'applause.wav', at: cue('Оскар', 86.3), vol: 0.22},
  {file: 'shutter.wav', at: 88.2, vol: 0.3},
  {file: 'shutter.wav', at: 89.4, vol: 0.3},
  {file: 'vinyl.wav', at: 91.4, vol: 0.22, dur: 10},
  {file: 'boom.wav', at: cue('Recovery', 103.4), vol: 0.3},
  {file: 'crowd.wav', at: 105.85, vol: 0.25, dur: 4.3},
  {file: 'applause.wav', at: 108.0, vol: 0.25},
  {file: 'whoosh.wav', at: cue('Revival', 112.6) - 0.2, vol: 0.18},
  {file: 'whoosh.wav', at: cue('Kamikaze', 113.3) - 0.2, vol: 0.18},
  {file: 'whoosh.wav', at: cue('Music', 114.2) - 0.2, vol: 0.18},
  {file: 'applause.wav', at: cue('включают', 124.3), vol: 0.22},
  {file: 'boom.wav', at: cue('Death', 133.3), vol: 0.45},
  {file: 'crowd.wav', at: 141.35, vol: 0.2, dur: 4},
  {file: 'applause.wav', at: cue('мировой', 144.2), vol: 0.3},
  {file: 'shutter.wav', at: cue('критику', 154.2), vol: 0.3},
  {file: 'boom.wav', at: cue('Но', 156.3), vol: 0.35},
  {file: 'boom.wav', at: cue('Легенда', 162.1), vol: 0.5},
  {file: 'applause.wav', at: cue('Легенда', 162.1) + 0.3, vol: 0.3},
  {file: 'crowd.wav', at: 162.4, vol: 0.2, dur: 5.5},
];

/** Music bed layout (built by scripts/build_audio.sh, ducked under the voice) */
export const MUSIC = [
  {track: 'Lose Yourself (intro)', from: 0, to: 58.3, mood: 'атмосферное начало / детство / первые шаги'},
  {track: 'Without Me', from: 56.9, to: 91.9, mood: 'появление Slim Shady / золотая эра'},
  {track: 'Lose Yourself (intro, low-pass)', from: 90.6, to: 102.2, mood: 'трудный период'},
  {track: 'Not Afraid', from: 100.6, to: 142.2, mood: 'возвращение (сингл с Recovery)'},
  {track: "'Till I Collapse", from: 141.0, to: 168, mood: 'эпичный финал'},
];
