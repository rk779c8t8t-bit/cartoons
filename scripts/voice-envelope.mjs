// Огибающая вокала (500–3500 Гц) → src/config/voice.json. Запускать после замены песни:
//   node scripts/voice-envelope.mjs public/audio/song.m4a
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const src = process.argv[2] ?? "public/audio/song.m4a", sr = 24000, fps = 60;
const raw = execFileSync("ffmpeg", ["-v", "error", "-i", src, "-af", "highpass=f=500:p=2,highpass=f=500:p=2,lowpass=f=3500:p=2", "-ac", "1", "-ar", String(sr), "-f", "f32le", "-"], { maxBuffer: 1e9 });
const a = new Float32Array(raw.buffer, raw.byteOffset, raw.length >> 2), hop = sr / fps, env = [];
for (let i = 0; i + hop <= a.length; i += hop) { let s = 0; for (let j = 0; j < hop; j++) s += a[i + j] ** 2; env.push(Math.sqrt(s / hop)); }
const top = [...env].sort((x, y) => x - y)[Math.floor(env.length * 0.97)];
const sm = env.map((_, i) => (env[i - 1] ?? 0) * 0.25 + env[i] * 0.5 + (env[i + 1] ?? 0) * 0.25);
writeFileSync("src/config/voice.json", JSON.stringify(sm.map((v) => +Math.min(1, v / top).toFixed(3))));
console.log("кадров:", sm.length);
