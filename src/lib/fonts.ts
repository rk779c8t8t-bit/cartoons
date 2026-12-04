import { continueRender, delayRender, staticFile } from "remotion";

export const DISPLAY = "Oswald, 'Arial Narrow', sans-serif";
export const BODY = "Inter, 'Helvetica Neue', Arial, sans-serif";

const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const CYRILLIC = "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116";

const faces: [string, string, number][] = [
  ["Oswald", "oswald", 300],
  ["Oswald", "oswald", 500],
  ["Oswald", "oswald", 700],
  ["Inter", "inter", 400],
  ["Inter", "inter", 600],
];

let started = false;
export const loadFonts = () => {
  if (started || typeof document === "undefined") return;
  started = true;
  const handle = delayRender("fonts");
  const loads: Promise<FontFace>[] = [];
  for (const [family, file, weight] of faces) {
    for (const [subset, range] of [
      ["latin", LATIN],
      ["cyrillic", CYRILLIC],
    ] as const) {
      const face = new FontFace(family, `url(${staticFile(`fonts/${file}-${subset}-${weight}-normal.woff2`)}) format('woff2')`, {
        weight: String(weight),
        unicodeRange: range,
      });
      document.fonts.add(face);
      loads.push(face.load());
    }
  }
  Promise.all(loads)
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error("Font load failed", e);
      continueRender(handle);
    });
};
