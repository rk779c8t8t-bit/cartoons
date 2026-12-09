// Strand hair: thousands of individually grown strands that comb over the scalp,
// fall under gravity and drape over the bodies (collision against the same SDFs
// the bodies were sculpted from). Shaded with a Kajiya–Kay model.
import * as THREE from 'three';
import { SDF } from './sdf';
import { mulberry32, GLSL_NOISE } from './noise';
import { U } from './uniforms';
import { DISSOLVE_DECL } from './materials';

export interface HairOpts {
  frame: THREE.Matrix4; count: number; length: [number, number]; segs: number;
  colliders: SDF[]; ground: (x: number, z: number) => number;
  color: THREE.Color; seed: number; hairline: number; gravity: number; frizz: number;
  dissolve?: boolean;
  /** long hair: covers ears and temples, only the face is free */
  fullCover?: boolean;
}

const CR = [0.08, 0.104, 0.106]; // cranium radii (a little outside the skull ellipsoid)
const CC = [0, 0.02, -0.012];

export function buildHair(o: HairOpts) {
  const rnd = mulberry32(o.seed);
  const pos: number[] = [], tan: number[] = [], info: number[] = [];
  const inside = (lx: number, ly: number, lz: number) => {
    const l = Math.hypot(lx, ly, lz) || 1;
    const nx = lx / l, ny = ly / l, nz = lz / l;
    if (o.fullCover) return nz < 0.6 + ny * 0.4 && ny > -0.5;
    return nz < o.hairline + ny * 0.5 && ny > -0.4 + Math.abs(nx) * 0.15 && !(Math.abs(nx) > 0.8 && ny < 0.2 && nz > -0.45);
  };
  const toW = (p: THREE.Vector3) => p.clone().applyMatrix4(o.frame);
  const invRot = new THREE.Matrix3().setFromMatrix4(o.frame);
  const grav = new THREE.Vector3(0, -1, 0);
  const tmp = new THREE.Vector3();
  let made = 0, guard = 0;
  while (made < o.count && guard++ < o.count * 30) {
    // random direction on the sphere -> point on the cranium
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    const d = new THREE.Vector3(r * Math.cos(th), u, r * Math.sin(th));
    if (!inside(d.x, d.y, d.z)) continue;
    const root = new THREE.Vector3(CC[0] + d.x * CR[0], CC[1] + d.y * CR[1], CC[2] + d.z * CR[2]);
    // comb direction: away from a parting line on the crown, towards the back / nape
    // combed back from the forehead, falling to the sides — no radial whorl
    let dir = new THREE.Vector3(root.x * 3.0, -0.45, -1.0).normalize();
    const L = o.length[0] + (o.length[1] - o.length[0]) * Math.pow(rnd(), 0.7);
    const seg = L / o.segs;
    const pts: THREE.Vector3[] = [];
    let pl = root.clone();
    let pw = toW(pl);
    pts.push(pw.clone());
    let onHead = true;
    const fr = o.frizz * (0.5 + rnd());
    for (let s = 1; s <= o.segs; s++) {
      if (onHead) {
        // walk along the scalp surface, slowly lifting off it
        const lift = 1.0 + 0.035 + s * 0.0025;
        const n = new THREE.Vector3((pl.x - CC[0]) / (CR[0] * CR[0]), (pl.y - CC[1]) / (CR[1] * CR[1]), (pl.z - CC[2]) / (CR[2] * CR[2])).normalize();
        dir.addScaledVector(n, -dir.dot(n)).normalize();
        const gl = grav.clone().applyMatrix3(invRot.clone().transpose()).normalize();
        dir.addScaledVector(gl, o.gravity * 0.12).normalize();
        pl.addScaledVector(dir, seg);
        // re-project onto the lifted ellipsoid
        const q = new THREE.Vector3((pl.x - CC[0]) / CR[0], (pl.y - CC[1]) / CR[1], (pl.z - CC[2]) / CR[2]);
        const ql = q.length();
        const k = lift / ql;
        pl.set(CC[0] + (pl.x - CC[0]) * k, CC[1] + (pl.y - CC[1]) * k, CC[2] + (pl.z - CC[2]) * k);
        if (pl.y < -0.07 || pl.z < -0.11) onHead = false; // past the nape / back of the head
        pw = toW(pl);
      } else {
        const dw = pw.clone().sub(pts[pts.length - 2] ?? pts[0]).normalize();
        dw.addScaledVector(grav, o.gravity).normalize();
        dw.x += (rnd() - 0.5) * fr; dw.z += (rnd() - 0.5) * fr;
        dw.normalize();
        pw.addScaledVector(dw, seg);
      }
      // collide with bodies and the bed
      for (const c of o.colliders) {
        for (let it = 0; it < 3; it++) {
          const dd = c(pw.x, pw.y, pw.z);
          if (dd > 0.0025) break;
          const e = 0.002;
          tmp.set(c(pw.x + e, pw.y, pw.z) - c(pw.x - e, pw.y, pw.z), c(pw.x, pw.y + e, pw.z) - c(pw.x, pw.y - e, pw.z), c(pw.x, pw.y, pw.z + e) - c(pw.x, pw.y, pw.z - e)).normalize();
          pw.addScaledVector(tmp, 0.0025 - dd);
        }
      }
      const gy = o.ground(pw.x, pw.z) + 0.002 + rnd() * 0.002;
      if (pw.y < gy) pw.y = gy;
      if (!onHead) pl = pw.clone().applyMatrix4(o.frame.clone().invert());
      pts.push(pw.clone());
    }
    const rid = rnd();
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s], b = pts[s + 1];
      const t = new THREE.Vector3().subVectors(b, a).normalize();
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      tan.push(t.x, t.y, t.z, t.x, t.y, t.z);
      info.push(s / o.segs, rid, (s + 1) / o.segs, rid);
    }
    made++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTangent', new THREE.Float32BufferAttribute(tan, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: o.color }, uMoonDir: U.uMoonDir, uMoonCol: { value: new THREE.Color() },
      uLampPos: { value: new THREE.Vector3(-1.24, 0.92, -2.2) }, uLampCol: { value: new THREE.Color() },
      uAmb: { value: new THREE.Color() }, uDissolve: U.uDissolve, uTime: U.uTime, uDoDissolve: { value: o.dissolve ? 1 : 0 },
    },
    vertexShader: `
      attribute vec3 aTangent; attribute vec2 aInfo;
      varying vec3 vT; varying vec3 vW; varying vec2 vInfo;
      void main(){ vT = normalize(mat3(modelMatrix) * aTangent); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vInfo = aInfo;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      ${DISSOLVE_DECL.replace('varying vec3 vWPos;', '')}
      uniform vec3 uColor, uMoonDir, uMoonCol, uLampPos, uLampCol, uAmb; uniform float uDoDissolve;
      varying vec3 vT; varying vec3 vW; varying vec2 vInfo;
      vec3 kk(vec3 T, vec3 L, vec3 V, vec3 col, vec3 base){
        float tl = dot(T,L), tv = dot(T,V);
        float sinTL = sqrt(max(0.0, 1.0 - tl*tl)), sinTV = sqrt(max(0.0,1.0 - tv*tv));
        float diff = mix(0.25, 1.0, sinTL);
        float spec1 = pow(max(0.0, tl*tv + sinTL*sinTV), 70.0);
        float spec2 = pow(max(0.0, tl*tv + sinTL*sinTV), 14.0);
        return col * (base * diff * 0.6 + vec3(0.14) * spec1 + base * 1.2 * spec2 * 0.3);
      }
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        vec3 base = uColor * (0.75 + 0.5 * vInfo.y);
        vec3 c = uAmb * base;
        c += kk(vT, -uMoonDir, V, uMoonCol, base);
        vec3 Ld = uLampPos - vW; float dl = length(Ld);
        c += kk(vT, Ld/dl, V, uLampCol / (dl*dl), base);
        float a = (1.0 - smoothstep(0.6, 1.0, vInfo.x)) * 0.7;
        if (uDoDissolve > 0.5) {
          float dm = dissolveMask(vW); float thr = uDissolve * 1.25 - 0.05;
          if (dm < thr) discard;
          c += vec3(1.5,0.75,0.3) * (1.0 - smoothstep(0.0, 0.06, dm - thr)) * step(0.001, uDissolve);
        }
        gl_FragColor = vec4(c, a);
      }`,
    transparent: true, depthWrite: true,
  });
  const lines = new THREE.LineSegments(g, mat);
  lines.frustumCulled = false;
  return lines;
}
export const HAIR_NOISE = GLSL_NOISE;
