// СЦЕНА 1 — 0:00–0:10. ВСТУПЛЕНИЕ
// Night street, rain, hero on the left, Morris column on the right.
// 1995 badge → «ТЫ ПЛАТИНА?» → poster on column → «ИСТОРИЯ РОБЕРТА ПЛАУДИСА» → push into poster → poster becomes Riga.
(function () {
  const { lerp, prog, clamp, easeOut, easeIn, easeInOut, backOut, hash, persp, quad } = L;
  const VP = [560, 660];
  const T = window.TIMINGS.intro; // cue times live in timings.js (shared with audio + docs)

  // ---------- static art ----------
  function sky() {
    return `<defs>
      <linearGradient id="i_sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07070f"/><stop offset=".55" stop-color="#151431"/><stop offset="1" stop-color="#231c3c"/></linearGradient>
      <radialGradient id="i_vpglow" cx="${VP[0]}" cy="${VP[1]}" r="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6a4a86" stop-opacity=".55"/><stop offset=".5" stop-color="#3a2b5c" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <rect x="-400" y="-400" width="1880" height="2720" fill="url(#i_sky)"/>
    <rect x="-400" y="-400" width="1880" height="2720" fill="url(#i_vpglow)"/>`;
  }

  // a wall of buildings receding to the VP. xNear: near-plane x; side: -1 left / +1 right
  function wall(xNear, side, segs, seed) {
    let s = '';
    let d0 = 0;
    const ground = 1580;
    segs.forEach((sg, si) => {
      const d1 = d0 + sg.len;
      const top = sg.top;
      const a = persp(VP[0], VP[1], xNear, top, d0), b = persp(VP[0], VP[1], xNear, top, d1);
      const c = persp(VP[0], VP[1], xNear, ground, d1), d = persp(VP[0], VP[1], xNear, ground, d0);
      s += `<path d="${quad(a, b, c, d)}" fill="${sg.col}" stroke="#08080e" stroke-width="3"/>`;
      // cornice line
      const a2 = persp(VP[0], VP[1], xNear, top + 30, d0), b2 = persp(VP[0], VP[1], xNear, top + 30, d1);
      s += `<path d="M${a2[0]} ${a2[1]} L${b2[0]} ${b2[1]}" stroke="#0a0a14" stroke-width="4" opacity=".7"/>`;
      // windows
      const cols = Math.max(2, Math.round(sg.len * 4));
      for (let r = 0; ; r++) {
        const y1 = top + 90 + r * 170, y2 = y1 + 100;
        if (y2 > ground - 160) break;
        for (let k = 0; k < cols; k++) {
          const da = d0 + (k + 0.25) / cols * sg.len, db = d0 + (k + 0.7) / cols * sg.len;
          const p1 = persp(VP[0], VP[1], xNear, y1, da), p2 = persp(VP[0], VP[1], xNear, y1, db);
          const p3 = persp(VP[0], VP[1], xNear, y2, db), p4 = persp(VP[0], VP[1], xNear, y2, da);
          const h = hash(seed + si * 131 + r * 17 + k * 3);
          const lit = h > 0.62;
          const warm = h > 0.86 ? '#f0c768' : '#e3a94e';
          s += `<path d="${quad(p1, p2, p3, p4)}" fill="${lit ? warm : '#1d1e36'}" ${lit ? 'class="i_win" filter="url(#i_glow)"' : ''} stroke="#07070d" stroke-width="2"/>`;
        }
      }
      d0 = d1;
    });
    return s;
  }

  function farCity() {
    let s = '';
    for (let i = 0; i < 26; i++) {
      const x = 380 + i * 15 + hash(i) * 10, h = 40 + hash(i + 9) * 120;
      s += `<rect x="${x}" y="${VP[1] + 40 - h}" width="${12 + hash(i + 3) * 14}" height="${h}" fill="#1a1830"/>`;
      if (hash(i + 44) > 0.5) s += `<rect x="${x + 4}" y="${VP[1] + 50 - h}" width="3" height="4" fill="#e3a94e" opacity=".8"/>`;
    }
    return s;
  }

  function ground() {
    const L0 = persp(VP[0], VP[1], -260, 1580, 0), R0 = persp(VP[0], VP[1], 1360, 1580, 0);
    let s = `<defs><linearGradient id="i_gr" x1="0" y1="${VP[1]}" x2="0" y2="1920" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b2546"/><stop offset=".4" stop-color="#1a1829"/><stop offset="1" stop-color="#0d0c15"/></linearGradient></defs>`;
    s += `<path d="M${VP[0]} ${VP[1] + 40} L${R0[0] + 600} 2400 L${L0[0] - 600} 2400Z" fill="url(#i_gr)"/>`;
    // sidewalk curbs + road dashes converging to the VP
    for (const xn of [-60, 1180]) {
      const a = persp(VP[0], VP[1], xn, 1700, 0), b = persp(VP[0], VP[1], xn, 1700, 30);
      s += `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="#3b3658" stroke-width="5" opacity=".7"/>`;
    }
    for (let k = 0; k < 9; k++) {
      const d1 = k * 0.7 + 0.2, d2 = d1 + 0.32;
      const a = persp(VP[0], VP[1], 560, 2100, d1), b = persp(VP[0], VP[1], 560, 2100, d2);
      const w = 12 / (1 + d1);
      s += `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="#8a86a0" stroke-width="${w}" opacity=".35"/>`;
    }
    // wet reflections (warm streaks)
    for (let i = 0; i < 26; i++) {
      const x = hash(i * 9) * 1080, y = 1380 + hash(i * 4) * 500, h = 60 + hash(i) * 200;
      s += `<rect x="${x}" y="${y}" width="${4 + hash(i + 2) * 10}" height="${h}" fill="${hash(i + 5) > 0.5 ? '#e3a94e' : '#7f6bb0'}" opacity="${0.06 + hash(i + 7) * 0.1}" filter="url(#i_blur8)"/>`;
    }
    return s;
  }

  function lampPost(x, y) {
    return `<g id="i_lamp">
      <rect x="${x - 7}" y="${y}" width="14" height="${1700 - y}" fill="#14131c" stroke="#08080e" stroke-width="3"/>
      <path d="M${x} ${y} Q${x} ${y - 70} ${x - 60} ${y - 70}" fill="none" stroke="#14131c" stroke-width="12"/>
      <path d="M${x - 90} ${y - 62} L${x - 30} ${y - 62} L${x - 40} ${y - 40} L${x - 80} ${y - 40}Z" fill="#1c1b26" stroke="#08080e" stroke-width="3"/>
      <ellipse cx="${x - 60}" cy="${y - 38}" rx="20" ry="7" fill="#ffe2a0" class="i_bulb"/>
      <path class="i_cone" d="M${x - 78} ${y - 38} L${x - 42} ${y - 38} L${x + 120} 1720 L${x - 240} 1720Z" fill="url(#i_cone)" opacity=".5"/>
    </g>`;
  }

  // Morris column
  function column() {
    const cx = 640, x0 = 430, x1 = 850, yTop = 562, yBot = 1622;
    let s = `<defs>
      <linearGradient id="i_cyl" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".72"/><stop offset=".3" stop-color="#000" stop-opacity=".05"/><stop offset=".42" stop-color="#fff" stop-opacity=".07"/><stop offset=".7" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient>
      <linearGradient id="i_green" x1="0" x2="1"><stop offset="0" stop-color="#16231c"/><stop offset=".38" stop-color="#3d5a49"/><stop offset="1" stop-color="#121c17"/></linearGradient>
      <clipPath id="i_body"><rect x="${x0}" y="${yTop}" width="${x1 - x0}" height="${yBot - yTop}"/></clipPath>
    </defs>`;
    s += `<ellipse cx="${cx}" cy="1696" rx="290" ry="34" fill="#000" opacity=".55" filter="url(#i_blur8)"/>`;
    // body
    s += `<rect x="${x0}" y="${yTop}" width="${x1 - x0}" height="${yBot - yTop}" fill="url(#i_green)" stroke="#07070d" stroke-width="5"/>`;
    s += `<g clip-path="url(#i_body)">`;
    // old faded posters (always there)
    s += oldPoster(448, 600, 380, 470, '#4a4560', -1.5, 'АФИША', 1);
    s += oldPoster(442, 1090, 196, 250, '#5a3a48', 2, 'КОНЦЕРТ', 2);
    s += oldPoster(632, 1076, 206, 270, '#3c4c66', -2.5, 'РИГА', 3);
    s += oldPoster(456, 1360, 360, 220, '#6a5a3a', 1, 'ВЕЧЕР МУЗЫКИ', 4);
    s += `<g id="i_ingot"></g><g id="i_poster"></g>`;
    s += `</g>`;
    s += `<rect id="i_cylsh" x="${x0}" y="${yTop}" width="${x1 - x0}" height="${yBot - yTop}" fill="url(#i_cyl)" pointer-events="none"/>`;
    // base
    s += `<path d="M${x0 - 22} ${yBot} L${x1 + 22} ${yBot} L${x1 + 22} ${yBot + 70} L${x0 - 22} ${yBot + 70}Z" fill="url(#i_green)" stroke="#07070d" stroke-width="5"/>`;
    s += `<path d="M${x0 - 22} ${yBot + 22} L${x1 + 22} ${yBot + 22}" stroke="#07070d" stroke-width="4"/>`;
    // cap ring + dome + finial
    s += `<path d="M${x0 - 36} ${yTop - 34} L${x1 + 36} ${yTop - 34} L${x1 + 30} ${yTop + 6} L${x0 - 30} ${yTop + 6}Z" fill="url(#i_green)" stroke="#07070d" stroke-width="5"/>`;
    s += `<path d="M${x0 - 14} ${yTop - 34} Q${x0 + 10} ${yTop - 150} ${cx} ${yTop - 158} Q${x1 - 10} ${yTop - 150} ${x1 + 14} ${yTop - 34}Z" fill="url(#i_green)" stroke="#07070d" stroke-width="5"/>`;
    s += `<path d="M${x0 + 40} ${yTop - 60} Q${x0 + 90} ${yTop - 130} ${cx - 40} ${yTop - 146}" fill="none" stroke="#7fa48c" stroke-width="7" opacity=".35" stroke-linecap="round"/>`;
    s += `<circle cx="${cx}" cy="${yTop - 170}" r="16" fill="#3d5a49" stroke="#07070d" stroke-width="4"/>`;
    s += `<rect x="${x0 - 36}" y="${yTop - 34}" width="${x1 - x0 + 72}" height="40" fill="url(#i_cyl)"/>`;
    return s;
  }

  function oldPoster(x, y, w, h, col, rot, title, seed) {
    let s = `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})" opacity=".85">`;
    s += `<path d="M${x} ${y + 6} L${x + w * 0.3} ${y} L${x + w * 0.7} ${y + 4} L${x + w} ${y + 1} L${x + w - 3} ${y + h} L${x + w * 0.6} ${y + h - 8} L${x + w * 0.25} ${y + h - 2} L${x + 2} ${y + h - 6}Z" fill="${col}" stroke="#0b0a12" stroke-width="3"/>`;
    s += `<text x="${x + w / 2}" y="${y + Math.min(80, h * 0.3)}" font-family="Oswald" font-weight="700" font-size="${Math.min(56, w / 5)}" text-anchor="middle" fill="#e9e1cf" opacity=".55">${title}</text>`;
    for (let i = 0; i < 4; i++) s += `<rect x="${x + 24}" y="${y + h * 0.45 + i * 22}" width="${(w - 48) * (0.5 + hash(seed * 10 + i) * 0.5)}" height="9" fill="#e9e1cf" opacity=".22"/>`;
    // tear on corner
    s += `<path d="M${x + w - 70} ${y + h} L${x + w} ${y + h - 90} L${x + w} ${y + h}Z" fill="#26362c"/>`;
    return s + `</g>`;
  }

  // Hero poster content (x 455..825, y 598..1050)
  const PX = 452, PY = 596, PW = 376, PH = 460;
  function heroPoster(k, rigaMix, t) {
    const unroll = easeOut(clamp(k));
    if (unroll <= 0) return '';
    const h = PH * unroll;
    let s = `<defs>
      <clipPath id="i_pclip"><rect x="${PX}" y="${PY}" width="${PW}" height="${h}"/></clipPath>
      <linearGradient id="i_pbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0c12"/><stop offset=".6" stop-color="#5c1219"/><stop offset="1" stop-color="#1a070b"/></linearGradient>
      <pattern id="i_dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.4" fill="#e2322b" opacity=".35"/></pattern>
    </defs>`;
    s += `<g clip-path="url(#i_pclip)">`;
    s += `<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" fill="url(#i_pbg)" stroke="#0b0a12" stroke-width="4"/>`;
    s += `<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" fill="url(#i_dots)"/>`;
    // sun-burst behind portrait
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * 0.15; s += `<path d="M${PX + PW / 2} ${PY + 270} L${PX + PW / 2 + Math.cos(a) * 400} ${PY + 270 + Math.sin(a) * 400} L${PX + PW / 2 + Math.cos(a + 0.12) * 400} ${PY + 270 + Math.sin(a + 0.12) * 400}Z" fill="#e2322b" opacity=".13"/>`; }
    s += `<g opacity="${1 - rigaMix}"><g transform="translate(${PX + PW / 2} ${PY + 1075}) scale(.86)">${Platina.head({ expr: 'smirk' })}</g></g>`;
    s += `<g opacity="${1 - rigaMix}">`;
    s += `<rect x="${PX}" y="${PY}" width="${PW}" height="88" fill="#0d0c12" opacity=".75"/>`;
    s += `<text x="${PX + PW / 2}" y="${PY + 70}" font-family="Oswald" font-weight="700" font-size="70" text-anchor="middle" fill="#f4efe4" letter-spacing="2">ПЛАТИНА</text>`;
    s += `<rect x="${PX + 70}" y="${PY + PH - 62}" width="${PW - 140}" height="40" fill="#f2cf5b" stroke="#0b0a12" stroke-width="3" transform="rotate(-2 ${PX + PW / 2} ${PY + PH - 42})"/>`;
    s += `<text x="${PX + PW / 2}" y="${PY + PH - 31}" font-family="Oswald" font-weight="700" font-size="27" text-anchor="middle" fill="#0d0c12" transform="rotate(-2 ${PX + PW / 2} ${PY + PH - 42})">ROBERTS PLAUDIS</text>`;
    s += `</g>`;
    if (rigaMix > 0) s += `<g opacity="${rigaMix}">${riga(PX, PY, PW, PH, t)}</g>`;
    // paper crease
    s += `<path d="M${PX} ${PY + PH * 0.52} L${PX + PW} ${PY + PH * 0.5}" stroke="#fff" stroke-width="2" opacity="${0.12 * (1 - rigaMix)}"/>`;
    s += `</g>`;
    // curling edge while unrolling
    if (unroll < 1) s += `<path d="M${PX} ${PY + h} Q${PX + PW / 2} ${PY + h + 26} ${PX + PW} ${PY + h} L${PX + PW} ${PY + h - 22} Q${PX + PW / 2} ${PY + h + 4} ${PX} ${PY + h - 22}Z" fill="#e9dcc4" stroke="#0b0a12" stroke-width="3"/>`;
    // glue/tape corners
    s += `<rect x="${PX - 12}" y="${PY - 10}" width="64" height="22" fill="#e9dcc4" opacity=".75" transform="rotate(-28 ${PX + 20} ${PY})"/><rect x="${PX + PW - 52}" y="${PY - 10}" width="64" height="22" fill="#e9dcc4" opacity=".75" transform="rotate(28 ${PX + PW - 20} ${PY})"/>`;
    return s;
  }

  // «не драгоценный металл» — a platinum-ingot poster that gets crossed out, then covered by the hero poster
  function ingotPoster(t) {
    const k = backOut(prog(t, T.ingot, T.ingot + 0.3)), x = PX + PW / 2, y = PY + PH / 2;
    let s = `<g transform="translate(${x} ${y}) scale(${0.6 + 0.4 * k}) translate(${-x} ${-y})" opacity="${clamp(k * 3)}">`;
    s += `<defs><linearGradient id="i_met" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".45" stop-color="#a7adb9"/><stop offset=".55" stop-color="#e6e9ef"/><stop offset="1" stop-color="#7c8290"/></linearGradient></defs>`;
    s += `<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" fill="#2a2f3c" stroke="#0b0a12" stroke-width="4"/>`;
    s += `<path d="M${x - 130} ${y + 70} L${x + 130} ${y + 70} L${x + 96} ${y - 30} L${x - 96} ${y - 30}Z" fill="url(#i_met)" stroke="#0b0a12" stroke-width="5"/>`;
    s += `<path d="M${x - 96} ${y - 30} L${x + 96} ${y - 30} L${x + 80} ${y - 60} L${x - 80} ${y - 60}Z" fill="#eef1f6" stroke="#0b0a12" stroke-width="5"/>`;
    s += `<text x="${x}" y="${y + 46}" font-family="Oswald" font-weight="700" font-size="64" text-anchor="middle" fill="#4a505c">Pt</text>`;
    const sh = ((t - T.ingot) * 1.3) % 1.6; // moving shine
    s += `<path d="M${x - 140 + sh * 260} ${y + 70} l40 0 l-30 -130 l-30 0Z" fill="#fff" opacity=".55"/>`;
    s += `<text x="${x}" y="${PY + 80}" font-family="Oswald" font-weight="700" font-size="54" text-anchor="middle" fill="#d9dde6">ПЛАТИНА</text>`;
    s += `<text x="${x}" y="${PY + 120}" font-family="Oswald" font-weight="500" font-size="26" text-anchor="middle" fill="#9aa1ae">ДРАГОЦЕННЫЙ МЕТАЛЛ · 78</text>`;
    // red X stamp on «металл»
    const xk = easeOut(prog(t, 5.05, 5.25));
    if (xk > 0) s += `<g opacity="${xk}" transform="translate(${x} ${y + 30}) scale(${lerp(1.6, 1, xk)}) rotate(-8)"><path d="M-130 -130 L130 130 M130 -130 L-130 130" stroke="#e2322b" stroke-width="30" stroke-linecap="round"/></g>`;
    return s + '</g>';
  }

  // Riga old town at dawn — the poster "becomes" scene 2
  function riga(x, y, w, h, t) {
    const by = y + h * 0.84; // roofline base
    let s = `<defs><linearGradient id="i_rsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#191a3a"/><stop offset=".55" stop-color="#5a3a62"/><stop offset=".85" stop-color="#d9775a"/><stop offset="1" stop-color="#f2b860"/></linearGradient></defs>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#i_rsky)"/>`;
    s += `<circle cx="${x + w * 0.64}" cy="${by - 70}" r="30" filter="url(#i_glow)" fill="#f6cf6a" opacity=".85"/>`;
    // back rooftops
    s += `<path d="M${x} ${by} L${x} ${by - 70} L${x + 30} ${by - 100} L${x + 60} ${by - 70} L${x + 90} ${by - 70} L${x + 110} ${by - 120} L${x + 130} ${by - 70} L${x + 240} ${by - 80} L${x + 262} ${by - 130} L${x + 284} ${by - 80} L${x + w} ${by - 90} L${x + w} ${by}Z" fill="#2b2140"/>`;
    // St. Peter's spire (tiered)
    const sx = x + w * 0.42;
    s += `<path d="M${sx - 26} ${by} L${sx - 26} ${by - 150} L${sx - 16} ${by - 170} L${sx - 16} ${by - 210} Q${sx - 22} ${by - 226} ${sx - 10} ${by - 236} L${sx - 8} ${by - 270} Q${sx - 14} ${by - 282} ${sx - 4} ${by - 292} L${sx} ${by - 360} L${sx + 4} ${by - 292} Q${sx + 14} ${by - 282} ${sx + 8} ${by - 270} L${sx + 10} ${by - 236} Q${sx + 22} ${by - 226} ${sx + 16} ${by - 210} L${sx + 16} ${by - 170} L${sx + 26} ${by - 150} L${sx + 26} ${by}Z" fill="#140f22" stroke="#0b0a12" stroke-width="2"/>`;
    s += `<path d="M${sx} ${by - 360} L${sx} ${by - 384}" stroke="#e3a94e" stroke-width="2.5"/><circle cx="${sx}" cy="${by - 368}" r="3.5" fill="#e3a94e"/><path d="M${sx - 6} ${by - 384} Q${sx} ${by - 394} ${sx + 7} ${by - 386} L${sx + 9} ${by - 380} L${sx - 6} ${by - 380}Z" fill="#e3a94e"/>`;
    // Dom cathedral tower
    const dx = x + w * 0.78;
    s += `<path d="M${dx - 22} ${by} L${dx - 22} ${by - 150} L${dx - 14} ${by - 160} Q${dx} ${by - 200} ${dx + 14} ${by - 160} L${dx + 22} ${by - 150} L${dx + 22} ${by}Z" fill="#171127"/>`;
    // front gabled houses
    let hx = x - 10;
    for (let i = 0; hx < x + w; i++) {
      const hw = 40 + hash(i + 70) * 26, hh = 34 + hash(i + 80) * 34;
      s += `<path d="M${hx} ${y + h} L${hx} ${by + 40 - hh} L${hx + hw / 2} ${by + 10 - hh - 26} L${hx + hw} ${by + 40 - hh} L${hx + hw} ${y + h}Z" fill="${i % 2 ? '#0f0c19' : '#161226'}" stroke="#0b0a12" stroke-width="2"/>`;
      for (let r = 0; r < 3; r++) for (const q of [-1, 1]) if (hash(i * 7 + r * 3 + q) > 0.5) s += `<rect x="${hx + hw / 2 - 5 + q * 10}" y="${by + 52 - hh + r * 26}" width="8" height="12" fill="#f0c768"/>`;
      hx += hw;
    }
    return s;
  }

  // ---------- build ----------
  let root, el = {};
  function init(stage) {
    root = document.createElement('div');
    root.className = 'scene';
    root.innerHTML = `
      <svg class="layer" viewBox="0 0 1080 1920" width="1080" height="1920">
        <defs>
          <filter id="i_glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id="i_blur8"><feGaussianBlur stdDeviation="8"/></filter>
          <filter id="i_blur3"><feGaussianBlur stdDeviation="3"/></filter>
          <filter id="i_boil" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence id="i_turb" type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="1"/><feDisplacementMap id="i_disp" in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
          <linearGradient id="i_cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
          <radialGradient id="i_vig" cx="540" cy="900" r="1250" gradientUnits="userSpaceOnUse"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient>
        </defs>
        <g id="i_far">${sky()}${farCity()}</g>
        <g id="i_mid">${ground()}${wall(-260, -1, [{ len: 1.2, top: -500, col: '#1b1a2e' }, { len: 1.5, top: -200, col: '#211d36' }, { len: 2.5, top: -380, col: '#18182a' }, { len: 4, top: 0, col: '#1f1b33' }], 11)}${wall(1340, 1, [{ len: 1.4, top: 200, col: '#1d1a31' }, { len: 1.8, top: -100, col: '#18172a' }, { len: 4, top: 150, col: '#201c35' }], 47)}${lampPost(985, 1010)}</g>
        <g id="i_colwrap"><g id="i_refl" opacity=".16" filter="url(#i_blur3)"></g><g id="i_col" filter="url(#i_boil)">${column()}</g></g>
        <g id="i_charwrap"><ellipse cx="210" cy="1702" rx="170" ry="26" fill="#000" opacity=".55" filter="url(#i_blur8)"/><g id="i_char" filter="url(#i_boil)"></g></g>
        <rect id="i_grade" x="-500" y="-500" width="2080" height="2920" fill="url(#i_vig)"/>
      </svg>
      <canvas class="layer" id="i_rain" width="1080" height="1920"></canvas>
      <div class="layer" id="i_flash" style="background:#fff;opacity:0"></div>`;
    stage.appendChild(root);
    el = {
      far: root.querySelector('#i_far'), mid: root.querySelector('#i_mid'), colwrap: root.querySelector('#i_colwrap'),
      col: root.querySelector('#i_col'), refl: root.querySelector('#i_refl'), charwrap: root.querySelector('#i_charwrap'), char: root.querySelector('#i_char'),
      poster: root.querySelector('#i_poster'), ingot: root.querySelector('#i_ingot'), rain: root.querySelector('#i_rain').getContext('2d'), flash: root.querySelector('#i_flash'),
      turb: root.querySelector('#i_turb'), disp: root.querySelector('#i_disp'), cone: root.querySelector('.i_cone'), bulb: root.querySelector('.i_bulb'),
      grade: root.querySelector('#i_grade'), cylsh: root.querySelector('#i_cylsh'),
    };
    el.refl.innerHTML = `<use href="#i_col" transform="translate(0 3392) scale(1 -1)"/>`;
  }

  // ---------- per-frame ----------
  function cam(t) {
    // base drift
    let s = lerp(1.0, 1.045, easeInOut(prog(t, 0, T.pushStart)));
    let fx = 560, fy = 960;
    // final push into the poster
    const pk = easeIn(prog(t, T.pushStart, T.pushEnd));
    const fk = easeInOut(prog(t, T.pushStart, T.pushEnd));
    s = s * Math.pow(4.3 / 1.045, pk);
    fx = lerp(fx, 640, fk); fy = lerp(fy, 826, fk);
    s *= 1 + 0.004 * Math.max(0, t - T.pushEnd); // keep creeping after the push
    // impact shakes
    let sx = 0, sy = 0;
    for (const [t0, amp] of [[T.title, 22], [T.poster + 0.25, 9], [T.sub, 6], [5.05, 5]]) {
      const k = t - t0;
      if (k > 0 && k < 0.45) { const a = amp * Math.exp(-k * 9); sx += Math.sin(k * 90) * a; sy += Math.cos(k * 77) * a; }
    }
    return { s, fx, fy, sx, sy };
  }
  const tf = (c, par) => {
    const s = 1 + (c.s - 1) * par;
    return `translate(${540 + c.sx} ${960 + c.sy}) scale(${s}) translate(${-c.fx} ${-c.fy})`;
  };

  function charState(t) {
    const st = { breathe: (Math.sin(t * Math.PI * 2 / 3.2) + 1) / 2, expr: 'neutral', look: 0, blink: 0, headTilt: 0, headBob: 0 };
    for (const b of [1.1, 7.2, 9.1]) { const k = (t - b) / 0.16; if (k > 0 && k < 1) st.blink = 1 - Math.abs(k * 2 - 1); }
    if (t >= T.title && t < T.no) {
      st.expr = 'surprised';
      const k = t - T.title; st.headBob = -16 * Math.exp(-k * 6) * Math.cos(k * 18);
    } else if (t >= T.no && t < T.ingot) {
      // «Нет…» — shakes his head
      const k = t - T.no; st.headTilt = 7 * Math.sin(k * Math.PI * 5) * Math.exp(-k * 1.5); st.expr = 'smirk'; st.blink = k < 0.5 ? 0.6 : 0;
    } else if (t >= T.ingot && t < T.sub - 0.2) {
      st.look = easeOut(prog(t, T.ingot, T.ingot + 0.3)); st.headTilt = 4 * st.look; st.expr = t > T.ingot + 1.0 ? 'neutral' : 'surprised';
    } else if (t >= T.sub - 0.2) {
      st.look = 1 - easeOut(prog(t, T.sub - 0.2, T.sub + 0.2)); st.headTilt = 4 * st.look; st.expr = 'smirk';
    }
    return st;
  }

  function update(t) {
    const c = cam(t);
    el.far.setAttribute('transform', tf(c, 0.55));
    el.mid.setAttribute('transform', tf(c, 0.85));
    el.colwrap.setAttribute('transform', tf(c, 1));
    // the hero is closer to camera → stronger parallax, slides out to the left during the push
    const cc = Object.assign({}, c); cc.fx = c.fx + 120 * easeIn(prog(t, T.pushStart, T.pushEnd));
    el.charwrap.setAttribute('transform', tf(cc, 1.25));
    el.char.innerHTML = `<g transform="translate(210 1700) scale(.88)">${Platina.draw(charState(t))}</g>`;
    // hand-drawn line boil at 10 fps, compensated for zoom
    el.turb.setAttribute('seed', 1 + Math.floor(t * 10) % 6);
    el.disp.setAttribute('scale', (4 / c.s).toFixed(2));
    // poster: paper slap + unroll
    const pk = prog(t, T.poster, T.poster + 0.32);
    const rigaMix = easeInOut(prog(t, T.rigaStart, T.rigaEnd));
    const rot = pk < 1 ? lerp(-7, 0.8, backOut(pk)) : 0.8;
    const sc = pk < 1 ? lerp(1.18, 1, easeOut(pk)) : 1;
    el.poster.setAttribute('transform', `rotate(${rot} 640 600) translate(640 600) scale(${sc}) translate(-640 -600)`);
    el.poster.innerHTML = heroPoster(pk, rigaMix, t);
    el.ingot.innerHTML = t >= T.ingot && t < T.poster + 0.4 ? ingotPoster(t) : '';
    // lamp flicker
    const fl = (t > 2.6 && t < 2.75) || (t > 8.3 && t < 8.36) ? 0.25 : 1;
    el.cone.setAttribute('opacity', 0.5 * fl); el.bulb.setAttribute('opacity', fl);
    // vignette eases off as we dive into the poster
    el.cylsh.setAttribute('opacity', 1 - rigaMix);
    el.grade.setAttribute('opacity', 1 - 0.6 * prog(t, T.rigaStart, T.rigaEnd));
    // rain (fades out when we're inside the poster)
    const rainA = 0.3 * (1 - prog(t, T.rigaStart, T.rigaEnd));
    L.drawRain(el.rain, t, 1080, 1920, { alpha: rainA, zoom: 1 + (c.s - 1) * 0.15, groundY: 1640 });
    // white flash on the title hit
    const fk = t - T.title;
    el.flash.style.opacity = fk > 0 && fk < 0.25 ? (0.55 * (1 - fk / 0.25)).toFixed(3) : 0;
    root.style.opacity = clamp(t / 0.6);
  }

  window.SCENES = window.SCENES || [];
  window.SCENES.push({ name: 'intro', t0: 0, t1: 11.9, init, update, root: () => root, ownFade: true });
})();
