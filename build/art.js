// Генерация иллюстраций (SVG -> PNG) для презентации
// Все размеры: 200 px на дюйм слайда.
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const React = require("react");
const RDS = require("react-dom/server");

const OUT = path.join(__dirname, "assets");
fs.mkdirSync(OUT, { recursive: true });

async function png(name, w, h, body, defs = "") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join(OUT, name + ".png"));
}

// Простой детерминированный генератор случайных чисел
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- Фон слайдов ----------
async function background() {
  const W = 2667, H = 1500;
  const defs = `
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0A2342"/><stop offset="0.6" stop-color="#071A33"/><stop offset="1" stop-color="#05122A"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.1" r="0.6">
      <stop offset="0" stop-color="#1D5C8F" stop-opacity="0.45"/><stop offset="1" stop-color="#1D5C8F" stop-opacity="0"/>
    </radialGradient>`;
  let lines = "";
  for (let i = 0; i < 6; i++) {
    const y = 1260 + i * 42;
    lines += `<path d="M1300 ${y} C1600 ${y - 40} 1900 ${y + 40} 2200 ${y} S2600 ${y - 30} 2700 ${y}" fill="none" stroke="#3FA9F5" stroke-opacity="${0.10 - i * 0.012}" stroke-width="3"/>`;
  }
  await png("bg", W, H, `<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>${lines}`, defs);
}

