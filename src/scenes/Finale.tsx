import React from 'react';
import {Character} from '../components/Character';
import {CrowdLayer, Sky, Spotlight, Stage, Vignette} from '../components/Background';
import {Bubble, Flash, NameTape, Newspaper, Place, Sticker, Svg, Wordmark} from '../components/Props';
import {clamp, cue, lerp, pop, rand} from '../lib/anim';
import {C, H, W} from '../lib/theme';
import {Confetti, Layer, Rays, ShotFn, Sparkles} from './common';

const O = C.ink;

/** 2:21–2:48 — from Detroit battles to the world stage, ups & downs, the three names, the legend */

const Fireworks: React.FC<{t: number; from: number}> = ({t, from}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    {Array.from({length: 6}).map((_, i) => {
      const at = from + i * 0.35;
      const k = (t - at) % 2.1;
      if (t < at || k > 1.2) return null;
      const cx = 150 + rand(i) * 780, cy = 250 + rand(i + 4) * 400;
      const cols = ['#ffcf3f', '#ff5f6d', '#5fd3ff', '#9b7bff'];
      return (
        <g key={i} opacity={1 - k / 1.2}>
          {Array.from({length: 14}).map((_, j) => {
            const an = (j / 14) * Math.PI * 2;
            return <line key={j} x1={cx + Math.cos(an) * k * 60} y1={cy + Math.sin(an) * k * 60} x2={cx + Math.cos(an) * k * 160} y2={cy + Math.sin(an) * k * 160} stroke={cols[i % 4]} strokeWidth={8} strokeLinecap="round" />;
          })}
        </g>
      );
    })}
  </svg>
);

const WorldStage: ShotFn = ({t}) => {
  const tWorld = cue('до', 143.4);
  const big = t > tWorld;
  const z = big ? lerp(t, tWorld, tWorld + 0.8, 1.6, 1) : 1;
  return (
    <>
      {!big ? (
        <>
          <Stage t={t} color="#3a3048" crowd={false} />
          <svg width={W} height={H} style={{position: 'absolute', inset: 0}}><g transform="translate(0,1680)">{Array.from({length: 5}).map((_, i) => <g key={i} transform={`translate(${160 + i * 190},${-Math.abs(Math.sin(t * 6 + i)) * 10})`}><circle cy={-70} r={48} fill="#0b0a10" /><rect x={-60} y={-30} width={120} height={160} rx={46} fill="#0b0a10" /></g>)}</g></svg>
          <Layer z={2}><div style={{position: 'absolute', left: 200, top: 540, width: 680, textAlign: 'center', fontFamily: "'Permanent Marker'", fontSize: 70, color: '#f3e7c4', transform: 'rotate(-3deg)'}}>DETROIT BATTLE</div></Layer>
          <Layer z={3}><Character look="early" t={t} x={540} y={1420} pose="mic" holding="mic" face="talk" talking /></Layer>
        </>
      ) : (
        <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '540px 1000px'}}>
          <Rays t={t} c1="#140f24" c2="#22183c" n={16} speed={10} cy={300} />
          <Fireworks t={t} from={tWorld} />
          {[150, 540, 930].map((x, i) => <polygon key={i} points={`${x},0 ${x - 200 + Math.sin(t * 2 + i) * 150},1500 ${x + 200 + Math.sin(t * 2 + i) * 150},1500`} fill="#fff" opacity={0.08} />)}
          <div style={{position: 'absolute', left: 0, right: 0, top: 1380, height: 70, background: '#2b2140', borderTop: `8px solid ${O}`}} />
          <Layer z={3}><Character look="modern" t={t} x={540} y={1400} pose="cheer" face="happy" /></Layer>
          <CrowdLayer t={t} y={1900} rows={4} />
        </div>
      )}
      <Flash t={t} at={tWorld} dur={0.25} />
      <Vignette strength={0.45} />
    </>
  );
};

