/* Фоновые эффекты: частицы, искры и световые линии (Canvas 2D) */
(function () {
  const cv = document.getElementById("fx");
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, parts = [], streaks = [], boost = 0;
  const COLORS = ["255,201,6", "232,0,45", "95,139,255", "255,255,255"];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = Math.floor(innerWidth * dpr);
    H = cv.height = Math.floor(innerHeight * dpr);
  }
  function spawnParticle(init) {
    return {
      x: Math.random() * W, y: init ? Math.random() * H : H + 10,
      r: (Math.random() * 1.8 + 0.4) * dpr, vy: -(Math.random() * 0.35 + 0.08) * dpr,
      vx: (Math.random() - 0.5) * 0.2 * dpr, a: Math.random() * 0.5 + 0.15,
      c: COLORS[(Math.random() * COLORS.length) | 0], tw: Math.random() * Math.PI * 2
    };
  }
  function spawnStreak() {
    const c = Math.random();
    return {
      x: W + Math.random() * W * 0.5, y: Math.random() * H,
      len: (Math.random() * 260 + 120) * dpr, v: (Math.random() * 14 + 10) * dpr,
      w: (Math.random() * 1.6 + 0.6) * dpr,
      col: c < 0.45 ? "95,139,255" : c < 0.8 ? "232,0,45" : "255,201,6", a: Math.random() * 0.5 + 0.25
    };
  }
  resize();
  const N = innerWidth < 800 ? 45 : 110;
  for (let i = 0; i < N; i++) parts.push(spawnParticle(true));
  for (let i = 0; i < 6; i++) streaks.push(spawnStreak());
  addEventListener("resize", resize);

  function frame() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (const p of parts) {
      p.x += p.vx - boost * 6 * dpr; p.y += p.vy; p.tw += 0.03;
      if (p.y < -10 || p.x < -20) Object.assign(p, spawnParticle(false), p.x < -20 ? { x: W + 10, y: Math.random() * H } : {});
      const a = p.a * (0.6 + 0.4 * Math.sin(p.tw));
      ctx.fillStyle = `rgba(${p.c},${a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    for (const s of streaks) {
      s.x -= s.v * (1 + boost * 4);
      if (s.x + s.len < -50) Object.assign(s, spawnStreak());
      const g = ctx.createLinearGradient(s.x, 0, s.x + s.len, 0);
      g.addColorStop(0, `rgba(${s.col},0)`); g.addColorStop(0.3, `rgba(${s.col},${s.a})`); g.addColorStop(1, `rgba(${s.col},0)`);
      ctx.strokeStyle = g; ctx.lineWidth = s.w;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.len, s.y); ctx.stroke();
    }
    boost *= 0.95;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Скоростные линии внутри слайдов (DOM + GSAP) */
  function speedlines(container, count, dur) {
    container.innerHTML = "";
    const cls = ["", "r", "b", "y", "", "b"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("i");
      el.className = cls[i % cls.length];
      el.style.top = (Math.random() * 100) + "%";
      el.style.width = (Math.random() * 380 + 160) + "px";
      container.appendChild(el);
      gsap.fromTo(el, { x: 0, opacity: 0 }, {
        x: -(2400 + Math.random() * 600), opacity: 1, duration: (dur || 0.9) + Math.random() * 0.8,
        ease: "none", repeat: -1, delay: Math.random() * 2
      });
    }
  }

  window.FX = { kick(v) { boost = Math.min(1.5, boost + (v || 1)); }, speedlines };
})();
