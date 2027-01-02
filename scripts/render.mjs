// npm run render            → out/dinasti.mp4 (1920×1080, 60 fps, H.264)
// node scripts/render.mjs --frames=0-150 → только отрезок, out/part-0.mp4
// npm run render:vertical   → out/dinasti-vertical.mp4 (1080×1920)
// npm run render:draft      → быстрый черновик 960×540
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { browserExecutable, chromiumOptions, makeBundle } from "./common.mjs";

const draft = process.argv.includes("--draft");
const range = process.argv.find((a) => a.startsWith("--frames="))?.slice(9).split("-").map(Number) ?? null;
const vertical = process.argv.includes("--vertical");
const out = range ? `out/part-${range[0]}.mp4` : draft ? "out/draft.mp4" : vertical ? "out/dinasti-vertical.mp4" : "out/dinasti.mp4";
mkdirSync("out", { recursive: true });
const serveUrl = await makeBundle();
const composition = await selectComposition({ serveUrl, id: vertical ? "Vertical" : "Main", browserExecutable, chromiumOptions });
const t0 = Date.now();
let last = -1;
await renderMedia({
  composition, serveUrl, frameRange: range, codec: "h264", outputLocation: out, browserExecutable, chromiumOptions,
  imageFormat: "jpeg", jpegQuality: 96, crf: draft ? 26 : 20, x264Preset: "medium", pixelFormat: "yuv420p", colorSpace: "bt709",
  audioBitrate: "256k", scale: draft ? 0.5 : 1, concurrency: Number(process.env.CONCURRENCY ?? 4), timeoutInMilliseconds: 180000,
  onProgress: ({ renderedFrames }) => {
    const p = Math.floor((renderedFrames / composition.durationInFrames) * 20) * 5;
    if (p !== last) { last = p; console.log(`${p}%  ${((Date.now() - t0) / 1000).toFixed(0)} c`); }
  },
});
console.log("Готово:", out);
console.log(execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,width,height,r_frame_rate,duration", "-of", "compact", out]).toString());
