// Single source of truth for all cue times (seconds, absolute on the 90 s timeline).
// Cues are aligned to the ElevenLabs voice-over (assets/voice_elevenlabs.mp3, placed at VO_OFFSET).
// Word timestamps: assets/voice_words.json (+ VO_OFFSET). Used by the renderer, audio generator and docs.
window.TIMINGS = {
  fps: 30, duration: 90, voOffset: 1.9,
  scenes: [
    { id: 'intro', name: 'Вступление', t0: 0, t1: 11.9 },
    { id: 'child', name: 'Детство', t0: 11.9, t1: 24.4 },
    { id: 'steps', name: 'Первые шаги', t0: 24.4, t1: 37.4 },
    { id: 'rnb', name: 'РНБ клуб и релизы', t0: 37.4, t1: 58.1 },
    { id: 'pop', name: 'Популярность', t0: 58.1, t1: 72.7 },
    { id: 'final', name: 'Финал', t0: 72.7, t1: 90 },
  ],
  intro: { badge: 0.5, title: 1.9, no: 3.36, ingot: 4.2, poster: 5.75, sub: 6.24, pushStart: 9.5, pushEnd: 11.55, rigaStart: 10.9, rigaEnd: 11.75, end: 11.9 },
  child: { date: 13.06, riga: 16.5, walk: 12.6, rise: 21.4, window: 23.2 },
  steps: { roro: 28.42, glock: 29.16, pretty: 30.1, tear: 31.1, listeners: 34.54, platina: 36.28 },
  rnb: { club: 39.42, sweetStart: 40.6, sweet: 43.22, circleStart: 44.55, circle: 45.6, sosaStart: 46.75, sosa: 46.86, styleStart: 48.1, melodic: 51.94, manner: 53.18, adlibs: 55.26, slang: 57.0 },
  pop: { phones: 58.12, collabStart: 61.3, collab: 61.34, releasesStart: 63.4, releases: 63.78, liveStart: 64.4, live: 64.5, firstStart: 68.5, bigStart: 70.4 },
  final: { pull: 72.7, name: 77.66, platina: 79.84, wave: 81.0, fadeStart: 88.2 },
  // scene-change cuts with a paper-swipe transition (time of the cut)
  swipes: [37.4, 40.6, 44.55, 46.75, 48.1, 58.1, 61.3, 63.4, 64.4, 68.5, 72.7],
};
// On-screen text. color: w = white (main), r = red (key words), y = yellow (dates / numbers)
// kind: badge (tape label at the top), title (big, top), cap (mid-screen caption), alias (stacked aliases)
window.TEXTS = [
  { id: 'b1995', kind: 'badge', t0: 0.5, t1: 24.2, text: '1995' },
  { id: 'title', kind: 'title', t0: 1.9, t1: 9.7, y: 190, size: 150, words: [['ТЫ', 'w'], ['ПЛАТИНА?', 'r']], hit: true },
  { id: 'sub', kind: 'title', t0: 6.24, t1: 9.7, y: 368, size: 72, stagger: [0, 0.3, 0.66], words: [['ИСТОРИЯ', 'w'], ['РОБЕРТА', 'r'], ['ПЛАУДИСА', 'r']] },

  { id: 'date', kind: 'title', t0: 13.06, t1: 16.3, y: 230, size: 120, stagger: [0, 0.56, 1.3], words: [['19', 'y'], ['АПРЕЛЯ', 'y'], ['1995', 'y']] },
  { id: 'riga', kind: 'title', t0: 16.5, t1: 21.2, y: 230, size: 120, stagger: [0, 0.35], words: [['РИГА,', 'r'], ['ЛАТВИЯ', 'w']] },

  { id: 'bSteps', kind: 'badge', t0: 24.6, t1: 37.2, text: 'ПЕРВЫЕ ШАГИ' },
  { id: 'roro', kind: 'alias', t0: 28.42, t1: 31.3, y: 230, size: 104, words: [['RORO', 'w']], strike: 29.16 },
  { id: 'glock', kind: 'alias', t0: 29.16, t1: 31.3, y: 350, size: 104, words: [['BIG GLOCK', 'w']], strike: 30.1 },
  { id: 'pretty', kind: 'alias', t0: 30.1, t1: 31.3, y: 470, size: 104, words: [['PRETTYSTREET', 'w']], strike: 31.0 },
  { id: 'platina', kind: 'title', t0: 36.28, t1: 37.25, y: 260, size: 190, words: [['ПЛАТИНА', 'r']], hit: true },

  { id: 'bRel', kind: 'badge', t0: 37.6, t1: 57.9, text: 'РЕЛИЗЫ' },
  { id: 'club', kind: 'title', t0: 39.42, t1: 40.45, y: 230, size: 150, stagger: [0, 0.4], words: [['РНБ', 'r'], ['КЛУБ', 'w']], hit: true },
  { id: 'sweet', kind: 'title', t0: 43.22, t1: 44.45, y: 230, size: 116, stagger: [0, 0.54], words: [['«СЛАДКИХ', 'w'], ['СНОВ»', 'r']] },
  { id: 'circle', kind: 'title', t0: 45.6, t1: 46.65, y: 230, size: 130, stagger: [0, 0.56], words: [['ОПИАТЫ', 'w'], ['КРУГ', 'r']], hit: true },
  { id: 'sosa', kind: 'title', t0: 46.86, t1: 48.0, y: 230, size: 140, stagger: [0, 0.46], words: [['SOSA', 'r'], ['MUZIK', 'w']], hit: true },
  { id: 'melodic', kind: 'cap', t0: 51.94, t1: 57.9, y: 250, size: 84, words: [['МЕЛОДИЧНЫЙ', 'w'], ['ТРЭП', 'r']] },
  { id: 'manner', kind: 'cap', t0: 53.18, t1: 57.9, y: 375, size: 64, words: [['НЕОБЫЧНАЯ', 'w'], ['МАНЕРА', 'r']] },
  { id: 'adlibs', kind: 'cap', t0: 55.26, t1: 57.9, y: 485, size: 64, words: [['АДЛИБЫ', 'r']] },
  { id: 'slang', kind: 'cap', t0: 57.0, t1: 57.9, y: 595, size: 64, words: [['СВОЙ', 'w'], ['СЛЕНГ', 'r']] },

  { id: 'bPop', kind: 'badge', t0: 58.3, t1: 72.5, text: 'ПОПУЛЯРНОСТЬ' },
  { id: 'popular', kind: 'title', t0: 60.1, t1: 61.2, y: 230, size: 104, words: [['ПОПУЛЯРНОСТЬ', 'r']], hit: true },
  { id: 'collab', kind: 'title', t0: 61.34, t1: 63.3, y: 230, size: 104, words: [['КОЛЛАБОРАЦИИ', 'w']] },
  { id: 'releases', kind: 'title', t0: 63.78, t1: 64.35, y: 230, size: 120, words: [['РЕЛИЗЫ', 'r']] },
  { id: 'live', kind: 'title', t0: 64.5, t1: 68.4, y: 230, size: 116, words: [['ВЫСТУПЛЕНИЯ', 'w']] },
  { id: 'first', kind: 'cap', t0: 68.62, t1: 70.35, y: 250, size: 76, stagger: [0, 0.28, 0.7], words: [['ПЕРВЫЕ', 'w'], ['ЗАПИСИ', 'w'], ['В СЕТИ', 'r']] },
  { id: 'big', kind: 'cap', t0: 70.48, t1: 72.55, y: 250, size: 76, stagger: [0, 0.3, 0.8], words: [['БОЛЬШИЕ', 'w'], ['РЕЛИЗЫ', 'r']] },

  { id: 'name', kind: 'title', t0: 77.66, t1: 87.8, y: 250, size: 100, stagger: [0, 0.4], words: [['ROBERTS', 'w'], ['PLAUDIS', 'w']] },
  { id: 'platinaEnd', kind: 'title', t0: 79.84, t1: 87.8, y: 370, size: 230, words: [['ПЛАТИНА', 'r']], hit: true },
];