// ---------- Титульный слайд ----------
async function titleScene() {
  const W = 2667, H = 1500;
  const defs = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#040D1E"/><stop offset="0.55" stop-color="#0F2A4C"/><stop offset="0.75" stop-color="#1F4670"/><stop offset="1" stop-color="#0A2342"/>
    </linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#16406A"/><stop offset="1" stop-color="#061528"/>
    </linearGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#030A18" stop-opacity="0.88"/><stop offset="0.45" stop-color="#030A18" stop-opacity="0.55"/><stop offset="0.7" stop-color="#030A18" stop-opacity="0"/>
    </linearGradient>
    <filter id="blur40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
    <filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
    <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#CFE8FF" stop-opacity="0.55"/><stop offset="1" stop-color="#CFE8FF" stop-opacity="0"/>
    </radialGradient>`;
  let clouds = "";
  seed = 11;
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = 60 + rnd() * 520, rx = 220 + rnd() * 380, ry = 60 + rnd() * 110;
    const c = ["#0B1B33", "#132B4B", "#1A3658", "#08152A"][i % 4];
    clouds += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="0.85"/>`;
  }
  // Город
  let city = "";
  seed = 3;
  let x = 0;
  while (x < 2000) {
    const bw = 70 + rnd() * 120, bh = 120 + rnd() * 330, top = 1120 - bh;
    city += `<rect x="${x}" y="${top}" width="${bw}" height="${bh + 40}" fill="#0A1A30"/>`;
    for (let wy = top + 20; wy < 1100; wy += 34) {
      for (let wx = x + 12; wx < x + bw - 18; wx += 26) {
        if (rnd() < 0.22) city += `<rect x="${wx}" y="${wy}" width="12" height="16" fill="#FFD27A" opacity="${0.35 + rnd() * 0.5}"/>`;
      }
    }
    x += bw + 6 + rnd() * 20;
  }
  // Отражения в воде
  let refl = "";
  for (let i = 0; i < 40; i++) {
    const rx2 = rnd() * 2000, ry2 = 1140 + rnd() * 300;
    refl += `<rect x="${rx2}" y="${ry2}" width="${40 + rnd() * 120}" height="4" fill="#FFD27A" opacity="${0.08 + rnd() * 0.15}"/>`;
  }
  const bolt = "M1530 90 L1505 180 L1530 200 L1480 320 L1505 335 L1455 470 M1505 335 L1560 380";
  const lightning = `<path d="${bolt}" fill="none" stroke="#BFE3FF" stroke-width="22" opacity="0.35" filter="url(#blur6)"/>
    <path d="${bolt}" fill="none" stroke="#F5FBFF" stroke-width="5" opacity="0.85" stroke-linejoin="round"/>`;
  const body = `
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <circle cx="560" cy="260" r="260" fill="url(#moon)"/>
    <circle cx="560" cy="260" r="58" fill="#DCEBFA" opacity="0.65"/>
    <g filter="url(#blur40)">${clouds}</g>
    ${lightning}
    ${city}
    <rect x="0" y="1110" width="${W}" height="${H - 1110}" fill="url(#sea)"/>
    ${refl}
    <rect width="${W}" height="${H}" fill="url(#shade)"/>`;
  await png("title_bg", W, H, body, defs);

  // Большая волна (прозрачный фон)
  const wdefs = `
    <linearGradient id="wb" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5CC8F0"/><stop offset="0.35" stop-color="#1C7FB8"/><stop offset="0.7" stop-color="#0B4A7D"/><stop offset="1" stop-color="#062B4D"/>
    </linearGradient>
    <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#BFEFFF"/><stop offset="1" stop-color="#2A93C9"/>
    </linearGradient>
    <linearGradient id="inner" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#031A33" stop-opacity="0.9"/><stop offset="1" stop-color="#0B4A7D" stop-opacity="0"/>
    </linearGradient>
    <filter id="f8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="f3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`;
  // корпус волны
  const bodyPath = "M900 1500 C1250 1480 1480 1330 1610 1080 C1720 860 1770 600 1930 420 C2080 250 2330 190 2520 250 C2600 275 2650 300 2667 320 L2667 1500 Z";
  // гребень-завиток, нависающий влево
  const lipPath = "M1930 420 C2060 260 2320 200 2510 260 C2380 250 2200 285 2085 365 C2015 415 1980 475 1968 545 C1940 505 1924 462 1930 420 Z";
  let streaks = "";
  for (let i = 0; i < 9; i++) {
    const o = i * 55;
    streaks += `<path d="M${1000 + o * 1.6} 1500 C${1330 + o} ${1440 - o * 0.3} ${1560 + o * 0.9} ${1250 - o * 0.6} ${1680 + o * 0.8} ${1030 - o * 0.9}" fill="none" stroke="#9EE3FF" stroke-opacity="${0.18 - i * 0.012}" stroke-width="${10 - i * 0.7}" stroke-linecap="round"/>`;
  }
  let foam = "";
  seed = 21;
  for (let i = 0; i < 120; i++) {
    const t = rnd();
    const fx = 1930 + t * 600 + (rnd() - 0.5) * 60;
    const fy = 420 - Math.sin(t * Math.PI) * 170 + (rnd() - 0.6) * 80;
    foam += `<circle cx="${fx}" cy="${fy}" r="${4 + rnd() * 16}" fill="#FFFFFF" opacity="${0.35 + rnd() * 0.6}"/>`;
  }
  let spray = "";
  for (let i = 0; i < 60; i++) {
    const fx = 1900 + rnd() * 700, fy = 150 + rnd() * 260;
    spray += `<circle cx="${fx}" cy="${fy}" r="${2 + rnd() * 6}" fill="#E6F7FF" opacity="${0.2 + rnd() * 0.4}"/>`;
  }
  const wave = `
    <path d="${bodyPath}" fill="url(#wb)"/>
    <path d="M2050 560 C2200 520 2400 560 2667 640 L2667 1100 C2400 900 2200 780 2050 560 Z" fill="url(#inner)"/>
    ${streaks}
    <path d="${lipPath}" fill="url(#lip)"/>
    <g filter="url(#f3)">${foam}</g>
    <g filter="url(#f8)">${spray}</g>
    <path d="M1610 1080 C1700 900 1760 640 1930 420" fill="none" stroke="#E6F7FF" stroke-width="10" stroke-opacity="0.55" filter="url(#f3)"/>`;
  await png("title_wave", W, H, wave, wdefs);

  // Передний план — вода
  const fdefs = `<linearGradient id="fw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E3A63"/><stop offset="1" stop-color="#03101F"/></linearGradient><filter id="fb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`;
  let fpath = "M0 1330";
  for (let i = 0; i <= 12; i++) {
    const xx = i * 230;
    fpath += ` Q${xx + 115} ${1290 + (i % 2) * 30} ${xx + 230} 1325`;
  }
  fpath += ` L${W} ${H} L0 ${H} Z`;
  const fl = `<path d="${fpath.split(" L")[0]}" fill="none" stroke="#BFEFFF" stroke-opacity="0.55" stroke-width="6" filter="url(#fb)"/>`;
  await png("title_front", W, H, `<path d="${fpath}" fill="url(#fw)"/>${fl}`, fdefs);
}

