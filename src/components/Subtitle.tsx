import React from 'react';
import {C, FONT} from '../lib/theme';
import {WORDS, Word, clamp} from '../lib/anim';

/**
 * Word-level karaoke subtitles in the style of the reference:
 * big bold condensed caps, spoken words light up white, key words in colour.
 * Max two lines, placed in the lower band so the hero is never covered.
 */

const GOLD = new Set(['infinite', 'the', 'slim', 'shady', 'lp', 'marshall', 'mathers', 'eminem', 'show', '8', 'mile', 'lose', 'yourself', 'recovery', 'revival', 'kamikaze', 'music', 'to', 'be', 'murdered', 'by', 'rap', 'god', 'death', 'of', 'olympics', 'dr', 'dre', '2', 'lp']);
const RED = ['ненавид', 'критиков', 'запрещ', 'миллион', 'эминем', 'рэп.', 'второе', 'оскар', 'тяжёл', 'зависим', 'пауза', 'возвращение', 'кризис', 'скорость', 'зал', 'славы', 'легенд', 'никто', 'демон', 'взлёт', 'падени', 'мировой', 'мировым', 'впервые', 'особенное', 'дерзкий', 'провокац', 'непредсказ'];

const norm = (w: string) => w.toLowerCase().replace(/[.,:!?—–]/g, '').trim();
export const wordColor = (w: string): string | null => {
  const n = norm(w);
  if (/^\d{4}$/.test(n)) return C.gold;
  if (/^[a-z0-9.]+$/i.test(n) && GOLD.has(n.replace(/\./g, ''))) return C.gold;
  if (RED.some((r) => w.toLowerCase().startsWith(r))) return C.red;
  return null;
};

export type Chunk = {words: Word[]; s: number; e: number};

/** Split the narration into caption chunks: ≤2 lines, ≤~22 chars per line, break on punctuation. */
export const buildChunks = (words: Word[] = WORDS): Chunk[] => {
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  const len = (ws: Word[]) => ws.reduce((a, w) => a + w.w.length + 1, 0);
  const flush = () => { if (cur.length) { chunks.push({words: cur, s: cur[0].s, e: cur[cur.length - 1].e}); cur = []; } };
  words.forEach((w, i) => {
    const next = words[i + 1];
    if (cur.length && (len(cur) + w.w.length > 30 || cur.length >= 5)) flush();
    cur.push(w);
    const endSentence = /[.!?]$/.test(w.w);
    const comma = /[,:—]$/.test(w.w) && len(cur) > 12;
    const gap = next ? next.s - w.e : 99;
    if (endSentence || comma || gap > 0.45) flush();
  });
  flush();
  // keep on screen until the next chunk (or +0.5s after a sentence end)
  chunks.forEach((c, i) => {
    const n = chunks[i + 1];
    c.e = n ? Math.min(n.s, c.e + 0.6) : c.e + 0.8;
  });
  return chunks;
};

const CHUNKS = buildChunks();

export const Subtitle: React.FC<{t: number; y?: number}> = ({t, y = 1500}) => {
  const c = CHUNKS.find((ch) => t >= ch.s - 0.06 && t < ch.e);
  if (!c) return null;
  const inP = clamp((t - (c.s - 0.06)) / 0.12);
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: y, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'flex-start', columnGap: 36, rowGap: 0, zIndex: 30,
      transform: `translateY(${(1 - inP) * 20}px)`, opacity: inP}}>
      {c.words.map((w, i) => {
        const spoken = t >= w.s - 0.03;
        const active = t >= w.s - 0.03 && t < w.e + 0.05;
        const col = wordColor(w.w);
        const k = clamp((t - (w.s - 0.03)) / 0.1);
        const s = active ? 1 + 0.05 * Math.sin(k * Math.PI) + 0.02 : 1;
        return (
          <span key={i} style={{
            fontFamily: FONT, fontWeight: 700, fontSize: 92, lineHeight: 1.12, textTransform: 'uppercase', letterSpacing: 1,
            color: spoken ? (col ?? '#ffffff') : 'rgba(210,210,220,0.55)',
            WebkitTextStroke: '9px #121018', paintOrder: 'stroke fill',
            textShadow: '0 7px 0 rgba(0,0,0,0.45)',
            display: 'inline-block', transform: `scale(${s})`,
          }}>{w.w}</span>
        );
      })}
    </div>
  );
};
