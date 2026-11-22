/* Построение интерактивных частей и анимации каждого слайда (GSAP) */
(function () {
  const D = window.DATA, IMG = "assets/img/";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const slides = $$(".slide");
  const SFX = (name) => window.APP && window.APP.sfx(name);
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };

  function splitChars(el) {
    const text = el.textContent; el.textContent = "";
    for (const ch of text) {
      const s = document.createElement("span");
      s.className = ch === "." ? "ch dot" : "ch";
      s.textContent = ch === " " ? " " : ch;
      el.appendChild(s);
    }
    return $$(".ch", el);
  }
  // стандартное появление шапки слайда
  function headIn(tl, slide, at) {
    tl.fromTo($$(".kicker", slide), { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: "power3.out" }, at || 0)
      .fromTo($$(".h-title .split > span", slide), { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.12, ease: "power4.out" }, (at || 0) + 0.1);
    return tl;
  }

  /* ---------- схема болида (вид сверху), используется на слайдах 6 и 9 ---------- */
  function carMarkup(opt) {
    opt = opt || {};
    const NV = "#1b2a6b", ST = "#5f8bff", RED = "#e8002d", Y = "#ffc906";
    const m = (s) => s + s.replace(/y="(-?\d+)"/g, (_, v) => `y="${-v}"`);
    const wheel = (x, y, w, h) => `<rect class="pf" x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#111" stroke="#555" stroke-width="3"/>` +
      `<rect x="${x + 10}" y="${y + h / 2 - 3}" width="${w - 20}" height="6" fill="${Y}" opacity=".85"/>`;
    return `
    <g class="part" data-id="aero">
      <path class="pf" d="M200,-170 L700,-170 L790,-120 L790,120 L700,170 L200,170 L165,120 L165,-120Z" fill="rgba(30,65,255,.16)" stroke="#3671c6" stroke-width="2"/>
      <path class="pf" d="M420,-74 C470,-165 640,-165 705,-74Z" fill="#22357e" stroke="${ST}" stroke-width="2"/>
      <path class="pf" d="M420,74 C470,165 640,165 705,74Z" fill="#22357e" stroke="${ST}" stroke-width="2"/>
      <path class="pf" d="M60,-60 L165,-110 L165,110 L60,60Z" fill="rgba(30,65,255,.25)" stroke="#3671c6" stroke-width="2"/>
    </g>
    <g class="part" data-id="sus">
      ${["M170,58 L160,130", "M215,60 L178,130", "M870,40 L890,126", "M935,34 L905,126"].map(d => `<path class="pf" d="${d}" stroke="#8aa0e0" stroke-width="7" stroke-linecap="round" fill="#8aa0e0"/>` + `<path class="pf" d="${d.replace(/,(\d+)/g, ",-$1")}" stroke="#8aa0e0" stroke-width="7" stroke-linecap="round" fill="#8aa0e0"/>`).join("")}
    </g>
    ${opt.noWheels ? "" : `<g class="part" data-id="tyre">${wheel(95, 128, 140, 94)}${wheel(95, -222, 140, 94)}${wheel(840, 125, 115, 80)}${wheel(840, -205, 115, 80)}</g>`}
    <g class="part" data-id="brk">
      <rect class="pf" x="148" y="113" width="34" height="14" rx="3" fill="#666"/><rect class="pf" x="148" y="-127" width="34" height="14" rx="3" fill="#666"/>
      <rect class="pf" x="882" y="110" width="30" height="14" rx="3" fill="#666"/><rect class="pf" x="882" y="-124" width="30" height="14" rx="3" fill="#666"/>
    </g>
    <path d="M60,-40 L200,-58 L380,-72 L700,-72 L770,-58 L860,-40 L1060,-16 Q1080,0 1060,16 L860,40 L770,58 L700,72 L380,72 L200,58 L60,40Z" fill="${NV}" stroke="${ST}" stroke-width="3"/>
    <path d="M380,-18 L1010,-7 L1010,7 L380,18Z" fill="${RED}"/>
    <rect x="1018" y="-11" width="46" height="22" rx="10" fill="${Y}"/>
    <g class="part" data-id="pu">
      <rect class="pf" x="250" y="-46" width="230" height="92" rx="12" fill="#2b3f95" stroke="${ST}" stroke-width="2"/>
      <circle cx="300" cy="0" r="20" fill="none" stroke="#9fb3ff" stroke-width="4"/>
      <path d="M340,-30 H460 M340,0 H460 M340,30 H460" stroke="#9fb3ff" stroke-width="4" stroke-dasharray="14 8"/>
    </g>
    <ellipse cx="722" cy="0" rx="62" ry="34" fill="#05091a" stroke="#8aa0e0" stroke-width="2"/>
    <circle cx="700" cy="0" r="22" fill="#e9ecff"/><path d="M712,-12 A16,16 0 0 1 712,12" stroke="#0b1638" stroke-width="8" fill="none"/>
    <path d="M655,-32 Q725,-52 795,0 Q725,52 655,32" stroke="#c7d2f7" stroke-width="7" fill="none" stroke-linecap="round"/>
    <g class="part" data-id="sw">
      <rect class="pf" x="748" y="-24" width="16" height="48" rx="5" fill="#cfd6f2"/>
      <circle cx="756" cy="-10" r="3" fill="${RED}"/><circle cx="756" cy="10" r="3" fill="${Y}"/>
    </g>
    <g class="part" data-id="fw">
      ${[1040, 1060, 1080].map((x, i) => `<rect class="pf" x="${x}" y="${-198 + i * 10}" width="12" height="${396 - i * 20}" rx="6" fill="${NV}" stroke="${ST}" stroke-width="2"/>`).join("")}
      <rect class="pf" x="1010" y="-210" width="92" height="12" rx="4" fill="${RED}"/><rect class="pf" x="1010" y="198" width="92" height="12" rx="4" fill="${RED}"/>
    </g>
    <g class="part" data-id="rw">
      <rect class="pf" x="0" y="-150" width="56" height="300" rx="6" fill="${NV}" stroke="${ST}" stroke-width="2"/>
      <rect class="pf" x="10" y="-140" width="18" height="280" rx="4" fill="#2c44a8"/>
      <rect class="pf" x="-6" y="-162" width="72" height="12" rx="3" fill="${RED}"/><rect class="pf" x="-6" y="150" width="72" height="12" rx="3" fill="${RED}"/>
    </g>`;
  }
  window.carMarkup = carMarkup;

  /* =========================================================== */
  const S = {};

  /* ---------- 1. ИНТРО ---------- */
  S[0] = {
    build(sl) { this.chars = splitChars($(".w1", sl)).concat(splitChars($(".w2", sl))); },
    enter(sl, first) {
      FX.speedlines($(".speedlines", sl), 14, 0.7);
      const tl = gsap.timeline();
      tl.set($(".blackout", sl), { opacity: 1 })
        .call(() => first && SFX("engine"), null, 0.2)
        .fromTo($(".bg", sl), { scale: 1.45, filter: "blur(14px) brightness(.2)" }, { scale: 1.06, filter: "blur(0px) brightness(1)", duration: 6.5, ease: "power2.out" }, 0)
        .to($(".blackout", sl), { opacity: 0, duration: 2.6, ease: "power2.inOut" }, 0.4)
        .fromTo($$(".beam", sl), { xPercent: -300, opacity: 0 }, { xPercent: 300, opacity: 1, duration: 3, stagger: 0.6, ease: "power2.inOut" }, 1.2)
        .fromTo($(".flare", sl), { scaleX: 0, opacity: 0 }, { scaleX: 1.4, opacity: 1, duration: 0.5, ease: "power4.out" }, 2.4)
        .to($(".flare", sl), { opacity: 0, duration: 0.8 }, 2.9)
        .call(() => SFX("impact"), null, 2.5)
        .fromTo($(".emblem", sl), { scale: 0, rotation: -120, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.1, ease: "back.out(1.7)" }, 2.5)
        .fromTo($(".oracle", sl), { letterSpacing: "2.4em", opacity: 0 }, { letterSpacing: "1.1em", opacity: 1, duration: 1.4, ease: "power3.out" }, 2.8)
        .fromTo(this.chars, { yPercent: 120, opacity: 0, rotateX: -80 }, { yPercent: 0, opacity: 1, rotateX: 0, duration: 0.9, stagger: 0.045, ease: "power4.out" }, 3.0)
        .fromTo($(".tag", sl), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out" }, 3.9)
        .fromTo($(".hint", sl), { opacity: 0 }, { opacity: 1, duration: 1, repeat: -1, yoyo: true }, 4.6);
      return tl;
    }
  };

  /* ---------- 2. ИСТОРИЯ ---------- */
  S[1] = {
    build(sl) {
      const photo = $("#histPhoto"), tl = $("#timeline");
      D.history.forEach((e, i) => {
        const im = new Image(); im.src = IMG + e.img; im.alt = e.title; photo.appendChild(im);
        const n = document.createElement("button");
        n.className = "node"; n.style.left = (i / (D.history.length - 1) * 100) + "%";
        n.innerHTML = `<div class="dot"></div><div class="lbl">${e.y}</div><div class="sub">${e.sub}</div>`;
        n.addEventListener("click", () => { this.stopAuto(); this.show(i); });
        tl.appendChild(n);
      });
      this.cur = -1;
    },
    show(i, instant) {
      const e = D.history[i], ev = $("#histEvent"), imgs = $$("#histPhoto img"), nodes = $$("#timeline .node");
      nodes.forEach((n, k) => { n.classList.toggle("on", k === i); n.classList.toggle("past", k < i); });
      gsap.to("#timeline .axis i", { width: (i / (D.history.length - 1) * 100) + "%", duration: instant ? 0 : 0.8, ease: "power3.inOut" });
      imgs.forEach((im, k) => {
        if (k === i) { im.classList.add("on"); gsap.fromTo(im, { opacity: 0, scale: 1.15, x: 60 }, { opacity: 1, scale: 1.02, x: 0, duration: instant ? 0 : 1.2, ease: "power3.out" }); }
        else if (im.classList.contains("on")) { im.classList.remove("on"); gsap.to(im, { opacity: 0, duration: 0.6 }); }
      });
      $(".yr", ev).textContent = e.y; $("h3", ev).textContent = e.title; $("p", ev).textContent = e.text;
      gsap.fromTo([$(".yr", ev), $("h3", ev), $("p", ev)], { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power3.out" });
      if (!instant) SFX("gear");
      this.cur = i;
    },
    stopAuto() { if (this.auto) { this.auto.kill(); this.auto = null; } },
    enter(sl) {
      this.stopAuto();
      const tl = headIn(gsap.timeline(), sl);
      tl.fromTo("#timeline .node", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.07, ease: "back.out(2)" }, 0.3)
        .fromTo("#histPhoto", { clipPath: "polygon(100% 0,100% 0,100% 100%,100% 100%)" }, { clipPath: "polygon(14% 0,100% 0,100% 100%,0 100%)", duration: 1.2, ease: "power4.inOut" }, 0.1)
        .call(() => this.show(0, true), null, 0.2)
        .fromTo("#histHint", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.2);
      // автопрокрутка событий, пока пользователь не нажал на год
      this.auto = gsap.delayedCall(4.2, function step() {
        const S2 = S[1]; const nx = (S2.cur + 1) % D.history.length;
        S2.show(nx); if (nx < D.history.length - 1) S2.auto = gsap.delayedCall(4.2, step); else S2.auto = null;
      });
      return tl;
    },
    leave() { this.stopAuto(); }
  };

  /* ---------- 3. ЛЕГЕНДЫ ---------- */
  S[2] = {
    build() {
      const box = $("#legendCards");
      D.legends.forEach((d) => {
        const c = document.createElement("article"); c.className = "d-card";
        c.innerHTML = `<div class="ph"><img src="${IMG + d.img}" alt="${d.first} ${d.last}"></div><div class="num">${d.num}</div>
          <div class="info"><div class="nm">${d.first}</div><div class="sn">${d.last}</div>
          <div class="meta">${d.nat} · ${d.years}</div><ul>${d.ach.map(a => `<li>${a}</li>`).join("")}</ul></div><div class="bar"></div>`;
        c.addEventListener("click", () => { $$(".d-card", box).forEach(x => x.classList.toggle("focus", x === c && !c.classList.contains("focus"))); });
        box.appendChild(c);
      });
    },
    enter(sl) {
      const tl = headIn(gsap.timeline(), sl), cards = $$(".d-card", sl);
      tl.fromTo(cards, { y: 160, opacity: 0, rotateY: -35, transformPerspective: 1200 }, { y: 0, opacity: 1, rotateY: 0, duration: 1.1, stagger: 0.12, ease: "power4.out" }, 0.2)
        .fromTo(cards.map(c => $(".ph img", c)), { clipPath: "inset(100% 0 0 0)", scale: 1.3 }, { clipPath: "inset(0% 0 0 0)", scale: 1, duration: 1.2, stagger: 0.12, ease: "power4.inOut" }, 0.35)
        .fromTo(cards.map(c => $(".num", c)), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, stagger: 0.12 }, 0.9)
        .fromTo(cards.map(c => $$("li", c)).flat(), { x: -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, stagger: 0.04 }, 1.2)
        .fromTo($(".also", sl), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8 }, 1.8);
      return tl;
    }
  };

  /* ---------- 4. СОСТАВ 2026 ---------- */
  S[3] = {
    enter(sl) {
      const tl = headIn(gsap.timeline(), sl), cards = $$(".r-card", sl);
      tl.fromTo($(".bg", sl), { scale: 1.25 }, { scale: 1.05, duration: 5, ease: "power2.out" }, 0)
        .fromTo(cards[0], { x: -260, opacity: 0, skewX: 8 }, { x: 0, opacity: 1, skewX: 0, duration: 1.1, ease: "power4.out" }, 0.2)
        .fromTo(cards[1], { x: 260, opacity: 0, skewX: -8 }, { x: 0, opacity: 1, skewX: 0, duration: 1.1, ease: "power4.out" }, 0.35)
        .call(() => SFX("impact"), null, 0.5)
        .fromTo(cards.map(c => $(".big", c)), { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: "expo.out" }, 0.6)
        .fromTo(cards.map(c => $(".ph img", c)), { scale: 1.35, filter: "grayscale(1)" }, { scale: 1, filter: "grayscale(0)", duration: 1.6, ease: "power3.out" }, 0.6)
        .fromTo(cards.map(c => $$(".txt > *, dl > div", c)).flat(), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: "power3.out" }, 0.8)
        .fromTo($$(".footer span, .src", sl), { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: 0.1, duration: 0.6 }, 1.8);
      return tl;
    }
  };

  /* ---------- 5. БОЛИДЫ ---------- */
  S[4] = {
    build(sl) {
      const wrap = $("#carSlides"), th = $("#carThumbs");
      D.cars.forEach((c, i) => {
        const s = document.createElement("div"); s.className = "swiper-slide";
        s.innerHTML = `<img src="${IMG + c.img}" alt="Red Bull ${c.m}" data-swiper-parallax="-200" data-swiper-parallax-scale="1.15">
          <div class="car-txt" data-swiper-parallax="-300" data-swiper-parallax-opacity="0"><div class="model"><small>${c.y} · ${c.eng}</small>${c.m}</div>
          <div class="fact"><b>Интересный факт</b>${c.fact}</div></div>`;
        wrap.appendChild(s);
        const b = document.createElement("button"); b.innerHTML = `${c.m}<span>${c.y}</span>`;
        b.addEventListener("click", () => this.sw.slideTo(i)); th.appendChild(b);
      });
      this.sw = new Swiper("#carSwiper", {
        slidesPerView: "auto", centeredSlides: true, spaceBetween: 40, speed: 900, parallax: true, grabCursor: true,
        keyboard: false, navigation: { prevEl: ".s5 .arrow.prev", nextEl: ".s5 .arrow.next" },
        on: { slideChange: (sw) => { $$("#carThumbs button").forEach((b, k) => b.classList.toggle("on", k === sw.activeIndex)); SFX("gear"); } }
      });
      $$("#carThumbs button")[0].classList.add("on");
    },
    enter(sl) {
      this.sw.slideTo(0, 0);
      const tl = headIn(gsap.timeline(), sl);
      tl.fromTo("#carSwiper", { x: 900, opacity: 0 }, { x: 0, opacity: 1, duration: 1.3, ease: "power4.out" }, 0.1)
        .fromTo("#carThumbs button", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05 }, 0.7)
        .fromTo($$(".arrow", sl), { scale: 0 }, { scale: 1, duration: 0.5, ease: "back.out(2)" }, 1.0);
      return tl;
    }
  };

  /* ---------- 6. ТЕХНОЛОГИИ ---------- */
  const HOTS = { fw: [1060, -150], aero: [560, -140], rw: [28, -105], pu: [365, 0], sus: [905, 80], tyre: [165, 175], brk: [897, -117], sw: [810, 0] };
  S[5] = {
    build() {
      const bp = $("#blueprint");
      let hot = "";
      D.tech.forEach((t, i) => { const [x, y] = HOTS[t.id]; hot += `<g class="hot" data-i="${i}" transform="translate(${x},${y})"><circle class="ring" r="16"/><circle class="core" r="16"/><text>${i + 1}</text></g>`; });
      bp.innerHTML = `<svg class="car" viewBox="-40 -290 1180 580">
        <g opacity=".5" stroke="#3671c6" stroke-width="1.5" fill="#7d93d6" font-family="Exo 2, sans-serif" font-size="16">
          <path d="M1130,-205 V205 M1122,-205 H1138 M1122,205 H1138" fill="none"/><text x="1145" y="6" transform="rotate(90 1145 6)" text-anchor="middle">ширина 1900 мм</text>
          <path d="M165,262 H897 M165,254 V270 M897,254 V270" fill="none"/><text x="531" y="285" text-anchor="middle">колёсная база ≤ 3400 мм (регламент 2026)</text>
        </g>
        <g class="carbody">${carMarkup()}</g>${hot}</svg>`;
      const lg = $("#techLegend");
      D.tech.forEach((t, i) => { const b = document.createElement("button"); b.textContent = `${i + 1}. ${t.name}`; b.addEventListener("click", () => { this.stopAuto(); this.show(i); }); lg.appendChild(b); });
      $$(".hot", bp).forEach(h => h.addEventListener("click", () => { this.stopAuto(); this.show(+h.dataset.i); }));
      $$(".part", bp).forEach(p => p.addEventListener("click", () => { const i = D.tech.findIndex(t => t.id === p.dataset.id); if (i >= 0) { this.stopAuto(); this.show(i); } }));
    },
    show(i) {
      const t = D.tech[i], car = $("#blueprint svg.car"), pn = $("#techPanel");
      car.classList.add("focusing");
      $$(".part", car).forEach(p => p.classList.toggle("on", p.dataset.id === t.id || (t.id === "aero" && ["aero", "fw", "rw"].includes(p.dataset.id))));
      $$(".hot", car).forEach(h => h.classList.toggle("on", +h.dataset.i === i));
      $$("#techLegend button").forEach((b, k) => b.classList.toggle("on", k === i));
      $("img", pn).src = IMG + t.img; $(".pn", pn).textContent = String(i + 1).padStart(2, "0") + " / " + String(D.tech.length).padStart(2, "0");
      $("h3", pn).textContent = t.name; $("p", pn).textContent = t.text; $(".stat", pn).textContent = t.stat;
      gsap.fromTo($(".pimg img", pn), { scale: 1.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: "power3.out" });
      gsap.fromTo($$(".pn, h3, p, .stat", pn), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: "power3.out" });
      this.cur = i;
    },
    stopAuto() { if (this.auto) { this.auto.kill(); this.auto = null; } },
    enter(sl) {
      this.stopAuto();
      const tl = headIn(gsap.timeline(), sl), car = $("#blueprint svg.car");
      car.classList.remove("focusing"); $$(".part", car).forEach(p => p.classList.remove("on"));
      // «чертёж»: детали прорисовываются по очереди
      tl.fromTo($$(".carbody > *", car), { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.05, ease: "power2.out" }, 0.2)
        .fromTo($$(".hot", car), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.5, stagger: 0.07, ease: "back.out(3)" }, 1.0)
        .fromTo("#techLegend button", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.04 }, 1.1)
        .fromTo("#techPanel", { x: 120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: "power3.out" }, 0.6)
        .call(() => this.show(0), null, 0.7);
      this.auto = gsap.delayedCall(4, function step() { const s = S[5]; s.show((s.cur + 1) % D.tech.length); s.auto = gsap.delayedCall(4, step); });
      return tl;
    },
    leave() { this.stopAuto(); }
  };

  /* ---------- 7. ДОСТИЖЕНИЯ ---------- */
  S[6] = {
    build() {
      const svg = $("#winsSvg"), W = 590, H = 440, L = 34, R = 586, T = 26, B = 392, max = 21;
      const n = D.wins.length, slot = (R - L) / n, bw = slot - 6;
      const y = v => B - v / max * (B - T);
      let s = "";
      [5, 10, 15, 20].forEach(v => { s += `<line class="gl" x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`; });
      s += `<g class="bars">`;
      D.wins.forEach(([yr, v], i) => {
        const x = L + i * slot + 3, top = y(v), h = B - top, r = Math.min(4, h);
        const d = h > 0 ? `M${x},${B} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${B} Z` : "";
        s += `<path class="b" data-y="${yr}" data-v="${v}" d="${d || `M${x},${B} h${bw} v-1 h-${bw}Z`}"/>`;
        // невидимая зона наведения больше самого столбца
        s += `<rect class="hit" data-y="${yr}" data-v="${v}" x="${x - 3}" y="${T}" width="${slot}" height="${B - T}" fill="transparent"/>`;
        if (D.constructorTitles.includes(yr)) s += `<text class="crown" x="${x + bw / 2}" y="${top - (v >= 12 ? 26 : 8)}" text-anchor="middle" style="fill:#e8002d;font-size:15px">★</text>`;
        if ([13, 17, 21].includes(v) || (yr === 2025)) s += `<text class="v" x="${x + bw / 2}" y="${top - 8}" text-anchor="middle">${v}</text>`;
        if ((yr - 2005) % 4 === 0) s += `<text x="${x + bw / 2}" y="${B + 22}" text-anchor="middle">${yr}</text>`;
      });
      s += `</g><line class="base" x1="${L}" x2="${R}" y1="${B}" y2="${B}"/>`;
      svg.innerHTML = s;
      const tip = $("#winsChart .tip"), box = $("#winsChart");
      $$(".hit", svg).forEach(h => {
        h.addEventListener("mouseenter", () => {
          const v = +h.dataset.v, yr = +h.dataset.y, bar = $(`.b[data-y="${yr}"]`, svg);
          $$(".b", svg).forEach(b => b.style.opacity = b === bar ? 1 : 0.45);
          tip.textContent = `${yr}: ${v} ${plural(v, "победа", "победы", "побед")}${D.constructorTitles.includes(yr) ? " · Кубок конструкторов" : ""}`;
          const bb = bar.getBBox(), sc = box.clientWidth ? (svg.clientWidth / W) : 1;
          tip.style.left = (svg.offsetLeft + (bb.x + bb.width / 2) * sc) + "px"; tip.style.top = (svg.offsetTop + (bb.y) * sc - 6) + "px"; tip.style.opacity = 1;
        });
        h.addEventListener("mouseleave", () => { tip.style.opacity = 0; $$(".b", svg).forEach(b => b.style.opacity = ""); });
      });
    },
    enter(sl) {
      const tl = headIn(gsap.timeline(), sl), nums = $$(".stat-card .n", sl);
      tl.fromTo($(".bg", sl), { scale: 1.2 }, { scale: 1.04, duration: 6, ease: "power2.out" }, 0)
        .fromTo($$(".stat-card", sl), { y: 80, opacity: 0, rotateX: -40, transformPerspective: 900 }, { y: 0, opacity: 1, rotateX: 0, duration: 0.9, stagger: 0.1, ease: "power4.out" }, 0.2)
        .fromTo($$(".stat-card", sl), { "--p": 0 }, { "--p": 1, duration: 1.6, stagger: 0.1, ease: "power2.inOut" }, 0.5);
      nums.forEach((n, i) => {
        const o = { v: 0 }, target = +n.dataset.count;
        tl.to(o, { v: target, duration: 2.2, ease: "power3.out", onUpdate: () => n.textContent = Math.round(o.v) }, 0.5 + i * 0.1);
      });
      tl.fromTo("#winsChart", { x: 120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: "power3.out" }, 0.4)
        .fromTo("#winsSvg .b", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.9, stagger: 0.04, ease: "power3.out" }, 0.8)
        .fromTo("#winsSvg text.v, #winsSvg text.crown", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05 }, 1.8)
        .fromTo($$(".chip", sl), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, stagger: 0.04, ease: "back.out(2)" }, 1.4)
        .fromTo($$(".titles .k, .stamp", sl), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.4);
      return tl;
    }
  };

  /* ---------- 8. МОМЕНТЫ ---------- */
  S[7] = {
    build() {
      const f = $("#momFeature"), list = $("#momList");
      D.moments.forEach((m, i) => {
        const im = new Image(); im.src = IMG + m.img; im.alt = m.title; f.appendChild(im);
        const b = document.createElement("button");
        b.innerHTML = `<span class="y">${m.y}</span><div class="t">${m.title}</div><div class="w">${m.place}</div><i></i>`;
        b.addEventListener("click", () => this.show(i, true)); list.appendChild(b);
      });
    },
    show(i, user) {
      const m = D.moments[i], imgs = $$("#momFeature img"), btn = $$("#momList button"), cap = $("#momCap");
      if (this.kb) this.kb.kill(); if (this.prog) this.prog.kill();
      imgs.forEach((im, k) => {
        if (k === i) { im.classList.add("on"); gsap.fromTo(im, { opacity: 0 }, { opacity: 1, duration: 0.9 }); this.kb = gsap.fromTo(im, { scale: 1.18, xPercent: -2 }, { scale: 1.02, xPercent: 2, duration: 7, ease: "none" }); }
        else if (im.classList.contains("on")) { im.classList.remove("on"); gsap.to(im, { opacity: 0, duration: 0.9 }); }
      });
      btn.forEach((b, k) => { b.classList.toggle("on", k === i); gsap.set($("i", b), { width: 0 }); });
      $(".yr", cap).textContent = m.y; $(".pl", cap).textContent = m.place; $("h3", cap).textContent = m.title; $("p", cap).textContent = m.text;
      gsap.fromTo($$(".yr, .pl, h3, p", cap), { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: "power3.out" });
      if (user) SFX("gear");
      this.cur = i;
      // «сторис»-прогресс и автопереход к следующему моменту
      this.prog = gsap.to($("i", btn[i]), { width: "100%", duration: 6, ease: "none", onComplete: () => this.show((i + 1) % D.moments.length) });
    },
    enter(sl) {
      const tl = headIn(gsap.timeline(), sl);
      tl.fromTo("#momFeature", { clipPath: "polygon(0 0,0 0,0 100%,0 100%)" }, { clipPath: "polygon(0 0,100% 0,86% 100%,0 100%)", duration: 1.3, ease: "power4.inOut" }, 0)
        .call(() => this.show(0), null, 0.1)
        .fromTo("#momList button", { x: 120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power3.out" }, 0.4);
      return tl;
    },
    leave() { if (this.prog) this.prog.kill(); if (this.kb) this.kb.kill(); }
  };

  /* ---------- 9. ПИТ-СТОП ---------- */
  S[8] = {
    build() {
      const svg = $("#pitSvg"), CY = 400, SC = 0.5, STOP = 300;
      // координаты колёс в системе машины (до масштабирования)
      this.wheels = [[95, 128, 140, 94], [95, -222, 140, 94], [840, 125, 115, 80], [840, -205, 115, 80]];
      const wheel = (w, cls) => `<g class="${cls}"><rect x="${w[0]}" y="${w[1]}" width="${w[2]}" height="${w[3]}" rx="18" fill="#111" stroke="#555" stroke-width="3"/><rect x="${w[0] + 10}" y="${w[1] + w[3] / 2 - 3}" width="${w[2] - 20}" height="6" fill="${cls.includes("new") ? "#ffc906" : "#777"}"/></g>`;
      let crew = "";
      // механики: по три у каждого колеса + домкратчики
      this.wheels.forEach((w, i) => {
        const cx = w[0] + w[2] / 2, out = w[1] > 0 ? w[1] + w[3] + 120 : w[1] - 120;
        [-110, 0, 110].forEach((dx, k) => { crew += `<circle class="mech" cx="${cx + dx}" cy="${out + (w[1] > 0 ? 1 : -1) * (k === 1 ? 20 : 0)}" r="40" fill="#1e41ff" stroke="#9fb3ff" stroke-width="5"/>`; });
      });
      svg.innerHTML = `
        <defs><pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="14" fill="rgba(255,255,255,.05)"/></pattern></defs>
        <rect x="0" y="0" width="1060" height="210" fill="url(#hatch)"/>
        <text x="530" y="120" text-anchor="middle" fill="#7d93d6" font-family="Oswald, sans-serif" font-size="26" letter-spacing="8">ГАРАЖ RED BULL RACING</text>
        <rect x="0" y="210" width="1060" height="380" fill="#151b33"/>
        <rect x="0" y="590" width="1060" height="130" fill="#10152a"/>
        <text x="530" y="668" text-anchor="middle" fill="#56618a" font-family="Exo 2, sans-serif" font-size="20" letter-spacing="6">БЫСТРАЯ ПОЛОСА ПИТ-ЛЕЙН · ЛИМИТ 80 КМ/Ч</text>
        <path d="M0,590 H1060" stroke="#ffffff" stroke-width="4" stroke-dasharray="30 20"/>
        <rect x="${STOP - 30}" y="225" width="${1100 * SC + 60}" height="350" fill="none" stroke="#ffc906" stroke-width="3" stroke-dasharray="16 10" opacity=".6"/>
        <g id="pitCrew" transform="translate(${STOP} ${CY}) scale(${SC})">${crew}</g>
        <g id="pitCar" transform="translate(-700 ${CY}) scale(${SC})">
          <g>${carMarkup({ noWheels: true })}</g>
          <g id="pitWheels">${this.wheels.map(w => wheel(w, "wh old")).join("")}</g>
        </g>
        <g id="pitNew" transform="translate(${STOP} ${CY}) scale(${SC})">${this.wheels.map(w => wheel(w, "wh new")).join("")}</g>
        <g id="pitJacks" transform="translate(${STOP} ${CY}) scale(${SC})">
          <rect class="jack f" x="1110" y="-40" width="160" height="80" rx="10" fill="#e8002d"/>
          <rect class="jack r" x="-230" y="-40" width="160" height="80" rx="10" fill="#e8002d"/>
        </g>`;
      this.STOP = STOP; this.CY = CY; this.SC = SC;
      $("#pitReplay").addEventListener("click", () => { if (this.tl) this.tl.kill(); this.tl = this.anim(); });
    },
    anim() {
      const STOP = this.STOP, CY = this.CY, SC = this.SC, timer = $("#pitTimer"), phase = $("#pitPhase"), lights = $$("#pitLights i");
      const car = $("#pitCar"), olds = $$("#pitWheels .wh"), news = $$("#pitNew .wh"), jf = $("#pitJacks .jack.f"), jr = $("#pitJacks .jack.r");
      const outDir = (i) => this.wheels[i][1] > 0 ? 1 : -1;
      const setPhase = (t) => () => { phase.textContent = t; gsap.fromTo(phase, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.3 }); };
      const T = { v: 0 }, SLOW = 2; // замедление ×2, чтобы было видно каждое действие
      const tl = gsap.timeline();
      tl.set(car, { attr: { transform: `translate(-700 ${CY}) scale(${SC})` } })
        .set(olds, { x: 0, y: 0, opacity: 1 }).set($$("#pitWheels .wh rect:nth-child(2)"), { attr: { fill: "#777" } })
        .set(news, { opacity: 1, y: (i) => outDir(i) * 150 })
        .set([jf, jr], { x: (i) => i ? -90 : 90 })
        .call(() => { timer.firstChild.nodeValue = "0.00"; lights.forEach(l => l.className = ""); }, null, 0)
        .call(setPhase("Въезд в боксы · 80 км/ч"), null, 0)
        .call(() => SFX("whoosh"), null, 0)
        .to(car, { attr: { transform: `translate(${STOP} ${CY}) scale(${SC})` }, duration: 1.8, ease: "power3.out" }, 0)
        .to([jf, jr], { x: 0, duration: 0.25 * SLOW, ease: "power2.out" }, 1.75)
        .call(() => { lights.forEach(l => l.className = "red"); }, null, 1.8)
        .call(setPhase("Замена шин"), null, 1.8)
        .to(T, { v: 1.82, duration: 1.82 * SLOW, ease: "none", onUpdate: () => timer.firstChild.nodeValue = T.v.toFixed(2) }, 1.8)
        .call(() => SFX("gun"), null, 2.0)
        .to(olds, { y: (i) => outDir(i) * 300, opacity: 0, duration: 0.3 * SLOW, ease: "power2.in" }, 2.0)
        .to(news, { y: 0, duration: 0.35 * SLOW, ease: "power2.out" }, 2.0 + 0.45 * SLOW)
        .call(() => SFX("gun"), null, 2.0 + 0.8 * SLOW)
        .to([jf, jr], { x: (i) => i ? -90 : 90, duration: 0.2 * SLOW }, 1.8 + 1.62 * SLOW)
        .call(() => { lights.forEach(l => l.className = "green"); }, null, 1.8 + 1.82 * SLOW)
        .call(setPhase("Выезд! 1,82 секунды"), null, 1.8 + 1.82 * SLOW)
        // новые колёса «переходят» на машину и уезжают вместе с ней
        .set(olds, { y: 0, opacity: 1 }, 1.8 + 1.82 * SLOW)
        .set($$("#pitWheels .wh rect:nth-child(2)"), { attr: { fill: "#ffc906" } }, 1.8 + 1.82 * SLOW)
        .set(news, { opacity: 0 }, 1.8 + 1.82 * SLOW)
        .call(() => SFX("whoosh"), null, 1.9 + 1.82 * SLOW)
        .to(car, { attr: { transform: `translate(1200 ${CY}) scale(${SC})` }, duration: 1.4, ease: "power3.in" }, 1.85 + 1.82 * SLOW);
      return tl;
    },
    enter(sl) {
      const tl = headIn(gsap.timeline(), sl);
      tl.fromTo($(".bg", sl), { scale: 1.2 }, { scale: 1.04, duration: 6 }, 0)
        .fromTo($$(".fact", sl), { x: -100, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, stagger: 0.15, ease: "power3.out" }, 0.4)
        .fromTo("#pitBox", { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out" }, 0.2)
        .fromTo("#pitCrew circle", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.4, stagger: 0.03, ease: "back.out(3)" }, 0.7);
      if (this.tl) this.tl.kill();
      tl.call(() => { this.tl = this.anim(); }, null, 1.2);
      return tl;
    },
    leave() { if (this.tl) this.tl.kill(); }
  };

  /* ---------- 10. ФИНАЛ ---------- */
  S[9] = {
    build(sl) { $(".built", sl).textContent = "BUILT TO WIN."; this.chars = splitChars($(".built", sl)); },
    enter(sl) {
      FX.speedlines($(".speedlines", sl), 22, 0.5);
      const end = $(".endcard", sl);
      end.classList.remove("show");
      const tl = gsap.timeline();
      tl.set([$(".fade", sl)], { opacity: 0 }).set(end, { opacity: 0 })
        .fromTo($(".bg", sl), { scale: 1.3, x: 120, filter: "blur(10px)" }, { scale: 1.05, x: 0, filter: "blur(0px)", duration: 3, ease: "power3.out" }, 0)
        .call(() => SFX("whoosh"), null, 0.1)
        .fromTo(this.chars, { opacity: 0, scale: 2.6, filter: "blur(18px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.7, stagger: 0.09, ease: "power4.out" }, 1.0)
        .call(() => SFX("impact"), null, 2.1)
        .fromTo($(".sub", sl), { opacity: 0, letterSpacing: "1.4em" }, { opacity: 1, letterSpacing: "0.7em", duration: 1.8, ease: "power3.out" }, 2.4)
        .to($(".bg", sl), { scale: 1.12, duration: 6, ease: "none" }, 3)
        // красивое затемнение и появление эмблемы
        .to($(".fade", sl), { opacity: 1, duration: 2.2, ease: "power2.inOut" }, 6.2)
        .call(() => end.classList.add("show"), null, 7.6)
        .to(end, { opacity: 1, duration: 0.01 }, 7.6)
        .fromTo($(".emblem", end), { scale: 0.2, rotation: -90, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.4, ease: "expo.out" }, 7.6)
        .call(() => SFX("impact"), null, 7.7)
        .fromTo($$(".wm, .thanks, .again, .cr", end), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.15, ease: "power3.out" }, 8.2);
      return tl;
    }
  };

  window.SLIDES = { list: slides, defs: S };
})();
