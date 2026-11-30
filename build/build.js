// Сборка презентации «Безопасное поведение при наводнении и цунами»
// node build.js [out.pptx] [--static]
//   --static — версия без «анимационных» слоёв (для PDF)
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");

const OUT = process.argv[2] || "deck.pptx";
const STATIC = process.argv.includes("--static");
const A = (f) => path.join(__dirname, "assets", f + ".png");

const THEME = {
  name: "Вода и безопасность",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "071A33", lt1: "FFFFFF", dk2: "0E2A4F", lt2: "CFE8FF",
    accent1: "3FA9F5", accent2: "FF4D5A", accent3: "2DC653", accent4: "F7931E",
    accent5: "123B66", accent6: "FFD166", hlink: "8FD3FF", folHlink: "B39DDB",
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Безопасное поведение при наводнении и цунами";
pres.subject = "ОБЗР, 9 класс";
pres.author = "Ученик 9 класса";
const C = pres.SchemeColor;
const S = pres.shapes;
const WHITE = C.background1, NAVY = C.text1, CARD = C.text2, LIGHT = C.background2;
const BLUE = C.accent1, RED = C.accent2, GREEN = C.accent3, ORANGE = C.accent4, MID = C.accent5, YELLOW = C.accent6;

pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: THEME.colors.dk1 },
  objects: [],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { path: A("bg") },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.13, h: 0.85, fontSize: 34, bold: true, color: WHITE, valign: "middle", margin: 0 }, text: "" } },
    { text: { text: "ОБЗР · 9 класс · Безопасное поведение при наводнении и цунами", options: { x: 0.6, y: 7.05, w: 8, h: 0.3, fontSize: 10, color: LIGHT, margin: 0 } } },
  ],
  slideNumber: { x: 12.13, y: 7.05, w: 0.6, h: 0.3, fontSize: 10, color: LIGHT, align: "right", margin: 0 },
});

// ---------- Анимации: собираем спецификацию, внедряем в XML на втором шаге ----------
const ANIM = {}; // slideNo -> {transition, effects: []}
let curSlide = 0;
function slideNew(section, transition) {
  if (section) pres.addSection({ title: section });
  curSlide++;
  ANIM[curSlide] = { transition, effects: [] };
  const s = pres.addSlide({ masterName: transition.master || "CONTENT", sectionTitle: currentSection });
  return s;
}
let currentSection = "";
function section(t) { currentSection = t; pres.addSection({ title: t }); }
// fx(names, effect, at(ms), dur(ms), opts)
function fx(names, effect, at, dur = 600, opts = {}) {
  ANIM[curSlide].effects.push({ names: [].concat(names), effect, at, dur, ...opts });
}

let uid = 0;
const nm = (p) => `${p}_${++uid}`;

function text(slide, t, o) {
  const name = o.name || nm("txt");
  slide.addText(t, { isTextBox: true, margin: 0, color: WHITE, valign: "middle", ...o, objectName: name, name: undefined });
  return name;
}
function rect(slide, o) {
  const name = o.name || nm("box");
  const opts = { rectRadius: 0.12, ...o, objectName: name };
  delete opts.name;
  slide.addShape(o.shape || S.ROUNDED_RECTANGLE, opts);
  return name;
}
function img(slide, file, x, y, w, h, name) {
  name = name || nm("img");
  slide.addImage({ path: A(file), x, y, w, h, objectName: name, altText: name });
  return name;
}
// Кружок с иконкой -> [circle, icon]
function iconCircle(slide, icon, x, y, d, fill, transp = 0, ratio = 0.55) {
  const c = rect(slide, { shape: S.OVAL, x, y, w: d, h: d, fill: { color: fill, transparency: transp }, line: { color: fill, transparency: 100 } });
  const s = d * ratio;
  const i = img(slide, "ic_" + icon, x + (d - s) / 2, y + (d - s) / 2, s, s);
  return [c, i];
}
// Строка-карточка: фон + иконка в круге + текст
function row(slide, { x, y, w, h, icon, label, size = 16, fill = CARD, border = BLUE, circle = BLUE, iconFile }) {
  const box = rect(slide, { x, y, w, h, fill: { color: fill, transparency: 8 }, line: { color: border, width: 1.25, transparency: 45 } });
  const d = Math.min(0.62, h - 0.2);
  const ic = iconCircle(slide, iconFile || icon, x + 0.16, y + (h - d) / 2, d, circle);
  const t = text(slide, label, { x: x + d + 0.36, y: y + 0.06, w: w - d - 0.5, h: h - 0.12, fontSize: size });
  return [box, ...ic, t];
}
function pill(slide, t, x, y, w, h, fill, color = WHITE, size = 13) {
  return text(slide, t, { shape: S.ROUNDED_RECTANGLE, rectRadius: h / 2, x, y, w, h, fill: { color: fill }, color, bold: true, fontSize: size, align: "center", line: { color: fill } });
}
function title(slide, t) {
  slide.addText(t, { placeholder: "title" });
  fx("@title", "float", 0, 700);
}

