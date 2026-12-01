// Generates out/eminem_legend_ru.srt (and a word-level .json) from src/data/words.json,
// using the same chunking rules as the on-screen subtitles (src/components/Subtitle.tsx).
import fs from 'node:fs';
const {words} = JSON.parse(fs.readFileSync(new URL('../src/data/words.json', import.meta.url)));
const chunks = []; let cur = [];
const len = (ws) => ws.reduce((a, w) => a + w.w.length + 1, 0);
const flush = () => { if (cur.length) { chunks.push({words: cur, s: cur[0].s, e: cur[cur.length - 1].e}); cur = []; } };
words.forEach((w, i) => {
  const next = words[i + 1];
  if (cur.length && (len(cur) + w.w.length > 30 || cur.length >= 5)) flush();
  cur.push(w);
  const gap = next ? next.s - w.e : 99;
  if (/[.!?]$/.test(w.w) || (/[,:—]$/.test(w.w) && len(cur) > 12) || gap > 0.45) flush();
});
flush();
chunks.forEach((c, i) => { const n = chunks[i + 1]; c.e = n ? Math.min(n.s, c.e + 0.6) : c.e + 0.8; });
const ts = (s) => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
// two lines max: split roughly in half by characters
const lines = (ws) => { const t = ws.map((w) => w.w); if (t.join(' ').length <= 24) return t.join(' ');
  let best = 1, bestLen = 1e9;
  for (let k = 1; k < t.length; k++) { const m = Math.max(t.slice(0, k).join(' ').length, t.slice(k).join(' ').length); if (m < bestLen) { bestLen = m; best = k; } }
  return t.slice(0, best).join(' ') + '\n' + t.slice(best).join(' '); };
const srt = chunks.map((c, i) => `${i + 1}\n${ts(Math.max(i ? chunks[i - 1].e : 0, c.s - 0.05))} --> ${ts(c.e)}\n${lines(c.words)}\n`).join('\n');
fs.mkdirSync(new URL('../out/', import.meta.url), {recursive: true});
fs.writeFileSync(new URL('../out/eminem_legend_ru.srt', import.meta.url), srt);
console.log(`${chunks.length} subtitle cues -> out/eminem_legend_ru.srt`);
