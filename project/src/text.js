// On-screen typography layer (not affected by the camera), styled after the reference:
// tape-label badge, heavy condensed caps, red key words, yellow dates.
(function () {
  const { prog, clamp, easeOut, backOut, lerp } = L;
  const COL = { w: '#f4efe4', r: '#e2322b', y: '#f2cf5b' };
  let layer, nodes = [];
  function init(stage) {
    layer = document.createElement('div'); layer.className = 'layer'; layer.id = 'textLayer'; stage.appendChild(layer);
    for (const T of window.TEXTS) {
      const d = document.createElement('div'); d.className = 'txt ' + T.kind;
      if (T.kind === 'badge') d.innerHTML = `<span class="tape">${T.text}</span>`;
      else {
        d.style.top = T.y + 'px'; d.style.fontSize = T.size + 'px';
        d.innerHTML = T.words.map(([w, c]) => `<span class="w" style="color:${COL[c]}">${w}</span>`).join(' ') + (T.strike ? '<i class="strike"></i>' : '');
      }
      layer.appendChild(d); nodes.push({ T, d, ws: [...d.querySelectorAll('.w')], st: d.querySelector('.strike') });
    }
  }
  const stg = (T, i) => Array.isArray(T.stagger) ? (T.stagger[i] || 0) : i * (T.stagger || 0);
  function update(t) {
    for (const { T, d, ws, st } of nodes) {
      const vis = t >= T.t0 - 0.01 && t < T.t1 + 0.35;
      d.style.display = vis ? 'block' : 'none'; if (!vis) continue;
      const out = prog(t, T.t1, T.t1 + 0.3);
      if (T.kind === 'badge') {
        const k = prog(t, T.t0, T.t0 + 0.5);
        const y = lerp(-140, 0, backOut(k)) - 140 * easeOut(out); const r = lerp(-14, -2.5, easeOut(k));
        d.style.transform = `translate(-50%, ${y}px) rotate(${r}deg)`; d.style.opacity = clamp(k * 4);
        continue;
      }
      d.style.opacity = 1 - out; d.style.transform = `translateX(-50%) translateY(${-50 * easeOut(out)}px)`;
      ws.forEach((w, i) => {
        const t0 = T.t0 + stg(T, i);
        const k = prog(t, t0, t0 + (T.hit ? 0.2 : 0.28));
        const s = T.hit ? lerp(2.4, 1, easeOut(k)) + 0.07 * Math.sin(clamp((t - t0 - 0.2) / 0.3) * Math.PI) : lerp(1.6, 1, backOut(k));
        w.style.opacity = clamp(k * 2.5); w.style.transform = `scale(${s})`;
        w.style.filter = k < 1 ? `blur(${(1 - k) * 6}px)` : 'none';
      });
      if (st) {
        const k = easeOut(prog(t, T.strike, T.strike + 0.22));
        st.style.width = (k * 108) + '%';
        d.style.opacity = (1 - out) * (k > 0 ? lerp(1, 0.55, k) : 1);
      }
    }
  }
  window.TEXTLAYER = { init, update };
})();