// ---------- Схема затопления (слайд 2) ----------
const FW = 1170, FH = 990;
const groundPath = `M0 560 C120 555 220 600 300 680 C340 720 370 750 420 760 L560 765 C585 770 590 800 600 850 C610 870 660 870 670 850 C680 800 690 772 715 766 L860 760 C930 750 960 700 1000 600 C1040 500 1080 470 1170 465 L${FW} ${FH} L0 ${FH} Z`;
function house(x, baseY, w, h, wall, roof) {
  const win = `<rect x="${x + w * 0.2}" y="${baseY - h * 0.6}" width="${w * 0.22}" height="${h * 0.25}" fill="#FFE29A"/><rect x="${x + w * 0.58}" y="${baseY - h * 0.6}" width="${w * 0.22}" height="${h * 0.25}" fill="#FFE29A"/>`;
  return `<rect x="${x}" y="${baseY - h}" width="${w}" height="${h}" fill="${wall}"/>
    <path d="M${x - 12} ${baseY - h} L${x + w / 2} ${baseY - h - w * 0.45} L${x + w + 12} ${baseY - h} Z" fill="${roof}"/>${win}
    <rect x="${x + w * 0.4}" y="${baseY - h * 0.35}" width="${w * 0.2}" height="${h * 0.35}" fill="#5A3A22"/>`;
}
function tree(x, baseY, s = 1) {
  return `<rect x="${x - 6 * s}" y="${baseY - 60 * s}" width="${12 * s}" height="${60 * s}" fill="#5A3A22"/>
    <circle cx="${x}" cy="${baseY - 80 * s}" r="${38 * s}" fill="#2E7D4F"/><circle cx="${x - 22 * s}" cy="${baseY - 60 * s}" r="${26 * s}" fill="#256B43"/><circle cx="${x + 24 * s}" cy="${baseY - 62 * s}" r="${26 * s}" fill="#2B7448"/>`;
}
async function floodDiagram() {
  const defs = `
    <clipPath id="clip"><rect width="${FW}" height="${FH}" rx="34"/></clipPath>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C4F73"/><stop offset="1" stop-color="#6E93B5"/></linearGradient>
    <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A5636"/><stop offset="1" stop-color="#3B2717"/></linearGradient>
    <linearGradient id="riv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FA9F5"/><stop offset="1" stop-color="#155D96"/></linearGradient>
    <filter id="cb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>`;
  let clouds = "";
  seed = 5;
  for (let i = 0; i < 10; i++) clouds += `<ellipse cx="${rnd() * FW}" cy="${60 + rnd() * 160}" rx="${120 + rnd() * 160}" ry="${40 + rnd() * 40}" fill="${i % 2 ? "#1C3553" : "#253F5E"}"/>`;
  const body = `<g clip-path="url(#clip)">
    <rect width="${FW}" height="${FH}" fill="url(#sky)"/>
    <g filter="url(#cb)">${clouds}</g>
    <path d="M550 820 L730 820 L720 870 L560 870 Z" fill="url(#riv)"/>
    ${tree(120, 600, 1.1)}${tree(230, 640, 0.9)}
    ${house(450, 762, 120, 105, "#E9DCC3", "#B3472F")}
    ${house(760, 762, 110, 100, "#DCE6EE", "#7B4B9A")}
    ${tree(905, 735, 0.9)}
    ${house(1035, 470, 110, 100, "#F1E3C8", "#2E8B57")}
    <path d="${groundPath}" fill="url(#soil)"/>
    <path d="M0 560 C120 555 220 600 300 680 C340 720 370 750 420 760 L560 765 C585 770 590 800 600 850 C610 870 660 870 670 850 C680 800 690 772 715 766 L860 760 C930 750 960 700 1000 600 C1040 500 1080 470 1170 465" fill="none" stroke="#5BAF5B" stroke-width="16"/>
    <path d="M550 820 L730 820" stroke="#BFEFFF" stroke-width="4" opacity="0.7"/>
  </g>`;
  await png("flood_base", FW, FH, body, defs);

  // Вода наводнения: заполняет всё, что ниже уровня 640 и выше земли
  const level = 640;
  let wavy = `M0 ${level}`;
  for (let i = 0; i < 14; i++) wavy += ` q${FW / 28} -14 ${FW / 14} 0`;
  wavy += ` L${FW} ${FH} L0 ${FH} Z`;
  const wdefs = `
    <clipPath id="clip"><rect width="${FW}" height="${FH}" rx="34"/></clipPath>
    <mask id="m"><rect width="${FW}" height="${FH}" fill="#fff"/><path d="${groundPath}" fill="#000"/></mask>
    <linearGradient id="fw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E8FD0"/><stop offset="1" stop-color="#0D3E6B"/></linearGradient>`;
  let lines = "";
  for (let i = 0; i < 6; i++) lines += `<path d="M${80 + i * 170} ${level + 40 + (i % 3) * 30} q40 -10 80 0" stroke="#BFEFFF" stroke-width="5" fill="none" opacity="0.5"/>`;
  await png("flood_water", FW, FH, `<g clip-path="url(#clip)"><g mask="url(#m)"><path d="${wavy}" fill="url(#fw)" opacity="0.86"/>${lines}<path d="M0 ${level} ${wavy.slice(wavy.indexOf("q"), wavy.indexOf(" L"))}" fill="none" stroke="#CFF1FF" stroke-width="6" opacity="0.8"/></g></g>`, wdefs);

  // Дождь (полупрозрачный слой)
  let rain = "";
  seed = 9;
  for (let i = 0; i < 160; i++) {
    const rx = rnd() * FW, ry = rnd() * 760;
    rain += `<line x1="${rx}" y1="${ry}" x2="${rx - 10}" y2="${ry + 38}" stroke="#D6ECFF" stroke-width="3" opacity="${0.25 + rnd() * 0.35}"/>`;
  }
  await png("flood_rain", FW, FH, `<g clip-path="url(#clip)">${rain}</g>`, `<clipPath id="clip"><rect width="${FW}" height="${FH}" rx="34"/></clipPath>`);
}

