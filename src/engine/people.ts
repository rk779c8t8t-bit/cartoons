// The two people, sculpted as signed-distance fields and meshed with surface nets.
// Deliberately restrained: we only ever see backs of heads, hair, shoulders, a
// hand on bare skin, cotton — the language of touch rather than of faces.
import * as THREE from 'three';
import { blend, ellipsoid, polygonise, Prim, roundCone, SDF, smin, V3 } from './sdf';
import { clothMaterial, hairCapMaterial, skinMaterial, SKIN_A, SKIN_B } from './materials';
import { jersey } from './textures';
import { U } from './uniforms';

// ---------------------------------------------------------------- helpers
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Orthonormal local frame: x = side, y = up (crown / finger direction), z = forward (face / back of hand). */
export function makeFrame(origin: THREE.Vector3, up: THREE.Vector3, fwd: THREE.Vector3) {
  const y = up.clone().normalize();
  const z = fwd.clone().addScaledVector(y, -fwd.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(origin);
}

/** Wrap an SDF authored in local coordinates so it can be evaluated in world space. */
const local = (m: THREE.Matrix4, f: SDF): SDF => {
  const inv = m.clone().invert().elements;
  return (x, y, z) => f(
    inv[0] * x + inv[4] * y + inv[8] * z + inv[12],
    inv[1] * x + inv[5] * y + inv[9] * z + inv[13],
    inv[2] * x + inv[6] * y + inv[10] * z + inv[14]);
};

// Tags used to split a meshed body into material groups.
export const T_SKIN = 0, T_CLOTH = 1, T_HAIR = 2, T_NAIL = 3;

/** Head in local space: crown +y, face +z. Returns prims tagged skin + a scalp mask fn. */
function headPrims(): Prim[] {
  return [
    { f: ellipsoid([0, 0.02, -0.012], [0.076, 0.098, 0.1]), k: 0, tag: T_SKIN },
    { f: ellipsoid([0, -0.055, 0.035], [0.058, 0.058, 0.068]), k: 0.04, tag: T_SKIN }, // jaw
    { f: roundCone([0, -0.01, 0.088], [0, -0.03, 0.1], 0.008, 0.009), k: 0.012, tag: T_SKIN }, // nose
    { f: ellipsoid([0.074, 0.0, -0.012], [0.012, 0.03, 0.02]), k: 0.01, tag: T_SKIN }, // ears
    { f: ellipsoid([-0.074, 0.0, -0.012], [0.012, 0.03, 0.02]), k: 0.01, tag: T_SKIN },
  ];
}
const scalp = (lx: number, ly: number, lz: number, hairline = 0.25) => {
  const l = Math.hypot(lx, ly, lz) || 1;
  const nx = lx / l, ny = ly / l, nz = lz / l;
  return nz < hairline + ny * 0.5 && ny > -0.35 + Math.abs(nx) * 0.1 && !(Math.abs(nx) > 0.82 && ny < 0.25 && nz > -0.4);
};

/** Split triangles into material groups by majority vertex tag. */
function grouped(g: THREE.BufferGeometry, tagAt: (x: number, y: number, z: number) => number, nGroups: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const tags = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) tags[i] = tagAt(p.getX(i), p.getY(i), p.getZ(i));
  const idx = g.index!.array;
  const buckets: number[][] = Array.from({ length: nGroups }, () => []);
  for (let t = 0; t < idx.length; t += 3) {
    const a = tags[idx[t]], b = tags[idx[t + 1]], c = tags[idx[t + 2]];
    const tg = a === b || a === c ? a : b === c ? b : a;
    buckets[tg].push(idx[t], idx[t + 1], idx[t + 2]);
  }
  const out: number[] = [];
  g.clearGroups();
  buckets.forEach((b, i) => { if (b.length) { g.addGroup(out.length, b.length, i); for (const x of b) out.push(x); } });
  g.setIndex(out);
  return g;
}

