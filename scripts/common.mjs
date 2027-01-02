import { existsSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";

/** Свой Chrome: REMOTION_BROWSER=/path/to/chrome-headless-shell. Иначе Remotion скачает подходящий сам. */
const PRE = "/opt/pw-browsers/chromium_headless_shell";
export const browserExecutable = process.env.REMOTION_BROWSER ?? (existsSync(PRE) ? PRE : null);
/** swangle — WebGL на CPU, работает везде. С видеокартой: REMOTION_GL=angle — намного быстрее. */
export const chromiumOptions = { gl: process.env.REMOTION_GL ?? "swangle" };
export const makeBundle = () => bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