// ---------- Схема цунами (слайд 3) ----------
async function tsunamiDiagram() {
  const W = 2426, H = 770, SURF = 200;
  const defs = `
    <clipPath id="clip"><rect width="${W}" height="${H}" rx="34"/></clipPath>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16324F"/><stop offset="1" stop-color="#4E7BA3"/></linearGradient>
    <linearGradient id="ocean" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F7DBE"/><stop offset="0.5" stop-color="#0C4677"/><stop offset="1" stop-color="#05213D"/></linearGradient>
    <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B5440"/><stop offset="1" stop-color="#2E2219"/></linearGradient>
    <linearGradient id="land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E8A3E"/><stop offset="1" stop-color="#2F5B27"/></linearGradient>`;
  const floor = `M0 ${H} L0 690 L440 690 L455 650 L1450 650 C1650 640 1800 420 1950 260 C1990 225 2020 210 2060 ${SURF + 6} L${W} 150 L${W} ${H} Z`;
  let town = "";
  seed = 4;
  let x = 2140;
  while (x < W - 40) {
    const bw = 40 + rnd() * 40, bh = 40 + rnd() * 70;
    const by = 178 - (x - 2140) * 0.12;
    town += `<rect x="${x}" y="${by - bh}" width="${bw}" height="${bh + 20}" fill="${["#E9DCC3", "#DCE6EE", "#F1E3C8"][Math.floor(rnd() * 3)]}"/><rect x="${x}" y="${by - bh}" width="${bw}" height="8" fill="#B3472F"/>`;
    x += bw + 14;
  }
  let surfLines = "";
  for (let i = 0; i < 10; i++) surfLines += `<path d="M${100 + i * 190} ${SURF + 25 + (i % 3) * 18} q30 -8 60 0" stroke="#BFEFFF" stroke-width="3" fill="none" opacity="0.35"/>`;
  const body = `<g clip-path="url(#clip)">
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <rect y="${SURF}" width="${W}" height="${H - SURF}" fill="url(#ocean)"/>
    ${surfLines}
    <path d="${floor}" fill="url(#rock)"/>
    <path d="M2060 ${SURF + 6} L${W} 150 L${W} 175 L2060 ${SURF + 16} Z" fill="#E3C98F"/>
    <path d="M2140 186 L${W} 140 L${W} 160 L2140 200 Z" fill="url(#land)"/>
    ${town}
    <line x1="448" y1="650" x2="448" y2="${H}" stroke="#E63946" stroke-width="6" stroke-dasharray="18 12"/>
    <line x1="0" y1="${SURF}" x2="2060" y2="${SURF}" stroke="#CFF1FF" stroke-width="3" opacity="0.7"/>
  </g>`;
  await png("tsu_base", W, H, body, defs);

  // малая волна-«горб» в открытом океане (360x80)
  const hdefs = `<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5CC8F0"/><stop offset="1" stop-color="#1F7DBE"/></linearGradient>`;
  await png("tsu_hump", 360, 80, `<path d="M0 80 C90 80 120 20 180 20 C240 20 270 80 360 80 Z" fill="url(#h)"/><path d="M95 62 C130 40 150 24 180 22 C210 24 230 40 265 62" fill="none" stroke="#E6F7FF" stroke-width="5" opacity="0.8"/>`, hdefs);

  // большая волна у берега (420x380)
  const bdefs = `<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7FD8F7"/><stop offset="0.5" stop-color="#1F7DBE"/><stop offset="1" stop-color="#0C4677"/></linearGradient><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`;
  let foam = "";
  seed = 30;
  for (let i = 0; i < 40; i++) {
    const t = rnd();
    foam += `<circle cx="${190 + t * 170}" cy="${40 + Math.abs(t - 0.4) * 120 + (rnd() - 0.5) * 30}" r="${3 + rnd() * 9}" fill="#fff" opacity="${0.4 + rnd() * 0.5}"/>`;
  }
  await png("tsu_big", 420, 380, `<path d="M0 380 C120 370 170 300 200 200 C225 110 260 40 330 30 C380 25 410 50 420 70 L420 380 Z" fill="url(#b)"/><path d="M330 30 C280 40 250 80 245 130 C265 95 300 85 330 95 C300 70 320 40 360 40 Z" fill="#CFF1FF"/><g filter="url(#f)">${foam}</g>`, bdefs);
}