/** Hand + forearm in local space: wrist at origin, fingers +y, back of hand +z, thumb on +x. */
function handPrims(curl = 1): { prims: Prim[]; nails: Prim[]; thumbChain: V3[] } {
  const prims: Prim[] = [];
  const nails: Prim[] = [];
  // forearm & wrist
  prims.push({ f: roundCone([0, -0.25, 0.004], [0, -0.01, 0.0], 0.036, 0.022), k: 0, tag: T_SKIN });
  prims.push({ f: ellipsoid([0, -0.12, 0.004], [0.034, 0.11, 0.027]), k: 0.03, tag: T_SKIN });
  // palm: two ellipsoids give the soft mounds
  prims.push({ f: ellipsoid([0.0, 0.05, -0.003], [0.04, 0.052, 0.012]), k: 0.02, tag: T_SKIN });
  prims.push({ f: ellipsoid([0.018, 0.028, -0.008], [0.024, 0.032, 0.014]), k: 0.015, tag: T_SKIN }); // thenar
  const fingers = [
    { x: 0.026, len: 0.077, r: 0.0084, splay: 0.03, base: 0.093 },
    { x: 0.0085, len: 0.084, r: 0.0087, splay: 0.0, base: 0.097 },
    { x: -0.0095, len: 0.079, r: 0.0083, splay: -0.025, base: 0.094 },
    { x: -0.026, len: 0.063, r: 0.0075, splay: -0.07, base: 0.086 },
  ];
  fingers.forEach((f, i) => {
    const bends = [0.22, 0.32, 0.18].map(b => b * curl * (1 + i * 0.08));
    const segs = [0.46, 0.3, 0.24].map(s => s * f.len);
    let p = new THREE.Vector3(f.x, f.base - 0.012, 0.0);
    let dir = new THREE.Vector3(Math.sin(f.splay), Math.cos(f.splay), 0);
    let r = f.r * 1.05;
    // knuckle
    prims.push({ f: ellipsoid([f.x, f.base - 0.01, 0.002], [f.r * 1.1, f.r * 1.0, f.r * 0.95]), k: 0.012, tag: T_SKIN });
    for (let s = 0; s < 3; s++) {
      dir.applyAxisAngle(new THREE.Vector3(1, 0, 0), -bends[s]).normalize(); // curl towards the palm (-z)
      const q = p.clone().addScaledVector(dir, segs[s]);
      const r2 = s === 2 ? f.r * 0.9 : r * 0.94;
      prims.push({ f: roundCone([p.x, p.y, p.z], [q.x, q.y, q.z], r, r2), k: 0.006, tag: T_SKIN });
      if (s === 2) {
        // fingernail on the dorsal side of the distal phalanx
        const mid = p.clone().lerp(q, 0.62);
        const nrm = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), -bends.reduce((a, b) => a + b, 0));
        const c = mid.addScaledVector(nrm, r2 * 0.5);
        const m = makeFrame(new THREE.Vector3(), dir, nrm);
        nails.push({ f: ellipsoid([c.x, c.y, c.z], [r2 * 0.74, segs[2] * 0.42, r2 * 0.3], m), k: 0.003, tag: T_NAIL });
      }
      p = q; r = r2;
    }
  });
  // thumb: lies along the side, slightly opposed
  const t0: V3 = [0.03, 0.018, -0.006];
  const t1: V3 = [0.058, 0.05, -0.012];
  const t2: V3 = [0.072, 0.08, -0.016];
  const t3: V3 = [0.079, 0.104, -0.018];
  prims.push({ f: roundCone(t0, t1, 0.016, 0.0115), k: 0.014, tag: T_SKIN });
  prims.push({ f: roundCone(t1, t2, 0.0115, 0.0102), k: 0.005, tag: T_SKIN });
  prims.push({ f: roundCone(t2, t3, 0.0102, 0.0085), k: 0.004, tag: T_SKIN });
  {
    const d = new THREE.Vector3(...t3).sub(new THREE.Vector3(...t2)).normalize();
    const nrm = new THREE.Vector3(0.35, 0, 1).normalize();
    const c = new THREE.Vector3(...t2).lerp(new THREE.Vector3(...t3), 0.6).addScaledVector(nrm, 0.0055);
    nails.push({ f: ellipsoid([c.x, c.y, c.z], [0.0075, 0.0095, 0.0032], makeFrame(new THREE.Vector3(), d, nrm)), k: 0.003, tag: T_NAIL });
  }
  return { prims, nails, thumbChain: [t0, t1, t2, t3] };
}

// ---------------------------------------------------------------- bodies
export interface People {
  present: THREE.Group; // protagonist, side-lying (present)
  memory: THREE.Group; // protagonist on the back + arm around partner
  partner: THREE.Group; // the one who is gone
  partnerMats: THREE.Material[];
  hand: THREE.Mesh;
  handFrame: THREE.Matrix4;
  partnerHeadFrame: THREE.Matrix4;
  presentHeadFrame: THREE.Matrix4;
  memoryHeadFrame: THREE.Matrix4;
  partnerSurface: Float32Array; // sample points for the dissolve particles
  standingA: THREE.Group;
  standingB: THREE.Group;
  standingBMat: THREE.Material[];
}

