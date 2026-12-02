// СЦЕНА 5 — ПОПУЛЯРНОСТЬ (58.1–72.7).
// a) phones multiply, hearts & plays  b) collaborations in the studio (anonymous silhouettes)
// c) wall of new releases  d) live show in a club, crowd  e) «от первых записей… до больших релизов»: laptop upload → giant billboard
(function () {
  const { lerp, prog, clamp, easeOut, easeIn, easeInOut, backOut, hash } = L;
  const T = TIMINGS.pop, A = ART;
  const beat = (t) => t * 140 / 60;
  const pulse = (t) => Math.pow(Math.max(0, Math.cos(beat(t) * Math.PI)), 12);
  function mk(name, t0, t1, p, build, upd) {
    let root;
    SCENES.push({
      name, t0, t1, init(stage) { root = document.createElement('div'); root.className = 'scene'; root.innerHTML = `<svg class="layer" viewBox="0 0 1080 1920">${A.defs(p)}${build()}${A.vignette(p, 0.85)}</svg>`; stage.appendChild(root); },
      update(t) { upd(t, root, (id) => root.querySelector('#' + p + id)); }, root: () => root,
    });
  }

  // ---------- a) popularity: phones ----------
  mk('pop_phones', 58.1, T.collabStart, 'pa_', () => `
    <defs><radialGradient id="pa_bg" cx="540" cy="1000" r="1100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b2170"/><stop offset="1" stop-color="#0e0920"/></radialGradient></defs>
    <rect x="-400" y="-400" width="1880" height="2720" fill="url(#pa_bg)"/><g id="pa_cam"><g id="pa_ph"></g><g id="pa_hearts"></g></g>`, (t, root, $) => {
    const k = t - 58.1;
    let s = '';
    const n = Math.min(22, 1 + Math.floor(k * 9));
    for (let i = 0; i < n; i++) {
      const t0 = 58.1 + i / 9, q = easeOut(prog(t, t0, t0 + 0.35));
      const ang = i * 2.39996, r = 60 + Math.sqrt(i) * 190;
      const x = 540 + Math.cos(ang) * r, y = 1000 + Math.sin(ang) * r * 1.35;
      s += `<g opacity="${clamp(q * 2)}">${A.phone(x, y + Math.sin(t * 2 + i) * 8, (i === 0 ? 1.25 : 0.62) * lerp(0.3, 1, q), (hash(i) - 0.5) * 30, 'ПЛАТИНА', '▶ PLAY', clamp((t - t0) * 0.7))}</g>`;
    }
    $('ph').innerHTML = s;
    let h = '';
    for (let i = 0; i < 18; i++) { const q = ((k * 0.5 + hash(i)) % 1), x = 100 + hash(i + 3) * 880, y = 1800 - q * 1500; h += `<path transform="translate(${x} ${y}) scale(${1.2 + hash(i + 5)})" d="M0 10 l-16 -16 a10 10 0 0 1 16 -12 a10 10 0 0 1 16 12z" fill="#e2322b" opacity="${Math.sin(q * Math.PI) * 0.8}"/>`; }
    $('hearts').innerHTML = h;
    const s2 = 1.15 - 0.15 * easeOut(prog(t, 58.1, T.collabStart));
    $('cam').setAttribute('transform', `translate(540 960) scale(${s2}) rotate(${Math.sin(t) * 1.5}) translate(-540 -960)`);
  });

  // ---------- b) collaborations ----------
  mk('pop_collab', T.collabStart, T.releasesStart, 'pb_', () => `
    <rect x="-400" y="-400" width="1880" height="2720" fill="#1b1826"/>
    ${[...Array(9)].map((_, i) => `<rect x="${-100 + i * 150}" y="200" width="120" height="1100" fill="#221e30"/>`).join('')}
    <rect x="-400" y="1500" width="1880" height="900" fill="#100e16"/>
    <g id="pb_cam"><g id="pb_people"></g>
    <path d="M-100 1560 L1180 1560 L1120 1920 L-40 1920Z" fill="#2a2734" ${A.S(6)}/>
    <g id="pb_desk"></g></g>`, (t, root, $) => {
    const p = pulse(t), b = -Math.abs(Math.sin(beat(t) * Math.PI / 2)) * 12;
    const bump = easeOut(prog(t, T.collab + 0.5, T.collab + 0.8));
    $('people').innerHTML = A.figure(lerp(230, 260, bump), 1580 + b, 1.35, '#0f0d17', { rim: '#6a8fd8', armUp: true }) + A.figure(lerp(860, 830, bump), 1580 - b, 1.35, '#0f0d17', { rim: '#f2cf5b', armUp: true }) +
      `<g transform="translate(540 1620)" filter="url(#pb_boil)">${Platina.draw({ pose: 'wave', waveT: t * 6, expr: 'happy', headBob: b, breathe: p })}</g>` +
      (bump > 0 ? `<g transform="translate(540 760) scale(${bump * (1 + p * 0.1)})">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${Math.cos(i * 0.785) * 60} ${Math.sin(i * 0.785) * 60} L${Math.cos(i * 0.785) * 120} ${Math.sin(i * 0.785) * 120}" stroke="#f2cf5b" stroke-width="10" stroke-linecap="round"/>`).join('')}</g>` : '');
    let d = '';
    for (let i = 0; i < 26; i++) { const x = -40 + i * 46; d += `<rect x="${x}" y="1600" width="12" height="80" fill="#0d0c12"/><rect x="${x - 6}" y="${1610 + (Math.sin(t * 2 + i) + 1) * 26}" width="24" height="14" fill="#ece6d8" ${A.S(2)}/><circle cx="${x + 6}" cy="1720" r="7" fill="${Math.sin(t * 5 + i) > 0.3 ? '#e2322b' : '#3a3550'}"/>`; }
    $('desk').innerHTML = d;
    const c = { s: 1.05 + 0.05 * prog(t, T.collabStart, T.releasesStart), fx: 540, fy: 1100 + Math.sin(t) * 10 };
    $('cam').setAttribute('transform', A.cam(c));
    A.boil(root, t, c.s);
  });

  // ---------- c) new releases: wall of covers ----------
  mk('pop_releases', T.releasesStart, T.liveStart, 'pc_', () => `<rect x="-400" y="-400" width="1880" height="2720" fill="#120f18"/><g id="pc_wall"></g>`, (t, root, $) => {
    const k = t - T.releasesStart;
    let s = '';
    const cols = ['#e2322b', '#2c3f66', '#f2cf5b', '#5a2632', '#3b2170', '#e9dcc4', '#3f5a52'];
    for (let r = -2; r < 9; r++) for (let c = -2; c < 6; c++) {
      const x = c * 300 + (r % 2) * 150 - k * 260, y = r * 300 - k * 120, i = (r + 10) * 13 + c;
      const col = cols[i % cols.length], q = backOut(prog(t, T.releasesStart + hash(i) * 0.4, T.releasesStart + hash(i) * 0.4 + 0.25));
      s += `<g transform="translate(${x + 140} ${y + 140}) rotate(${(hash(i + 1) - 0.5) * 10}) scale(${q})"><rect x="-130" y="-130" width="260" height="260" fill="${col}" ${A.S(6)}/>`;
      const m = i % 4;
      if (m === 0) s += `<circle r="80" fill="#0d0c12" opacity=".8"/><circle r="26" fill="${col}"/>`;
      else if (m === 1) s += `<path d="M-90 60 L0 -80 L90 60Z" fill="#0d0c12" opacity=".7"/>`;
      else if (m === 2) s += `<g transform="translate(0 400) scale(.42)">${Platina.head({ expr: 'smirk' })}</g>`;
      else s += `<text y="20" font-family="Oswald" font-weight="700" font-size="54" text-anchor="middle" fill="#0d0c12" opacity=".75">ПЛАТИНА</text>`;
      s += `</g>`;
    }
    $('wall').innerHTML = `<g transform="rotate(-8 540 960)">${s}</g>`;
  });

  // ---------- d) live in a club ----------
  mk('pop_live', T.liveStart, T.firstStart, 'pd_', () => `
    <defs><linearGradient id="pd_bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160c26"/><stop offset="1" stop-color="#2c1440"/></linearGradient></defs>
    <rect x="-400" y="-400" width="1880" height="2720" fill="url(#pd_bg)"/>
    <g id="pd_cam">
      <g id="pd_lights"></g>
      <rect x="-300" y="1240" width="1680" height="80" fill="#26202e" ${A.S(6)}/>
      <g id="pd_spk"></g>
      <g id="pd_hero" filter="url(#pd_boil)"></g>
      <g id="pd_beams"></g>
    </g>
    <g id="pd_crowd"></g>`, (t, root, $) => {
    const p = pulse(t), k = t - T.liveStart;
    let l = '';
    for (let i = 0; i < 12; i++) l += `<circle cx="${-40 + i * 105}" cy="180" r="18" fill="${['#e2322b', '#f2cf5b', '#6a8fd8'][i % 3]}" opacity="${0.4 + 0.6 * (Math.sin(t * 8 + i) > 0 ? 1 : 0)}" filter="url(#pd_glow)"/>`;
    l += `<rect x="-300" y="160" width="1680" height="20" fill="#0d0c12"/>`;
    $('lights').innerHTML = l;
    $('spk').innerHTML = A.speaker(-60, 820, 220, 420, p) + A.speaker(920, 820, 220, 420, p);
    const vo = Math.max(0, Math.sin(t * 13)) * Math.max(0, Math.sin(t * 4.1));
    $('hero').innerHTML = `<g transform="translate(540 1260) scale(.95)">${Platina.draw({ pose: 'mic', expr: 'sing', mouthOpen: 0.3 + 0.7 * vo, headBob: -Math.abs(Math.sin(beat(t) * Math.PI / 2)) * 14, breathe: p })}</g>`;
    $('beams').innerHTML = A.beams(t, [[100, 160, '#e2322b', 1.6, 0], [980, 160, '#6a8fd8', 1.3, 2], [540, 160, '#f2cf5b', 1.9, 4]], 0.22 + 0.15 * p);
    $('crowd').innerHTML = A.crowd(1560, 3, t, { p: 'pd_', energy: 1, sc: 1.1, rowGap: 120 });
    // dynamic camera: alternating close/wide every ~bar, punch on downbeats
    const bar = Math.floor(k / 1.0), zoomTo = [1.0, 1.35, 1.15, 1.5][bar % 4], fxTo = [540, 540, 440, 640][bar % 4], fyTo = [1000, 760, 900, 820][bar % 4];
    const c = { s: zoomTo * (1 + p * 0.02), fx: fxTo, fy: fyTo, sx: 0, sy: 0 };
    $('cam').setAttribute('transform', A.cam(c));
    A.boil(root, t, c.s);
  });

  // ---------- e) first uploads → big releases ----------
  mk('pop_journey', T.firstStart, 72.7, 'pe_', () => `
    <rect x="-400" y="-400" width="1880" height="2720" fill="#120f1a"/>
    <g id="pe_a">
      <rect x="-400" y="1300" width="1880" height="1000" fill="#3a2a20"/><path d="M-400 1300 L1480 1300" ${A.S(6)}/>
      <g id="pe_laptop"></g>
    </g>
    <g id="pe_b"></g>
    <rect id="pe_flash" x="-500" y="-500" width="2080" height="2920" fill="#fff" opacity="0"/>`, (t, root, $) => {
    const big = t >= T.bigStart;
    $('a').style.display = big ? 'none' : 'block';
    if (!big) {
      const k = prog(t, T.firstStart, T.bigStart);
      const up = clamp((t - T.firstStart - 0.3) / 1.4);
      $('laptop').innerHTML = `<g transform="translate(540 1300) scale(${1.15 + 0.15 * k}) translate(-540 -1300)">
        <path d="M200 1300 L880 1300 L940 1360 L140 1360Z" fill="#2a2834" ${A.S(6)}/>
        <rect x="220" y="860" width="640" height="440" rx="16" fill="#1d1b26" ${A.S(6)}/>
        <rect x="246" y="886" width="588" height="388" fill="#e9e4da"/>
        <rect x="246" y="886" width="588" height="40" fill="#c9c2b4"/><circle cx="270" cy="906" r="8" fill="#e2322b"/><circle cx="296" cy="906" r="8" fill="#f2cf5b"/><circle cx="322" cy="906" r="8" fill="#8bd17c"/>
        <text x="540" y="1010" font-family="Oswald" font-weight="700" font-size="44" text-anchor="middle" fill="#1d1b26">ЗАГРУЗКА ТРЕКА…</text>
        <text x="540" y="1060" font-family="Oswald" font-weight="500" font-size="30" text-anchor="middle" fill="#555">platina_demo.mp3</text>
        <rect x="320" y="1110" width="440" height="34" rx="17" fill="#c9c2b4" ${A.S(3)}/><rect x="320" y="1110" width="${440 * up}" height="34" rx="17" fill="#e2322b"/>
        <text x="540" y="1200" font-family="Oswald" font-weight="700" font-size="40" text-anchor="middle" fill="#e2322b">${Math.round(up * 100)}%</text>
        ${up >= 1 ? `<text x="540" y="1250" font-family="Oswald" font-weight="700" font-size="34" text-anchor="middle" fill="#3f8a4a">✓ ОПУБЛИКОВАНО</text>` : ''}
        <rect x="250" y="880" width="580" height="400" fill="#6a8fd8" opacity=".12"/></g>
        <g transform="translate(150 1300)"><rect x="0" y="-110" width="60" height="110" fill="#d9d3c6" ${A.S(4)}/><path d="M60 -90 Q90 -80 60 -50" fill="none" ${A.S(5)}/><path d="M20 -140 Q10 -170 24 -190 M40 -140 Q30 -170 44 -190" stroke="#fff" stroke-width="4" opacity=".4" fill="none"/></g>`;
    }
    if (big) {
      const k = prog(t, T.bigStart, 72.7), z = lerp(1.9, 1.0, easeOut(k));
      let s = `<g transform="translate(540 900) scale(${z}) translate(-540 -900)">`;
      s += `<rect x="-400" y="-400" width="1880" height="2720" fill="#141128"/>` + A.stars(60, 1080, 700, t, 9, 0);
      s += A.wall([540, 1300], -300, [{ len: 1.2, top: 200, col: '#1b1a2e' }, { len: 3, top: 500, col: '#211d36' }], 3, { ground: 2000 }) + A.wall([540, 1300], 1380, [{ len: 1.2, top: 260, col: '#1d1a31' }, { len: 3, top: 520, col: '#18172a' }], 8, { ground: 2000 });
      // billboard
      s += `<rect x="150" y="380" width="780" height="900" fill="#0d0c12" ${A.S(8)}/><rect x="175" y="405" width="730" height="850" fill="#5c1219"/>`;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * 0.3; s += `<path d="M540 900 L${540 + Math.cos(a) * 900} ${900 + Math.sin(a) * 900} L${540 + Math.cos(a + 0.12) * 900} ${900 + Math.sin(a + 0.12) * 900}Z" fill="#e2322b" opacity=".18" clip-path="url(#pe_bclip)"/>`; }
      s += `<defs><clipPath id="pe_bclip"><rect x="175" y="405" width="730" height="850"/></clipPath></defs>`;
      s += `<g clip-path="url(#pe_bclip)"><g transform="translate(540 1720) scale(1.05)">${Platina.head({ expr: 'smirk' })}</g></g>`;
      s += `<text x="540" y="560" font-family="Oswald" font-weight="700" font-size="150" text-anchor="middle" fill="#f4efe4" stroke="#0d0c12" stroke-width="6" paint-order="stroke">ПЛАТИНА</text>`;
      s += `<rect x="300" y="1150" width="480" height="70" fill="#f2cf5b" ${A.S(4)}/><text x="540" y="1200" font-family="Oswald" font-weight="700" font-size="44" text-anchor="middle" fill="#0d0c12">НОВЫЙ АЛЬБОМ</text>`;
      s += `<path d="M300 1280 L300 1700 M780 1280 L780 1700" stroke="#0d0c12" stroke-width="22"/>`;
      for (const x of [220, 540, 860]) s += `<path d="M${x} 1330 L${x - 160} 1700 L${x + 160} 1700Z" fill="#fff4d8" opacity=".07"/>`;
      s += `</g>`;
      $('b').innerHTML = s;
    } else $('b').innerHTML = '';
    const fk = t - T.bigStart;
    $('flash').setAttribute('opacity', fk > 0 && fk < 0.25 ? 0.7 * (1 - fk / 0.25) : 0);
  });
})();
