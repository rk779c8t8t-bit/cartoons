/**
 * ТЕКСТ И ТАЙМИНГИ. Все значения — секунды от начала аудио.
 * Моменты слов взяты из принудительного выравнивания текста по вокалу
 * и уточнены по огибающей голоса. Чтобы сдвинуть слово — поменяйте `at`.
 */
export const SCENES = {
  intro: { from: 0, to: 2.23 },
  metro: { from: 2.23, to: 5.02 },
  banner: { from: 5.02, to: 7.93 },
  fanta: { from: 7.93, to: 10.97 },
  contracts: { from: 10.97, to: 13.75 },
} as const;

export const INTRO = {
  syllables: [
    { text: "ДИ", at: 0.46 },
    { text: "НА", at: 0.79 },
    { text: "СТИ", at: 1.3 },
    { text: "…", at: 1.42 },
  ],
  /** Резкий удар в аудио: в этот кадр линия перечёркивает слово */
  strike: 1.6,
  /** Сколько секунд летит линия */
  strikeDuration: 0.07,
  /** Зачёркнутое слово разрывается по линии, открывая первую сцену */
  tear: 2.1,
} as const;

/** «Я даже не давно помню заходил в метро (ага)» */
export const LINE_1 = {
  ya: { text: "Я", at: 2.23 },
  dazhe: { text: "даже", at: 2.36 },
  ne: { text: "не", at: 2.6 },
  davno: { text: "давно", at: 2.78 },
  pomnyu: { text: "помню", at: 3.14 },
  zahodil: { text: "заходил", at: 3.58 },
  v: { text: "в", at: 4.1 },
  metro: { text: "метро", at: 4.22 },
  aga: { text: "(ага)", at: 4.64 },
} as const;

/** «Чтобы посмотреть на баннер со своим лицом (о да)» */
export const LINE_2 = {
  chtoby: { text: "Чтобы", at: 5.02 },
  posmotret: { text: "посмотреть", at: 5.26 },
  na: { text: "на", at: 5.84 },
  banner: { text: "баннер", at: 6.1 },
  so: { text: "со", at: 6.48 },
  svoim: { text: "своим", at: 6.64 },
  licom: { text: "лицом", at: 6.98 },
  oda: { text: "(о да)", at: 7.5 },
} as const;

/** «Салютую Fanta (ха), цвета будто Ламба (Ламба)» */
export const LINE_3 = {
  salyutuyu: { text: "Салютую", at: 7.96 },
  fanta: { text: "Fanta", at: 8.58 },
  ha: { text: "(ха)", at: 9.12 },
  cveta: { text: "цвета", at: 9.36 },
  budto: { text: "будто", at: 9.76 },
  lamba: { text: "Ламба", at: 10.04 },
  lamba2: { text: "(Ламба)", at: 10.56 },
} as const;

/** «У большого мальчика огромные контракты (cash)» */
export const LINE_4 = {
  u: { text: "У", at: 10.97 },
  bolshogo: { text: "большого", at: 11.06 },
  malchika: { text: "мальчика", at: 11.5 },
  ogromnye: { text: "огромные", at: 12.14 },
  kontrakty: { text: "контракты", at: 12.78 },
  cash: { text: "(cash)", at: 13.47 },
} as const;

/**
 * Удары камеры: тряска + хроматический глитч + вспышка на весь кадр.
 * shake — px, glitch — px сдвига RGB, flash — 0..1, decay — сек.
 */
export type Impact = { at: number; shake?: number; glitch?: number; flash?: number; color?: string; decay?: number };
export const IMPACTS: Impact[] = [
  { at: 0.46, shake: 14 },
  { at: 0.79, shake: 14 },
  { at: 1.3, shake: 20, flash: 0.25 },
  { at: 1.6, shake: 70, glitch: 30, flash: 0.6, decay: 0.3 },
  { at: 2.23, shake: 30, glitch: 18, flash: 0.55 },
  { at: 2.96, shake: 16, flash: 0.3 },
  { at: 4.22, shake: 44, glitch: 22, flash: 0.5, color: "#bfe6ff" },
  { at: 4.64, shake: 12 },
  { at: 5.02, shake: 10, flash: 0.35, color: "#ff3fa4" },
  { at: 6.1, shake: 34, flash: 0.4, color: "#ffd9f0" },
  { at: 6.98, shake: 40, glitch: 26, flash: 0.7 },
  { at: 7.5, shake: 26, glitch: 8 },
  { at: 7.93, flash: 0.8, color: "#ff8a00" },
  { at: 8.58, shake: 48, flash: 0.45, color: "#fff2c0" },
  { at: 9.12, shake: 22 },
  { at: 9.36, flash: 0.3, color: "#ff2d00" },
  { at: 10.04, shake: 46, glitch: 20, flash: 0.85, color: "#ffcf40" },
  { at: 10.56, shake: 30, glitch: 12, flash: 0.4 },
  { at: 10.97, shake: 14, flash: 0.5, color: "#8affc1" },
  { at: 12.14, shake: 64, glitch: 16, flash: 0.6, color: "#ffe9a8" },
  { at: 12.78, shake: 34, flash: 0.25 },
  { at: 13.47, shake: 60, glitch: 30, flash: 0.8, color: "#9dffbf", decay: 0.2 },
];