// =====================================================================
// 1. Титульный
// =====================================================================
section("Введение");
{
  const s = slideNew(null, { type: "ripple", master: "TITLE_DARK" });
  const bg = img(s, "title_bg", 0, 0, 13.333, 7.5, "scene_bg");
  const wave = img(s, "title_wave", 0, 0, 13.333, 7.5, "big_wave");
  const front = img(s, "title_front", 0, 0, 13.333, 7.5, "front_water");
  const tag = pill(s, "ОБЗР · 9 класс", 0.7, 1.2, 2.3, 0.46, BLUE, NAVY, 15);
  const t = text(s, "Безопасное поведение\nпри наводнении\nи цунами", { x: 0.7, y: 1.85, w: 7.3, h: 2.5, fontSize: 48, bold: true, valign: "top", fontFace: THEME.headFontFace });
  const sub = text(s, "Правила поведения при природных чрезвычайных ситуациях", { x: 0.7, y: 4.45, w: 6.6, h: 0.95, fontSize: 22, color: LIGHT, valign: "top" });
  fx(bg, "fade", 0, 1200);
  fx(wave, "flyR", 300, 2000, { decel: 80 });
  fx(wave, "path", 2300, 2600, { dx: -0.12, dy: -0.06, loop: true, autoRev: true });
  fx(front, "wipeUp", 700, 1200);
  fx(front, "path", 1900, 3000, { dx: 0.15, dy: 0.02, loop: true, autoRev: true });
  fx(tag, "zoom", 1300, 600);
  fx(t, "float", 1600, 1100);
  fx(sub, "fade", 2500, 900);
  s.addNotes("Здравствуйте! Тема моего выступления — «Безопасное поведение при наводнении и цунами». Наводнения и цунами — опасные природные явления, которые могут разрушать дома и дороги и угрожать жизни людей. Человек не всегда может их предотвратить, но может заранее подготовиться и научиться правильно действовать.");
}

// =====================================================================
// 2. Что такое наводнение?
// =====================================================================
section("Наводнение");
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Что такое наводнение?");
  // Определение
  const defBox = rect(s, { x: 0.6, y: 1.4, w: 5.95, h: 1.2, fill: { color: MID }, line: { color: BLUE, width: 1.5 } });
  const defIc = iconCircle(s, "flood", 0.8, 1.6, 0.8, BLUE);
  const defT = text(s, [
    { text: "Наводнение", options: { bold: true, color: YELLOW } },
    { text: " — значительное затопление территории водой" },
  ], { x: 1.8, y: 1.5, w: 4.6, h: 1.0, fontSize: 19 });
  fx([defBox, ...defIc, defT], "float", 300, 800);

  const h1 = text(s, "Основные причины", { x: 0.6, y: 2.78, w: 5.9, h: 0.4, fontSize: 18, bold: true, color: BLUE });
  fx(h1, "fade", 900, 500);
  const causes = [
    ["rain", "Сильные и продолжительные дожди"], ["snow", "Быстрое таяние снега"],
    ["river", "Разливы рек"], ["dam", "Разрушение плотин и дамб"],
  ];
  causes.forEach(([ic, lab], i) => {
    const x = 0.6 + (i % 2) * 3.05, y = 3.25 + Math.floor(i / 2) * 0.9;
    const r = row(s, { x, y, w: 2.9, h: 0.78, icon: ic, label: lab, size: 14 });
    fx(r, "zoom", 1200 + i * 300, 500);
  });

  const h2 = text(s, "Последствия", { x: 0.6, y: 5.08, w: 5.9, h: 0.4, fontSize: 18, bold: true, color: RED });
  fx(h2, "fade", 6300, 500);
  const cons = [["housedmg", "Разрушение зданий"], ["road", "Повреждение дорог"], ["life", "Угроза жизни людей"]];
  cons.forEach(([ic, lab], i) => {
    const x = 0.6 + i * 2.015;
    const box = rect(s, { x, y: 5.5, w: 1.92, h: 1.2, fill: { color: CARD }, line: { color: RED, width: 1.25 } });
    const c = iconCircle(s, ic, x + 0.685, 5.6, 0.55, RED);
    const t1 = text(s, lab, { x: x + 0.05, y: 6.2, w: 1.82, h: 0.4, fontSize: 13, bold: true, align: "center" });
    fx([box, ...c, t1], "float", 6600 + i * 300, 600);
  });

  // Анимированная схема затопления
  const X = 6.85, Y = 1.4;
  const base = img(s, "flood_base", X, Y, 5.85, 4.95, "flood_base");
  const water = img(s, "flood_water", X, Y, 5.85, 4.95, "flood_water");
  const rain = img(s, "flood_rain", X, Y, 5.85, 4.95, "flood_rain");
  const tNorm = pill(s, "Обычный уровень реки", 9.0, 5.85, 2.3, 0.36, BLUE, NAVY, 12);
  const tFlood = pill(s, "Вода затопила низину ↑", 7.1, 3.95, 2.6, 0.38, RED, WHITE, 13);
  const tSafe = pill(s, "Безопасно на возвышенности", 9.75, 2.6, 2.75, 0.38, GREEN, NAVY, 12);
  fx(base, "fade", 400, 900);
  fx(rain, "fade", 900, 800);
  fx(rain, "path", 1700, 700, { dx: -0.03, dy: 0.25, loop: true, linear: true });
  fx(tNorm, "zoom", 1500, 500);
  fx(water, "wipeUp", 2600, 3200, { linear: true });
  fx(tFlood, "zoom", 5600, 500);
  fx(tFlood, "pulse", 6100, 500, { repeat: 2 });
  fx(tSafe, "zoom", 6100, 500);
  s.addNotes("Наводнение — это значительное затопление территории водой, которое возникает при подъёме уровня воды в реках, озёрах и морях. Основные причины: сильные и продолжительные дожди, быстрое таяние снега, весенние разливы рек, сильный ветер, нагоняющий воду к берегу, а также аварии на плотинах и дамбах. На схеме видно: вода выходит из русла и затапливает низину, а дом на возвышенности остаётся в безопасности. Последствия — разрушение зданий, повреждение дорог и линий электропередачи, загрязнение питьевой воды и угроза жизни людей. Даже небольшой быстрый поток может сбить человека с ног.");
}

