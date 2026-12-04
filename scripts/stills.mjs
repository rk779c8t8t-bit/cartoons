// Рендер контрольных кадров: node scripts/stills.mjs 1.0 9.5 20 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "fs";
import path from "path";

const times = process.argv.slice(2).map(Number);
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const opts = { serveUrl, id: "NaviTrailer", browserExecutable: fs.existsSync(browserExecutable) ? browserExecutable : null };
const composition = await selectComposition(opts);
fs.mkdirSync("out/stills", { recursive: true });
for (const sec of times) {
  const frame = Math.round(sec * 30);
  const output = `out/stills/f${String(frame).padStart(4, "0")}.jpg`;
  await renderStill({ ...opts, composition, frame, output, imageFormat: "jpeg", jpegQuality: 80, scale: 0.5 });
  console.log(output);
}
