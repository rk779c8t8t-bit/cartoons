// Кадры для проверки: node scripts/still.mjs 1.7 4.4 10.1 [--comp=Main] → out/stills/*.jpg
import { mkdirSync } from "node:fs";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { browserExecutable, chromiumOptions, makeBundle } from "./common.mjs";
const args = process.argv.slice(2), id = args.find((a) => a.startsWith("--comp="))?.slice(7) ?? "Main";
const times = args.filter((a) => !a.startsWith("--")).map(Number);
mkdirSync("out/stills", { recursive: true });
const serveUrl = await makeBundle();
const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions });
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions, puppeteerInstance });
await Promise.all([0, 1, 2].map(async (k) => {
  for (let i = k; i < times.length; i += 3) {
    const t0 = Date.now();
    await renderStill({ composition, serveUrl, frame: Math.round(times[i] * composition.fps), output: `out/stills/${times[i].toFixed(2)}.jpg`, imageFormat: "jpeg", jpegQuality: 90, browserExecutable, chromiumOptions, puppeteerInstance, onBrowserLog: (l) => l.type === "error" && console.log(l.text) });
    console.log(times[i], Date.now() - t0, "ms");
  }
}));
await puppeteerInstance.close({ silent: true });