const NoChance: ShotFn = ({t, a}) => {
  const tNobody = cue('никто', 146.7);
  const tTop = cue('влиятельных', 149.5);
  const steps = 6;
  const p = clamp((t - a - 0.3) / (tTop - a - 0.5));
  const si = p * (steps - 1);
  const hx = 160 + si * 150, hy = 1460 - si * 120;
  const cols = ['#2f5a4a', '#3a4f9a', '#b99a6a', '#8e1f2b', '#d9d4c4', '#ffcf3f'];
  return (
    <>
      <Sky t={t} top="#1a1530" bottom="#4b2c6e" />
      <Layer z={2}>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          {Array.from({length: steps}).map((_, i) => (
            <g key={i}>
              <rect x={90 + i * 150} y={1460 - i * 120} width={150} height={460 + i * 120} fill={cols[i]} stroke={O} strokeWidth={7} />
              <rect x={90 + i * 150} y={1460 - i * 120} width={150} height={22} fill="#000" opacity={0.2} />
            </g>
          ))}
        </svg>
      </Layer>
      {t > tTop - 0.2 && <Spotlight x={hx} opacity={0.4} width={300} floor={hy} />}
      <Layer z={3}><Character look="modern" t={t} x={hx} y={hy} scale={0.6} pose={t > tTop ? 'cheer' : 'walk'} face={t > tTop ? 'happy' : 'focus'} /></Layer>
      <Layer z={4}>
        <Place x={250} y={760} t={t} at={tNobody} rot={-6}><Bubble text="Не получится!" size={50} /></Place>
        <Place x={330} y={920} t={t} at={tNobody + 0.4} rot={5}><Bubble text="Брось это!" size={46} /></Place>
        <Place x={200} y={1080} t={t} at={tNobody + 0.8} rot={-3} out={tTop}><Bubble text="Без шансов…" size={44} /></Place>
        {t > tTop && <Sparkles t={t} n={20} area={[600, 300, 480, 700]} />}
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

const Demon: React.FC<{t: number; seed: number}> = ({t, seed}) => (
  <Svg w={220} h={260} vb="0 0 220 260">
    <path d={`M20,260 Q0,120 60,70 L50,10 L90,55 Q110,48 130,55 L170,10 L160,70 Q220,120 200,260 Q180,${230 + Math.sin(t * 6 + seed) * 10} 160,260 Q140,${230 + Math.cos(t * 6 + seed) * 10} 110,260 Q80,230 60,260 Q40,230 20,260 Z`} fill="#0b0910" opacity={0.92} />
    <ellipse cx={85} cy={120} rx={14} ry={8} fill="#ff3b3b" /><ellipse cx={135} cy={120} rx={14} ry={8} fill="#ff3b3b" />
  </Svg>
);

const UpsDowns: ShotFn = ({t, a}) => {
  const tUp = cue('взлёты', 152.4);
  const tDown = cue('падения', 153.4);
  const tCrit = cue('критику', 154.2);
  const tDem = cue('собственных', 155.0);
  const tBut = cue('Но', 156.3);
  const won = t > tBut;
  const up = clamp((t - tUp) / 0.7), down = clamp((t - tDown) / 0.7);
  const pts = `80,1000 ${80 + up * 300},${1000 - up * 420} ${380 + down * 300},${580 + down * 520}`;
  return (
    <>
      {won ? <Stage t={t} color="#4b2c6e" big beat={3} /> : <Sky t={t} top="#120f1c" bottom="#2a2140" />}
      {!won && <div style={{position: 'absolute', left: 0, right: 0, top: 1430, bottom: 0, background: '#0d0b13'}} />}
      {!won && (
        <Layer z={2}>
          <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
            <polyline points={pts} fill="none" stroke={C.gold} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
            {up > 0.95 && <text x={400} y={540} fontFamily="Oswald" fontWeight={700} fontSize={60} fill={C.gold}>▲</text>}
            {down > 0.95 && <text x={700} y={1180} fontFamily="Oswald" fontWeight={700} fontSize={60} fill={C.red}>▼</text>}
          </svg>
        </Layer>
      )}
      <Layer z={3}>
        <Character look="modern" t={t} x={won ? 540 : 760} y={1430} scale={won ? 1 : 0.85}
          pose={won ? 'mic' : t > tDem ? 'sad' : 'stand'} holding={won ? 'mic' : 'none'} face={won ? 'shout' : t > tDown ? 'sad' : 'focus'} talking={won} />
      </Layer>
      {!won && (
        <Layer z={4}>
          <Place x={280} y={540} t={t} at={tCrit} rot={-10} from="left"><Newspaper head="Скандал!" mast="CRITICS" w={330} /></Place>
          <Place x={330} y={1180} t={t} at={tCrit + 0.3} rot={7} from="left"><Newspaper head="Это конец?" mast="DAILY NEWS" w={300} /></Place>
          {[{x: 600, y: 900}, {x: 950, y: 1000}, {x: 760, y: 600}].map((d, i) => (
            <Place key={i} x={d.x + Math.sin(t * 2 + i) * 30} y={d.y + Math.cos(t * 2 + i) * 20} t={t} at={tDem + i * 0.2}><Demon t={t} seed={i} /></Place>
          ))}
        </Layer>
      )}
      {won && <Confetti t={t} at={tBut} n={40} />}
      <Flash t={t} at={tBut} dur={0.3} />
      <Vignette strength={0.5} />
    </>
  );
};

const Names: ShotFn = ({t}) => {
  const items = [
    {look: 'teen' as const, x: 190, at: cue('Маршалл', 158.6), label: 'Маршалл Мэтерс', bg: C.paper},
    {look: 'shady' as const, x: 540, at: cue('Slim', 159.9), label: 'Slim Shady', bg: '#ffe07a'},
    {look: 'modern' as const, x: 890, at: cue('Эминем', 161.1), label: 'Эминем', bg: '#f6f3ec'},
  ];
  return (
    <>
      <Stage t={t} color="#2a2140" crowd={false} />
      {items.map((it, i) => t >= it.at - 0.1 && <Spotlight key={i} x={it.x} opacity={0.35} width={320} />)}
      <Layer z={3}>
        {items.map((it, i) => {
          if (t < it.at - 0.1) return null;
          const p = pop(t, it.at - 0.1, 12, 170);
          return (
            <div key={i} style={{position: 'absolute', inset: 0, transformOrigin: `${it.x}px 1420px`, transform: `scale(${0.4 + 0.6 * p})`, opacity: clamp(p * 2)}}>
              <Character look={it.look} t={t} x={it.x} y={1420} scale={0.66} pose={i === 1 ? 'point' : i === 2 ? 'cross' : 'stand'} face={i === 1 ? 'grin' : i === 2 ? 'focus' : 'smile'} seed={i} />
            </div>
          );
        })}
      </Layer>
      <Layer z={4}>{items.map((it, i) => <Place key={i} x={it.x} y={800 - (i % 2) * 40} t={t} at={it.at} rot={i % 2 ? 3 : -3}><NameTape text={it.label} size={i === 0 ? 40 : 48} bg={it.bg} /></Place>)}</Layer>
      <Vignette strength={0.5} />
    </>
  );
};

const Legend: ShotFn = ({t, a}) => {
  const tLeg = cue('Легенда', 162.1);
  const w = pop(t, tLeg, 9, 160);
  return (
    <>
      <Rays t={t} c1="#1a1028" c2="#2c1a44" n={20} speed={8} cy={700} />
      <Fireworks t={t} from={tLeg + 0.3} />
      {[200, 880].map((x, i) => <polygon key={i} points={`${x},0 ${x - 260 + Math.sin(t * 1.5 + i) * 120},1500 ${x + 260 + Math.sin(t * 1.5 + i) * 120},1500`} fill="#fff" opacity={0.08} />)}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1420, height: 70, background: '#2b2140', borderTop: `8px solid ${O}`}} />
      <Layer z={3}><Character look="modern" t={t} x={540} y={1420} pose={t > tLeg ? 'fist' : 'mic'} holding={t > tLeg ? 'none' : 'mic'} face={t > tLeg ? 'happy' : 'focus'} /></Layer>
      <CrowdLayer t={t} y={1920} rows={3} />
      <Layer z={5}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${0.3 + 0.7 * w})`, opacity: clamp(w * 2)}}>
          <Wordmark size={190} color={C.gold} />
          <div style={{marginTop: 6, fontFamily: 'Oswald', fontWeight: 700, fontSize: 74, color: '#fff', letterSpacing: 18, WebkitTextStroke: `8px ${O}`, paintOrder: 'stroke fill'}}>THE LEGEND</div>
        </div>
        {t > tLeg && <Sparkles t={t} n={30} area={[0, 250, W, 600]} />}
      </Layer>
      <Vignette strength={0.45} />
    </>
  );
};

export const FinaleShots = {WorldStage, NoChance, UpsDowns, Names, Legend};
