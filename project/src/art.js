// Reusable hand-drawn props & backgrounds (SVG strings). Same ink/outline language as the character.
(function () {
  const { hash, persp, quad, lerp, clamp } = L;
  const INK = '#0d0c12';
  const S = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const A = {};
  A.INK = INK; A.S = S;

  // common <defs>: boil filter (hand-drawn line wobble), glow, blurs. p = id prefix
  A.defs = (p) => `<defs>
    <filter id="${p}boil" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence class="turb" type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="1"/><feDisplacementMap class="disp" in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="${p}glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${p}bigglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${p}blur8"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="${p}blur3"><feGaussianBlur stdDeviation="3"/></filter>
    <radialGradient id="${p}vig" cx="540" cy="900" r="1250" gradientUnits="userSpaceOnUse"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient>
  </defs>`;
  A.vignette = (p, op = 1) => `<rect x="-500" y="-500" width="2080" height="2920" fill="url(#${p}vig)" opacity="${op}"/>`;
  // update boil seeds in a scene root
  A.boil = (root, t, zoom = 1, amt = 4) => {
    root.querySelectorAll('.turb').forEach((e) => e.setAttribute('seed', 1 + (Math.floor(t * 10) % 6)));
    root.querySelectorAll('.disp').forEach((e) => e.setAttribute('scale', (amt / zoom).toFixed(2)));
  };
  // camera transform: focus point (fx,fy) to screen centre, scale s, parallax factor par
  A.cam = (c, par = 1) => {
    const s = 1 + (c.s - 1) * par;
    return `translate(${540 + (c.sx || 0) * par} ${960 + (c.sy || 0) * par}) scale(${s}) translate(${-c.fx} ${-c.fy})`;
  };
  A.shake = (t, hits) => {
    let sx = 0, sy = 0;
    for (const [t0, amp] of hits) { const k = t - t0; if (k > 0 && k < 0.5) { const a = amp * Math.exp(-k * 9); sx += Math.sin(k * 90) * a; sy += Math.cos(k * 77) * a; } }
    return { sx, sy };
  };

  // ---- perspective street wall
  A.wall = (VP, xNear, segs, seed, opt = {}) => {
    let s = '', d0 = opt.d0 || 0;
    const ground = opt.ground || 1580, litP = opt.lit ?? 0.62;
    segs.forEach((sg, si) => {
      const d1 = d0 + sg.len, top = sg.top;
      const a = persp(VP[0], VP[1], xNear, top, d0), b = persp(VP[0], VP[1], xNear, top, d1);
      const c = persp(VP[0], VP[1], xNear, ground, d1), d = persp(VP[0], VP[1], xNear, ground, d0);
      s += `<path d="${quad(a, b, c, d)}" fill="${sg.col}" stroke="#08080e" stroke-width="3"/>`;
      const cols = Math.max(2, Math.round(sg.len * 4));
      for (let r = 0; ; r++) {
        const y1 = top + 90 + r * 170, y2 = y1 + 100;
        if (y2 > ground - 160) break;
        for (let k = 0; k < cols; k++) {
          const da = d0 + (k + 0.25) / cols * sg.len, db = d0 + (k + 0.7) / cols * sg.len;
          const p1 = persp(VP[0], VP[1], xNear, y1, da), p2 = persp(VP[0], VP[1], xNear, y1, db);
          const p3 = persp(VP[0], VP[1], xNear, y2, db), p4 = persp(VP[0], VP[1], xNear, y2, da);
          const h = hash(seed + si * 131 + r * 17 + k * 3), lit = h > litP;
          s += `<path d="${quad(p1, p2, p3, p4)}" fill="${lit ? (h > 0.86 ? '#f0c768' : '#e3a94e') : (opt.dark || '#1d1e36')}" stroke="#07070d" stroke-width="2"/>`;
        }
      }
      d0 = d1;
    });
    return s;
  };

  // ---- Riga-style gabled facade (front-on)
  A.facade = (x, yBase, w, h, col, seed, opt = {}) => {
    const roof = opt.roof || (hash(seed) > 0.5 ? 'gable' : 'step');
    let s = '';
    const top = yBase - h;
    if (roof === 'gable') s += `<path d="M${x} ${yBase} L${x} ${top} L${x + w / 2} ${top - w * 0.45} L${x + w} ${top} L${x + w} ${yBase}Z" fill="${col}" ${S(4)}/>`;
    else {
      const st = w / 6;
      s += `<path d="M${x} ${yBase} L${x} ${top} L${x + st} ${top} L${x + st} ${top - 40} L${x + 2 * st} ${top - 40} L${x + 2 * st} ${top - 80} L${x + 4 * st} ${top - 80} L${x + 4 * st} ${top - 40} L${x + 5 * st} ${top - 40} L${x + 5 * st} ${top} L${x + w} ${top} L${x + w} ${yBase}Z" fill="${col}" ${S(4)}/>`;
    }
    // roof tiles tint
    if (roof === 'gable') s += `<path d="M${x + 12} ${top} L${x + w / 2} ${top - w * 0.45 + 16} L${x + w - 12} ${top}Z" fill="#000" opacity=".12"/>`;
    const cols = Math.max(2, Math.floor(w / 70)), rows = Math.max(1, Math.floor((h - 120) / 120));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const wx = x + (c + 0.5) * (w / cols) - 18, wy = top + 40 + r * 120;
      const lit = hash(seed * 7 + r * 13 + c) > (opt.litP ?? 0.55);
      s += `<rect x="${wx}" y="${wy}" width="36" height="64" rx="${opt.arch ? 16 : 2}" fill="${lit ? '#f0c768' : (opt.winDark || '#26243c')}" ${S(3)}/>`;
      s += `<path d="M${wx + 18} ${wy} L${wx + 18} ${wy + 64} M${wx} ${wy + 30} L${wx + 36} ${wy + 30}" stroke="${INK}" stroke-width="2.5"/>`;
    }
    if (opt.door) s += `<path d="M${x + w / 2 - 30} ${yBase} L${x + w / 2 - 30} ${yBase - 110} Q${x + w / 2} ${yBase - 140} ${x + w / 2 + 30} ${yBase - 110} L${x + w / 2 + 30} ${yBase}Z" fill="#2a1d22" ${S(3)}/>`;
    return s;
  };

  // ---- Riga skyline (St. Peter's spire, Dom tower, rooftops) at width W, base y
  A.rigaSkyline = (cx, by, sc = 1, col = '#140f22') => {
    const sx = cx;
    let s = `<g transform="translate(${cx} ${by}) scale(${sc}) translate(${-cx} ${-by})">`;
    s += `<path d="M${sx - 26} ${by} L${sx - 26} ${by - 150} L${sx - 16} ${by - 170} L${sx - 16} ${by - 210} Q${sx - 22} ${by - 226} ${sx - 10} ${by - 236} L${sx - 8} ${by - 270} Q${sx - 14} ${by - 282} ${sx - 4} ${by - 292} L${sx} ${by - 360} L${sx + 4} ${by - 292} Q${sx + 14} ${by - 282} ${sx + 8} ${by - 270} L${sx + 10} ${by - 236} Q${sx + 22} ${by - 226} ${sx + 16} ${by - 210} L${sx + 16} ${by - 170} L${sx + 26} ${by - 150} L${sx + 26} ${by}Z" fill="${col}" stroke="#0b0a12" stroke-width="2"/>`;
    s += `<path d="M${sx} ${by - 360} L${sx} ${by - 384}" stroke="#e3a94e" stroke-width="2.5"/><circle cx="${sx}" cy="${by - 368}" r="3.5" fill="#e3a94e"/><path d="M${sx - 6} ${by - 384} Q${sx} ${by - 394} ${sx + 7} ${by - 386} L${sx + 9} ${by - 380} L${sx - 6} ${by - 380}Z" fill="#e3a94e"/>`;
    s += `</g>`;
    return s;
  };

  // ---- generic shadow figure (other people – intentionally anonymous silhouettes)
  A.figure = (x, y, sc, col = '#14121c', opt = {}) => {
    const arm = opt.armUp ? `<path d="M40 -330 Q90 -420 70 -520" fill="none" stroke="${col}" stroke-width="44" stroke-linecap="round"/>` : '';
    return `<g transform="translate(${x} ${y}) scale(${sc})">
      <path d="M-70 0 L-62 -240 L62 -240 L70 0Z" fill="${col}"/>
      <path d="M-100 -230 Q-110 -400 -60 -420 Q0 -440 60 -420 Q110 -400 100 -230Z" fill="${col}"/>
      ${arm}
      <ellipse cx="0" cy="-500" rx="72" ry="80" fill="${col}"/>
      <path d="M-80 -500 Q-86 -600 0 -600 Q86 -600 80 -500 Q60 -560 0 -560 Q-60 -560 -80 -500Z" fill="${col}"/>
      ${opt.rim ? `<path d="M60 -560 Q90 -500 70 -440 M100 -380 Q110 -300 98 -230" fill="none" stroke="${opt.rim}" stroke-width="6" stroke-linecap="round" opacity=".8"/>` : ''}
    </g>`;
  };

  // ---- crowd (foreground silhouettes, hands up, phone lights). t animates jumping/waving
  A.crowd = (y0, rows, t, opt = {}) => {
    let s = '';
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * (opt.rowGap || 90), sc = (opt.sc || 1) * (1 + r * 0.35), n = Math.ceil((opt.w || 1200) / (90 * sc)) + 2;
      const col = opt.cols ? opt.cols[r] : ['#2a2340', '#1c182c', '#0f0d18'][r % 3];
      for (let i = 0; i < n; i++) {
        const seed = r * 100 + i;
        const x = (opt.x0 ?? -60) + i * 90 * sc + hash(seed) * 30 * sc;
        const ph = hash(seed + 7) * 6.28, en = opt.energy ?? 1;
        const jump = Math.max(0, Math.sin(t * 2 * Math.PI * (opt.bpm || 140) / 120 + ph)) * 16 * sc * en;
        const yy = y - jump;
        s += `<ellipse cx="${x}" cy="${yy - 70 * sc}" rx="${30 * sc}" ry="${36 * sc}" fill="${col}"/>`;
        s += `<path d="M${x - 52 * sc} ${yy + 200 * sc} Q${x - 56 * sc} ${yy - 20 * sc} ${x} ${yy - 30 * sc} Q${x + 56 * sc} ${yy - 20 * sc} ${x + 52 * sc} ${yy + 200 * sc}Z" fill="${col}"/>`;
        if (hash(seed + 3) > 0.45) {
          const side = hash(seed + 5) > 0.5 ? 1 : -1, wave = Math.sin(t * 5 + ph) * 12 * en;
          const hx = x + side * (40 + wave) * sc, hy = yy - (150 + 30 * hash(seed + 9)) * sc;
          s += `<path d="M${x + side * 30 * sc} ${yy - 10 * sc} L${hx} ${hy}" stroke="${col}" stroke-width="${20 * sc}" stroke-linecap="round"/>`;
          if (hash(seed + 11) > 0.6 && opt.phones !== false) s += `<rect x="${hx - 10 * sc}" y="${hy - 30 * sc}" width="${20 * sc}" height="${34 * sc}" rx="${3 * sc}" fill="#fff6d0" opacity=".9" filter="url(#${opt.p || ''}glow)"/>`;
        }
      }
    }
    return s;
  };

  // ---- sweeping stage spotlight beams
  A.beams = (t, list, op = 0.35) => list.map(([x, y, col, sp, ph, len], i) => {
    const a = Math.sin(t * sp + ph) * 0.45 + Math.PI / 2;
    const L1 = len || 1900, w = 0.12;
    const x1 = x + Math.cos(a - w) * L1, y1 = y + Math.sin(a - w) * L1, x2 = x + Math.cos(a + w) * L1, y2 = y + Math.sin(a + w) * L1;
    return `<path d="M${x} ${y} L${x1} ${y1} L${x2} ${y2}Z" fill="${col}" opacity="${op}" style="mix-blend-mode:screen"/>`;
  }).join('');

  // ---- phone with a play card
  A.phone = (x, y, sc, rot, title, sub, k = 1, p = '') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">
      <rect x="-90" y="-170" width="180" height="340" rx="26" fill="#121118" ${S(5)}/>
      <rect x="-76" y="-150" width="152" height="300" rx="14" fill="#1f1c2c"/>
      <text x="0" y="-100" font-family="Oswald" font-weight="700" font-size="26" text-anchor="middle" fill="#f4efe4">${title}</text>
      <text x="0" y="-62" font-family="Oswald" font-weight="700" font-size="36" text-anchor="middle" fill="#e2322b">${sub}</text>
      <circle cx="0" cy="10" r="38" fill="#e2322b" ${S(3)}/><path d="M-12 -14 L20 10 L-12 34Z" fill="#fff"/>
      <rect x="-60" y="80" width="120" height="8" rx="4" fill="#3a3550"/><rect x="-60" y="80" width="${120 * k}" height="8" rx="4" fill="#e2322b"/>
      <path d="M-40 118 l8 -8 a8 8 0 0 1 12 12 l-20 18 l-20 -18 a8 8 0 0 1 12 -12z" fill="#e2322b" transform="translate(40 0)"/>
    </g>`;

  // ---- vinyl record
  A.vinyl = (x, y, r, rot, label, labelCol = '#e2322b', title = '') => {
    let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="${r}" fill="#0e0d14" ${S(5)}/>`;
    for (let k = 0.5; k < 0.97; k += 0.07) s += `<circle r="${r * k}" fill="none" stroke="#2a2836" stroke-width="2"/>`;
    s += `<path d="M${-r * 0.7} ${-r * 0.3} A${r * 0.76} ${r * 0.76} 0 0 1 ${-r * 0.2} ${-r * 0.74}" fill="none" stroke="#fff" stroke-width="6" opacity=".18"/>`;
    s += `<circle r="${r * 0.36}" fill="${labelCol}" ${S(3)}/><circle r="${r * 0.04}" fill="#0e0d14"/>`;
    if (title) s += `<text y="${-r * 0.12}" font-family="Oswald" font-weight="700" font-size="${r * 0.1}" text-anchor="middle" fill="#f4efe4">${title}</text>`;
    if (label) s += `<text y="${r * 0.2}" font-family="Oswald" font-weight="700" font-size="${r * 0.075}" text-anchor="middle" fill="#0e0d14">${label}</text>`;
    return s + '</g>';
  };

  // ---- studio props
  A.monitor = (x, y, w, h, screen) => `<g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#1a1922" ${S(5)}/>
      <rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" rx="4" fill="#101425"/>
      ${screen || ''}
      <path d="M${x + w / 2 - 20} ${y + h} L${x + w / 2 - 30} ${y + h + 50} L${x + w / 2 + 30} ${y + h + 50} L${x + w / 2 + 20} ${y + h}Z" fill="#1a1922" ${S(4)}/>
    </g>`;
  A.daw = (x, y, w, h, t, playX) => {
    // little DAW: coloured clips + moving playhead
    let s = `<g>`;
    const cols = ['#e2322b', '#f2cf5b', '#6a8fd8', '#8bd17c'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      if (hash(r * 10 + k) < 0.3) continue;
      const cx = x + 10 + k * (w - 20) / 6, cy = y + 16 + r * (h - 30) / 4;
      s += `<rect x="${cx}" y="${cy}" width="${(w - 20) / 6 - 6}" height="${(h - 30) / 4 - 8}" rx="3" fill="${cols[r]}" opacity=".85"/>`;
      for (let q = 0; q < 6; q++) s += `<rect x="${cx + 4 + q * ((w - 20) / 6 - 14) / 6}" y="${cy + (h - 30) / 8 - 4 - hash(r + k + q) * 10}" width="3" height="${8 + hash(r * k + q) * 20}" fill="#000" opacity=".35"/>`;
    }
    const px = x + 10 + ((playX ?? t * 0.25) % 1) * (w - 20);
    s += `<path d="M${px} ${y + 6} L${px} ${y + h - 6}" stroke="#fff" stroke-width="3"/>`;
    return s + `</g>`;
  };
  A.micStand = (x, y, h, pop = true) => `<g>
      <path d="M${x - 70} ${y} L${x} ${y - 30} L${x + 70} ${y}" fill="none" ${S(8)}/>
      <path d="M${x} ${y - 30} L${x} ${y - h}" stroke="${INK}" stroke-width="12"/><path d="M${x} ${y - 30} L${x} ${y - h}" stroke="#3a3a46" stroke-width="6"/>
      <path d="M${x} ${y - h} L${x + 80} ${y - h - 60}" stroke="${INK}" stroke-width="10"/>
      <rect x="${x + 60}" y="${y - h - 150}" width="60" height="110" rx="28" fill="#7d8290" ${S(5)}/>
      <path d="M${x + 66} ${y - h - 120} L${x + 114} ${y - h - 120} M${x + 64} ${y - h - 100} L${x + 116} ${y - h - 100} M${x + 66} ${y - h - 80} L${x + 114} ${y - h - 80}" stroke="#4a4e58" stroke-width="3"/>
      ${pop ? `<circle cx="${x + 30}" cy="${y - h - 110}" r="58" fill="#1a1a22" opacity=".55" ${S(4)}/>` : ''}
    </g>`;
  A.speaker = (x, y, w, h, pulse = 0) => `<g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#16151d" ${S(5)}/>
      <circle cx="${x + w / 2}" cy="${y + h * 0.32}" r="${w * 0.22}" fill="#26252f" ${S(3)}/>
      <circle cx="${x + w / 2}" cy="${y + h * 0.68}" r="${w * 0.34 * (1 + pulse * 0.06)}" fill="#26252f" ${S(3)}/>
      <circle cx="${x + w / 2}" cy="${y + h * 0.68}" r="${w * 0.12}" fill="#0d0c12"/>
    </g>`;
  A.keyboard = (x, y, w) => {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="70" rx="8" fill="#1d1c26" ${S(4)}/>`;
    const n = 16, kw = (w - 20) / n;
    for (let i = 0; i < n; i++) s += `<rect x="${x + 10 + i * kw}" y="${y + 22}" width="${kw - 2}" height="42" fill="#ece6d8" stroke="${INK}" stroke-width="1.5"/>`;
    for (let i = 0; i < n - 1; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) s += `<rect x="${x + 10 + (i + 0.7) * kw}" y="${y + 22}" width="${kw * 0.6}" height="26" fill="${INK}"/>`;
    for (let i = 0; i < 6; i++) s += `<circle cx="${x + 30 + i * 30}" cy="${y + 11}" r="5" fill="#e2322b" opacity="${0.4 + 0.6 * (i % 2)}"/>`;
    return s;
  };
  A.stars = (n, w, h, t, seed = 1, y0 = 0) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = hash(i * 3 + seed) * w, y = y0 + hash(i * 7 + seed) * h, r = 1 + hash(i + seed) * 2.5;
      const tw = 0.5 + 0.5 * Math.sin(t * (1 + hash(i) * 3) + i);
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.3 + 0.6 * tw}"/>`;
    }
    return s;
  };
  // floating music notes
  A.notes = (t, list) => list.map(([x, y, ph, col]) => {
    const k = ((t * 0.5 + ph) % 1);
    const xx = x + Math.sin(k * 6 + ph * 9) * 30, yy = y - k * 260;
    return `<g transform="translate(${xx} ${yy}) rotate(${Math.sin(k * 5) * 15})" opacity="${Math.sin(k * Math.PI)}"><ellipse cx="0" cy="0" rx="16" ry="12" fill="${col}" ${S(3)} transform="rotate(-20)"/><path d="M14 -4 L14 -60 L40 -50" fill="none" ${S(5)}/></g>`;
  }).join('');
  // sound waves around a point
  A.waves = (x, y, t, col = '#e2322b', n = 4) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const k = ((t * 0.9 + i / n) % 1), r = 60 + k * 340;
      s += `<path d="M${x + r * Math.cos(-0.6)} ${y + r * Math.sin(-0.6)} A${r} ${r} 0 0 1 ${x + r * Math.cos(0.6)} ${y + r * Math.sin(0.6)}" fill="none" stroke="${col}" stroke-width="${10 * (1 - k) + 2}" stroke-linecap="round" opacity="${1 - k}"/>`;
    }
    return s;
  };
  // poster on a wall
  A.poster = (x, y, w, h, rot, bg, title, sub, sub2) => `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}" ${S(4)}/>
      <text x="${x + w / 2}" y="${y + h * 0.3}" font-family="Oswald" font-weight="700" font-size="${Math.min(w / 4.5, 70)}" text-anchor="middle" fill="#f4efe4">${title || ''}</text>
      <text x="${x + w / 2}" y="${y + h * 0.48}" font-family="Oswald" font-weight="700" font-size="${Math.min(w / 6, 46)}" text-anchor="middle" fill="#f2cf5b">${sub || ''}</text>
      ${sub2 ? `<text x="${x + w / 2}" y="${y + h * 0.62}" font-family="Oswald" font-weight="500" font-size="${Math.min(w / 9, 30)}" text-anchor="middle" fill="#f4efe4" opacity=".8">${sub2}</text>` : ''}
      <rect x="${x + w / 2 - 30}" y="${y - 10}" width="60" height="22" fill="#e9dcc4" opacity=".75" transform="rotate(-4 ${x + w / 2} ${y})"/>
    </g>`;

  window.ART = A;
})();