export function buildPeople(): People {
  const knit = jersey();
  const tee = clothMaterial(new THREE.Color().setRGB(0.12, 0.125, 0.135), knit.normal); // charcoal t-shirt
  const teeMem = clothMaterial(new THREE.Color().setRGB(0.68, 0.66, 0.62), knit.normal); // old washed tee in the memory
  const skinA = skinMaterial(SKIN_A);
  const skinB = skinMaterial(SKIN_B, true);
  const hairA = hairCapMaterial(new THREE.Color().setRGB(0.025, 0.018, 0.014));
  const hairB = hairCapMaterial(new THREE.Color().setRGB(0.07, 0.04, 0.025), true);
  const nailMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(0.75, 0.52, 0.47), roughness: 0.25, clearcoat: 0.8 });
  knit.normal.repeat.set(30, 30);

  // ---------- PRESENT protagonist: on the right side, back to the empty half ----------
  const presentHeadFrame = makeFrame(v(0.43, 0.805, -1.96), v(0.02, 0.05, -1), v(1, 0.12, 0));
  const pHead = headPrims().map(p => ({ ...p, f: local(presentHeadFrame, p.f) }));
  const presentPrims: Prim[] = [
    ...pHead,
    { f: roundCone([0.43, 0.78, -1.87], [0.39, 0.77, -1.74], 0.05, 0.058), k: 0.04, tag: T_SKIN }, // neck
    { f: ellipsoid([0.35, 0.765, -1.47], [0.125, 0.2, 0.26]), k: 0.06, tag: T_CLOTH }, // ribcage
    { f: ellipsoid([0.36, 0.91, -1.64], [0.07, 0.07, 0.085]), k: 0.05, tag: T_CLOTH }, // top shoulder
    { f: roundCone([0.37, 0.92, -1.63], [0.47, 0.83, -1.38], 0.05, 0.04), k: 0.03, tag: T_CLOTH }, // upper arm
    { f: ellipsoid([0.35, 0.64, -1.66], [0.08, 0.06, 0.08]), k: 0.05, tag: T_CLOTH }, // lower shoulder
  ];
  const presentSDF = blend(presentPrims);
  const pInv = presentHeadFrame.clone().invert();
  const tagPresent = (x: number, y: number, z: number) => {
    const lp = v(x, y, z).applyMatrix4(pInv);
    const inHead = Math.hypot(lp.x / 0.09, lp.y / 0.12, lp.z / 0.12) < 1.15;
    if (inHead) return scalp(lp.x, lp.y, lp.z, 0.22) ? T_HAIR : T_SKIN;
    // t-shirt: everything below the neckline
    const dn = Math.hypot(x - 0.41, y - 0.775, z + 1.8);
    return z > -1.76 || dn > 0.075 ? T_CLOTH : T_SKIN;
  };
  const presentGeo = grouped(polygonise(presentSDF, { min: [0.18, 0.55, -2.1], max: [0.62, 1.03, -1.1], res: 0.0055 }), tagPresent, 3);
  const present = new THREE.Group();
  const pm = new THREE.Mesh(presentGeo, [skinA, tee, hairA]);
  pm.castShadow = pm.receiveShadow = true; present.add(pm);

  // ---------- MEMORY protagonist: on the back ----------
  const memoryHeadFrame = makeFrame(v(0.41, 0.8, -1.95), v(-0.05, 0.1, -1), v(0.95, 0.3, 0));
  const mHead = headPrims().map(p => ({ ...p, f: local(memoryHeadFrame, p.f) }));
  const memPrims: Prim[] = [
    ...mHead,
    { f: roundCone([0.4, 0.75, -1.87], [0.37, 0.7, -1.74], 0.05, 0.06), k: 0.04, tag: T_SKIN },
    { f: ellipsoid([0.33, 0.665, -1.48], [0.21, 0.115, 0.26]), k: 0.07, tag: T_CLOTH }, // chest
    { f: ellipsoid([0.55, 0.69, -1.66], [0.075, 0.065, 0.075]), k: 0.05, tag: T_CLOTH }, // right shoulder
    { f: ellipsoid([0.13, 0.69, -1.66], [0.075, 0.065, 0.075]), k: 0.05, tag: T_CLOTH }, // left shoulder
    { f: roundCone([0.12, 0.68, -1.65], [0.07, 0.63, -1.36], 0.048, 0.042), k: 0.03, tag: T_CLOTH }, // left arm, under the partner
    { f: roundCone([0.57, 0.68, -1.6], [0.62, 0.64, -1.3], 0.048, 0.04), k: 0.03, tag: T_CLOTH }, // right arm along the body
  ];
  const mInv = memoryHeadFrame.clone().invert();
  const tagMemory = (x: number, y: number, z: number) => {
    const lp = v(x, y, z).applyMatrix4(mInv);
    if (Math.hypot(lp.x / 0.09, lp.y / 0.12, lp.z / 0.12) < 1.15) return scalp(lp.x, lp.y, lp.z, 0.22) ? T_HAIR : T_SKIN;
    const dn = Math.hypot((x - 0.37) / 1.3, y - 0.735, z + 1.77);
    return dn > 0.08 ? T_CLOTH : T_SKIN;
  };
  const memGeo = grouped(polygonise(blend(memPrims), { min: [-0.26, 0.55, -2.1], max: [0.7, 0.95, -1.2], res: 0.0058 }), tagMemory, 3);
  const memory = new THREE.Group();
  const mm = new THREE.Mesh(memGeo, [skinA, teeMem, hairA]);
  mm.castShadow = mm.receiveShadow = true; memory.add(mm);

  // the hand resting on the partner's bare shoulder — meshed finely for the macro shot
  const handFrame = makeFrame(v(0.295, 0.8, -1.335), v(0.76, -0.1, -0.64), v(0.08, 1, 0.06));
  const hp = handPrims(0.6);
  const handAll = [...hp.prims.map(p => ({ ...p, f: local(handFrame, p.f) }))];
  const nailsW = hp.nails.map(p => ({ ...p, f: local(handFrame, p.f) }));
  const handBlend = blend(handAll);
  const handSDF: SDF = (x, y, z) => {
    let d = handBlend(x, y, z);
    for (const n of nailsW) d = smin(d, n.f(x, y, z), 0.002);
    return d;
  };
  const hInv = handFrame.clone().invert();
  const tc = hp.thumbChain.map(p => new THREE.Vector3(...p));
  const handGeo = grouped(polygonise(handSDF, { min: [0.24, 0.72, -1.56], max: [0.5, 0.88, -1.28], res: 0.0021,
    attribs: {
      aThumb: { size: 1, fn: (x, y, z) => {
        const lp = v(x, y, z).applyMatrix4(hInv);
        // weight by distance to the thumb chain beyond its base
        const s = new THREE.Line3(tc[0], tc[3]);
        const c = new THREE.Vector3(); s.closestPointToPoint(lp, true, c);
        const along = s.closestPointToPointParameter(lp, true);
        return [Math.max(0, 1 - lp.distanceTo(c) / 0.022) * THREE.MathUtils.smoothstep(along, 0.05, 0.5)];
      } },
    } }), (x, y, z) => {
    let best = 1e9;
    for (const n of nailsW) best = Math.min(best, n.f(x, y, z));
    return best < 0.0012 ? 1 : 0;
  }, 2);
  // gentle caress: the thumb strokes back and forth
  const handSkin = skinB.clone() as THREE.MeshPhysicalMaterial;
  const baseCompile = skinB.onBeforeCompile;
  const pivot = new THREE.Vector3(...hp.thumbChain[0]).applyMatrix4(handFrame);
  const axis = new THREE.Vector3(0.2, 0.1, 1).transformDirection(handFrame).normalize();
  const caress = { uThumb: { value: 0 }, uPivot: { value: pivot }, uAxis: { value: axis } };
  for (const mat of [handSkin, nailMat]) {
    const prev = mat === handSkin ? baseCompile : undefined;
    mat.onBeforeCompile = (s, r) => {
      prev?.call(mat, s, r);
      Object.assign(s.uniforms, caress);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aThumb; uniform float uThumb; uniform vec3 uPivot; uniform vec3 uAxis;
          vec3 rotA(vec3 p, vec3 a, float t){ return p*cos(t) + cross(a,p)*sin(t) + a*dot(a,p)*(1.0-cos(t)); }`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          objectNormal = rotA(objectNormal, uAxis, uThumb * aThumb);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed = uPivot + rotA(transformed - uPivot, uAxis, uThumb * aThumb);`);
    };
    mat.customProgramCacheKey = () => 'hand' + (mat === handSkin ? 's' : 'n');
  }
  const hand = new THREE.Mesh(handGeo, [handSkin, nailMat]);
  hand.castShadow = hand.receiveShadow = true;
  hand.userData.caress = caress;
  // (added to the partner group below: it breathes and dissolves with them)

  // ---------- PARTNER: on the side, cheek on the protagonist's chest ----------
  const partnerHeadFrame = makeFrame(v(0.19, 0.855, -1.52), v(1, 0.08, -0.25), v(-0.05, -0.55, -1));
  const bHead = headPrims().map(p => ({ ...p, f: local(partnerHeadFrame, p.f) }));
  const partnerPrims: Prim[] = [
    ...bHead,
    { f: roundCone([0.11, 0.83, -1.49], [0.0, 0.81, -1.43], 0.043, 0.05), k: 0.035, tag: T_SKIN }, // neck
    { f: ellipsoid([-0.085, 0.765, -1.2], [0.115, 0.17, 0.25]), k: 0.06, tag: T_SKIN }, // ribcage (side-lying)
    { f: ellipsoid([-0.06, 0.9, -1.37], [0.075, 0.065, 0.08]), k: 0.06, tag: T_SKIN }, // top shoulder (deltoid)
    { f: ellipsoid([-0.15, 0.84, -1.28], [0.035, 0.09, 0.08]), k: 0.06, tag: T_SKIN }, // shoulder blade
    { f: ellipsoid([-0.06, 0.62, -1.37], [0.07, 0.05, 0.08]), k: 0.05, tag: T_SKIN }, // lower shoulder
    { f: roundCone([-0.03, 0.9, -1.32], [0.13, 0.84, -1.2], 0.042, 0.036), k: 0.035, tag: T_SKIN }, // upper arm
    { f: roundCone([0.13, 0.84, -1.2], [0.29, 0.8, -1.33], 0.035, 0.026), k: 0.02, tag: T_SKIN }, // forearm across the chest
  ];
  const bInv = partnerHeadFrame.clone().invert();
  const tagPartner = (x: number, y: number, z: number) => {
    const lp = v(x, y, z).applyMatrix4(bInv);
    if (Math.hypot(lp.x / 0.09, lp.y / 0.12, lp.z / 0.12) < 1.15) { const l = Math.hypot(lp.x, lp.y, lp.z) || 1; return lp.z / l < 0.6 + 0.4 * lp.y / l && lp.y / l > -0.5 ? T_HAIR : T_SKIN; }
    return T_SKIN;
  };
  const partnerGeo = grouped(polygonise(blend(partnerPrims), { min: [-0.24, 0.55, -1.65], max: [0.36, 1.0, -0.92], res: 0.0052 }), tagPartner, 3);
  const partner = new THREE.Group();
  const bm = new THREE.Mesh(partnerGeo, [skinB, skinB, hairB]);
  bm.castShadow = bm.receiveShadow = true; partner.add(bm); partner.add(hand);

  // sample points over the partner (for the light-particle dissolve)
  const pos = partnerGeo.attributes.position as THREE.BufferAttribute;
  const N = 2600; const partnerSurface = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const j = Math.floor((i * 7919) % pos.count);
    partnerSurface[i * 3] = pos.getX(j); partnerSurface[i * 3 + 1] = pos.getY(j); partnerSurface[i * 3 + 2] = pos.getZ(j);
  }

  // ---------- STANDING silhouettes (scene 2) ----------
  const coat = clothMaterial(new THREE.Color().setRGB(0.03, 0.032, 0.036));
  const standingA = standingFigure(coat, skinA, hairA, { height: 1.78, longHair: false });
  const coatB = clothMaterial(new THREE.Color().setRGB(0.06, 0.06, 0.065), undefined, false);
  const skinB2 = skinMaterial(new THREE.Color().setRGB(0.16, 0.11, 0.09)); // backlit: reads as silhouette
  const hairB2 = hairCapMaterial(new THREE.Color().setRGB(0.05, 0.03, 0.02));
  const standingB = standingFigure(coatB, skinB2, hairB2, { height: 1.66, longHair: true });

  return { present, memory, partner, partnerMats: [skinB, hairB], hand, handFrame, partnerHeadFrame, presentHeadFrame, memoryHeadFrame, partnerSurface, standingA, standingB, standingBMat: [coatB, skinB2, hairB2] };
}

