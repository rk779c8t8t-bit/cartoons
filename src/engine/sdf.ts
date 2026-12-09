// Signed-distance modelling + Naive Surface Nets polygoniser.
// Organic shapes (hands, shoulders, heads, pillows) are sculpted as smooth unions
// of tapered capsules / ellipsoids, then meshed once at load time. The result is a
// single watertight surface without the "primitive mannequin" seams of glued meshes.
import * as THREE from 'three';

export type V3 = [number, number, number];
export type SDF = (x: number, y: number, z: number) => number;

export const smin = (a: number, b: number, k: number) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Tapered capsule (round cone) from a (radius ra) to b (radius rb). */
export const roundCone = (a: V3, b: V3, ra: number, rb: number): SDF => {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  return (x, y, z) => {
    const pax = x - a[0], pay = y - a[1], paz = z - a[2];
    const h = Math.min(1, Math.max(0, (pax * bax + pay * bay + paz * baz) / l2));
    const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
  };
};

/** Ellipsoid (approximate distance, good enough for blending). */
export const ellipsoid = (c: V3, r: V3, rot?: THREE.Matrix4): SDF => {
  const inv = rot ? new THREE.Matrix4().copy(rot).invert() : null;
  const e = inv ? inv.elements : null;
  return (x, y, z) => {
    let px = x - c[0], py = y - c[1], pz = z - c[2];
    if (e) {
      const qx = e[0] * px + e[4] * py + e[8] * pz;
      const qy = e[1] * px + e[5] * py + e[9] * pz;
      const qz = e[2] * px + e[6] * py + e[10] * pz;
      px = qx; py = qy; pz = qz;
    }
    const k0 = Math.sqrt((px / r[0]) ** 2 + (py / r[1]) ** 2 + (pz / r[2]) ** 2);
    const k1 = Math.sqrt((px / (r[0] * r[0])) ** 2 + (py / (r[1] * r[1])) ** 2 + (pz / (r[2] * r[2])) ** 2);
    return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
  };
};

