import React from 'react';
import {Character} from '../components/Character';
import {CrowdLayer, Rain, Room, Sky, Spotlight, Stage, Vignette} from '../components/Background';
import {AlbumCard} from '../components/AlbumCard';
import {Calendar, PillBottle, Place, StormCloud, Sticker, Svg} from '../components/Props';
import {clamp, cue, lerp} from '../lib/anim';
import {C, H, W} from '../lib/theme';
import {Confetti, Layer, ShotFn} from './common';

const O = C.ink;

/** 1:31–1:50 — the dark years (2005–2008) and Recovery (2010) */

const DarkRoom: ShotFn = ({t}) => {
  const tHide = cue('скрывается', 92.6);
  const tProb = cue('Личные', 94.5);
  const tPills = cue('зависимость', 95.6);
  const dark = lerp(t, tHide, tHide + 1.2, 0.15, 0.45);
  return (
    <>
      <Room t={t} wall="#2b3044" rain night dark={dark} />
      <Rain t={t} n={40} opacity={0.18} />
      {/* bed */}
      <Layer z={2}>
        <div style={{position: 'absolute', left: 120, top: 1250, width: 840, height: 120, background: '#4a5372', border: `8px solid ${O}`, borderRadius: 16}} />
        <div style={{position: 'absolute', left: 100, top: 1150, width: 60, height: 290, background: '#5a3b2b', border: `7px solid ${O}`}} />
        <div style={{position: 'absolute', left: 930, top: 1200, width: 50, height: 240, background: '#5a3b2b', border: `7px solid ${O}`}} />
      </Layer>
      <Layer z={3}><Character look="dark" t={t} x={500} y={1400} pose="sad" face="sad" /></Layer>
      <Layer z={4}>
        <Place x={500} y={500} t={t} at={tProb}><StormCloud t={t} w={400} /></Place>
        {[0, 1, 2].map((i) => (
          <Place key={i} x={800 + i * 80} y={1170 - (i === 1 ? 10 : 0)} t={t} at={tPills + i * 0.2} rot={i === 2 ? 70 : 0}><PillBottle w={100} /></Place>
        ))}
      </Layer>
      <div style={{position: 'absolute', inset: 0, background: '#1b2a55', mixBlendMode: 'color', opacity: 0.45}} />
      <Vignette strength={0.75} />
    </>
  );
};

const DustyMic: React.FC<{t: number}> = ({t}) => (
  <Svg w={300} h={900} vb="0 0 300 900">
    <line x1={150} y1={250} x2={150} y2={860} stroke="#555" strokeWidth={16} />
    <path d="M60,880 L150,840 L240,880" stroke="#555" strokeWidth={14} fill="none" />
    <circle cx={150} cy={150} r={90} fill="#8d8f99" stroke={O} strokeWidth={8} />
    <rect x={120} y={220} width={60} height={60} fill="#3a3a44" stroke={O} strokeWidth={6} />
    {/* cobweb */}
    <g stroke="#ddd" strokeOpacity={0.6} strokeWidth={2} fill="none">
      <path d="M150,60 L40,10 M150,60 L260,20 M150,60 L280,120" />
      <path d="M90,36 Q150,50 210,40 M60,22 Q150,44 240,28" />
    </g>
    {Array.from({length: 14}).map((_, i) => <circle key={i} cx={70 + ((i * 53) % 160)} cy={90 + ((i * 37) % 120) + Math.sin(t + i) * 4} r={3} fill="#cfc8b8" opacity={0.6} />)}
  </Svg>
);

