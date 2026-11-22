/* Навигация, масштабирование сцены, звук, полноэкранный режим */
(function () {
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const { list: slides, defs } = window.SLIDES;
  const N = slides.length, stage = $("#stage");
  let cur = -1, busy = false, soundOn = true, started = false, tl = null;

  /* ---------- масштабирование 1920×1080 под экран ---------- */
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `scale(${s})`;
    stage.style.left = (innerWidth - 1920 * s) / 2 + "px";
    stage.style.top = (innerHeight - 1080 * s) / 2 + "px";
    $("#rotate").classList.toggle("show", innerHeight > innerWidth && innerWidth < 900);
  }
  addEventListener("resize", fit); fit();

  /* ---------- звук ---------- */
  const A = { music: $("#aMusic"), engine: $("#aEngine"), whoosh: $("#aWhoosh"), gear: $("#aGear"), impact: $("#aImpact"), gun: $("#aGun") };
  const VOL = { music: 0.32, engine: 0.85, whoosh: 0.55, gear: 0.35, impact: 0.6, gun: 0.5 };
  function sfx(name) {
    if (!soundOn || !started) return;
    const a = A[name]; if (!a) return;
    try { a.currentTime = 0; a.volume = VOL[name]; const p = a.play(); if (p) p.catch(() => {}); } catch (e) {}
  }
  function setSound(on) {
    soundOn = on;
    $("#soundBtn").classList.toggle("sound-off", !on);
    if (on && started) { A.music.volume = 0; const p = A.music.play(); if (p) p.catch(() => {}); gsap.to(A.music, { volume: VOL.music, duration: 2 }); }
    else { Object.values(A).forEach(a => a.pause()); }
  }

  /* ---------- построение слайдов ---------- */
  slides.forEach((sl, i) => { if (defs[i] && defs[i].build) defs[i].build(sl); });
  const dots = $("#dots");
  slides.forEach((sl, i) => {
    const b = document.createElement("button"); b.title = `${i + 1}. ${sl.dataset.title}`;
    b.addEventListener("click", () => go(i)); dots.appendChild(b);
  });
  $("#hudTot").textContent = String(N).padStart(2, "0");

  function hud() {
    $("#hudCur").textContent = String(cur + 1).padStart(2, "0");
    $("#hudTitle").textContent = slides[cur].dataset.title;
    $("#progress i").style.width = ((cur + 1) / N * 100) + "%";
    $$("#dots button").forEach((b, i) => b.classList.toggle("on", i === cur));
  }

  function enter(i, first) {
    const sl = slides[i];
    sl.classList.add("is-active");
    gsap.set(sl, { opacity: 1, scale: 1, filter: "none", x: 0 });
    tl = defs[i] && defs[i].enter ? defs[i].enter(sl, first) : null;
  }

  /* ---------- скоростной переход между слайдами ---------- */
  function go(n, opts) {
    opts = opts || {};
    if (n < 0 || n >= N || n === cur || busy) return;
    const dir = n > cur ? 1 : -1, old = cur, oldSl = slides[old];
    cur = n; hud();
    if (old < 0) { enter(n, true); return; }
    busy = true;
    if (defs[old] && defs[old].leave) defs[old].leave();
    if (tl) tl.kill();
    sfx("whoosh"); FX.kick(1.2);
    const bars = $$("#wipe b");
    const from = dir > 0 ? "-90%" : "130%", to = dir > 0 ? "130%" : "-90%";
    const t = gsap.timeline({ onComplete: () => { busy = false; } });
    oldSl.classList.add("is-leaving");
    t.to(oldSl, { scale: 1.08, x: -120 * dir, filter: "blur(8px) brightness(.6)", duration: 0.55, ease: "power2.in" }, 0)
      .fromTo(bars, { left: from }, { left: to, duration: 1.0, stagger: dir > 0 ? 0.05 : -0.05, ease: "power3.inOut" }, 0)
      .call(() => {
        oldSl.classList.remove("is-active", "is-leaving");
        gsap.set(oldSl, { clearProps: "transform,filter" });
        enter(n, false);
      }, null, 0.5)
      .fromTo(slides[n], { x: 160 * dir }, { x: 0, duration: 0.8, ease: "power3.out" }, 0.5);
  }
  const next = () => go(cur + 1), prev = () => go(cur - 1);
  function restart() {
    if (busy) return;
    if (cur === 0) { if (tl) tl.kill(); enter(0, true); return; }
    go(0);
    if (soundOn) setTimeout(() => sfx("engine"), 600);
  }

  /* ---------- полноэкранный режим ---------- */
  function fullscreen() {
    const d = document, el = d.documentElement;
    if (!(d.fullscreenElement || d.webkitFullscreenElement)) (el.requestFullscreen || el.webkitRequestFullscreen || function () {}).call(el);
    else (d.exitFullscreen || d.webkitExitFullscreen || function () {}).call(d);
  }
  function credits() { $("#credits").classList.toggle("open"); }

  /* ---------- управление ---------- */
  const actions = { next, prev, restart, fullscreen, credits, sound: () => setSound(!soundOn) };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]"); if (!b) return;
    e.preventDefault(); actions[b.dataset.action] && actions[b.dataset.action]();
  });
  document.addEventListener("keydown", (e) => {
    if (!started) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(true); } return; }
    if ($("#credits").classList.contains("open")) { if (e.key === "Escape" || e.key.toLowerCase() === "c") credits(); return; }
    switch (e.key) {
      case "ArrowRight": case "PageDown": case " ": case "Spacebar": e.preventDefault(); next(); break;
      case "ArrowLeft": case "PageUp": case "Backspace": e.preventDefault(); prev(); break;
      case "Home": e.preventDefault(); restart(); break;
      case "End": go(N - 1); break;
      default:
        const k = e.key.toLowerCase();
        if (k === "f" || k === "а") fullscreen();
        else if (k === "m" || k === "ь") setSound(!soundOn);
        else if (k === "c" || k === "с") credits();
        else if (/^[0-9]$/.test(k)) go(k === "0" ? 9 : +k - 1);
    }
  });
  // свайпы на сенсорных экранах
  let tx = 0, ty = 0, tIgnore = false;
  addEventListener("touchstart", (e) => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; tIgnore = !!e.target.closest(".swiper, .hud, #credits"); }, { passive: true });
  addEventListener("touchend", (e) => {
    if (tIgnore || !started) return;
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) dx < 0 ? next() : prev();
  }, { passive: true });
  // HUD гаснет при бездействии
  let idleT; const wake = () => { $("#hud").classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => $("#hud").classList.add("idle"), 3500); };
  ["mousemove", "touchstart", "keydown"].forEach(ev => addEventListener(ev, wake, { passive: true })); wake();

  /* ---------- список источников ---------- */
  const cl = $("#creditList");
  (window.CREDITS || []).forEach(c => {
    const li = document.createElement("li");
    li.innerHTML = `<b>${c.use}</b> — «${c.title}», автор: ${c.author || "см. страницу файла"}, ${c.license}. <a href="${c.url}" target="_blank" rel="noopener">Wikimedia Commons</a>`;
    cl.appendChild(li);
  });

  /* ---------- старт ---------- */
  function start(withSound) {
    if (started) return; started = true;
    gsap.to("#start", { opacity: 0, duration: 0.6, onComplete: () => $("#start").remove() });
    setSound(withSound);
    go(0);
  }
  $("#startBtn").addEventListener("click", () => start(true));
  $("#startSilent").addEventListener("click", () => start(false));
  // ?autostart — для автоматических проверок и записи видео
  const q = new URLSearchParams(location.search);
  if (q.has("autostart")) { start(false); if (q.get("slide")) { const n = +q.get("slide") - 1; setTimeout(() => go(n), 50); } }

  window.APP = { sfx, go, next, prev, get cur() { return cur; }, get busy() { return busy; } };
})();