// =====================================================================
// 3. Что такое цунами?
// =====================================================================
section("Цунами");
{
  const s = slideNew(null, { type: "ripple" });
  title(s, "Что такое цунами?");
  const cards = [
    ["quake", "Серия мощных волн", "Возникает чаще всего из-за подводных землетрясений"],
    ["waves", "Огромная скорость", "В открытом океане — до 800 км/ч, как у самолёта"],
    ["arrowup", "Рост у берега", "На мелководье волна замедляется и становится выше"],
  ];
  cards.forEach(([ic, h, t], i) => {
    const x = 0.6 + i * 4.145;
    const box = rect(s, { x, y: 1.35, w: 3.84, h: 1.45, fill: { color: CARD }, line: { color: BLUE, width: 1.25, transparency: 40 } });
    const c = iconCircle(s, ic, x + 0.2, 1.35 + 0.35, 0.75, BLUE);
    const th = text(s, h, { x: x + 1.12, y: 1.45, w: 2.6, h: 0.45, fontSize: 18, bold: true, color: YELLOW });
    const tt = text(s, t, { x: x + 1.12, y: 1.9, w: 2.6, h: 0.8, fontSize: 14, valign: "top" });
    fx([box, ...c, th, tt], "float", 300 + i * 350, 700);
  });

  const X = 0.6, Y = 2.98;
  const base = img(s, "tsu_base", X, Y, 12.13, 3.85, "tsu_base");
  fx(base, "fade", 1300, 900);
  // Очаг землетрясения
  const ex = 2.84, ey = 6.43;
  const burst = rect(s, { shape: S.EXPLOSION1, x: ex - 0.45, y: ey - 0.4, w: 0.9, h: 0.8, fill: { color: YELLOW }, line: { color: ORANGE, width: 2 } });
  const up = rect(s, { shape: S.UP_ARROW, x: 3.1, y: 5.55, w: 0.32, h: 0.6, fill: { color: ORANGE }, line: { color: ORANGE } });
  const qLab = text(s, "Подводное землетрясение", { x: 3.55, y: 6.25, w: 3.2, h: 0.4, fontSize: 14, bold: true, color: YELLOW });
  fx(burst, "zoom", 2200, 500);
  fx(burst, "pulse", 2700, 400, { repeat: 3, scale: 120 });
  fx(up, "wipeUp", 2600, 600);
  fx(qLab, "fade", 2800, 600);
  // Круги на поверхности
  const SURF = 3.98;
  const r1 = rect(s, { shape: S.OVAL, x: ex - 0.6, y: SURF - 0.15, w: 1.2, h: 0.3, fill: { color: BLUE, transparency: 100 }, line: { color: "CFF1FF", width: 2 } });
  const r2 = rect(s, { shape: S.OVAL, x: ex - 1.05, y: SURF - 0.25, w: 2.1, h: 0.5, fill: { color: BLUE, transparency: 100 }, line: { color: "CFF1FF", width: 1.5, transparency: 40 } });
  fx(r1, "zoom", 3100, 600);
  fx(r2, "zoom", 3400, 700);
  // Волна бежит к берегу
  const hump = img(s, "tsu_hump", ex - 0.9, SURF - 0.38, 1.8, 0.4, "tsu_hump");
  fx(hump, "fade", 3500, 400);
  fx(hump, "path", 3800, 3600, { dx: 6.0, dy: 0, linear: true });
  const spd = text(s, "Скорость — до 800 км/ч\nВысота волны — обычно менее 1 м", { x: 4.2, y: 4.55, w: 3.8, h: 0.75, fontSize: 15, bold: true });
  fx(spd, "fade", 4200, 700);
  // Большая волна у берега
  const big = img(s, "tsu_big", 9.62, SURF - 1.06, 1.25, 1.13, "tsu_big");
  fx(hump, "exitFade", 7300, 400);
  fx(big, "wipeUp", 7300, 900);
  fx(big, "path", 8300, 1500, { dx: 0.06, dy: -0.03, loop: true, autoRev: true });
  const shore = text(s, "У берега высота волны\nможет превышать 10 м", { x: 8.55, y: 4.5, w: 3.0, h: 0.75, fontSize: 15, bold: true, color: WHITE, align: "right" });
  fx(shore, "zoom", 8200, 600);
  s.addNotes("Цунами — это серия мощных морских волн, которые возникают чаще всего из-за подводных землетрясений, реже — из-за подводных оползней и извержений вулканов. В открытом океане волна невысокая, но движется очень быстро — до 800 км/ч, со скоростью реактивного самолёта. При подходе к берегу глубина уменьшается, волна замедляется и резко растёт в высоту. В России цунами угрожают Курильским островам, Камчатке, Сахалину и другим районам тихоокеанского побережья.");
}

