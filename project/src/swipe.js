// Paper-swipe transition: a torn sheet of dark paper sweeps across the frame, the cut happens behind it.
(function () {
  const { prog, easeInOut, hash } = L;
  let svg;
  function edge(seed) {
    let d = 'M0 -100'; for (let y = -100; y <= 2020; y += 60) d += ` L${(hash(seed + y) - 0.5) * 50} ${y}`; return d;
  }
  function init(stage) {
    const div = document.createElement('div'); div.className = 'layer'; stage.appendChild(div);
    div.innerHTML = `<svg viewBox="0 0 1080 1920" width="1080" height="1920" style="overflow:visible"><g id="sw"></g></svg>`;
    svg = div.querySelector('#sw');
  }
  function update(t) {
    let s = '';
    TIMINGS.swipes.forEach((tc, i) => {
      const k = prog(t, tc - 0.22, tc + 0.22);
      if (k <= 0 || k >= 1) return;
      const dir = i % 2 ? -1 : 1, x = dir * (1 - 2 * easeInOut(k)) * 1400 + 540; // sheet centre
      const w = 1500, x0 = x - w / 2;
      s += `<g transform="translate(${x0} 0) skewX(${dir * -6})">
        <rect x="0" y="-120" width="${w}" height="2160" fill="#1b1622"/>
        <rect x="0" y="-120" width="${w}" height="2160" fill="#e2322b" opacity=".08"/>
        <path d="${edge(i * 7)} L-40 2020 L-40 -100Z" transform="translate(0 0)" fill="#e9dcc4"/>
        <path d="${edge(i * 7 + 3)} L40 2020 L40 -100Z" transform="translate(${w} 0)" fill="#e9dcc4"/>
        <text x="${w / 2}" y="1000" font-family="Oswald" font-weight="700" font-size="260" text-anchor="middle" fill="#fff" opacity=".04">ПЛАТИНА</text></g>`;
    });
    svg.innerHTML = s;
  }
  window.SWIPE = { init, update };
})();
