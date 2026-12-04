// Lyric plates: dark translucent rounded plates, words pop in as they are sung.
import { LYRICS, HL } from './lyrics.js';
import { rr, clamp, ease, inv, W } from './engine.js';

const measureCache = new Map();
function measure(ctx, font, text) {
  const k = font + '|' + text;
  if (!measureCache.has(k)) { ctx.font = font; measureCache.set(k, ctx.measureText(text).width); }
  return measureCache.get(k);
}

// layoutY(t) -> centre y of plate for current scene
export function drawSubtitles(ctx, t, layoutY) {
  for (const l of LYRICS) {
    if (t < l.start || t > l.end + 0.12) continue;
    const appear = ease.outBack(inv(l.start, l.start + 0.22, t));
    const leave = 1 - ease.inQuad(inv(l.end, l.end + 0.12, t));
    const a = clamp(appear) * leave;
    if (a <= 0.001) continue;
    let size = l.big ? 86 : 64;
    let font = `800 ${size}px Rubik`;
    let space = size * 0.34;
    let widths = l.words.map(([w]) => measure(ctx, font, w));
    let total = widths.reduce((s, v) => s + v, 0) + space * (l.words.length - 1);
    if (total > 860 && size * 860 / total >= 50) {
      // shrink long lines to keep them on one row
      size = Math.floor(size * 860 / total);
      font = `800 ${size}px Rubik`;
      space = size * 0.34;
      widths = l.words.map(([w]) => measure(ctx, font, w));
      total = widths.reduce((s, v) => s + v, 0) + space * (l.words.length - 1);
    }
    // wrap into max 2 rows
    const maxW = 860;
    let rows = [l.words.map((w, i) => i)];
    if (total > maxW) {
      let acc = 0, cut = 0;
      for (let i = 0; i < widths.length; i++) { acc += widths[i] + space; if (acc > total / 2) { cut = i; break; } }
      cut = Math.max(1, cut);
      rows = [l.words.slice(0, cut).map((_, i) => i), l.words.slice(cut).map((_, i) => i + cut)];
    }
    const rowW = rows.map((r) => r.reduce((s, i) => s + widths[i], 0) + space * (r.length - 1));
    const pw = Math.min(W - 80, Math.max(...rowW) + 84);
    const lh = size * 1.18;
    const ph = rows.length * lh + 46;
    const cy = layoutY(t);
    const cx = W / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.85 + 0.15 * appear, 0.85 + 0.15 * appear);
    ctx.globalAlpha = clamp(a);
    // plate
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 24;
    rr(ctx, -pw / 2, -ph / 2, pw, ph, 30);
    ctx.fillStyle = 'rgba(24,12,38,0.66)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,180,235,0.22)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = font;
    rows.forEach((r, ri) => {
      let x = -rowW[ri] / 2;
      const y = -ph / 2 + 23 + lh * (ri + 0.5) + 2;
      r.forEach((i) => {
        const [w, ws, we, hl] = l.words[i];
        const k = clamp(inv(ws - 0.06, ws + 0.1, t));
        if (k > 0) {
          const pop = ease.outBack(k);
          const active = t >= ws && t <= we + 0.15;
          ctx.save();
          ctx.translate(x + widths[i] / 2, y + (1 - pop) * 22);
          const sc = 0.7 + 0.3 * pop + (hl && active ? 0.04 : 0);
          ctx.scale(sc, sc);
          ctx.globalAlpha = clamp(a * k);
          const color = hl ? HL[hl] : '#ffffff';
          if (hl) {
            ctx.shadowColor = color;
            ctx.shadowBlur = active ? 34 : 16;
          }
          // dark outline for legibility
          ctx.lineWidth = 8;
          ctx.strokeStyle = 'rgba(20,8,30,0.85)';
          ctx.lineJoin = 'round';
          ctx.strokeText(w, -widths[i] / 2, 0);
          ctx.fillStyle = color;
          ctx.fillText(w, -widths[i] / 2, 0);
          ctx.restore();
        }
        x += widths[i] + space;
      });
    });
    ctx.restore();
  }
}