// =====================================================================
// 4. Как распознать опасность?
// =====================================================================
section("Признаки опасности");
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Как распознать опасность?");
  const cols = [
    { x: 0.6, icon: "flood", head: "Наводнение", fly: "flyL", items: ["Резкий подъём уровня воды", "Предупреждения экстренных служб", "Затопление низменных участков"] },
    { x: 6.83, icon: "tsunami", head: "Цунами", fly: "flyR", items: ["Сильное землетрясение у побережья", "Необычный сильный грохот со стороны моря", "Внезапный отход воды от берега"] },
  ];
  cols.forEach((c, ci) => {
    const panel = rect(s, { x: c.x, y: 1.4, w: 5.9, h: 4.6, fill: { color: CARD }, line: { color: BLUE, width: 1.25, transparency: 40 } });
    const ic = iconCircle(s, c.icon, c.x + 0.3, 1.6, 0.85, BLUE);
    const h = text(s, c.head, { x: c.x + 1.35, y: 1.65, w: 4.3, h: 0.75, fontSize: 28, bold: true });
    fx([panel, ...ic, h], c.fly, 300 + ci * 200, 900, { decel: 80 });
    c.items.forEach((it, i) => {
      const y = 2.72 + i * 1.07;
      const box = rect(s, { x: c.x + 0.25, y, w: 5.4, h: 0.9, fill: { color: RED, transparency: 82 }, line: { color: RED, width: 1.5 } });
      const w = img(s, "ic_warn_red", c.x + 0.45, y + 0.19, 0.52, 0.52);
      const t = text(s, it, { x: c.x + 1.17, y: y + 0.05, w: 4.35, h: 0.8, fontSize: 18 });
      const at = 1400 + i * 900 + ci * 450;
      fx([box, t], "zoom", at, 500);
      fx(w, "zoom", at + 150, 400);
      fx(w, "pulse", at + 550, 300, { repeat: 2, scale: 125 });
    });
  });
  const ban = text(s, "Заметили опасный признак — действуйте сразу, не ждите!", { shape: S.ROUNDED_RECTANGLE, rectRadius: 0.15, x: 0.6, y: 6.18, w: 12.13, h: 0.65, fill: { color: RED }, line: { color: RED }, fontSize: 21, bold: true, align: "center" });
  fx(ban, "float", 4600, 800);
  fx(ban, "pulse", 5400, 400, { repeat: 2, scale: 104 });
  s.addNotes("Важно вовремя распознать угрозу. Признаки наводнения: резкий подъём уровня воды, предупреждения экстренных служб по радио, телевидению и через системы оповещения, затопление низменных участков. Признаки цунами: сильное землетрясение у побережья, необычный сильный грохот со стороны моря и внезапный отход воды от берега. Обнажившееся морское дно — не повод подойти ближе и рассмотреть его, а сигнал немедленно уходить!");
}