/** Rounded box, half extents h, corner radius r. */
export const roundBox = (c: V3, h: V3, r: number, rot?: THREE.Matrix4): SDF => {
  const inv = rot ? new THREE.Matrix4().copy(rot).invert() : null;
  const e = inv ? inv.elements : null;
  return (x, y, z) => {
    let px = x - c[0], py = y - c[1], pz = z - c[2];
    if (e) {
      const qx = e[0] * px + e[4] * py + e[8] * pz;
      const qy = e[1] * px + e[5] * py + e[9] * pz;
      const qz = e[2] * px + e[6] * py + e[10] * pz;
      px = qx; py = qy; pz = qz;
    }
    const qx = Math.abs(px) - h[0] + r, qy = Math.abs(py) - h[1] + r, qz = Math.abs(pz) - h[2] + r;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
};

export interface Prim { f: SDF; k: number; tag?: number; bmin?: V3; bmax?: V3 }

/** Smoothly-blended union of primitives. Each prim may carry a blend radius k. */
export const blend = (prims: Prim[]): SDF => (x, y, z) => {
  let d = 1e9;
  for (let i = 0; i < prims.length; i++) {
    const p = prims[i];
    d = i === 0 ? p.f(x, y, z) : smin(d, p.f(x, y, z), p.k);
  }
  return d;
};

/** Index of the nearest primitive (used to derive skinning / material weights). */
export const nearestTag = (prims: Prim[], x: number, y: number, z: number) => {
  let best = 1e9, tag = 0;
  for (const p of prims) {
    const d = p.f(x, y, z);
    if (d < best) { best = d; tag = p.tag ?? 0; }
  }
  return tag;
};

export interface MeshOpts {
  min: V3; max: V3; res: number;
  /** extra per-vertex attributes: name -> (x,y,z) => number[] */
  attribs?: Record<string, { size: number; fn: (x: number, y: number, z: number) => number[] }>;
}

/** Naive Surface Nets. Returns an indexed BufferGeometry with SDF-gradient normals. */
export function polygonise(f: SDF, o: MeshOpts): THREE.BufferGeometry {
  const { min, max, res } = o;
  const nx = Math.ceil((max[0] - min[0]) / res) + 1;
  const ny = Math.ceil((max[1] - min[1]) / res) + 1;
  const nz = Math.ceil((max[2] - min[2]) / res) + 1;
  const field = new Float32Array(nx * ny * nz);
  const idx = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // Narrow-band evaluation: sample a coarse grid first and only refine near the surface.
  const C = 4, cx = Math.ceil(nx / C) + 1, cy = Math.ceil(ny / C) + 1, cz = Math.ceil(nz / C) + 1;
  const coarse = new Float32Array(cx * cy * cz);
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++)
        coarse[i + cx * (j + cy * k)] = f(min[0] + i * C * res, min[1] + j * C * res, min[2] + k * C * res);
  const band = C * res * 3.5;
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const c = coarse[Math.round(i / C) + cx * (Math.round(j / C) + cy * Math.round(k / C))];
        field[idx(i, j, k)] = Math.abs(c) > band ? c : f(min[0] + i * res, min[1] + j * res, min[2] + k * res);
      }

  const vmap = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const corners = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const v = corners.map(c => field[idx(i + c[0], j + c[1], k + c[2])]);
        let mask = 0;
        for (let c = 0; c < 8; c++) if (v[c] < 0) mask |= 1 << c;
        if (mask === 0 || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of edges) {
          if ((v[a] < 0) === (v[b] < 0)) continue;
          const t = v[a] / (v[a] - v[b]);
          const ca = corners[a], cb = corners[b];
          sx += ca[0] + (cb[0] - ca[0]) * t;
          sy += ca[1] + (cb[1] - ca[1]) * t;
          sz += ca[2] + (cb[2] - ca[2]) * t;
          n++;
        }
        vmap[idx(i, j, k)] = pos.length / 3;
        pos.push(min[0] + (i + sx / n) * res, min[1] + (j + sy / n) * res, min[2] + (k + sz / n) * res);
      }

  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const inside = field[idx(i, j, k)] < 0;
        if (i < nx - 1 && inside !== (field[idx(i + 1, j, k)] < 0))
          quad(vmap[idx(i, j - 1, k - 1)], vmap[idx(i, j, k - 1)], vmap[idx(i, j, k)], vmap[idx(i, j - 1, k)], !inside);
        if (j < ny - 1 && inside !== (field[idx(i, j + 1, k)] < 0))
          quad(vmap[idx(i - 1, j, k - 1)], vmap[idx(i - 1, j, k)], vmap[idx(i, j, k)], vmap[idx(i, j, k - 1)], !inside);
        if (k < nz - 1 && inside !== (field[idx(i, j, k + 1)] < 0))
          quad(vmap[idx(i - 1, j - 1, k)], vmap[idx(i, j - 1, k)], vmap[idx(i, j, k)], vmap[idx(i - 1, j, k)], !inside);
      }

  // Relax vertices onto the true surface (one Newton step) and compute analytic normals.
  const nrm = new Float32Array(pos.length);
  const e = res * 0.25;
  for (let v = 0; v < pos.length; v += 3) {
    let x = pos[v], y = pos[v + 1], z = pos[v + 2];
    for (let it = 0; it < 2; it++) {
      const d = f(x, y, z);
      let gx = f(x + e, y, z) - f(x - e, y, z);
      let gy = f(x, y + e, z) - f(x, y - e, z);
      let gz = f(x, y, z + e) - f(x, y, z - e);
      const gl = Math.hypot(gx, gy, gz) || 1;
      gx /= gl; gy /= gl; gz /= gl;
      const step = Math.max(-res * 0.5, Math.min(res * 0.5, d));
      x -= gx * step; y -= gy * step; z -= gz * step;
      if (it === 1) { nrm[v] = gx; nrm[v + 1] = gy; nrm[v + 2] = gz; }
    }
    pos[v] = x; pos[v + 1] = y; pos[v + 2] = z;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setIndex(index);
  if (o.attribs) {
    for (const [name, a] of Object.entries(o.attribs)) {
      const arr = new Float32Array((pos.length / 3) * a.size);
      for (let v = 0, w = 0; v < pos.length; v += 3, w += a.size) {
        const r = a.fn(pos[v], pos[v + 1], pos[v + 2]);
        for (let s = 0; s < a.size; s++) arr[w + s] = r[s];
      }
      g.setAttribute(name, new THREE.BufferAttribute(arr, a.size));
    }
  }
  g.computeBoundingSphere();
  return g;
}
