// СЦЕНА 6 — ФИНАЛ (72.7–90). Arena stage: starts close on Platina, the camera slowly pulls back to reveal a
// huge crowd, sweeping spotlights, LED wall. «ROBERTS PLAUDIS» → «ПЛАТИНА» (big hit, confetti) → wave → fade out.
(function () {
  const { lerp, prog, clamp, easeOut, easeIn, easeInOut, backOut, hash } = L;
  const T = TIMINGS.final, SC = TIMINGS.scenes[5], A = ART, P = 'f_';
  const beat = (t) => t * 140 / 60;
  const pulse = (t) => Math.pow(Math.max(0, Math.cos(beat(t) * Math.PI)), 12);

  let root, el = {};
  function init(stage) {
    root = document.createElement('div'); root.className = 'scene';
    root.innerHTML = `<svg class="layer" viewBox="0 0 1080 1920">${A.defs(P)}
      <defs><linearGradient id="f_bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07060e"/><stop offset="1" stop-color="#1c0f24"/></linearGradient>
      <radialGradient id="f_led" cx="540" cy="760" r="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e2322b"/><stop offset="1" stop-color="#3a0a10"/></radialGradient></defs>
      <rect x="-2000" y="-2000" width="5080" height="6000" fill="url(#f_bg)"/>
      <g id="f_world">
        <g id="f_truss"></g>
        <g id="f_led"></g>
        <path d="M-1400 1290 L2480 1290 L2480 1380 L-1400 1380Z" fill="#1d1824" ${A.S(6)}/>
        <path d="M-1400 1380 L2480 1380 L2480 1500 L-1400 1500Z" fill="#0e0b13"/>
        <g id="f_spk"></g>
        <g id="f_hero" filter="url(#f_boil)"></g>
        <g id="f_pyro"></g>
        <g id="f_beams"></g>
        <g id="f_crowd"></g>
      </g>
      <g id="f_confetti"></g>
      ${A.vignette(P, 0.8)}
      <rect id="f_flash" x="-500" y="-500" width="2080" height="2920" fill="#fff" opacity="0"/>
    </svg>`;
    stage.appendChild(root);
    for (const id of ['world', 'truss', 'led', 'spk', 'hero', 'pyro', 'beams', 'crowd', 'confetti', 'flash']) el[id] = root.querySelector('#f_' + id);
    let tr = '';
    for (const x of [-700, 1780]) { tr += `<rect x="${x - 40}" y="-200" width="80" height="1500" fill="none" stroke="#3a3546" stroke-width="8"/>`; for (let y = -200; y < 1300; y += 80) tr += `<path d="M${x - 40} ${y} L${x + 40} ${y + 80} M${x + 40} ${y} L${x - 40} ${y + 80}" stroke="#3a3546" stroke-width="4"/>`; }
    tr += `<rect x="-740" y="-220" width="2560" height="70" fill="none" stroke="#3a3546" stroke-width="8"/>`;
    el.truss.innerHTML = tr;
  }

  function camera(t) {
    // close-up → slow pull back to a huge wide shot
    const k = easeInOut(prog(t, T.pull, 82.5));
    const c = { s: lerp(2.3, 0.62, k), fx: 540, fy: lerp(600, 1160, k) };
    c.s *= 1 - 0.05 * easeInOut(prog(t, 82.5, 90));
    const p = pulse(t) * (t > T.platina ? 1 : 0.4);
    const sh = A.shake(t, [[T.platina, 24], [T.name, 8]]);
    c.sx = sh.sx; c.sy = sh.sy - p * 5;
    return c;
  }

  function update(t) {
    const c = camera(t), p = pulse(t);
    el.world.setAttribute('transform', A.cam(c, 1));
    // LED wall: name + equaliser
    const hot = t > T.platina;
    let led = `<rect x="-200" y="200" width="1480" height="1000" fill="${hot ? 'url(#f_led)' : '#140c1c'}" ${A.S(8)}/>`;
    for (let i = 0; i < 30; i++) { const h = 40 + Math.abs(Math.sin(t * 5 + i * 0.7)) * 300 * (0.4 + p); led += `<rect x="${-180 + i * 49}" y="${1180 - h}" width="40" height="${h}" fill="${hot ? '#ffd0cc' : '#e2322b'}" opacity="${hot ? 0.35 : 0.5}"/>`; }
    if (t > T.name - 0.2) led += `<text x="540" y="${hot ? 760 : 700}" font-family="Oswald" font-weight="700" font-size="${hot ? 300 : 170}" text-anchor="middle" fill="${hot ? '#fff' : '#f4efe4'}" opacity="${clamp((t - T.name + 0.2) * 4)}" filter="url(#f_glow)">${hot ? 'ПЛАТИНА' : 'ROBERTS PLAUDIS'}</text>`;
    for (let x = -200; x < 1280; x += 12) led += `<path d="M${x} 200 L${x} 1200" stroke="#000" stroke-width="3" opacity=".25"/>`;
    el.led.innerHTML = led;
    el.spk.innerHTML = A.speaker(-520, 760, 300, 540, p) + A.speaker(1300, 760, 300, 540, p);
    // hero
    const waving = t > T.wave;
    const vo = Math.max(0, Math.sin(t * 13)) * Math.max(0, Math.sin(t * 4.3));
    el.hero.innerHTML = `<g transform="translate(540 1300) scale(.9)">${Platina.draw({
      pose: waving ? 'wave' : 'mic', waveT: t * 7, expr: waving ? 'happy' : (t > 79.2 ? 'smirk' : 'sing'),
      mouthOpen: !waving && t < 79.2 ? 0.3 + 0.7 * vo : 0, headBob: -Math.abs(Math.sin(beat(t) * Math.PI / 2)) * (hot ? 16 : 8), breathe: p,
    })}</g>`;
    // pyro on ПЛАТИНА
    let py = '';
    if (hot) for (const x of [-300, 100, 980, 1380]) {
      const k = (t - T.platina) % 1.7 / 1.7;
      for (let i = 0; i < 6; i++) { const h = 300 + i * 70; py += `<path d="M${x - 30 + (hash(i + x) - 0.5) * 40} 1290 Q${x + Math.sin(t * 20 + i) * 40} ${1290 - h * (1 - k * 0.3)} ${x + 30} 1290Z" fill="${i % 2 ? '#f2cf5b' : '#e2322b'}" opacity="${(1 - k) * 0.85}" filter="url(#f_glow)"/>`; }
    }
    el.pyro.innerHTML = py;
    el.beams.innerHTML = A.beams(t, [[-400, -150, '#e2322b', 1.2, 0, 2600], [300, -150, '#f4efe4', 1.7, 1, 2600], [780, -150, '#f2cf5b', 1.4, 3, 2600], [1480, -150, '#6a8fd8', 1.1, 5, 2600]], (0.14 + 0.12 * p) * (hot ? 1.3 : 0.8));
    el.crowd.innerHTML = A.crowd(1560, 4, t, { p: P, x0: -1000, w: 3100, energy: hot ? 1.5 : 0.7, sc: 1.2, rowGap: 150, cols: ['#2a2340', '#1f1a30', '#151222', '#0c0a14'] }).replace(/<g/g, '<g') +
      `<rect x="-2000" y="1560" width="5080" height="10" fill="none"/>`;
    // confetti in screen space
    let cf = '';
    if (hot) for (let i = 0; i < 110; i++) {
      const k = t - T.platina - hash(i) * 0.6; if (k < 0) continue;
      const x = hash(i * 3) * 1180 - 50 + Math.sin(k * 3 + i) * 40, y = -40 + k * (300 + hash(i + 7) * 260);
      if (y > 2000) continue;
      cf += `<rect x="${x}" y="${y}" width="16" height="9" fill="${['#e2322b', '#f2cf5b', '#f4efe4', '#d9dde6'][i % 4]}" transform="rotate(${k * 300 * (hash(i + 2) - 0.5)} ${x} ${y})"/>`;
    }
    el.confetti.innerHTML = cf;
    const fk = t - T.platina;
    el.flash.setAttribute('opacity', fk > 0 && fk < 0.3 ? 0.85 * (1 - fk / 0.3) : 0);
    A.boil(root, t, Math.max(1, c.s));
  }

  SCENES.push({ name: 'final', t0: SC.t0, t1: SC.t1, init, update, root: () => root });
})();
