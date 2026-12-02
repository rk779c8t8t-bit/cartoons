// Shared helpers: easing, seeded random, perspective, paper/grain textures, rain.
(function (root) {
  const L = {};
  L.clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  L.lerp = (a, b, k) => a + (b - a) * k;
  L.prog = (t, a, b) => L.clamp((t - a) / (b - a));
  L.easeIn = (k) => k * k * k;
  L.easeOut = (k) => 1 - Math.pow(1 - k, 3);
  L.easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  L.backOut = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  L.elastic = (k) => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI) / 3) + 1);
  L.rand = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  L.hash = (i) => { let x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // Paper texture & film grain generated once on canvases → data URLs
  L.makeNoise = (w, h, seed, amt, fibers) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); const im = g.createImageData(w, h); const r = L.rand(seed);
    for (let i = 0; i < w * h; i++) { const v = 128 + (r() - 0.5) * amt; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    if (fibers) {
      g.globalAlpha = 0.08;
      for (let i = 0; i < fibers; i++) { g.strokeStyle = r() > 0.5 ? '#fff' : '#000'; g.lineWidth = 0.6 + r(); g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 40, y + (r() - .5) * 40, x + (r() - .5) * 60, y + (r() - .5) * 60); g.stroke(); }
      // soft blotches
      for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rr = 40 + r() * 160; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.25; g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    }
    return c.toDataURL();
  };

  // Rain on a 2D canvas. Deterministic for time t.
  L.drawRain = (ctx, t, W, H, opt) => {
    opt = Object.assign({ n: 260, wind: -0.18, alpha: 0.28, seed: 7, groundY: 1700, splash: true, zoom: 1 }, opt || {});
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    for (let i = 0; i < opt.n; i++) {
      const d = 0.35 + L.hash(i + opt.seed) * 0.65; // depth (1 = close)
      const sp = 1500 + d * 1700;
      const len = (26 + d * 60) * opt.zoom;
      const x0 = L.hash(i * 3.1 + opt.seed) * (W + 300) - 150;
      const y = ((L.hash(i * 7.7 + opt.seed) * (H + 200) + t * sp) % (H + 200)) - 100;
      const x = x0 + opt.wind * (y + 100);
      ctx.strokeStyle = `rgba(200,210,235,${opt.alpha * d})`;
      ctx.lineWidth = 1 + d * 1.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + opt.wind * len, y + len); ctx.stroke();
    }
    if (opt.splash) {
      for (let i = 0; i < 46; i++) {
        const period = 0.35 + L.hash(i + 91) * 0.4;
        const ph = ((t + L.hash(i + 13) * period) % period) / period;
        const x = L.hash(i * 5.3 + 2) * W;
        const y = opt.groundY + L.hash(i * 2.9 + 4) * (H - opt.groundY);
        const r = 4 + ph * 16;
        ctx.strokeStyle = `rgba(200,210,235,${0.35 * (opt.alpha / 0.28) * (1 - ph)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  };

  // Perspective helper: vanishing point (vx,vy); point on near plane (x,y) pushed to depth d (0 near … ∞)
  L.persp = (vx, vy, x, y, d, k = 1) => { const s = 1 / (1 + k * d); return [vx + (x - vx) * s, vy + (y - vy) * s]; };
  L.quad = (a, b, c, d) => `M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]} L${d[0]} ${d[1]}Z`;

  // Text "type-on" with a hit: returns css for a word block.
  L.pop = (t, t0, dur = 0.28) => {
    const k = L.prog(t, t0, t0 + dur);
    if (k <= 0) return { o: 0, s: 1.6, y: 0 };
    return { o: L.clamp(k * 3), s: 1 + 0.6 * (1 - L.backOut(k)), y: 0 };
  };

  root.L = L;
})(window);
