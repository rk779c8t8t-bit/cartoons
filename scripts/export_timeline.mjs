// Writes out/timeline.json + out/timeline.md: every shot with time code, narration, year, location
// (run with: node --experimental-strip-types scripts/export_timeline.mjs)
import fs from 'node:fs';
const {SHOTS, DATE_CARDS} = await import('../src/data/SceneConfig.ts');
const {words, pauses} = JSON.parse(fs.readFileSync(new URL('../src/data/words.json', import.meta.url)));
const tc = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}`;
const shots = SHOTS.map((s, i) => ({n: i + 1, id: s.id, scene: s.scene, start: s.a, end: s.b, start_tc: tc(s.a), end_tc: tc(s.b), frames: [Math.round(s.a * 30), Math.round(s.b * 30)],
  year: s.year ?? null, place: s.place ?? null, transition: s.transition, narration: s.narration}));
fs.mkdirSync(new URL('../out/', import.meta.url), {recursive: true});
fs.writeFileSync(new URL('../out/timeline.json', import.meta.url), JSON.stringify({fps: 30, voiceover_duration: 164.754, video_duration: 168, shots, date_cards: DATE_CARDS, words, pauses}, null, 1));
let md = '# EMINEM — THE LEGEND · Временная шкала сцен\n\nОзвучка: 164.75 с · Видео: 168.0 с · 30 fps · 1080×1920\n\n| # | Сцена | Кадр | Начало | Конец | Год | Место | Текст озвучки |\n|---|---|---|---|---|---|---|---|\n';
for (const s of shots) md += `| ${s.n} | ${s.scene} | ${s.id} | ${s.start_tc} | ${s.end_tc} | ${Array.isArray(s.year) ? s.year.map((y) => y.year).join('→') : s.year ?? ''} | ${s.place ?? ''} | ${s.narration} |\n`;
fs.writeFileSync(new URL('../out/timeline.md', import.meta.url), md);
console.log(`${shots.length} shots -> out/timeline.json, out/timeline.md`);