const DarkMic: ShotFn = ({t}) => {
  const tPause = cue('пауза', 97.4);
  const tSeem = cue('Казалось', 98.7);
  const years = ['2005', '2006', '2007', '2008'];
  const yi = Math.min(3, Math.max(0, Math.floor((t - tSeem) / 0.45)));
  const fade = lerp(t, cue('позади', 100.6), 101.2, 0, 0.5);
  return (
    <>
      <Stage t={t} color="#262a3c" crowd={false} beat={0} />
      <Spotlight opacity={0.18} width={360} />
      <Layer z={3}>
        <div style={{position: 'absolute', left: 390, top: 560}}><DustyMic t={t} /></div>
        <Character look="dark" t={t} x={200} y={1440} scale={0.8} pose="sad" face="sad" />
      </Layer>
      <Layer z={4}>
        <Place x={780} y={560} t={t} at={tPause - 0.05}>
          <div style={{display: 'flex', gap: 22, background: '#f6f3ec', border: `8px solid ${O}`, borderRadius: 24, padding: '26px 40px'}}>
            <div style={{width: 36, height: 110, background: O, borderRadius: 6}} /><div style={{width: 36, height: 110, background: O, borderRadius: 6}} />
          </div>
        </Place>
        {t > tSeem && <Place x={800} y={1000} t={t} at={tSeem} rot={-4}><Calendar year={years[yi]} w={280} /></Place>}
      </Layer>
      <div style={{position: 'absolute', inset: 0, background: '#000', opacity: fade, zIndex: 6}} />
      <div style={{position: 'absolute', inset: 0, background: '#1b2a55', mixBlendMode: 'color', opacity: 0.4}} />
      <Vignette strength={0.75} />
    </>
  );
};

const Recovery: ShotFn = ({t, a}) => {
  const tRec = cue('Recovery', 103.4);
  const sun = clamp((t - a) / 2.5);
  return (
    <>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs><linearGradient id="sunrise" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b3a6b" /><stop offset="0.6" stopColor="#e88a5a" /><stop offset="1" stopColor="#ffd98a" /></linearGradient></defs>
        <rect width={W} height={H} fill="url(#sunrise)" />
        <circle cx={540} cy={1420 - sun * 380} r={210} fill="#ffe7a0" opacity={0.95} />
        {Array.from({length: 12}).map((_, i) => {
          const an = (i / 12) * Math.PI * 2 + t * 0.2;
          return <line key={i} x1={540 + Math.cos(an) * 250} y1={1420 - sun * 380 + Math.sin(an) * 250} x2={540 + Math.cos(an) * 420} y2={1420 - sun * 380 + Math.sin(an) * 420} stroke="#ffe7a0" strokeWidth={14} strokeLinecap="round" opacity={0.5 * sun} />;
        })}
        <path d="M0,1300 L200,1220 L420,1290 L640,1200 L860,1280 L1080,1210 L1080,1920 L0,1920 Z" fill="#3a3550" />
        <polygon points="540,1300 300,1920 780,1920" fill="#8a8578" />
        <line x1={540} y1={1320} x2={540} y2={1920} stroke="#f2f0ea" strokeWidth={10} strokeDasharray="40 40" />
      </svg>
      <Layer z={3}><Character look="modern" t={t} x={540} y={1460} scale={0.9} pose={t > tRec ? 'fist' : 'stand'} face={t > tRec ? 'happy' : 'focus'} /></Layer>
      <Layer z={4}>
        <AlbumCard id="recovery" t={t} at={tRec} x={540} y={520} size={330} rot={-3} />
      </Layer>
      <Vignette strength={0.35} />
    </>
  );
};

const Return: ShotFn = ({t}) => {
  const tOut = cue('выбраться', 108.1);
  return (
    <>
      <Stage t={t} color="#3b2c6e" big beat={3} />
      <Layer z={2}>
        <div style={{position: 'absolute', left: 150, top: 400, width: 780, height: 200, background: '#101018', border: `8px solid ${O}`, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: Math.sin(t * 6) > 0 ? C.gold : '#fff', fontFamily: 'Oswald', fontWeight: 700, fontSize: 120, letterSpacing: 10}}>COMEBACK</div>
      </Layer>
      <Layer z={3}><Character look="modern" t={t} x={540} y={1420} pose={t > tOut ? 'cheer' : 'mic'} holding={t > tOut ? 'none' : 'mic'} face={t > tOut ? 'happy' : 'shout'} talking={t < tOut} /></Layer>
      <Confetti t={t} at={tOut} />
      <Vignette strength={0.4} />
    </>
  );
};

export const ComebackShots = {DarkRoom, DarkMic, Recovery, Return};