// =====================================================================
// 5. Как подготовиться к наводнению?
// =====================================================================
section("Действия при наводнении");
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Как подготовиться к наводнению?");
  const items = [
    ["broadcast", "Следить за сообщениями МЧС и местных властей"],
    ["docs", "Подготовить документы, деньги, лекарства и запас необходимых вещей"],
    ["medkit", "Собрать аптечку, воду и продукты"],
    ["route", "Заранее узнать маршрут эвакуации"],
    ["power", "Отключить электричество и газ — при необходимости и если это безопасно"],
  ];
  items.forEach(([ic, t], i) => {
    const r = row(s, { x: 0.6, y: 1.4 + i * 1.04, w: 6.1, h: 0.88, icon: ic, label: t, size: 16 });
    fx(r, "float", 300 + i * 550, 600);
  });
  const head = text(s, "Тревожный рюкзак", { x: 7.1, y: 1.4, w: 5.6, h: 0.5, fontSize: 22, bold: true, color: ORANGE, align: "center" });
  fx(head, "fade", 500, 600);
  const cx = 9.9, cy = 4.3;
  const bp = img(s, "backpack", cx - 0.95, cy - 1.13, 1.9, 2.26, "backpack");
  fx(bp, "zoom", 800, 700);
  const things = [["docs", "Документы"], ["money", "Деньги"], ["pills", "Лекарства"], ["medkit", "Аптечка"],
    ["water", "Вода"], ["food", "Продукты"], ["torch", "Фонарик"], ["phone", "Телефон"]];
  things.forEach(([ic, lab], i) => {
    const a = (-90 + i * 45) * Math.PI / 180;
    const px = cx + 2.1 * Math.cos(a), py = cy - 0.05 + 1.62 * Math.sin(a);
    const d = 0.74;
    const c = iconCircle(s, ic, px - d / 2, py - d / 2, d, ORANGE, 0, 0.55);
    const l = text(s, lab, { x: px - 0.7, y: py + d / 2 + 0.02, w: 1.4, h: 0.28, fontSize: 12, bold: true, align: "center", color: LIGHT });
    const at = 1600 + i * 450;
    fx([...c, l], "zoom", at, 450);
    fx(bp, "pulse", at + 250, 150, { scale: 105 });
  });
  const done = pill(s, "✓ Готово!", cx - 0.7, cy + 0.15, 1.4, 0.42, GREEN, NAVY, 15);
  fx(done, "zoom", 1600 + 8 * 450 + 200, 500);
  s.addNotes("Готовиться к наводнению нужно заранее. Следите за сообщениями МЧС и местных властей по радио, телевидению и официальным каналам. Подготовьте тревожный рюкзак: документы в водонепроницаемом пакете, деньги, лекарства, аптечку, запас питьевой воды и продуктов, фонарик, телефон с зарядкой. Заранее узнайте, где находятся безопасные места и маршрут эвакуации. Перед уходом из дома при необходимости отключите электричество и газ — но только если это безопасно.");
}

// =====================================================================
// 6. Во время наводнения
// =====================================================================
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Правила поведения во время наводнения");
  const steps = [
    ["calm", "Сохранять спокойствие"],
    ["rescuer", "Выполнять указания спасателей"],
    ["walk", "Покинуть опасную территорию по маршруту эвакуации"],
    ["roof", "Нельзя уйти — подняться на верхний этаж или крышу и подать сигнал о помощи"],
  ];
  steps.forEach(([ic, t], i) => {
    const x = 0.6 + i * 3.127;
    const box = rect(s, { x, y: 1.4, w: 2.75, h: 2.65, fill: { color: CARD }, line: { color: GREEN, width: 1.5, transparency: 20 } });
    const num = text(s, String(i + 1), { shape: S.OVAL, x: x + 0.18, y: 1.55, w: 0.55, h: 0.55, fill: { color: GREEN }, color: NAVY, bold: true, fontSize: 20, align: "center" });
    const c = iconCircle(s, ic, x + 0.875, 1.62, 1.0, BLUE, 0, 0.52);
    const t1 = text(s, t, { x: x + 0.15, y: 2.75, w: 2.45, h: 1.2, fontSize: 15, align: "center", valign: "top" });
    const at = 300 + i * 800;
    fx([box, num, ...c, t1], "float", at, 700);
    if (i < 3) {
      const ch = rect(s, { shape: S.CHEVRON, x: x + 2.78, y: 2.5, w: 0.3, h: 0.45, fill: { color: GREEN }, line: { color: GREEN } });
      fx(ch, "wipeL", at + 600, 300);
    }
  });
  const no = pill(s, "НЕЛЬЗЯ", 0.6, 4.35, 1.7, 0.45, RED, WHITE, 16);
  fx(no, "zoom", 3600, 500);
  const bans = [["wave", "Заходить в затопленные помещения и переходить потоки воды"], ["bolt", "Приближаться к оборванным электрическим проводам"]];
  bans.forEach(([ic, t], i) => {
    const x = 0.6 + i * 6.18;
    const box = rect(s, { x, y: 4.95, w: 5.95, h: 1.6, fill: { color: RED, transparency: 82 }, line: { color: RED, width: 1.5 } });
    const circ = rect(s, { shape: S.OVAL, x: x + 0.25, y: 5.27, w: 0.96, h: 0.96, fill: { color: NAVY }, line: { color: RED, width: 2 } });
    const i1 = img(s, "ic_" + ic, x + 0.45, 5.47, 0.56, 0.56);
    const i2 = img(s, "ic_ban_red", x + 0.31, 5.33, 0.84, 0.84);
    const t1 = text(s, t, { x: x + 1.45, y: 5.02, w: 4.35, h: 1.46, fontSize: 19 });
    const at = 4000 + i * 600;
    fx([box, circ, i1, t1], "zoom", at, 500);
    fx(i2, "zoom", at + 300, 400);
    fx(i2, "pulse", at + 700, 300, { repeat: 2, scale: 115 });
  });
  s.addNotes("Во время наводнения главное — сохранять спокойствие и не поддаваться панике. Выполняйте указания спасателей. Покиньте опасную территорию по маршруту эвакуации, двигаясь к возвышенным местам; предупредите соседей, особенно пожилых людей. Если вода прибывает быстро и уйти невозможно — поднимитесь на верхние этажи, чердак или крышу и подавайте сигнал о помощи: днём — яркой тканью, ночью — фонариком. Нельзя заходить в затопленные помещения, переходить потоки воды и приближаться к оборванным проводам. Если вы оказались в воде — держитесь за плавучий предмет и зовите на помощь.");
}

