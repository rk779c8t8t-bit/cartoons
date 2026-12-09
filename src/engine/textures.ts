// Procedurally generated, tileable PBR textures (no external downloads needed):
// linen weave for bedding, cotton jersey for clothing, plaster walls, oak floor.
import * as THREE from 'three';
import { fbm, vnoise } from './noise';

const toNormal = (h: Float32Array, n: number, strength: number) => {
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const hl = h[y * n + ((x - 1 + n) % n)], hr = h[y * n + ((x + 1) % n)];
      const hd = h[((y - 1 + n) % n) * n + x], hu = h[((y + 1) % n) * n + x];
      let nx = (hl - hr) * strength, ny = (hd - hu) * strength, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * n + x) * 4;
      data[i] = (nx * 0.5 + 0.5) * 255; data[i + 1] = (ny * 0.5 + 0.5) * 255; data[i + 2] = (nz * 0.5 + 0.5) * 255; data[i + 3] = 255;
    }
  return data;
};

const tex = (data: Uint8Array, n: number, srgb = false, repeat = 1) => {
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

/** Plain-weave linen: irregular slubby threads. Returns a normal map + roughness map. */
export function linen(n = 512, threads = 64) {
  const h = new Float32Array(n * n);
  const rough = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x / n) * threads, v = (y / n) * threads;
      const i = Math.floor(u), j = Math.floor(v);
      const fu = u - i, fv = v - j;
      const slubU = 0.75 + 0.5 * vnoise(i * 3.1, v * 0.35, threads * 7, 3);
      const slubV = 0.75 + 0.5 * vnoise(u * 0.35, j * 3.1, threads * 7, 5);
      const warp = Math.sin(Math.PI * fu) ** 0.7 * slubU;
      const weft = Math.sin(Math.PI * fv) ** 0.7 * slubV;
      const top = (i + j) % 2 === 0;
      const hv = top ? Math.max(warp * (0.6 + 0.4 * Math.sin(Math.PI * fv)), weft * 0.55) : Math.max(weft * (0.6 + 0.4 * Math.sin(Math.PI * fu)), warp * 0.55);
      h[y * n + x] = hv + 0.15 * fbm(x / n * 8, y / n * 8, 8, 3, 9);
      const r = 200 + 40 * fbm(x / n * 16, y / n * 16, 16, 3, 11);
      const k = (y * n + x) * 4; rough[k] = rough[k + 1] = rough[k + 2] = r; rough[k + 3] = 255;
    }
  return { normal: tex(toNormal(h, n, 2.2), n), roughness: tex(rough, n) };
}

/** Fine cotton jersey (t-shirt) knit. */
export function jersey(n = 256, rows = 48) {
  const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x / n) * rows, v = (y / n) * rows * 1.4;
      const fu = u - Math.floor(u);
      const vv = v + (fu < 0.5 ? fu : 1 - fu) * 1.2;
      h[y * n + x] = Math.sin(Math.PI * fu) * (0.6 + 0.4 * Math.sin(vv * Math.PI * 2)) + 0.1 * vnoise(x / 6, y / 6, n / 6, 2);
    }
  return { normal: tex(toNormal(h, n, 1.5), n) };
}

/** Lime-plaster wall: soft trowel undulation. */
export function plaster(n = 512) {
  const h = new Float32Array(n * n);
  const rough = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = fbm((x / n) * 6, (y / n) * 6, 6, 5, 21);
      const b = fbm((x / n) * 40, (y / n) * 40, 40, 2, 22);
      h[y * n + x] = a * 0.8 + b * 0.2;
      const r = 215 + 35 * fbm((x / n) * 10, (y / n) * 10, 10, 3, 23);
      const k = (y * n + x) * 4; rough[k] = rough[k + 1] = rough[k + 2] = Math.min(255, r); rough[k + 3] = 255;
    }
  return { normal: tex(toNormal(h, n, 3.0), n), roughness: tex(rough, n) };
}

/** Smoked-oak floor boards: colour, roughness and normal. */
export function oak(n = 1024, boards = 6) {
  const col = new Uint8Array(n * n * 4);
  const rough = new Uint8Array(n * n * 4);
  const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const bu = (x / n) * boards;
      const bi = Math.floor(bu), bf = bu - bi;
      const len = 2 + (bi % 3);
      const off = ((bi * 0.37) % 1);
      const bv = ((y / n) * len + off) % 1;
      const seam = Math.min(bf, 1 - bf) < 0.006 || Math.min(bv, 1 - bv) * (1 / len) < 0.0015 ? 1 : 0;
      const grain = fbm(bf * 3 + bi * 7.3, (y / n) * 60, 1e6, 4, 31 + bi);
      const ring = 0.5 + 0.5 * Math.sin((bf * 18 + grain * 6) + bi);
      const tone = 0.62 + 0.25 * ((bi * 0.618) % 1) + 0.18 * ring * grain;
      const r = 92 * tone, g = 70 * tone, b = 52 * tone;
      const k = (y * n + x) * 4;
      col[k] = seam ? r * 0.35 : r; col[k + 1] = seam ? g * 0.35 : g; col[k + 2] = seam ? b * 0.35 : b; col[k + 3] = 255;
      const ro = 120 + 70 * grain + (seam ? 80 : 0);
      rough[k] = rough[k + 1] = rough[k + 2] = Math.min(255, ro); rough[k + 3] = 255;
      h[y * n + x] = (seam ? -1 : 0) + ring * grain * 0.3;
    }
  return { map: tex(col, n, true), roughness: tex(rough, n), normal: tex(toNormal(h, n, 2.0), n) };
}

/** Soft radial sprite used for dust, snow and bokeh. */
export function softDot(n = 64) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (x + 0.5) / n * 2 - 1, dy = (y + 0.5) / n * 2 - 1;
      const r = Math.sqrt(dx * dx + dy * dy);
      const a = Math.max(0, 1 - r) ** 1.6;
      const k = (y * n + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = a * 255;
    }
  const t = tex(d, n);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