// ---------- Тревожный рюкзак (слайд 5) ----------
async function backpack() {
  const W = 640, H = 760;
  const defs = `
    <linearGradient id="bp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9A4D"/><stop offset="1" stop-color="#C94F12"/></linearGradient>
    <linearGradient id="pk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F27A2E"/><stop offset="1" stop-color="#A8400E"/></linearGradient>
    <filter id="sh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>`;
  const body = `
    <ellipse cx="320" cy="730" rx="230" ry="22" fill="#000" opacity="0.35" filter="url(#sh)"/>
    <path d="M230 130 C230 40 410 40 410 130" fill="none" stroke="#7A3510" stroke-width="30" stroke-linecap="round"/>
    <rect x="110" y="120" width="420" height="600" rx="110" fill="url(#bp)"/>
    <path d="M110 260 C110 160 200 120 320 120 C440 120 530 160 530 260 C430 300 210 300 110 260 Z" fill="#E0662A"/>
    <path d="M115 262 C215 300 425 300 525 262" fill="none" stroke="#7A3510" stroke-width="8"/>
    <rect x="170" y="390" width="300" height="270" rx="60" fill="url(#pk)"/>
    <path d="M170 460 L470 460" stroke="#7A3510" stroke-width="6"/>
    <rect x="175" y="560" width="290" height="22" fill="#E8F4FF" opacity="0.9"/>
    <rect x="285" y="250" width="70" height="70" rx="12" fill="#fff"/>
    <rect x="310" y="260" width="20" height="50" fill="#E63946"/><rect x="295" y="275" width="50" height="20" fill="#E63946"/>
    <rect x="90" y="330" width="40" height="300" rx="20" fill="#A8400E"/>
    <rect x="510" y="330" width="40" height="300" rx="20" fill="#A8400E"/>`;
  await png("backpack", W, H, body, defs);
}