// =====================================================================
// 7. После наводнения
// =====================================================================
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Что делать после наводнения?");
  const items = [
    ["home", "Возвращаться домой только после разрешения спасателей"],
    ["plug", "Не пользоваться электроприборами до проверки электросети"],
    ["faucet", "Не пить воду из непроверенных источников"],
    ["building", "Избегать повреждённых зданий и оборванных проводов"],
    ["phonecall", "Сообщать об опасных повреждениях экстренным службам"],
  ];
  items.forEach(([ic, t], i) => {
    const r = row(s, { x: 0.6, y: 1.4 + i * 1.04, w: 6.2, h: 0.88, icon: ic, label: t, size: 16 });
    fx(r, "float", 1000 + i * 600, 600);
  });
  const X = 7.1, Y = 1.4;
  const base = img(s, "after_base", X, Y, 5.63, 5.0, "after_base");
  fx(base, "fade", 300, 800);
  if (!STATIC) {
    const water = img(s, "after_water", X, Y, 5.63, 5.0, "after_water");
    fx(water, "fade", 300, 800);
    fx(water, "exitWipeDown", 1400, 2800, { linear: true });
  }
  const l1 = pill(s, "След воды", 8.7, 4.47, 1.45, 0.36, BLUE, NAVY, 12);
  const l2 = pill(s, "Повреждённые здания", 10.2, 2.95, 2.3, 0.38, RED, WHITE, 12);
  const l3 = pill(s, "Оборванный провод!", 10.7, 5.95, 1.95, 0.38, RED, WHITE, 12);
  fx(l1, "zoom", 4300, 500);
  fx(l2, "zoom", 4700, 500);
  fx(l3, "zoom", 5100, 500);
  fx(l3, "pulse", 5600, 300, { repeat: 2, scale: 112 });
  s.addNotes("Опасность сохраняется и после того, как вода спадёт. Возвращайтесь домой только после разрешения спасательных служб. Не включайте электроприборы, пока электросеть не проверят специалисты. Не пейте воду из непроверенных источников и не ешьте продукты, которые соприкасались с паводковой водой. Избегайте повреждённых зданий и оборванных проводов. О пострадавших и опасных повреждениях сообщайте по единому номеру экстренных служб 112.");
}

// =====================================================================
// 8. Подготовка к цунами
// =====================================================================
section("Действия при цунами");
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Как подготовиться к цунами?");
  const items = [
    ["route", "Изучить маршруты эвакуации от побережья"],
    ["map", "Узнать, какие территории находятся в зоне риска"],
    ["bell", "Следить за официальными предупреждениями"],
    ["quake", "При сильном землетрясении у побережья быть готовым немедленно эвакуироваться"],
  ];
  items.forEach(([ic, t], i) => {
    const r = row(s, { x: 0.6, y: 1.45 + i * 1.25, w: 5.5, h: 1.07, icon: ic, label: t, size: 17 });
    fx(r, "float", 500 + i * 700, 600);
  });
  const X = 6.4, Y = 1.4;
  const base = img(s, "map_base", X, Y, 6.33, 5.0, "map_base");
  const risk = img(s, "map_risk", X, Y, 6.33, 5.0, "map_risk");
  const safe = img(s, "map_safe", X, Y, 6.33, 5.0, "map_safe");
  const arr = img(s, "map_arrows", X, Y, 6.33, 5.0, "map_arrows");
  const sea = text(s, "МОРЕ", { x: 6.6, y: 3.7, w: 1.3, h: 0.4, fontSize: 18, bold: true, align: "center", charSpacing: 4 });
  const tRisk = pill(s, "Зона риска", 8.3, 1.58, 1.75, 0.4, RED, WHITE, 14);
  const tSafe = pill(s, "Безопасная зона", 10.7, 1.95, 1.9, 0.4, GREEN, NAVY, 14);
  const tWay = pill(s, "Пути эвакуации", 10.35, 5.75, 1.95, 0.4, GREEN, NAVY, 14);
  fx(base, "fade", 300, 900);
  fx(sea, "fade", 900, 600);
  fx(risk, "wipeL", 1300, 1500);
  fx(tRisk, "zoom", 2700, 500);
  fx(tRisk, "pulse", 3200, 300, { repeat: 2, scale: 110 });
  fx(safe, "zoom", 3400, 800);
  fx(tSafe, "zoom", 4100, 500);
  fx(arr, "wipeL", 4600, 1600);
  fx(tWay, "zoom", 6100, 500);
  s.addNotes("Если вы живёте или отдыхаете на побережье, где возможны цунами, узнайте, какие территории находятся в зоне риска, и заранее изучите маршруты эвакуации на возвышенность. На схеме красным показана прибрежная зона риска, зелёным — безопасная зона на холме и пути к ней. Запомните сигналы оповещения и следите за официальными предупреждениями. Подготовьте запас воды, продуктов, аптечку, документы и фонарик. При сильном землетрясении на побережье будьте готовы немедленно эвакуироваться.");
}

