import React from 'react';
import {C, FONT} from '../lib/theme';
import {clamp} from '../lib/anim';
import {Wordmark} from './Props';

/**
 * Opening hook: who the video is about is readable from the very first frame
 * (also the thumbnail frame), so viewers don't scroll past. Fully visible at t=0 — no fade-in.
 * Stays on during the intro and hands over to the big name reveal ("…знает его как Эминема").
 */
export const HOOK_END = 15.8;

export const HookTitle: React.FC<{t: number}> = ({t}) => {
  if (t >= HOOK_END) return null;
  const out = clamp((t - (HOOK_END - 0.35)) / 0.35);
  const pulse = 1 + 0.025 * Math.sin(t * Math.PI * 2 * 0.9);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 46, display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 25,
      opacity: 1 - out, transform: `translateY(${out * -60}px)`, pointerEvents: 'none'}}>
      <div style={{background: C.red, color: '#fff', fontFamily: FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, padding: '4px 22px 6px',
        border: `5px solid ${C.ink}`, borderRadius: 10, transform: 'rotate(-2deg)', boxShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>ИСТОРИЯ ЛЕГЕНДЫ</div>
      <div style={{position: 'relative', marginTop: 6, transform: `scale(${pulse})`}}>
        <Wordmark size={168} color={C.gold} />
      </div>
      <div style={{marginTop: 4, fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#fff', letterSpacing: 2, textTransform: 'uppercase',
        WebkitTextStroke: `7px ${C.ink}`, paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)'}}>
        как Маршалл Мэтерс изменил рэп
      </div>
    </div>
  );
};