// ---------- Город после наводнения (слайд 7) ----------
async function afterFlood() {
  const W = 1126, H = 1000, MUD = 690;
  const defs = `
    <clipPath id="clip"><rect width="${W}" height="${H}" rx="34"/></clipPath>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C78A0"/><stop offset="1" stop-color="#B9D3E6"/></linearGradient>
    <linearGradient id="mud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7B6345"/><stop offset="1" stop-color="#4A3A28"/></linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
    <filter id="cb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>`;
  function bhouse(x, w, h, wall, roof, broken) {
    const base = 840;
    let s = `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${wall}"/>
      <path d="M${x - 14} ${base - h} L${x + w / 2} ${base - h - w * 0.42} L${x + w + 14} ${base - h} Z" fill="${roof}"/>
      <rect x="${x}" y="${MUD}" width="${w}" height="${base - MUD}" fill="#6B5034" opacity="0.55"/>
      <line x1="${x}" y1="${MUD}" x2="${x + w}" y2="${MUD}" stroke="#4A3A28" stroke-width="5"/>
      <rect x="${x + w * 0.15}" y="${base - h * 0.72}" width="${w * 0.25}" height="${h * 0.2}" fill="#2B3E52"/>
      <rect x="${x + w * 0.6}" y="${base - h * 0.72}" width="${w * 0.25}" height="${h * 0.2}" fill="#2B3E52"/>
      <rect x="${x + w * 0.4}" y="${base - h * 0.32}" width="${w * 0.2}" height="${h * 0.32}" fill="#3E2A18"/>`;
    if (broken) s += `<path d="M${x + w * 0.62} ${base - h * 0.7} l${w * 0.08} ${h * 0.08} l-${w * 0.05} ${h * 0.05} l${w * 0.09} ${h * 0.05}" stroke="#fff" stroke-width="4" fill="none"/>
      <path d="M${x + w * 0.1} ${base - h * 0.95} l${w * 0.15} ${h * 0.35} l-${w * 0.06} ${h * 0.12} l${w * 0.1} ${h * 0.2}" stroke="#3A2A1C" stroke-width="7" fill="none"/>`;
    return s;
  }
  let planks = "";
  seed = 12;
  for (let i = 0; i < 9; i++) {
    const px = 80 + rnd() * 950, py = 870 + rnd() * 90;
    planks += `<rect x="${px}" y="${py}" width="${50 + rnd() * 60}" height="10" fill="#8A6A44" transform="rotate(${(rnd() - 0.5) * 40} ${px} ${py})"/>`;
  }
  const body = `<g clip-path="url(#clip)">
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <circle cx="900" cy="170" r="160" fill="url(#sun)"/><circle cx="900" cy="170" r="55" fill="#FFE29A"/>
    <g filter="url(#cb)"><ellipse cx="300" cy="140" rx="260" ry="60" fill="#E6EEF5" opacity="0.8"/><ellipse cx="700" cy="230" rx="200" ry="40" fill="#DCE6EE" opacity="0.7"/></g>
    ${bhouse(70, 230, 300, "#E9DCC3", "#B3472F", true)}
    ${bhouse(400, 200, 260, "#DCE6EE", "#5B6C8F", false)}
    ${bhouse(700, 240, 320, "#F1E3C8", "#2E8B57", true)}
    <rect y="840" width="${W}" height="${H - 840}" fill="url(#mud)"/>
    <ellipse cx="330" cy="905" rx="150" ry="24" fill="#6E93B5" opacity="0.85"/>
    <ellipse cx="820" cy="940" rx="190" ry="26" fill="#6E93B5" opacity="0.85"/>
    ${planks}
    <g transform="rotate(14 1010 840)"><rect x="1000" y="420" width="22" height="430" fill="#5A3A22"/><rect x="960" y="440" width="100" height="14" fill="#5A3A22"/></g>
    <path d="M1062 452 C1000 600 960 760 940 880" fill="none" stroke="#1B1B1B" stroke-width="5"/>
    <path d="M928 870 l-20 -18 m20 18 l-24 6 m24 -6 l-6 -26 m6 26 l18 -16" stroke="#FFD166" stroke-width="5"/>
  </g>`;
  await png("after_base", W, H, body, defs);

  let wavy = `M0 ${MUD}`;
  for (let i = 0; i < 12; i++) wavy += ` q${W / 24} -14 ${W / 12} 0`;
  const wd = `<clipPath id="clip"><rect width="${W}" height="${H}" rx="34"/></clipPath><linearGradient id="fw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E7F8F"/><stop offset="1" stop-color="#3B4B3A"/></linearGradient>`;
  await png("after_water", W, H, `<g clip-path="url(#clip)"><path d="${wavy} L${W} ${H} L0 ${H} Z" fill="url(#fw)" opacity="0.93"/><path d="${wavy}" fill="none" stroke="#DDEFF5" stroke-width="5" opacity="0.7"/></g>`, wd);
}