// =====================================================================
// 9. При угрозе цунами
// =====================================================================
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Правила поведения при угрозе цунами");
  const items = [
    ["quake", "После сильного землетрясения у побережья — сразу в безопасное место"],
    ["mountain", "Уходить от моря вглубь суши и на возвышенность"],
    ["hourglass", "Не ждать появления волны, если есть признаки угрозы"],
    ["waves", "Не возвращаться к берегу после первой волны — волн может быть несколько"],
    ["rescuer", "Следовать официальным сообщениям и указаниям спасателей"],
  ];
  items.forEach(([ic, t], i) => {
    const r = row(s, { x: 0.6, y: 1.4 + i * 1.04, w: 6.05, h: 0.9, icon: ic, label: t, size: 15 });
    fx(r, "float", 400 + i * 650, 600);
  });
  const X = 6.9, Y = 1.4;
  const base = img(s, "evac_base", X, Y, 5.83, 5.0, "evac_base");
  fx(base, "fade", 200, 800);
  // Люди бегут по дороге на холм. Точки дороги (дюймы на слайде).
  const road = [[9.35, 5.11], [10.0, 4.98], [10.4, 4.2], [10.9, 3.55], [11.25, 3.12], [11.6, 2.92], [11.95, 2.89]];
  const RW = 0.42;
  [0, 1, 2].forEach((k) => {
    const start = [road[0][0] - 0.38 * k, road[0][1] + 0.02];
    const pts = [[0, 0], [0.38 * k, 0]];
    road.slice(1).forEach(([x, y], j) => {
      const isLast = j === road.length - 2;
      const fxx = isLast ? x - 0.42 * k : x;
      pts.push([fxx - start[0], y - start[1] + (isLast ? 0.01 * k : 0)]);
    });
    const fin = pts[pts.length - 1];
    const pos = STATIC ? [start[0] + fin[0], start[1] + fin[1]] : start;
    const r = img(s, "ic_run_yellow", pos[0] - RW / 2, pos[1] - RW, RW, RW, `runner_${k}`);
    fx(r, "fade", 1300 + k * 150, 400);
    fx(r, "path", 1700 + k * 250, 4200, { points: pts, linear: true });
  });
  const wave = img(s, "evac_wave", X, 3.6, 1.5, 1.5, "evac_wave");
  fx(wave, "wipeL", 3200, 1200);
  fx(wave, "path", 4400, 2200, { dx: 0.28, dy: 0, decel: 60 });
  fx(wave, "path", 6600, 1400, { dx: 0.04, dy: -0.04, loop: true, autoRev: true });
  const tW = pill(s, "Волн может быть несколько!", 7.05, 2.95, 2.75, 0.4, RED, WHITE, 13);
  const tS = pill(s, "Безопасная зона", 10.35, 1.6, 1.85, 0.4, GREEN, NAVY, 14);
  fx(tW, "zoom", 4600, 500);
  fx(tS, "zoom", 5900, 500);
  fx(tS, "pulse", 6400, 300, { repeat: 2, scale: 110 });
  s.addNotes("При угрозе цунами действовать нужно быстро: времени может быть очень мало. После сильного землетрясения у побережья, при внезапном отходе воды или грохоте со стороны моря немедленно уходите вглубь суши и на возвышенность. Не ждите, пока появится волна или официальное предупреждение, если признаки опасности уже очевидны. Нельзя идти к морю, чтобы посмотреть на волну или сфотографировать её. Если до возвышенности не добраться — поднимитесь на верхние этажи прочного здания. Не возвращайтесь к берегу после первой волны: следующие могут быть сильнее. Возвращайтесь только после официального сообщения об окончании угрозы.");
}

