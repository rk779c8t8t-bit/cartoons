// Single source of truth for all cue times (seconds). Used by the renderer, the audio generator
// (tools/gen_audio.py reads the JSON copy exported by tools/export_timings.js) and docs/timings.md.
window.TIMINGS = {
  fps: 30, duration: 90,
  intro: { badge: 0.5, title: 1.9, poster: 3.4, sub: 5.4, pushStart: 7.0, pushEnd: 9.3, rigaStart: 8.7, rigaEnd: 9.5, end: 10.0 },
};
// On-screen text. color: w = white (main), r = red (key words), y = yellow (dates / numbers)
window.TEXTS = [
  { id: 'badge1995', kind: 'badge', t0: 0.5, t1: 10.0, text: '1995' },
  { id: 'title', kind: 'title', t0: 1.9, t1: 7.6, y: 190, size: 150, words: [['ТЫ', 'w'], ['ПЛАТИНА?', 'r']], hit: true },
  { id: 'sub', kind: 'sub', t0: 5.4, t1: 7.6, y: 368, size: 72, stagger: 0.2, words: [['ИСТОРИЯ', 'w'], ['РОБЕРТА', 'r'], ['ПЛАУДИСА', 'r']] },
];