// ---------- Карта побережья (слайд 8) ----------
async function coastMap() {
  const W = 1266, H = 1000;
  const coast = "M330 0 C300 140 380 260 340 400 C300 540 400 640 360 780 C340 880 380 950 370 1000";
  const defs = `
    <clipPath id="clip"><rect width="${W}" height="${H}" rx="34"/></clipPath>
    <linearGradient id="sea" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0C4677"/><stop offset="1" stop-color="#2E8FD0"/></linearGradient>
    <linearGradient id="land" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9D9A8"/><stop offset="0.6" stop-color="#9DBF7A"/><stop offset="1" stop-color="#6E9B55"/></linearGradient>`;
  let seaLines = "";
  for (let i = 0; i < 14; i++) seaLines += `<path d="M${30 + (i % 3) * 90} ${40 + i * 70} q25 -10 50 0 q25 10 50 0" stroke="#BFEFFF" stroke-width="3" fill="none" opacity="0.4"/>`;
  let blocks = "";
  for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
    blocks += `<rect x="${470 + c * 95}" y="${180 + r * 105}" width="70" height="75" rx="6" fill="#D8D2C4" stroke="#A79F8E" stroke-width="2"/>`;
  }
  let contours = "";
  for (let i = 0; i < 6; i++) {
    contours += `<ellipse cx="1060" cy="430" rx="${260 - i * 38}" ry="${330 - i * 48}" fill="${i === 5 ? "#5E8A45" : "none"}" stroke="#4E7A3A" stroke-width="3" opacity="${0.4 + i * 0.1}"/>`;
  }
  const body = `<g clip-path="url(#clip)">
    <rect width="${W}" height="${H}" fill="url(#land)"/>
    ${contours}
    <path d="${coast} L0 1000 L0 0 Z" fill="url(#sea)"/>
    ${seaLines}
    <path d="${coast}" fill="none" stroke="#E8D49A" stroke-width="34"/>
    <path d="M450 0 L450 1000 M450 160 L770 160 M450 500 L1000 450 M450 820 L1000 600" stroke="#F4F1EA" stroke-width="14" fill="none"/>
    ${blocks}
  </g>`;
  await png("map_base", W, H, body, defs);

  const rdefs = `<clipPath id="clip"><rect width="${W}" height="${H}" rx="34"/></clipPath>
    <pattern id="hatch" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="28" fill="#E63946" fill-opacity="0.28"/><line x1="0" y1="0" x2="0" y2="28" stroke="#E63946" stroke-width="8" opacity="0.6"/></pattern>`;
  await png("map_risk", W, H, `<g clip-path="url(#clip)"><path d="${coast} L770 1000 L770 0 Z" fill="url(#hatch)"/><path d="M770 0 L770 1000" stroke="#E63946" stroke-width="6" stroke-dasharray="20 12"/></g>`, rdefs);

  await png("map_safe", W, H, `<g clip-path="url(#clip)"><ellipse cx="1060" cy="430" rx="150" ry="190" fill="#2DC653" fill-opacity="0.45" stroke="#1E9E40" stroke-width="8" stroke-dasharray="22 12"/></g>`, `<clipPath id="clip"><rect width="${W}" height="${H}" rx="34"/></clipPath>`);

  const arrow = (d) => `<path d="${d}" fill="none" stroke="#1E9E40" stroke-width="18" stroke-linecap="round" marker-end="url(#ah)"/>`;
  const adefs = `<marker id="ah" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0 L4 2 L0 4 Z" fill="#1E9E40"/></marker>`;
  await png("map_arrows", W, H, arrow("M520 160 C650 160 760 220 880 300") + arrow("M560 500 C700 490 800 470 900 440") + arrow("M560 820 C700 760 820 680 920 590"), adefs);
}

// ---------- Эвакуация от побережья (слайд 9) ----------
async function evacScene() {
  const W = 1166, H = 1000;
  const defs = `
    <clipPath id="clip"><rect width="${W}" height="${H}" rx="34"/></clipPath>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B3A5C"/><stop offset="1" stop-color="#6E93B5"/></linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F7DBE"/><stop offset="1" stop-color="#062B4D"/></linearGradient>
    <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E9E4A"/><stop offset="1" stop-color="#2F5B27"/></linearGradient>`;
  const hill = "M300 760 L470 740 C620 720 700 560 800 430 C870 340 940 300 1166 290 L1166 1000 L300 1000 Z";
  const body = `<g clip-path="url(#clip)">
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <rect y="740" width="520" height="${H - 740}" fill="url(#sea)"/>
    <path d="${hill}" fill="url(#hill)"/>
    <path d="M300 760 L470 740 L520 745 L380 790 Z" fill="#E3C98F"/>
    <path d="M490 742 C620 720 700 560 800 430 C870 340 940 300 1060 296" fill="none" stroke="#D8C9A8" stroke-width="22" stroke-dasharray="2 0"/>
    <path d="M490 742 C620 720 700 560 800 430 C870 340 940 300 1060 296" fill="none" stroke="#F4F1EA" stroke-width="4" stroke-dasharray="18 14"/>
    <rect x="1050" y="140" width="10" height="160" fill="#EEE"/>
    <path d="M1060 145 L1150 175 L1060 205 Z" fill="#2DC653"/>
    <rect x="560" y="650" width="10" height="90" fill="#CCC"/>
    <rect x="515" y="590" width="100" height="70" rx="8" fill="#1565C0" stroke="#fff" stroke-width="4"/>
    <path d="M530 640 q15 -30 35 -20 q-10 10 -5 20 q15 -18 35 -15 L600 645 Z" fill="#fff"/>
  </g>`;
  await png("evac_base", W, H, body, defs);

  const wdefs = `<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7FD8F7"/><stop offset="0.5" stop-color="#1F7DBE"/><stop offset="1" stop-color="#0C4677"/></linearGradient><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`;
  let foam = "";
  seed = 44;
  for (let i = 0; i < 30; i++) {
    const t = rnd();
    foam += `<circle cx="${120 + t * 140}" cy="${40 + Math.abs(t - 0.5) * 100 + (rnd() - 0.5) * 25}" r="${3 + rnd() * 8}" fill="#fff" opacity="${0.4 + rnd() * 0.5}"/>`;
  }
  // волна 300x300, вершина справа (движется вправо, к берегу)
  await png("evac_wave", 300, 300, `<path d="M0 300 L0 60 C40 30 120 20 190 40 C240 55 270 90 270 130 C250 105 215 100 190 115 C230 130 250 180 300 300 Z" fill="url(#b)"/><g filter="url(#f)">${foam}</g>`, wdefs);
}