// =====================================================================
// 10. Главное — запомнить!
// =====================================================================
section("Итоги");
{
  const s = slideNew(null, { type: "ripple" });
  title(s, "Главное — запомнить!");
  const front = img(s, "title_front", 0, 0.25, 13.333, 7.5, "summary_waves");
  fx(front, "wipeUp", 200, 1000);
  fx(front, "path", 1200, 3000, { dx: 0.15, dy: 0.02, loop: true, autoRev: true });
  const rules = [["bell", "Не игнорировать предупреждения"], ["route", "Заранее знать пути эвакуации"], ["ban", "Не подвергать себя лишнему риску"], ["rescuer", "Выполнять указания спасателей"]];
  rules.forEach(([ic, t], i) => {
    const x = 0.6 + i * 3.093;
    const box = rect(s, { x, y: 1.45, w: 2.85, h: 3.0, fill: { color: CARD }, line: { color: BLUE, width: 1.5, transparency: 20 } });
    const num = text(s, String(i + 1), { shape: S.OVAL, x: x + 0.975, y: 1.7, w: 0.9, h: 0.9, fill: { color: ORANGE }, color: NAVY, bold: true, fontSize: 32, align: "center" });
    const ii = img(s, "ic_" + ic, x + 1.12, 2.8, 0.6, 0.6);
    const t1 = text(s, t, { x: x + 0.15, y: 3.55, w: 2.55, h: 0.85, fontSize: 18, bold: true, align: "center", valign: "top" });
    const at = 600 + i * 600;
    fx([box, ii, t1], "zoom", at, 600);
    fx(num, "zoom", at + 200, 500);
    fx(num, "pulse", at + 700, 300, { scale: 115 });
  });
  const fin = text(s, "Знание правил безопасности может спасти жизнь!", { shape: S.ROUNDED_RECTANGLE, rectRadius: 0.2, x: 0.6, y: 4.75, w: 12.13, h: 1.05, fill: { color: BLUE }, line: { color: BLUE }, color: NAVY, bold: true, fontSize: 32, align: "center" });
  fx(fin, "float", 3300, 1000);
  fx(fin, "pulse", 4400, 500, { repeat: 2, scale: 104 });
  s.addNotes("Подведём итог. Полностью предотвратить наводнения и цунами невозможно, но можно значительно уменьшить их последствия. Запомните четыре главных правила: не игнорировать предупреждения; заранее знать пути эвакуации; не подвергать себя лишнему риску и не рисковать жизнью ради имущества; выполнять указания спасателей. Знание правил безопасности может спасти жизнь — не только вашу, но и жизнь других людей.");
}

// =====================================================================
// 11. Список литературы
// =====================================================================
{
  const s = slideNew(null, { type: "fade" });
  title(s, "Список литературы");
  const refs = [
    ["book", "Виноградова Н. Ф. и др. Основы безопасности жизнедеятельности: учебник для 8–9 классов. — М.: Просвещение, 2023. — С. 222–225."],
    ["globe", "Официальные материалы МЧС России о правилах поведения при наводнениях (mchs.gov.ru)."],
    ["globe", "Материалы Межправительственной океанографической комиссии ЮНЕСКО о цунами (ioc.unesco.org)."],
    ["globe", "Материалы Международного информационного центра по цунами (itic.ioc-unesco.org)."],
  ];
  refs.forEach(([ic, t], i) => {
    const y = 1.45 + i * 1.18;
    const box = rect(s, { x: 0.6, y, w: 12.13, h: 1.0, fill: { color: CARD }, line: { color: i === 0 ? YELLOW : BLUE, width: 1.5, transparency: i === 0 ? 0 : 45 } });
    const num = text(s, String(i + 1), { shape: S.OVAL, x: 0.8, y: y + 0.19, w: 0.62, h: 0.62, fill: { color: i === 0 ? YELLOW : BLUE }, color: NAVY, bold: true, fontSize: 20, align: "center" });
    const t1 = text(s, t, { x: 1.65, y: y + 0.08, w: 10.2, h: 0.84, fontSize: 17 });
    const ii = img(s, "ic_" + ic, 12.05, y + 0.25, 0.5, 0.5);
    fx([box, num, t1, ii], "float", 300 + i * 500, 600);
  });
  const thanks = text(s, "Спасибо за внимание!", { x: 0.6, y: 6.2, w: 12.13, h: 0.6, fontSize: 26, bold: true, color: BLUE, align: "center" });
  fx(thanks, "zoom", 2500, 700);
  s.addNotes("При подготовке выступления использованы учебник ОБЖ для 8–9 классов (Виноградова Н. Ф. и др., издательство «Просвещение», 2023, с. 222–225), официальные материалы МЧС России, а также материалы Межправительственной океанографической комиссии ЮНЕСКО и Международного информационного центра по цунами. Спасибо за внимание!");
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  fs.writeFileSync(OUT + ".anim.json", JSON.stringify(ANIM, null, 1));
  const { applyTheme } = require("./apply_theme.js");
  await applyTheme(OUT, THEME);
  console.log("written", OUT);
})();
