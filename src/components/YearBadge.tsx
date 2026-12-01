import React from 'react';
import {C, FONT} from '../lib/theme';
import {clamp, pop} from '../lib/anim';

/** Paper-tape year label at the top of the frame (as in the reference). Pops when the year changes. */
export const YearBadge: React.FC<{year: string; t: number; since: number}> = ({year, t, since}) => {
  const p = pop(t, since, 9, 200);
  const s = 0.6 + 0.4 * p;
  return (
    <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
      <div style={{
        transform: `scale(${s}) rotate(${-2 + (1 - p) * 8}deg)`, opacity: clamp(p * 2),
        background: C.paper, color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: 74, lineHeight: 1,
        padding: '14px 34px 18px', letterSpacing: 2,
        clipPath: 'polygon(0% 8%, 4% 0%, 9% 6%, 15% 1%, 22% 7%, 30% 0%, 38% 6%, 46% 1%, 54% 7%, 62% 0%, 70% 6%, 78% 1%, 86% 7%, 93% 0%, 100% 6%, 98% 50%, 100% 94%, 95% 100%, 88% 94%, 80% 100%, 72% 93%, 64% 100%, 56% 94%, 48% 100%, 40% 93%, 32% 100%, 24% 94%, 16% 100%, 8% 93%, 2% 100%, 0% 92%, 2% 50%)',
        boxShadow: '0 10px 0 rgba(0,0,0,0.25)',
        textShadow: '2px 2px 0 rgba(0,0,0,0.08)',
      }}>{year}</div>
    </div>
  );
};

/** Location / event pill below the year badge */
export const LocationPill: React.FC<{text: string; t: number; since: number}> = ({text, t, since}) => {
  const p = pop(t, since + 0.15, 12, 180);
  return (
    <div style={{position: 'absolute', top: 196, left: 0, right: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
      <div style={{
        transform: `translateY(${(1 - p) * -30}px) scale(${0.8 + 0.2 * p})`, opacity: clamp(p * 1.5),
        background: '#f4f1ea', color: C.ink, border: `5px solid ${C.ink}`, borderRadius: 999,
        fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 1, padding: '8px 30px', textTransform: 'uppercase',
      }}>{text}</div>
    </div>
  );
};

/** Big tear-off calendar card for an important date. Appears when the year is spoken. */
export const DateCard: React.FC<{year: string; label?: string; t: number; at: number; dur?: number; y?: number}> = ({year, label = 'ГОД', t, at, dur = 1.8, y = 330}) => {
  if (t < at || t > at + dur + 0.4) return null;
  const p = pop(t, at, 10, 190);
  const out = clamp((t - (at + dur)) / 0.35);
  const s = (0.3 + 0.7 * p) * (1 - out * 0.7);
  return (
    <div style={{position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 20}}>
      <div style={{transform: `scale(${s}) rotate(${(1 - p) * -12 + out * 10}deg) translateY(${out * -300}px)`, opacity: 1 - out,
        width: 420, background: '#f7f3e8', border: `7px solid ${C.ink}`, borderRadius: 18, overflow: 'hidden', boxShadow: '0 18px 0 rgba(0,0,0,0.35)'}}>
        <div style={{background: '#c8333a', height: 70, borderBottom: `7px solid ${C.ink}`, display: 'flex', justifyContent: 'center', gap: 120, alignItems: 'center'}}>
          <div style={{width: 22, height: 22, borderRadius: 11, background: C.ink}} />
          <div style={{width: 22, height: 22, borderRadius: 11, background: C.ink}} />
        </div>
        <div style={{fontFamily: FONT, fontWeight: 700, color: '#c8333a', fontSize: 150, lineHeight: 1.05, textAlign: 'center'}}>{year}</div>
        <div style={{fontFamily: FONT, fontWeight: 700, color: C.ink, fontSize: 40, textAlign: 'center', paddingBottom: 14, letterSpacing: 4}}>{label}</div>
      </div>
    </div>
  );
};