// ---------- Иконки ----------
async function icon(name, Comp, color, size = 256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  await sharp(Buffer.from(svg)).png().toFile(path.join(OUT, "ic_" + name + ".png"));
}

async function icons() {
  const fa = require("react-icons/fa6");
  const gi = require("react-icons/gi");
  const list = {
    rain: fa.FaCloudShowersHeavy, snow: fa.FaSnowflake, river: fa.FaWater, dam: fa.FaHouseCrack,
    housedmg: fa.FaHouseCrack, road: fa.FaRoad, life: fa.FaHeartPulse, warn: fa.FaTriangleExclamation,
    flood: fa.FaHouseFloodWater, tsunami: fa.FaHouseTsunami, broadcast: fa.FaTowerBroadcast,
    docs: fa.FaFileLines, money: fa.FaMoneyBill1Wave, pills: fa.FaPills, medkit: fa.FaKitMedical,
    water: fa.FaBottleWater, food: fa.FaBowlFood, torch: gi.GiFlashlight, phone: fa.FaMobileScreen,
    route: fa.FaRoute, power: fa.FaPlugCircleXmark, calm: fa.FaHandHoldingHeart, rescuer: fa.FaHelmetSafety,
    walk: fa.FaPersonWalking, roof: fa.FaHouseChimney, ban: fa.FaBan, bolt: fa.FaBolt, wave: fa.FaWater,
    home: fa.FaHouseCircleCheck, plug: fa.FaPlug, faucet: fa.FaFaucetDrip, building: fa.FaBuilding,
    phonecall: fa.FaPhoneVolume, map: fa.FaMapLocationDot, bell: fa.FaBell, mountain: fa.FaMountainSun,
    run: fa.FaPersonRunning, quake: fa.FaHouseChimneyCrack, sound: fa.FaVolumeHigh, ebb: fa.FaArrowsDownToLine,
    book: fa.FaBookOpen, globe: fa.FaGlobe, check: fa.FaCircleCheck, eye: fa.FaEye, waves: fa.FaWater,
    clock: fa.FaClock, ear: fa.FaEarListen, backpack: fa.FaSuitcaseMedical, sos: fa.FaHandsHoldingCircle,
    arrowup: fa.FaArrowUp, lowland: fa.FaArrowTrendDown, hourglass: fa.FaHourglassHalf, xmark: fa.FaXmark,
  };
  for (const [k, C] of Object.entries(list)) {
    if (!C) throw new Error("icon missing " + k);
    await icon(k, C, "FFFFFF");
  }
  await icon("warn_red", fa.FaTriangleExclamation, "FF4D5A");
  await icon("ban_red", fa.FaBan, "FF4D5A");
  await icon("check_green", fa.FaCircleCheck, "2DC653");
  await icon("run_white", fa.FaPersonRunning, "FFFFFF");
  await icon("run_yellow", fa.FaPersonRunning, "FFD166");
  await icon("walk_white", fa.FaPersonWalking, "FFFFFF");
}

(async () => {
  await background();
  await titleScene();
  await floodDiagram();
  await tsunamiDiagram();
  await backpack();
  await afterFlood();
  await coastMap();
  await evacScene();
  await icons();
  console.log("art done");
})().catch((e) => { console.error(e); process.exit(1); });
