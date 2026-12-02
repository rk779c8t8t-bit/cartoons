// СЦЕНА 2 — ДЕТСТВО (11.9–24.4). Riga at dawn → camera tilts down to an old-town street →
// little Robert walks toward us («19 АПРЕЛЯ 1995», «РИГА, ЛАТВИЯ») → camera rises into a lit window (→ scene 3).
(function () {
  const { lerp, prog, clamp, easeOut, easeIn, easeInOut, hash, persp } = L;
  const T = TIMINGS.child, SC = TIMINGS.scenes[1];
  const VP = [540, 1180], P = 'c_';
  const WIN = [905, 676]; // the window we fly into

  function sky() {
    return `<defs><linearGradient id="c_sky" x1="0" y1="-700" x2="0" y2="1200" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#2a2552"/><stop offset=".45" stop-color="#6a4570"/><stop offset=".75" stop-color="#b8645a"/><stop offset="1" stop-color="#f2b860"/></linearGradient>
      <radialGradient id="c_sun" cx="760" cy="980" r="420" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset=".3" stop-color="#f2a35a" stop-opacity=".35"/><stop offset="1" stop-color="#f2a35a" stop-opacity="0"/></radialGradient></defs>
      <rect x="-600" y="-1200" width="2280" height="3400" fill="url(#c_sky)"/>
      <rect x="-600" y="-1200" width="2280" height="3400" fill="url(#c_sun)"/>
      <circle cx="760" cy="960" r="70" fill="#ffd98a" filter="url(#c_glow)"/>
      ${[[-80, -380, 1.2], [520, -560, 0.9], [700, -150, 1.4], [120, 120, 0.8]].map(([x, y, s], i) => `<g class="c_cloud" data-i="${i}" transform="translate(${x} ${y}) scale(${s})"><path d="M0 40 Q10 0 60 6 Q90 -30 140 0 Q190 -10 210 30 Q250 34 240 60 L0 60Z" fill="#e9a07a" opacity=".35"/></g>`).join('')}`;
  }

  function skyline() {
    let s = '';
    // far rooftops band
    let x = -200;
    for (let i = 0; x < 1300; i++) { const w = 60 + hash(i + 3) * 70, h = 90 + hash(i + 8) * 110; s += `<path d="M${x} 1210 L${x} ${1100 - h + 60} L${x + w / 2} ${1100 - h} L${x + w} ${1100 - h + 60} L${x + w} 1210Z" fill="#3a2b4a"/>`; x += w; }
    s += A.rigaSkyline(430, 1110, 2.3, '#24183a');
    // Dom cathedral tower
    s += `<path d="M770 1110 L770 820 L790 800 Q812 720 834 800 L854 820 L854 1110Z" fill="#2a1d40"/><path d="M812 740 L812 700" stroke="#e3a94e" stroke-width="4"/>`;
    return s;
  }
  const A = window.ART;

  function street() {
    let s = '';
    // ground: cobblestones in perspective
    s += `<path d="M${VP[0]} ${VP[1]} L1900 2600 L-820 2600Z" fill="#3b2f45"/>`;
    for (let r = 0; r < 26; r++) {
      const d = 6 * Math.pow(1 - r / 26, 2.2);
      const y = persp(VP[0], VP[1], 0, 2100, d)[1];
      const sc = 1 / (1 + d);
      for (let k = -14; k <= 14; k++) {
        const x = persp(VP[0], VP[1], 540 + k * 90 + (r % 2) * 45, 2100, d)[0];
        s += `<ellipse cx="${x}" cy="${y}" rx="${38 * sc}" ry="${14 * sc}" fill="${hash(r * 31 + k) > 0.5 ? '#4a3c55' : '#43364e'}" stroke="#241c2c" stroke-width="${2 * sc + 0.5}"/>`;
      }
    }
    // tram rails
    for (const xn of [380, 470, 610, 700]) { const a = persp(VP[0], VP[1], xn, 2100, 0), b = persp(VP[0], VP[1], xn, 2100, 30); s += `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="#8d7f98" stroke-width="4" opacity=".55"/>`; }
    // colourful old-town facades on both sides
    const pal = ['#5b3f4f', '#3f4f6a', '#6b5a3f', '#4c3a5e', '#6a3f3f', '#3f5a52'];
    s += A.wall(VP, -320, [{ len: 0.9, top: 160, col: pal[0] }, { len: 0.8, top: 380, col: pal[1] }, { len: 1.1, top: 250, col: pal[2] }, { len: 1.6, top: 440, col: pal[3] }, { len: 3, top: 320, col: pal[4] }], 5, { ground: 1720, lit: 0.8, dark: '#2a2440' });
    s += A.wall(VP, 1400, [{ len: 0.8, top: 300, col: pal[5] }, { len: 1.0, top: 120, col: pal[0] }, { len: 1.2, top: 400, col: pal[1] }, { len: 3, top: 280, col: pal[3] }], 29, { ground: 1720, lit: 0.8, dark: '#2a2440' });
    // street lamps & tram wires
    for (const d of [0.4, 1.3, 2.6]) {
      for (const xn of [-60, 1140]) {
        const b = persp(VP[0], VP[1], xn, 1720, d), tp = persp(VP[0], VP[1], xn, 900, d), sc = 1 / (1 + d);
        s += `<path d="M${b[0]} ${b[1]} L${tp[0]} ${tp[1]}" stroke="#15121c" stroke-width="${14 * sc}"/><circle cx="${tp[0]}" cy="${tp[1]}" r="${20 * sc}" fill="#ffe2a0" filter="url(#c_glow)" opacity=".8"/>`;
      }
    }
    const w1 = persp(VP[0], VP[1], -320, 300, 0.3), w2 = persp(VP[0], VP[1], 1400, 300, 0.3);
    s += `<path d="M${w1[0]} ${w1[1]} Q540 ${w1[1] + 90} ${w2[0]} ${w2[1]}" fill="none" stroke="#120f18" stroke-width="3"/>`;
    return s;
  }

  // the window we fly into (on the right-hand facade, upper floor), drawn big and warm
  function heroWindow(glow) {
    const [x, y] = WIN;
    return `<g><rect x="${x - 34}" y="${y - 50}" width="68" height="100" fill="#f7d27a" stroke="#07070d" stroke-width="3"/>
      <rect x="${x - 34}" y="${y - 50}" width="68" height="100" fill="#ffe7a8" opacity="${glow}" filter="url(#c_glow)"/>
      <path d="M${x} ${y - 50} L${x} ${y + 50} M${x - 34} ${y} L${x + 34} ${y}" stroke="#07070d" stroke-width="3"/>
      <rect x="${x - 20}" y="${y - 6}" width="30" height="22" fill="#6a8fd8" opacity=".8"/></g>`;
  }

  function tram(t) {
    const k = prog(t, 12.8, 19.5);
    if (k <= 0 || k >= 1) return '';
    const x = lerp(-260, 1340, k), y = VP[1] + 30, sc = 0.55;
    return `<g transform="translate(${x} ${y}) scale(${sc})">
      <path d="M-170 0 L-170 -150 Q-170 -170 -150 -170 L150 -170 Q170 -170 170 -150 L170 0Z" fill="#c8362e" ${A.S(5)}/>
      <rect x="-170" y="-60" width="340" height="40" fill="#f2cf5b" ${A.S(4)}/>
      ${[-130, -70, -10, 50, 110].map((wx) => `<rect x="${wx}" y="-150" width="46" height="70" fill="#f7d27a" ${A.S(3)}/>`).join('')}
      <path d="M0 -170 L-30 -240 L40 -240" fill="none" ${A.S(4)}/>
      <circle cx="-110" cy="6" r="16" fill="#111" ${A.S(3)}/><circle cx="110" cy="6" r="16" fill="#111" ${A.S(3)}/></g>`;
  }

  function people(t) {
    let s = '';
    [[0.9, 1, 13.0, '#1d1828'], [1.6, -1, 12.0, '#241c30'], [2.4, 1, 14.5, '#1d1828'], [1.2, -1, 16.5, '#2a2036']].forEach(([d, dir, t0, col], i) => {
      const k = (t - t0) * 0.06 * dir;
      const xn = 540 + dir * 300 + k * 900, sc = 1 / (1 + d);
      const p = persp(VP[0], VP[1], xn, 1720, d);
      const bob = Math.abs(Math.sin(t * 6 + i)) * 6 * sc;
      s += A.figure(p[0], p[1] - bob, sc * 0.55, col);
    });
    return s;
  }

  function birds(t) {
    let s = '';
    for (let i = 0; i < 7; i++) {
      const k = (t - 12 + hash(i) * 4) * 0.09;
      const x = -100 + k * 1300 + i * 40, y = 200 + hash(i + 4) * 300 - k * 120 + Math.sin(t * 2 + i) * 14;
      const f = Math.sin(t * 14 + i * 2) * 10;
      s += `<path d="M${x - 16} ${y - f} Q${x - 6} ${y - 4} ${x} ${y} Q${x + 6} ${y - 4} ${x + 16} ${y - f}" fill="none" stroke="#1a1428" stroke-width="4" stroke-linecap="round"/>`;
    }
    return s;
  }

  let root, el = {};
  function init(stage) {
    root = document.createElement('div'); root.className = 'scene';
    root.innerHTML = `<svg class="layer" viewBox="0 0 1080 1920">${A.defs(P)}
      <g id="c_sky">${sky()}<g id="c_birds"></g></g>
      <g id="c_far">${skyline()}<g id="c_tram"></g></g>
      <g id="c_street">${street()}${heroWindow(0)}<g id="c_win"></g><g id="c_people"></g></g>
      <g id="c_kidwrap"><g id="c_kid" filter="url(#c_boil)"></g></g>
      <rect id="c_warm" x="-500" y="-500" width="2080" height="2920" fill="#ffcf7a" opacity="0" style="mix-blend-mode:soft-light"/>
      ${A.vignette(P, 0.9)}
      <rect id="c_white" x="-500" y="-500" width="2080" height="2920" fill="#ffe7a8" opacity="0"/>
    </svg><canvas class="layer" id="c_dust" width="1080" height="1920"></canvas>`;
    stage.appendChild(root);
    for (const id of ['sky', 'far', 'street', 'kidwrap', 'kid', 'tram', 'people', 'birds', 'win', 'white']) el[id] = root.querySelector('#c_' + id);
    el.clouds = [...root.querySelectorAll('.c_cloud')];
    el.dust = root.querySelector('#c_dust').getContext('2d');
  }

  function camera(t) {
    // tilt down from the sky to the street, slow drift, then rise & push into the window
    const tilt = easeInOut(prog(t, 11.9, 13.4));
    let c = { s: lerp(1.0, 1.0, tilt), fx: 540, fy: lerp(-120, 960, tilt) };
    c.s *= 1 + 0.03 * prog(t, 13.4, T.rise);
    const r = prog(t, T.rise, 24.4);
    const rk = easeInOut(clamp(r * 1.25)), zk = easeIn(r);
    c.fx = lerp(c.fx, WIN[0], rk); c.fy = lerp(c.fy, WIN[1], rk);
    c.s = c.s * Math.pow(9, zk);
    return c;
  }

  function update(t) {
    const c = camera(t);
    const tilt = easeInOut(prog(t, 11.9, 13.4));
    // parallax: sky moves less during the tilt
    el.sky.setAttribute('transform', A.cam({ s: c.s, fx: c.fx, fy: lerp(c.fy, 960, 0.35) }, 0.4));
    el.far.setAttribute('transform', A.cam({ s: c.s, fx: c.fx, fy: lerp(c.fy, 960, 0.2) }, 0.7));
    el.street.setAttribute('transform', A.cam(c, 1));
    el.clouds.forEach((g, i) => g.setAttribute('transform', `translate(${[-80, 520, 700, 120][i] + t * (8 + i * 3)} ${[-380, -560, -150, 120][i]}) scale(${[1.2, 0.9, 1.4, 0.8][i]})`));
    el.birds.innerHTML = birds(t);
    el.tram.innerHTML = tram(t);
    el.people.innerHTML = people(t);
    // window glow pulses as the camera approaches it
    const wg = prog(t, T.rise, 24.2);
    el.win.innerHTML = wg > 0 ? `<rect x="${WIN[0] - 34}" y="${WIN[1] - 50}" width="68" height="100" fill="#ffe7a8" opacity="${wg}" filter="url(#c_glow)"/>` : '';
    el.white.setAttribute('opacity', easeIn(prog(t, 23.7, 24.4)) * 0.85);
    // kid walking toward camera; stops and looks up at the window when the camera starts rising
    const wk = prog(t, T.walk, T.rise);
    const d = lerp(2.2, 0.2, wk);
    const p = persp(VP[0], VP[1], 420, 1760, d), sc = 1 / (1 + d);
    const walking = t < T.rise;
    const st = {
      age: 'kid', colors: { hood: '#2c3e66', hoodSh: '#1f2c4a', hoodHi: '#3b5285' },
      walk: walking ? t * 7.5 : undefined, expr: t > T.rise ? 'surprised' : (t > 16.6 && t < 19 ? 'happy' : 'neutral'),
      look: t > T.rise ? 1 : 0, headTilt: t > T.rise ? -6 : 0, blink: Math.abs(t - 15.2) < 0.08 ? 1 : 0, breathe: (Math.sin(t * 2) + 1) / 2,
    };
    el.kid.innerHTML = `<g transform="translate(${p[0]} ${p[1]}) scale(${sc * 1.15})">${Platina.draw(st)}</g>`;
    el.kidwrap.setAttribute('transform', A.cam({ s: c.s, fx: c.fx, fy: c.fy }, 1.1));
    A.boil(root, t, c.s);
    // floating dust in the dawn light
    const g = el.dust; g.clearRect(0, 0, 1080, 1920);
    for (let i = 0; i < 60; i++) {
      const x = (hash(i) * 1080 + t * (10 + hash(i + 1) * 30)) % 1080, y = (hash(i + 9) * 1920 - t * 20 * hash(i + 3) + 1920 * 4) % 1920;
      g.fillStyle = `rgba(255,220,160,${0.25 * hash(i + 5) * tilt})`; g.beginPath(); g.arc(x, y, 1.5 + hash(i + 2) * 2.5, 0, 7); g.fill();
    }
  }

  SCENES.push({ name: 'child', t0: SC.t0, t1: SC.t1, xin: 0.35, init, update, root: () => root });
})();
