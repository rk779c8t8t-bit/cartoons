// ПЛАТИНА — character model (2D, hand-drawn style).
// One function draws the character for every scene so the look stays identical.
// Local coordinates: feet center at (0,0), top of hair at about y = -1040.
// opts: view: 'front' | 'q34' | 'side' | 'back'
//       expr: 'neutral' | 'surprised' | 'smirk' | 'sing' | 'happy' | 'closed'
//       blink: 0..1, look: -1..1 (pupil shift), breathe: 0..1, mouthOpen: 0..1
//       pose: 'idle' | 'mic' | 'wave' | 'pockets', age: 'adult' | 'kid'
(function (root) {
  const C = {
    ink: '#0d0c12',
    skin: '#f0cfb8', skinSh: '#d9ad94', blush: '#e9a08f',
    hair: '#17141c', hairHi: '#3a3244',
    hood: '#1c1b24', hoodSh: '#121118', hoodHi: '#2b2a36',
    red: '#e2322b',
    pants: '#2a2a36', pantsSh: '#1d1d27',
    shoe: '#f2f0ea', shoeSh: '#c9c6bd', sole: '#8f8c86',
    chain: '#d9dde6', chainSh: '#9aa1ae',
  };
  const S = 'stroke="' + C.ink + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const S3 = 'stroke="' + C.ink + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';

  function eyes(o, cx, cy, sp, w) {
    const bl = Math.min(1, o.blink || 0);
    const lk = (o.look || 0) * 7;
    let h = 15;
    if (o.expr === 'surprised') h = 21;
    if (o.expr === 'smirk') h = 12;
    if (o.expr === 'happy' || o.expr === 'closed' || o.expr === 'sing') h = 0;
    h = h * (1 - bl);
    let s = '';
    for (const side of [-1, 1]) {
      const ex = cx + side * sp;
      if (h < 2) {
        // closed / happy arcs
        const up = (o.expr === 'happy' || o.expr === 'sing') ? -1 : 1;
        s += `<path d="M${ex - w} ${cy} Q${ex} ${cy + up * -10} ${ex + w} ${cy}" fill="none" ${S}/>`;
        continue;
      }
      s += `<ellipse cx="${ex}" cy="${cy}" rx="${w}" ry="${h}" fill="#fbf8f2" ${S3}/>`;
      const pr = Math.min(h, 10.5);
      s += `<ellipse cx="${ex + lk}" cy="${cy + 1}" rx="9.5" ry="${pr}" fill="${C.ink}"/>`;
      s += `<circle cx="${ex + lk + 3}" cy="${cy - 3}" r="2.6" fill="#fff"/>`;
      // heavy upper lid — slightly sleepy, signature look
      if (o.expr !== 'surprised') s += `<path d="M${ex - w - 3} ${cy - h * 0.35} Q${ex} ${cy - h - 3} ${ex + w + 3} ${cy - h * 0.35} L${ex + w + 3} ${cy - h - 6} L${ex - w - 3} ${cy - h - 6}Z" fill="${C.skin}" stroke="none"/><path d="M${ex - w - 3} ${cy - h * 0.35} Q${ex} ${cy - h * 0.95} ${ex + w + 3} ${cy - h * 0.35}" fill="none" ${S}/>`;
    }
    return s;
  }

  function brows(o, cx, cy, sp) {
    let lift = o.expr === 'surprised' ? -12 : 0;
    let s = '';
    for (const side of [-1, 1]) {
      const bx = cx + side * sp;
      const tilt = o.expr === 'smirk' && side === 1 ? -7 : 0;
      s += `<path d="M${bx - 20} ${cy + lift + 3} Q${bx} ${cy + lift - 6 + tilt} ${bx + 20} ${cy + lift + (side === 1 ? 2 : 4)}" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`;
    }
    return s;
  }

  function mouth(o, cx, cy) {
    const m = o.mouthOpen || 0;
    if (o.expr === 'sing' || m > 0.05) {
      const h = 6 + 22 * Math.max(m, o.expr === 'sing' ? 0.6 : 0);
      return `<path d="M${cx - 15} ${cy - 2} Q${cx} ${cy - 6} ${cx + 15} ${cy - 2} Q${cx + 13} ${cy + h} ${cx} ${cy + h} Q${cx - 13} ${cy + h} ${cx - 15} ${cy - 2}Z" fill="#5a1d22" ${S3}/><path d="M${cx - 8} ${cy + h - 5} Q${cx} ${cy + h - 12} ${cx + 8} ${cy + h - 5}" fill="#d9666a"/>`;
    }
    if (o.expr === 'surprised') return `<ellipse cx="${cx}" cy="${cy + 3}" rx="9" ry="11" fill="#5a1d22" ${S3}/>`;
    if (o.expr === 'smirk') return `<path d="M${cx - 14} ${cy + 2} Q${cx + 4} ${cy + 8} ${cx + 18} ${cy - 6}" fill="none" ${S}/>`;
    if (o.expr === 'happy') return `<path d="M${cx - 18} ${cy - 2} Q${cx} ${cy + 16} ${cx + 18} ${cy - 2}Z" fill="#5a1d22" ${S3}/>`;
    return `<path d="M${cx - 13} ${cy + 2} Q${cx} ${cy + 6} ${cx + 13} ${cy + 1}" fill="none" ${S}/>`;
  }

  // Hair: dark, messy, long fringe falling over the forehead (signature silhouette)
  function hairBack(cx, cy) {
    return `<path d="M${cx - 128} ${cy + 10} Q${cx - 140} ${cy - 120} ${cx - 40} ${cy - 150} Q${cx + 60} ${cy - 170} ${cx + 125} ${cy - 90} Q${cx + 150} ${cy - 20} ${cx + 126} ${cy + 30} L${cx + 112} ${cy + 40} L${cx - 114} ${cy + 40}Z" fill="${C.hair}" ${S}/>`;
  }
  function hairFront(cx, cy, turn) {
    const t = turn || 0;
    const sx = (x) => cx + x + t * 18;
    return `<path d="M${sx(-122)} ${cy - 10}
      Q${sx(-128)} ${cy - 120} ${sx(-30)} ${cy - 142}
      Q${sx(80)} ${cy - 158} ${sx(122)} ${cy - 70}
      Q${sx(130)} ${cy - 30} ${sx(118)} ${cy + 6}
      L${sx(100)} ${cy - 30} L${sx(92)} ${cy + 10} L${sx(70)} ${cy - 40}
      L${sx(56)} ${cy + 4} L${sx(34)} ${cy - 44} L${sx(16)} ${cy + 12}
      L${sx(-6)} ${cy - 46} L${sx(-26)} ${cy + 6} L${sx(-44)} ${cy - 40}
      L${sx(-66)} ${cy + 2} L${sx(-80)} ${cy - 34} L${sx(-100)} ${cy + 10} L${sx(-108)} ${cy - 14}Z"
      fill="${C.hair}" ${S}/>
      <path d="M${sx(-60)} ${cy - 120} Q${sx(-10)} ${cy - 140} ${sx(50)} ${cy - 128}" fill="none" stroke="${C.hairHi}" stroke-width="7" stroke-linecap="round"/>
      <path d="M${sx(-90)} ${cy - 90} Q${sx(-70)} ${cy - 60} ${sx(-74)} ${cy - 30}" fill="none" stroke="${C.hairHi}" stroke-width="5" stroke-linecap="round"/>
      <path d="M${sx(20)} ${cy - 100} Q${sx(40)} ${cy - 70} ${sx(30)} ${cy - 46}" fill="none" stroke="${C.hairHi}" stroke-width="5" stroke-linecap="round"/>`;
  }

  function head(o, cx, cy, kid) {
    const turn = o.view === 'q34' ? 1 : 0;
    const fx = cx + turn * 18;
    let s = '';
    s += hairBack(cx, cy - 10);
    // ears
    s += `<ellipse cx="${cx - 114 + turn * 10}" cy="${cy + 12}" rx="18" ry="26" fill="${C.skin}" ${S}/>`;
    if (!turn) s += `<ellipse cx="${cx + 114}" cy="${cy + 12}" rx="18" ry="26" fill="${C.skin}" ${S}/>`;
    // earring (silver stud) — accessory
    s += `<circle cx="${cx - 116 + turn * 10}" cy="${cy + 34}" r="5" fill="${C.chain}" stroke="${C.ink}" stroke-width="2.5"/>`;
    // face
    s += `<path d="M${cx - 112} ${cy - 40} Q${cx - 118} ${cy + 80} ${cx - 40} ${cy + 118} Q${cx} ${cy + 134} ${cx + 40} ${cy + 118} Q${cx + 118} ${cy + 80} ${cx + 112} ${cy - 40} Q${cx} ${cy - 90} ${cx - 112} ${cy - 40}Z" fill="${C.skin}" ${S}/>`;
    s += `<path d="M${cx - 96} ${cy + 60} Q${cx - 60} ${cy + 116} ${cx} ${cy + 122}" fill="none" stroke="${C.skinSh}" stroke-width="10" stroke-linecap="round" opacity=".7"/>`;
    s += `<ellipse cx="${fx - 62}" cy="${cy + 58}" rx="18" ry="9" fill="${C.blush}" opacity=".45"/><ellipse cx="${fx + 62}" cy="${cy + 58}" rx="18" ry="9" fill="${C.blush}" opacity=".45"/>`;
    s += brows(o, fx, cy - 12, 46);
    s += eyes(o, fx, cy + 22, 46, kid ? 21 : 19);
    s += `<path d="M${fx + 2} ${cy + 46} Q${fx + 9} ${cy + 64} ${fx - 2} ${cy + 68}" fill="none" stroke="${C.skinSh}" stroke-width="5" stroke-linecap="round"/>`;
    s += mouth(o, fx, cy + 90);
    s += hairFront(cx, cy - 10, turn);
    return s;
  }

  function sneaker(x, flip) {
    const f = flip ? -1 : 1;
    return `<g transform="translate(${x} 0) scale(${f} 1)">
      <path d="M-50 -6 L-52 -46 Q-40 -66 -6 -64 Q20 -62 40 -40 Q62 -34 64 -14 L62 -6Z" fill="${C.shoe}" ${S}/>
      <path d="M-54 -14 L66 -14 L64 0 L-54 0Z" fill="${C.sole}" ${S}/>
      <path d="M-20 -54 L10 -40 M-12 -60 L18 -46" stroke="${C.shoeSh}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-46 -28 Q0 -22 46 -26" fill="none" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>
    </g>`;
  }

  function chain(cx, y) {
    let s = `<path d="M${cx - 62} ${y - 20} Q${cx} ${y + 70} ${cx + 62} ${y - 20}" fill="none" stroke="${C.chainSh}" stroke-width="10" stroke-linecap="round"/>`;
    s += `<path d="M${cx - 62} ${y - 20} Q${cx} ${y + 70} ${cx + 62} ${y - 20}" fill="none" stroke="${C.chain}" stroke-width="6" stroke-dasharray="7 5" stroke-linecap="round"/>`;
    // pendant — small "P" plate
    s += `<rect x="${cx - 16}" y="${y + 24}" width="32" height="36" rx="5" fill="${C.chain}" stroke="${C.ink}" stroke-width="3.5"/><text x="${cx}" y="${y + 52}" font-family="Oswald" font-weight="700" font-size="26" text-anchor="middle" fill="${C.ink}">P</text>`;
    return s;
  }

  function arm(side, pose, br) {
    const x = side * 158;
    if (pose === 'mic' && side === 1) {
      return `<path d="M${x - 26} -740 Q${x + 40} -700 ${x + 20} -620 Q${x - 10} -560 ${x - 70} -600 L${x - 92} -640 Q${x - 40} -650 ${x - 30} -690Z" fill="${C.hood}" ${S}/>
        <circle cx="${x - 92}" cy="${-622}" r="26" fill="${C.skin}" ${S}/>
        <rect x="${x - 104}" y="${-720}" width="24" height="96" rx="8" fill="#2c2c34" ${S} transform="rotate(-18 ${x - 92} -640)"/>
        <ellipse cx="${x - 112}" cy="${-730}" rx="26" ry="30" fill="#6d7280" ${S} transform="rotate(-18 ${x - 92} -640)"/>
        <path d="M${x - 130} -742 L${x - 94} -742 M${x - 132} -728 L${x - 92} -728 M${x - 130} -714 L${x - 94} -714" stroke="#3a3e48" stroke-width="3" transform="rotate(-18 ${x - 92} -640)"/>`;
    }
    if (pose === 'wave' && side === 1) {
      return `<path d="M${x - 22} -740 Q${x + 40} -760 ${x + 70} -840 L${x + 110} -900 L${x + 140} -880 L${x + 104} -820 Q${x + 70} -700 ${x + 10} -640Z" fill="${C.hood}" ${S}/>
        <circle cx="${x + 128}" cy="${-910}" r="28" fill="${C.skin}" ${S}/>`;
    }
    if (pose === 'pockets') {
      return `<path d="M${x - side * 22} -748 Q${x + side * 26} -700 ${x + side * 18} -560 L${x - side * 26} -500 L${x - side * 60} -520 L${x - side * 30} -580 Q${x - side * 26} -680 ${x - side * 34} -720Z" fill="${C.hood}" ${S}/>`;
    }
    const sw = br * 4 * side;
    return `<path d="M${x - side * 24} -748 Q${x + side * 26 + sw} -720 ${x + side * 30 + sw} -460 L${x - side * 14 + sw} -456 Q${x - side * 22} -620 ${x - side * 32} -700Z" fill="${C.hood}" ${S}/>
      <path d="M${x + side * 22 + sw} -470 L${x - side * 10 + sw} -468" stroke="${C.hoodSh}" stroke-width="10"/>
      <path d="M${x + side * 28 + sw} -462 Q${x + side * 34 + sw} -404 ${x + side * 8 + sw} -396 Q${x - side * 20 + sw} -400 ${x - side * 14 + sw} -458Z" fill="${C.skin}" ${S}/>`;
  }

  function body(o) {
    const br = o.breathe || 0;
    const pose = o.pose || 'idle';
    let s = '';
    // legs (baggy pants)
    s += `<path d="M-120 -470 L-128 -60 L-12 -60 L-6 -380 L6 -380 L12 -60 L128 -60 L120 -470Z" fill="${C.pants}" ${S}/>`;
    s += `<path d="M-90 -300 Q-70 -250 -96 -200 M78 -330 Q60 -280 84 -230 M-70 -150 Q-50 -120 -76 -96 M60 -160 Q44 -120 70 -100" fill="none" stroke="${C.pantsSh}" stroke-width="6" stroke-linecap="round"/>`;
    s += `<path d="M-6 -380 L-12 -60 M6 -380 L12 -60" stroke="${C.ink}" stroke-width="5"/>`;
    s += sneaker(-70, true) + sneaker(70, false);
    // hoodie torso
    const sy = -770 - br * 6;
    s += `<g>`;
    s += arm(-1, pose === 'pockets' ? 'pockets' : 'idle', br);
    s += `<path d="M-150 ${sy + 30} Q-164 -560 -150 -420 Q0 -396 150 -420 Q164 -560 150 ${sy + 30} Q80 ${sy - 10} 0 ${sy - 6} Q-80 ${sy - 10} -150 ${sy + 30}Z" fill="${C.hood}" ${S}/>`;
    s += `<path d="M-150 -440 Q0 -416 150 -440 L150 -420 Q0 -396 -150 -420Z" fill="${C.hoodSh}"/>`;
    // hood behind neck
    s += `<path d="M-84 ${sy + 6} Q0 ${sy + 70} 84 ${sy + 6} Q60 ${sy - 30} 0 ${sy - 26} Q-60 ${sy - 30} -84 ${sy + 6}Z" fill="${C.hoodHi}" ${S}/>`;
    // pocket
    s += `<path d="M-86 -560 L86 -560 L104 -450 L-104 -450Z" fill="${C.hoodSh}" ${S3}/>`;
    // chest print — small red tag
    s += `<rect x="40" y="${sy + 96}" width="58" height="22" rx="3" fill="${C.red}" stroke="${C.ink}" stroke-width="3"/>`;
    s += `<path d="M-40 ${sy + 40} L-46 ${sy + 120} M40 ${sy + 40} L46 ${sy + 120}" stroke="#d8d6ce" stroke-width="4.5" stroke-linecap="round"/>`;
    s += chain(0, sy + 34);
    s += arm(1, pose, br);
    s += `</g>`;
    // neck
    s += `<path d="M-30 ${sy - 4} L-30 ${sy - 46} L30 ${sy - 46} L30 ${sy - 4} Q0 ${sy + 10} -30 ${sy - 4}Z" fill="${C.skinSh}" ${S3}/>`;
    return s;
  }

  function back(o) {
    let s = '';
    s += `<path d="M-120 -470 L-128 -60 L-12 -60 L-6 -380 L6 -380 L12 -60 L128 -60 L120 -470Z" fill="${C.pants}" ${S}/>`;
    s += sneaker(-70, true) + sneaker(70, false);
    s += arm(-1, 'idle', 0) + arm(1, 'idle', 0);
    s += `<path d="M-150 -740 Q-164 -560 -150 -420 Q0 -396 150 -420 Q164 -560 150 -740 Q80 -780 0 -776 Q-80 -780 -150 -740Z" fill="${C.hood}" ${S}/>`;
    s += `<path d="M-90 -770 Q0 -650 90 -770 Q50 -800 0 -800 Q-50 -800 -90 -770Z" fill="${C.hoodHi}" ${S}/>`;
    s += `<text x="0" y="-560" font-family="Oswald" font-weight="700" font-size="54" text-anchor="middle" fill="${C.red}">PLATINA</text>`;
    s += `<ellipse cx="-114" cy="-888" rx="18" ry="26" fill="${C.skin}" ${S}/><ellipse cx="114" cy="-888" rx="18" ry="26" fill="${C.skin}" ${S}/>`;
    s += `<path d="M-124 -870 Q-140 -1030 0 -1046 Q140 -1030 124 -870 Q100 -820 0 -812 Q-100 -820 -124 -870Z" fill="${C.hair}" ${S}/>`;
    s += `<path d="M-60 -1000 Q0 -1030 60 -1000 M-80 -940 Q-60 -900 -70 -870 M70 -950 Q56 -910 66 -880" fill="none" stroke="${C.hairHi}" stroke-width="6" stroke-linecap="round"/>`;
    return s;
  }

  function side(o) {
    let s = '';
    s += `<path d="M-60 -470 L-70 -60 L70 -60 L60 -470Z" fill="${C.pants}" ${S}/>`;
    s += sneaker(0, false);
    s += `<path d="M-90 -750 Q-110 -560 -96 -420 Q0 -404 96 -420 Q110 -560 80 -750 Q0 -790 -90 -750Z" fill="${C.hood}" ${S}/>`;
    s += `<path d="M-120 -770 Q-150 -700 -110 -660 Q-80 -700 -70 -760Z" fill="${C.hoodHi}" ${S}/>`;
    s += `<path d="M-6 -748 Q36 -700 30 -470 L-6 -466 Q-14 -620 -30 -700Z" fill="${C.hoodSh}" ${S}/>`;
    s += `<path d="M30 -480 Q40 -410 10 -402 Q-10 -410 -6 -470Z" fill="${C.skin}" ${S}/>`;
    s += `<path d="M-20 -770 L-20 -810 L30 -810 L30 -770Z" fill="${C.skinSh}" ${S3}/>`;
    // profile head
    const cy = -900;
    s += `<path d="M-120 ${cy - 10} Q-130 ${cy - 140} 0 ${cy - 150} Q120 ${cy - 150} 118 ${cy - 30} Q140 ${cy - 4} 122 ${cy + 26} Q128 ${cy + 56} 110 ${cy + 70} Q104 ${cy + 110} 50 ${cy + 120} Q-40 ${cy + 130} -90 ${cy + 80} Q-128 ${cy + 40} -120 ${cy - 10}Z" fill="${C.skin}" ${S}/>`;
    s += `<ellipse cx="-30" cy="${cy + 14}" rx="18" ry="26" fill="${C.skin}" ${S}/>`;
    s += `<path d="M-136 ${cy + 10} Q-150 ${cy - 140} 0 ${cy - 156} Q110 ${cy - 160} 130 ${cy - 60} L104 ${cy - 6} L96 ${cy - 46} L70 ${cy + 6} L60 ${cy - 46} L30 ${cy - 30} Q-20 ${cy - 40} -40 ${cy - 4} Q-70 ${cy + 40} -100 ${cy + 60}Z" fill="${C.hair}" ${S}/>`;
    s += `<ellipse cx="78" cy="${cy + 20}" rx="10" ry="13" fill="${C.ink}"/>`;
    s += `<path d="M56 ${cy - 8} Q80 ${cy - 16} 100 ${cy - 6}" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`;
    s += `<path d="M90 ${cy + 92} Q100 ${cy + 96} 112 ${cy + 90}" fill="none" ${S}/>`;
    return s;
  }

  function platina(o) {
    o = Object.assign({ view: 'front', expr: 'neutral', blink: 0, look: 0, breathe: 0, pose: 'idle', headTilt: 0, headBob: 0 }, o || {});
    if (o.view === 'back') return back(o);
    if (o.view === 'side') return side(o);
    const kid = o.age === 'kid';
    let s = body(o);
    const hb = (o.headBob || 0) - (o.breathe || 0) * 6;
    s += `<g transform="translate(0 ${hb}) rotate(${o.headTilt || 0} 0 -790)">` + head(o, 0, -900, kid) + `</g>`;
    return s;
  }

  // Head only (for posters, phone screens etc.)
  function platinaHead(o) {
    o = Object.assign({ view: 'front', expr: 'neutral' }, o || {});
    return `<path d="M-90 -730 Q0 -700 90 -730 L130 -650 L-130 -650Z" fill="${C.hood}" ${S}/>` + chain(0, -748) + head(o, 0, -900);
  }

  root.Platina = { draw: platina, head: platinaHead, colors: C };
})(typeof window !== 'undefined' ? window : globalThis);