/** A standing person in a long coat; local origin between the feet, facing +z. */
function standingFigure(coat: THREE.Material, skin: THREE.Material, hair: THREE.Material, o: { height: number; longHair: boolean }) {
  const s = o.height / 1.75;
  const P = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const headF = makeFrame(v(0, 1.63 * s, 0.01), v(0, 1, -0.12), v(0, -0.12, 1));
  const prims: Prim[] = [
    ...headPrims().map(p => ({ ...p, f: local(headF, (x, y, z) => p.f(x / s, y / s, z / s) * s) })),
    { f: roundCone(P(0, 1.53, -0.01), P(0, 1.44, -0.0), 0.05 * s, 0.062 * s), k: 0.03, tag: T_SKIN },
    { f: ellipsoid(P(0, 1.27, 0), [0.19 * s, 0.17 * s, 0.11 * s]), k: 0.08, tag: T_CLOTH }, // chest
    { f: ellipsoid(P(0, 1.05, 0), [0.155 * s, 0.17 * s, 0.1 * s]), k: 0.08, tag: T_CLOTH }, // waist
    { f: roundCone(P(-0.19, 1.38, 0), P(-0.22, 1.08, 0.0), 0.05 * s, 0.042 * s), k: 0.04, tag: T_CLOTH }, // arms
    { f: roundCone(P(0.19, 1.38, 0), P(0.22, 1.08, 0.0), 0.05 * s, 0.042 * s), k: 0.04, tag: T_CLOTH },
    { f: roundCone(P(-0.22, 1.08, 0), P(-0.21, 0.83, 0.04), 0.042 * s, 0.033 * s), k: 0.02, tag: T_CLOTH },
    { f: roundCone(P(0.22, 1.08, 0), P(0.2, 0.83, 0.05), 0.042 * s, 0.033 * s), k: 0.02, tag: T_CLOTH },
    { f: roundCone(P(-0.21, 0.82, 0.04), P(-0.2, 0.72, 0.05), 0.03 * s, 0.022 * s), k: 0.02, tag: T_SKIN }, // hands
    { f: roundCone(P(0.2, 0.82, 0.05), P(0.19, 0.72, 0.06), 0.03 * s, 0.022 * s), k: 0.02, tag: T_SKIN },
    { f: roundCone(P(0, 0.95, 0), P(0, 0.42, 0.0), 0.2 * s, 0.24 * s), k: 0.06, tag: T_CLOTH }, // coat skirt
    { f: roundCone(P(-0.09, 0.5, 0), P(-0.1, 0.06, 0.01), 0.065 * s, 0.045 * s), k: 0.03, tag: T_CLOTH }, // legs
    { f: roundCone(P(0.09, 0.5, 0), P(0.12, 0.06, -0.02), 0.065 * s, 0.045 * s), k: 0.03, tag: T_CLOTH },
    { f: ellipsoid(P(-0.1, 0.035, 0.05), [0.045 * s, 0.035 * s, 0.12 * s]), k: 0.02, tag: T_CLOTH }, // shoes
    { f: ellipsoid(P(0.12, 0.035, 0.03), [0.045 * s, 0.035 * s, 0.12 * s]), k: 0.02, tag: T_CLOTH },
  ];
  if (o.longHair) prims.push({ f: roundCone(P(0, 1.64, -0.04), P(0, 1.38, -0.08), 0.09 * s, 0.07 * s), k: 0.04, tag: T_HAIR });
  const hInv = headF.clone().invert();
  const geo = grouped(polygonise(blend(prims), { min: [-0.36 * s, 0, -0.3 * s], max: [0.36 * s, 1.8 * s, 0.3 * s], res: 0.006 }), (x, y, z) => {
    const lp = v(x, y, z).applyMatrix4(hInv);
    if (Math.hypot(lp.x / 0.1 / s, lp.y / 0.12 / s, lp.z / 0.12 / s) < 1.15) return scalp(lp.x, lp.y, lp.z, o.longHair ? 0.35 : 0.15) ? T_HAIR : T_SKIN;
    if (o.longHair && y > 1.36 * s && z < -0.02 * s) return T_HAIR;
    return y > 1.47 * s ? T_SKIN : (y < 0.82 * s && y > 0.7 * s && Math.abs(x) > 0.17 * s ? T_SKIN : T_CLOTH);
  }, 3);
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, [skin, coat, hair]);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return g;
}

export const updateCaress = (p: People, t: number) => {
  (p.hand.userData.caress as { uThumb: { value: number } }).uThumb.value = 0.16 * Math.sin(t * 1.35) * U.uPartner.value;
};
