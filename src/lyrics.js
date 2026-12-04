// Lyrics of the fragment 02:05–03:05, timed to the vocal (seconds from fragment start).
// Each word: [text, start, end, highlight?]. Highlight = colour key from HL.
// Timings come from forced word-level recognition (scripts/transcribe.py) and were
// hand-corrected against the waveform.
import { clamp } from './engine.js';

export const HL = {
  pink: '#ff7ad9',
  gold: '#ffd34d',
  red: '#ff4058',
  blue: '#7cc4ff',
  mint: '#8dffcf',
};

const L = (words, opts = {}) => ({ words, ...opts });

export const LYRICS = [
  L([['…на', 0.1, 0.28], ['часах', 0.28, 0.72], ['почти', 0.72, 1.04], ['семь', 1.04, 1.28, 'pink'], ['вечера', 1.28, 1.76, 'pink']]),
  L([['Пьём', 1.88, 2.06], ['пиво', 2.06, 2.4, 'gold'], ['с', 2.4, 2.5], ['пацанами', 2.5, 3.18]]),
  L([['это', 3.32, 3.56], ['Тайная', 3.56, 4.06, 'pink'], ['вечеря', 4.06, 4.7, 'pink']]),
  L([['Я', 4.96, 4.98], ['играю', 4.98, 5.44], ['в', 5.44, 5.56], ['гонки', 5.56, 5.9], ['с', 5.9, 6.0], ['мусорами', 6.0, 6.7, 'blue']]),
  L([['это', 6.8, 7.02], ['всё', 7.02, 7.26], ['не', 7.26, 7.5], ['вечно', 7.5, 8.0]]),
  L([['За', 8.16, 8.28], ['это', 8.28, 8.6], ['нож', 8.6, 8.8, 'red'], ['в', 8.8, 8.92, 'red'], ['печень', 8.92, 9.64, 'red']]),
  L([['жизнь', 9.92, 10.12], ['скоротечна', 10.12, 11.22, 'pink']]),
  L([['Gold', 11.44, 11.74, 'gold'], ['on', 11.74, 12.02, 'gold'], ['my', 12.02, 12.2, 'gold'], ['wrist', 12.2, 12.52, 'gold']], { big: true }),
  L([['я', 12.98, 13.22], ['юморист', 13.22, 14.14, 'pink']], { big: true }),
  L([['Пошутил', 14.58, 15.1], ['не', 15.1, 15.28], ['так', 15.28, 15.5]]),
  L([['и', 15.6, 15.72], ['ты', 15.72, 15.8], ['попал', 15.8, 16.2], ['в', 16.2, 16.34], ['blacklist', 16.34, 17.14, 'red']]),
  L([['Государева', 17.62, 18.18], ['немилость', 18.18, 18.84, 'red']]),
  L([['хоть', 18.88, 19.02], ['я', 19.02, 19.18], ['вроде', 19.18, 19.46], ['бы', 19.46, 19.74], ['и', 19.74, 19.92], ['чистый', 19.92, 20.54, 'mint']]),
  L([['Небо', 20.82, 21.1], ['самолётом', 21.1, 21.72, 'pink']]),
  L([['а', 21.96, 22.2], ['цензура', 22.2, 22.56, 'red'], ['для', 22.56, 22.84], ['артиста', 22.84, 23.56]]),
  L([['Gold', 23.92, 24.16, 'gold'], ['on', 24.16, 24.48, 'gold'], ['my', 24.48, 24.64, 'gold'], ['wrist', 24.64, 25.0, 'gold']], { big: true }),
  L([['я', 25.5, 25.68], ['юморист', 25.68, 26.5, 'pink']], { big: true }),
  L([['Пошутил', 27.0, 27.54], ['не', 27.54, 27.74], ['так', 27.74, 27.98]]),
  L([['и', 28.1, 28.18], ['ты', 28.18, 28.28], ['попал', 28.28, 28.7], ['в', 28.7, 28.8], ['blacklist', 28.8, 29.6, 'red']]),
  L([['Государева', 30.1, 30.64], ['немилость', 30.64, 31.32, 'red']]),
  L([['хоть', 31.36, 31.48], ['я', 31.48, 31.64], ['вроде', 31.64, 31.9], ['бы', 31.9, 32.2], ['и', 32.2, 32.38], ['чистый', 32.38, 33.06, 'mint']]),
  L([['Небо', 33.28, 33.56], ['самолётом', 33.56, 34.22, 'pink']]),
  L([['а', 34.42, 34.66], ['цензура', 34.66, 35.02, 'red'], ['для', 35.02, 35.3], ['артиста', 35.3, 36.06]]),
];

// line display window
LYRICS.forEach((l, i) => {
  l.start = l.words[0][1] - 0.12;
  const lastEnd = l.words[l.words.length - 1][2];
  const next = LYRICS[i + 1];
  l.end = Math.min(lastEnd + 0.7, next ? next.words[0][1] - 0.27 : lastEnd + 0.9);
  l.end = Math.max(l.end, lastEnd + 0.05);
});

const VOWELS = /[аеёиоуыэюяaeiouy]/gi;

// how open the singer's mouth is at time t (0..1), driven by word/syllable timing
export function vocalMouth(t) {
  for (const l of LYRICS) {
    if (t < l.start - 0.2 || t > l.end + 0.2) continue;
    for (const [w, a, b] of l.words) {
      const bb = Math.max(b, a + 0.12);
      if (t >= a && t <= bb) {
        const syl = Math.max(1, (w.match(VOWELS) || []).length);
        const p = (t - a) / (bb - a);
        return clamp(0.15 + 0.6 * Math.abs(Math.sin(Math.PI * syl * p)));
      }
    }
  }
  return 0;
}

export function isSinging(t) {
  return vocalMouth(t) > 0;
}
