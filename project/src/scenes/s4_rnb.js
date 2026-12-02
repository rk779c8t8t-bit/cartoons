// СЦЕНА 4 — РНБ КЛУБ И РЕЛИЗЫ (37.4–58.1). Five short animated vignettes cut with paper swipes:
// a) РНБ КЛУБ neon + crew silhouettes  b) «СЛАДКИХ СНОВ» moon & spinning record  c) ОПИАТЫ КРУГ ring
// d) SOSA MUZIK flying phones  e) style: recording booth (melodic trap, manner, ad-libs, slang).
(function () {
  const { lerp, prog, clamp, easeOut, easeIn, easeInOut, backOut, hash } = L;
  const T = TIMINGS.rnb, A = ART;
  const BPM = 140, beat = (t) => t * BPM / 60;
  const pulse = (t) => Math.pow(Math.max(0, Math.cos(beat(t) * Math.PI)), 12);

  function mk(name, t0, t1, p, build, upd) {
    let root;
    SCENES.push({
      name, t0, t1, init(stage) { root = document.createElement('div'); root.className = 'scene'; root.innerHTML = `<svg class="layer" viewBox="0 0 1080 1920">${A.defs(p)}${build()}${A.vignette(p, 0.9)}</svg>`; stage.appendChild(root); },
      update(t) { upd(t, root, (id) => root.querySelector('#' + p + id)); }, root: () => root,
    });
  }

  // ---------- a) РНБ КЛУБ ----------
  mk('rnb_club', 37.4, T.sweetStart, 'ra_', () => {
    let s = `<rect x="-400" y="-400" width="1880" height="2720" fill="#24141c"/>`;
    for (let r = 0; r < 40; r++) for (let k = 0; k < 14; k++) {
      const x = -200 + k * 110 + (r % 2) * 55, y = -200 + r * 56;
      s += `<rect x="${x}" y="${y}" width="104" height="50" fill="${hash(r * 14 + k) > 0.5 ? '#3a2028' : '#331c24'}" stroke="#1a0e14" stroke-width="4"/>`;
    }
    s += `<g id="ra_cam"><g id="ra_neon"></g>
      <rect x="-400" y="1560" width="1880" height="800" fill="#120a10"/>
      <ellipse cx="540" cy="1600" rx="700" ry="60" fill="#e2322b" opacity=".18" filter="url(#ra_blur8)"/>
      <g id="ra_crew"></g></g>
      <rect id="ra_haze" x="-400" y="-400" width="1880" height="2720" fill="#e2322b" opacity=".08" style="mix-blend-mode:screen"/>`;
    return s;
  }, (t, root, $) => {
    const on = t > T.club - 0.4 ? (t < T.club - 0.25 || (t > T.club - 0.15 && t < T.club - 0.05) || t > T.club ? 1 : 0.15) : 0.08;
    const fl = on * (0.92 + 0.08 * Math.sin(t * 50));
    $('neon').innerHTML = `<g transform="translate(540 640) rotate(-3) scale(.78)" opacity="${0.25 + 0.75 * fl}">
      <rect x="-380" y="-200" width="760" height="380" rx="30" fill="none" stroke="#f4efe4" stroke-width="10" filter="url(#ra_bigglow)" opacity="${fl}"/>
      <text x="0" y="-10" font-family="Oswald" font-weight="700" font-size="200" text-anchor="middle" fill="none" stroke="#ff3b33" stroke-width="12" filter="url(#ra_bigglow)">РНБ</text>
      <text x="0" y="-10" font-family="Oswald" font-weight="700" font-size="200" text-anchor="middle" fill="none" stroke="#ffd0cc" stroke-width="4">РНБ</text>
      <text x="0" y="140" font-family="Oswald" font-weight="700" font-size="120" text-anchor="middle" fill="none" stroke="#f2cf5b" stroke-width="9" filter="url(#ra_bigglow)">КЛУБ</text>
      <text x="0" y="140" font-family="Oswald" font-weight="700" font-size="120" text-anchor="middle" fill="none" stroke="#fff3c4" stroke-width="3">КЛУБ</text></g>`;
    const b = (i) => -Math.abs(Math.sin(beat(t) * Math.PI / 2 + i)) * 10;
    $('crew').innerHTML = A.figure(170, 1640 + b(1), 1.25, '#0f0a12', { rim: '#e2322b' }) + A.figure(900, 1640 + b(2), 1.3, '#0f0a12', { rim: '#e2322b', armUp: t > T.club }) + A.figure(330, 1660 + b(3), 1.1, '#140d16', { rim: '#f2cf5b' }) +
      `<g transform="translate(600 1720) scale(.85)" filter="url(#ra_boil)">${Platina.draw({ pose: 'pockets', expr: t > T.club ? 'smirk' : 'neutral', breathe: (Math.sin(t * 2) + 1) / 2, headBob: b(0) })}</g>`;
    const s = 1.0 + 0.06 * prog(t, 37.4, T.sweetStart);
    $('cam').setAttribute('transform', `translate(540 960) scale(${s}) translate(-540 -960)`);
    $('haze').setAttribute('opacity', 0.06 + 0.1 * fl);
    A.boil(root, t, s);
  });

  // ---------- b) «СЛАДКИХ СНОВ» ----------
  mk('rnb_sweet', T.sweetStart, T.circleStart, 'rb_', () => `
    <defs><linearGradient id="rb_sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0d2a"/><stop offset="1" stop-color="#2a2160"/></linearGradient></defs>
    <rect x="-400" y="-400" width="1880" height="2720" fill="url(#rb_sky)"/>
    <g id="rb_stars"></g>
    <g id="rb_moon"><circle cx="0" cy="0" r="230" fill="#f2e6b8" filter="url(#rb_glow)"/><circle cx="90" cy="-60" r="215" fill="#0f1236"/>
      ${[[-120, 40, 22], [-60, 120, 14], [-150, -60, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d9cc96"/>`).join('')}</g>
    <g id="rb_clouds"></g>
    <g id="rb_hero"></g>
    <g id="rb_vinyl"></g>
    <g id="rb_z"></g>`, (t, root, $) => {
    const k = t - T.sweetStart;
    $('stars').innerHTML = A.stars(90, 1080, 1500, t, 5, 0);
    $('moon').setAttribute('transform', `translate(${620 - k * 8} ${640 + Math.sin(t) * 10})`);
    let cl = '';
    for (let i = 0; i < 6; i++) { const x = ((hash(i) * 1400 + k * (30 + i * 12)) % 1600) - 300, y = 300 + hash(i + 3) * 1300; cl += `<g transform="translate(${x} ${y}) scale(${1 + hash(i + 6)})"><path d="M0 40 Q10 0 60 6 Q90 -30 140 0 Q190 -10 210 30 Q250 34 240 60 L0 60Z" fill="#4a3f88" opacity=".55"/></g>`; }
    $('clouds').innerHTML = cl;
    // hero asleep on a cloud with headphones + anonymous partner silhouette
    const sway = Math.sin(t * 1.5) * 3;
    $('hero').innerHTML = `<g transform="translate(0 ${Math.sin(t * 1.2) * 12})">
      <path d="M80 1500 Q120 1400 260 1420 Q330 1340 450 1400 Q560 1360 640 1430 Q760 1420 760 1520 Q760 1580 80 1580Z" fill="#cfc6f2" ${A.S(6)}/>
      ${A.figure(640, 1480, 0.95, '#151034', { rim: '#8f86d8' })}
      <g transform="translate(330 1490) rotate(${sway} 0 -600) scale(.95)" filter="url(#rb_boil)">${Platina.draw({ expr: 'closed', headphones: true, breathe: (Math.sin(t * 1.6) + 1) / 2, headTilt: 6 })}</g></g>`;
    // vinyl drops in on «Сладких снов»
    const vk = backOut(prog(t, T.sweet - 0.35, T.sweet + 0.05));
    $('vinyl').innerHTML = vk > 0 ? A.vinyl(540, lerp(2400, 1580, vk), 300, t * 140, 'ПЛАТИНА', '#8f86d8', 'СЛАДКИХ СНОВ') : '';
    let z = '';
    for (let i = 0; i < 3; i++) { const q = ((k * 0.6 + i / 3) % 1); z += `<text x="${420 + q * 120}" y="${820 - q * 260}" font-family="Oswald" font-weight="700" font-size="${40 + q * 40}" fill="#f2e6b8" opacity="${Math.sin(q * Math.PI)}">Z</text>`; }
    $('z').innerHTML = z;
    A.boil(root, t, 1);
  });

  // ---------- c) ОПИАТЫ КРУГ ----------
  mk('rnb_circle', T.circleStart, T.sosaStart, 'rc_', () => `
    <defs><radialGradient id="rc_bg" cx="540" cy="1000" r="1100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5c1219"/><stop offset="1" stop-color="#12060a"/></radialGradient></defs>
    <rect x="-400" y="-400" width="1880" height="2720" fill="url(#rc_bg)"/><g id="rc_rays"></g><g id="rc_ring"></g><g id="rc_hero"></g>`, (t, root, $) => {
    const p = pulse(t);
    let r = '';
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + t * 0.4; r += `<path d="M540 1050 L${540 + Math.cos(a) * 1600} ${1050 + Math.sin(a) * 1600} L${540 + Math.cos(a + 0.09) * 1600} ${1050 + Math.sin(a + 0.09) * 1600}Z" fill="#e2322b" opacity=".12"/>`; }
    $('rays').innerHTML = r;
    let ring = '';
    const R = 400 * (1 + p * 0.05);
    for (let i = 0; i < 36; i++) {
      const a0 = i / 36 * Math.PI * 2 + t * (i % 2 ? 0.9 : 0.9), a1 = a0 + Math.PI * 2 / 36 * 0.7;
      ring += `<path d="M${540 + Math.cos(a0) * R} ${1050 + Math.sin(a0) * R} A${R} ${R} 0 0 1 ${540 + Math.cos(a1) * R} ${1050 + Math.sin(a1) * R}" stroke="${i % 3 ? '#e2322b' : '#f4efe4'}" stroke-width="44" fill="none" stroke-linecap="butt"/>`;
    }
    ring += `<circle cx="540" cy="1050" r="${R + 34}" fill="none" stroke="#0d0c12" stroke-width="8"/><circle cx="540" cy="1050" r="${R - 34}" fill="none" stroke="#0d0c12" stroke-width="8"/>`;
    for (let i = 0; i < 3; i++) { const R2 = R + 80 + i * 70 + ((t * 120) % 70); ring += `<circle cx="540" cy="1050" r="${R2}" fill="none" stroke="#e2322b" stroke-width="4" opacity="${0.5 - i * 0.15}"/>`; }
    const k = backOut(prog(t, T.circleStart, T.circleStart + 0.4));
    $('ring').innerHTML = `<g transform="translate(540 1050) scale(${k}) translate(-540 -1050)">${ring}</g>`;
    $('hero').innerHTML = `<g transform="translate(540 ${1050 + 800}) scale(${0.95 * (1 + p * 0.03)})" filter="url(#rc_boil)">${Platina.head({ expr: t > T.circle ? 'smirk' : 'neutral' })}</g>`;
    A.boil(root, t, 1);
  });

  // ---------- d) SOSA MUZIK ----------
  mk('rnb_sosa', T.sosaStart, T.styleStart, 'rd_', () => `
    <defs><radialGradient id="rd_bg" cx="540" cy="1000" r="1100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b2170"/><stop offset="1" stop-color="#100a22"/></radialGradient></defs>
    <rect x="-400" y="-400" width="1880" height="2720" fill="url(#rd_bg)"/><g id="rd_ph"></g>`, (t, root, $) => {
    let s = '';
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t0 = T.sosaStart + i * 0.1, k = easeOut(prog(t, t0, t0 + 0.4));
      const x = 140 + (i % 3) * 400 + (hash(i) - 0.5) * 60, y = 640 + Math.floor(i / 3) * 450 + (hash(i + 4) - 0.5) * 80;
      const fx = x + (hash(i + 9) - 0.5) * 120, fy = lerp(2300, y, k) + Math.sin(t * 3 + i) * 10;
      s += A.phone(fx, fy, i === 4 ? 1.35 : 0.95, (hash(i + 2) - 0.5) * 24 * (1 - k * 0.5), 'ПЛАТИНА', 'SOSA MUZIK', clamp((t - t0) * 0.8));
    }
    $('ph').innerHTML = s;
  });

  // ---------- e) STYLE — recording booth ----------
  mk('rnb_style', T.styleStart, 58.1, 're_', () => {
    let s = `<rect x="-400" y="-400" width="1880" height="2720" fill="#1d1a26"/>`;
    // acoustic foam
    for (let r = 0; r < 26; r++) for (let k = 0; k < 16; k++) {
      const x = -300 + k * 110, y = -300 + r * 110, rot = (r + k) % 2;
      s += `<rect x="${x}" y="${y}" width="104" height="104" fill="#26222f"/>` + (rot ? `<path d="M${x} ${y + 26} L${x + 104} ${y + 26} M${x} ${y + 52} L${x + 104} ${y + 52} M${x} ${y + 78} L${x + 104} ${y + 78}" stroke="#16131d" stroke-width="6"/>` : `<path d="M${x + 26} ${y} L${x + 26} ${y + 104} M${x + 52} ${y} L${x + 52} ${y + 104} M${x + 78} ${y} L${x + 78} ${y + 104}" stroke="#16131d" stroke-width="6"/>`);
    }
    s += `<g id="re_cam">
      <rect x="620" y="420" width="420" height="300" rx="10" fill="#0d0f1c" ${A.S(8)}/>
      <g id="re_console"></g>
      <rect x="140" y="260" width="200" height="70" rx="10" fill="#2a0a0e" ${A.S(5)}/><text id="re_onair" x="240" y="310" font-family="Oswald" font-weight="700" font-size="44" text-anchor="middle" fill="#ff3b33">ON AIR</text>
      <rect x="-400" y="1600" width="1880" height="800" fill="#121018"/>
      <g id="re_waves"></g>
      <g id="re_stand" filter="url(#re_boil)"></g>
      <g id="re_hero" filter="url(#re_boil)"></g>
      <g id="re_notes"></g>
      <g id="re_bub"></g></g>`;
    return s;
  }, (t, root, $) => {
    const k = t - T.styleStart, p = pulse(t);
    // camera: slow push + side drift, small bounce on the beat
    const c = { s: 1.02 + 0.12 * easeInOut(prog(t, T.styleStart, 58.1)), fx: lerp(560, 500, easeInOut(prog(t, T.styleStart, 58.1))), fy: 1060, sx: 0, sy: -p * 4 };
    $('cam').setAttribute('transform', A.cam(c, 1));
    let cons = '';
    for (let i = 0; i < 12; i++) { const h = 20 + Math.abs(Math.sin(t * 6 + i * 1.3)) * 120 * (0.5 + p); cons += `<rect x="${650 + i * 32}" y="${690 - h}" width="22" height="${h}" fill="${i % 4 === 0 ? '#e2322b' : '#8bd17c'}" opacity=".85"/>`; }
    for (let i = 0; i < 10; i++) cons += `<circle cx="${660 + i * 38}" cy="460" r="7" fill="${Math.sin(t * 4 + i) > 0 ? '#f2cf5b' : '#3a3550'}"/>`;
    $('console').innerHTML = cons;
    $('onair').setAttribute('opacity', 0.6 + 0.4 * (Math.sin(t * 6) > 0 ? 1 : 0.3));
    $('waves').innerHTML = A.waves(560, 980, t, '#e2322b', 4) + `<g transform="translate(1120 0) scale(-1 1)">${A.waves(560, 980, t + 0.3, '#f2cf5b', 3)}</g>`;
    $('stand').innerHTML = '';
    const vo = Math.max(0, Math.sin(t * 13)) * Math.max(0, Math.sin(t * 4.7 + 1));
    $('hero').innerHTML = `<g transform="translate(470 1780) scale(1.02)">${Platina.draw({ pose: 'mic', headphones: true, expr: 'sing', mouthOpen: 0.3 + 0.7 * vo, headBob: -Math.abs(Math.sin(beat(t) * Math.PI / 2)) * 14, breathe: p })}</g>`;
    $('notes').innerHTML = A.notes(t, [[640, 820, 0.2, '#f2cf5b'], [300, 900, 0.6, '#e2322b'], [760, 1000, 0.9, '#f4efe4'], [220, 760, 0.4, '#8bd17c']]);
    // ad-lib bubbles (abstract — no invented lyrics)
    let b = '';
    if (t > T.adlibs - 0.1) [[800, 820, '♪!'], [190, 700, '✦'], [860, 1120, '♪♪'], [160, 1000, '!!']].forEach(([x, y, txt], i) => {
      const q = backOut(prog(t, T.adlibs + i * 0.18, T.adlibs + i * 0.18 + 0.3));
      if (q <= 0) return;
      b += `<g transform="translate(${x} ${y + Math.sin(t * 3 + i) * 10}) scale(${q})"><path d="M-80 -60 L80 -60 Q100 -60 100 -40 L100 30 Q100 50 80 50 L-20 50 L-50 86 L-46 50 L-80 50 Q-100 50 -100 30 L-100 -40 Q-100 -60 -80 -60Z" fill="#f4efe4" ${A.S(5)}/><text y="18" font-family="Oswald" font-weight="700" font-size="58" text-anchor="middle" fill="#e2322b">${txt}</text></g>`;
    });
    $('bub').innerHTML = b;
    A.boil(root, t, c.s);
  });
})();
