// СЦЕНА 3 — ПЕРВЫЕ ШАГИ (24.4–37.4). Bedroom home-studio at night: we come in through the window,
// he records at a cheap mic; aliases RORO / BIG GLOCK / PRETTYSTREET appear as stickers and get torn off;
// «появляется имя» — listeners pop up, red light, «ПЛАТИНА».
(function () {
  const { lerp, prog, clamp, easeOut, easeIn, easeInOut, backOut, hash } = L;
  const T = TIMINGS.steps, SC = TIMINGS.scenes[2], A = ART, P = 's_';
  const WIN = [800, 520];

  function room() {
    let s = `<defs>
      <linearGradient id="s_wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2236"/><stop offset="1" stop-color="#1a1524"/></linearGradient>
      <radialGradient id="s_lamp" cx="250" cy="1180" r="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".45"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
      <radialGradient id="s_red" cx="540" cy="900" r="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e2322b" stop-opacity=".6"/><stop offset="1" stop-color="#e2322b" stop-opacity="0"/></radialGradient>
    </defs>`;
    s += `<rect x="-400" y="-400" width="1880" height="2720" fill="url(#s_wall)"/>`;
    for (let x = -400; x < 1500; x += 70) s += `<rect x="${x}" y="-400" width="30" height="2720" fill="#fff" opacity=".025"/>`;
    // window with night Riga
    const [wx, wy] = WIN;
    s += `<rect x="${wx - 200}" y="${wy - 250}" width="400" height="500" fill="#0f1230" stroke="#0d0c12" stroke-width="8"/>`;
    s += `<g clip-path="url(#s_wclip)">${A.stars(40, 400, 300, 0, 3, 0).replace(/cx="([\d.]+)"/g, (m, v) => `cx="${+v + wx - 200}"`).replace(/cy="([\d.]+)"/g, (m, v) => `cy="${+v + wy - 250}"`)}
      <circle cx="${wx + 120}" cy="${wy - 160}" r="40" fill="#f2e6b8"/><circle cx="${wx + 136}" cy="${wy - 172}" r="36" fill="#0f1230"/>
      ${A.rigaSkyline(wx - 60, wy + 250, 0.75, '#07081a')}
      <path d="M${wx - 200} ${wy + 250} L${wx - 200} ${wy + 170} L${wx - 150} ${wy + 140} L${wx - 100} ${wy + 170} L${wx + 30} ${wy + 160} L${wx + 60} ${wy + 120} L${wx + 90} ${wy + 160} L${wx + 200} ${wy + 150} L${wx + 200} ${wy + 250}Z" fill="#07081a"/>
      ${[[-160, 200], [-120, 190], [40, 205], [130, 195], [170, 210]].map(([x, y]) => `<rect x="${wx + x}" y="${wy + y}" width="8" height="10" fill="#e3a94e"/>`).join('')}</g>`;
    s += `<defs><clipPath id="s_wclip"><rect x="${wx - 196}" y="${wy - 246}" width="392" height="492"/></clipPath></defs>`;
    s += `<path d="M${wx} ${wy - 250} L${wx} ${wy + 250} M${wx - 200} ${wy} L${wx + 200} ${wy}" stroke="#0d0c12" stroke-width="10"/>`;
    s += `<rect x="${wx - 230}" y="${wy + 250}" width="460" height="26" fill="#3a3046" ${A.S(5)}/>`;
    // curtains
    s += `<path d="M${wx - 260} ${wy - 290} Q${wx - 200} ${wy} ${wx - 250} ${wy + 300} L${wx - 300} ${wy + 300} L${wx - 300} ${wy - 290}Z" fill="#6a2430" ${A.S(5)}/>`;
    s += `<path d="M${wx + 260} ${wy - 290} Q${wx + 200} ${wy} ${wx + 250} ${wy + 300} L${wx + 300} ${wy + 300} L${wx + 300} ${wy - 290}Z" fill="#6a2430" ${A.S(5)}/>`;
    s += `<rect x="${wx - 320}" y="${wy - 300}" width="640" height="16" rx="8" fill="#1a1622" ${A.S(4)}/>`;
    // wall posters (generic, no real logos)
    s += A.poster(80, 300, 220, 300, -4, '#2c3f66', 'HIP-HOP', '90s', 'TAPE');
    s += A.poster(140, 650, 170, 210, 5, '#5a2632', 'TRAP', '♪', '');
    // floor + desk
    s += `<rect x="-400" y="1500" width="1880" height="900" fill="#1a1520"/>`;
    s += `<path d="M-400 1500 L1480 1500" stroke="#0d0c12" stroke-width="6"/>`;
    for (let i = 0; i < 12; i++) s += `<path d="M${-300 + i * 140} 1500 L${-700 + i * 200} 2400" stroke="#120f17" stroke-width="4"/>`;
    // rug
    s += `<ellipse cx="420" cy="1720" rx="420" ry="90" fill="#3a1e2a" ${A.S(5)}/><ellipse cx="420" cy="1720" rx="340" ry="64" fill="none" stroke="#e2322b" stroke-width="5" opacity=".5"/>`;
    // lamp glow
    s += `<rect x="-400" y="-400" width="1880" height="2720" fill="url(#s_lamp)"/>`;
    return s;
  }

  function desk(t) {
    let s = '';
    // desk on the right
    s += `<path d="M560 1200 L1120 1200 L1120 1240 L560 1240Z" fill="#4a3628" ${A.S(5)}/>`;
    s += `<path d="M590 1240 L590 1560 M1090 1240 L1090 1560" stroke="#0d0c12" stroke-width="14"/><path d="M590 1240 L590 1560 M1090 1240 L1090 1560" stroke="#3a2a20" stroke-width="8"/>`;
    s += A.monitor(640, 900, 380, 250, A.daw(660, 920, 340, 210, t, ((t - 24.4) * 0.22) % 1));
    s += A.keyboard(620, 1150, 330);
    s += A.speaker(960, 1010, 110, 190, Math.max(0, Math.sin(t * Math.PI * 140 / 60)) ** 8);
    // desk lamp
    s += `<path d="M1040 1200 L1060 1060 L980 1000" fill="none" ${A.S(9)}/><path d="M950 970 L1010 990 L990 1040 L930 1020Z" fill="#e2322b" ${A.S(4)}/>`;
    // tower PC under desk
    s += `<rect x="900" y="1290" width="140" height="260" rx="8" fill="#16151d" ${A.S(5)}/><circle cx="970" cy="1330" r="9" fill="#6a8fd8" filter="url(#s_glow)"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="920" y="${1370 + i * 26}" width="100" height="8" fill="#26252f"/>`;
    return s;
  }

  // alias stickers that pop up on the wall / monitor, then get torn off
  const STK = [
    { t: T.roro, x: 700, y: 760, r: -8, txt: 'RORO', bg: '#f2cf5b', fg: '#141018' },
    { t: T.glock, x: 900, y: 720, r: 7, txt: 'BIG GLOCK', bg: '#e2322b', fg: '#f4efe4' },
    { t: T.pretty, x: 800, y: 860, r: -3, txt: 'PRETTYSTREET', bg: '#f4efe4', fg: '#141018' },
  ];
  function stickers(t) {
    let s = '';
    STK.forEach((k, i) => {
      if (t < k.t) return;
      const pk = backOut(prog(t, k.t, k.t + 0.25));
      const tear = prog(t, T.tear + i * 0.12, T.tear + i * 0.12 + 0.9);
      const dy = easeIn(tear) * 1200, rot = k.r + tear * (i % 2 ? 140 : -160), dx = tear * (i - 1) * 200;
      const w = k.txt.length * 26 + 40;
      s += `<g transform="translate(${k.x + dx} ${k.y + dy}) rotate(${rot}) scale(${lerp(1.8, 1, pk)})" opacity="${clamp(pk * 3)}">
        <rect x="${-w / 2}" y="-34" width="${w}" height="68" rx="6" fill="${k.bg}" ${A.S(5)}/>
        <text x="0" y="16" font-family="Oswald" font-weight="700" font-size="44" text-anchor="middle" fill="${k.fg}">${k.txt}</text></g>`;
    });
    return s;
  }

  // listeners: little headphone-head icons popping all around
  function listeners(t) {
    if (t < T.listeners - 0.4) return '';
    let s = '';
    const n = Math.floor(clamp((t - T.listeners + 0.4) / 1.4) * 26);
    for (let i = 0; i < n; i++) {
      const x = 60 + hash(i * 3) * 960, y = 260 + hash(i * 5) * 700;
      const k = backOut(prog(t, T.listeners - 0.4 + i * 0.05, T.listeners - 0.2 + i * 0.05));
      const fl = Math.sin(t * 3 + i) * 6;
      s += `<g transform="translate(${x} ${y + fl}) scale(${0.85 * k})" opacity="0.92">
        <circle r="44" fill="#f0cfb8" ${A.S(5)}/><path d="M-50 0 Q-50 -64 0 -64 Q50 -64 50 0" fill="none" ${A.S(10)}/>
        <rect x="-62" y="-16" width="22" height="40" rx="8" fill="#e2322b" ${A.S(4)}/><rect x="40" y="-16" width="22" height="40" rx="8" fill="#e2322b" ${A.S(4)}/>
        <path d="M-14 12 Q0 22 14 12" fill="none" ${A.S(4)}/><circle cx="-14" cy="-6" r="4" fill="#0d0c12"/><circle cx="14" cy="-6" r="4" fill="#0d0c12"/></g>`;
    }
    return s;
  }

  let root, el = {};
  function init(stage) {
    root = document.createElement('div'); root.className = 'scene';
    root.innerHTML = `<svg class="layer" viewBox="0 0 1080 1920">${A.defs(P)}
      <g id="s_bg">${room()}</g>
      <g id="s_desk" filter="url(#s_boil)"></g>
      <g id="s_stk"></g>
      <g id="s_herowrap"><ellipse cx="330" cy="1760" rx="200" ry="30" fill="#000" opacity=".5" filter="url(#s_blur8)"/><g id="s_mic" filter="url(#s_boil)">${A.micStand(330, 1760, 640, true)}</g><g id="s_hero" filter="url(#s_boil)"></g></g>
      <g id="s_fg"></g>
      <rect id="s_dim" x="-500" y="-500" width="2080" height="2920" fill="#05040a" opacity="0"/>
      <rect id="s_redl" x="-500" y="-500" width="2080" height="2920" fill="url(#s_red)" opacity="0" style="mix-blend-mode:screen"/>
      <g id="s_spot"></g>
      <g id="s_lis"></g>
      ${A.vignette(P, 0.9)}
      <rect id="s_flash" x="-500" y="-500" width="2080" height="2920" fill="#fff" opacity="0"/>
    </svg>`;
    stage.appendChild(root);
    for (const id of ['bg', 'desk', 'stk', 'herowrap', 'hero', 'dim', 'redl', 'spot', 'lis', 'flash', 'fg']) el[id] = root.querySelector('#s_' + id);
  }

  function camera(t) {
    // start inside the window (continuity with scene 2), pull back to reveal the room
    const k = easeInOut(prog(t, 24.0, 26.2));
    let c = { s: lerp(4.2, 1.06, k), fx: lerp(WIN[0], 560, k), fy: lerp(WIN[1], 1000, k) };
    // slow push toward him during the aliases, then punch in on ПЛАТИНА
    c.s *= 1 + 0.08 * easeInOut(prog(t, 26.2, T.tear));
    c.fx = lerp(c.fx, 420, easeInOut(prog(t, T.tear, T.platina)));
    c.s *= 1 + 0.12 * easeInOut(prog(t, T.tear, T.platina)) + 0.06 * easeOut(prog(t, T.platina, 37.4));
    const sh = A.shake(t, [[T.roro, 6], [T.glock, 6], [T.pretty, 6], [T.platina, 26]]);
    c.sx = sh.sx; c.sy = sh.sy;
    return c;
  }

  function update(t) {
    const c = camera(t);
    el.bg.setAttribute('transform', A.cam(c, 0.85));
    el.desk.setAttribute('transform', A.cam(c, 1));
    el.stk.setAttribute('transform', A.cam(c, 0.9));
    el.herowrap.setAttribute('transform', A.cam(c, 1.08));
    el.desk.innerHTML = desk(t);
    el.stk.innerHTML = stickers(t);
    const beat = t * 140 / 60;
    const rec = t > 26.0;
    const vo = Math.max(0, Math.sin(t * 13)) * Math.max(0, Math.sin(t * 5.3));
    const st = {
      pose: rec ? 'mic' : 'idle', headphones: true, expr: t > T.platina ? 'smirk' : (rec ? 'sing' : 'closed'),
      mouthOpen: rec && t < T.tear ? vo : 0, headBob: rec ? -Math.abs(Math.sin(beat * Math.PI / 2)) * 10 : 0,
      breathe: (Math.sin(t * 2) + 1) / 2, headTilt: t > T.platina ? -3 : 0,
    };
    if (t > T.tear && t < T.platina) { st.expr = 'closed'; st.mouthOpen = 0; }
    el.hero.innerHTML = `<g transform="translate(330 1770) scale(.92)">${Platina.draw(st)}</g>
      ${t > T.platina ? `<g opacity="${1 - prog(t, T.platina + 0.6, 37.3)}">${[[-30, -660], [60, -620], [10, -580]].map(([x, y], i) => { const k = prog(t, T.platina + i * 0.1, T.platina + 0.5 + i * 0.1); return `<path transform="translate(${330 + x * 0.92} ${1770 + y * 0.92}) scale(${Math.sin(k * Math.PI) * 1.4})" d="M0 -30 L8 -8 L30 0 L8 8 L0 30 L-8 8 L-30 0 L-8 -8Z" fill="#fff"/>`; }).join('')}</g>` : ''}`;
    // musical notes while recording
    el.fg.setAttribute('transform', A.cam(c, 1.1));
    el.fg.innerHTML = rec && t < T.tear ? A.notes(t, [[460, 900, 0.1, '#f2cf5b'], [560, 1000, 0.5, '#e2322b'], [380, 820, 0.8, '#f4efe4']]) : '';
    // «Но со временем…» dim the room, spotlight on him; listeners pop; red light on ПЛАТИНА
    const dim = prog(t, T.tear + 0.3, T.tear + 1.0);
    el.dim.setAttribute('opacity', 0.55 * dim * (1 - 0.6 * prog(t, T.platina, T.platina + 0.3)));
    el.spot.innerHTML = dim > 0 ? `<g transform="${A.cam(c, 1.08)}"><path d="M240 -200 L440 -200 L620 1800 L60 1800Z" fill="#fff4d8" opacity="${0.16 * dim}" style="mix-blend-mode:screen"/><ellipse cx="330" cy="1770" rx="260" ry="40" fill="#fff4d8" opacity="${0.18 * dim}"/></g>` : '';
    el.lis.innerHTML = listeners(t);
    el.lis.setAttribute('opacity', 1 - prog(t, T.platina - 0.1, T.platina + 0.2));
    el.redl.setAttribute("opacity", easeOut(prog(t, T.platina, T.platina + 0.15)) * (0.4 + 0.12 * Math.sin(t * 12)));
    const fk = t - T.platina;
    el.flash.setAttribute('opacity', fk > 0 && fk < 0.3 ? 0.8 * (1 - fk / 0.3) : 0);
    A.boil(root, t, c.s);
  }

  SCENES.push({ name: 'steps', t0: SC.t0, t1: SC.t1, xin: 0.4, init, update, root: () => root });
})();
