import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import voice from "../config/voice.json";
import { clamp, wobble } from "../components/anim";
import { rnd, tex, V } from "./kit";

/** Персонаж с обложки: белые «шипы»-волосы, огромные глаза, соска, подгузник, часы. */
export type Pose = {
  /** углы плеч [вперёд/назад, в сторону] и локтя; R — правая рука героя (слева в кадре) */
  armR?: [number, number, number]; armL?: [number, number, number];
  walk?: number; walkAmp?: number; head?: [number, number, number];
  mouth?: number; brow?: number; look?: [number, number]; wind?: number; lean?: number;
};

export const voiceAt = (t: number) => (voice as number[])[clamp(Math.round(t * 60), 0, voice.length - 1)] ?? 0;

const P = 2.5, RX = 1.0, RY = 1.18, RZ = 0.95;
const widthAt = (dy: number) => RX * (1 - 0.1 * dy + 0.05 * Math.sin(dy * 3));
/** глубина поверхности лица в точке (x,y) */
const surf = (x: number, y: number) => {
  const dy = clamp(y / RY, -0.999, 0.999), dx = clamp(Math.abs(x) / widthAt(dy));
  const q = 1 - Math.pow(Math.abs(dy), P) - Math.pow(dx, P);
  return RZ * Math.pow(Math.max(q, 0), 1 / P);
};
const headGeo = (grow = 0, seg = 64) => {
  const g = new THREE.SphereGeometry(1, seg, seg);
  const p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.pow(Math.abs(v.x) ** P + Math.abs(v.y) ** P + Math.abs(v.z) ** P, 1 / P);
    v.divideScalar(n);
    p.setXYZ(i, v.x * (widthAt(v.y) + grow), v.y * (RY + grow), v.z * (RZ + grow));
  }
  const m = mergeVertices((g.deleteAttribute("uv"), g.deleteAttribute("normal"), g)); m.computeVertexNormals();
  return m;
};
/** Прямоугольный лоскут, натянутый на поверхность головы */
const patch = (cx: number, cy: number, w: number, h: number, off: number, bulge = 0) => {
  const g = new THREE.PlaneGeometry(w, h, 28, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = (x / (w / 2)) ** 2 + (y / (h / 2)) ** 2;
    p.setXYZ(i, x + cx, y + cy, surf(x + cx, y + cy) + off + bulge * Math.max(0, 1 - r));
  }
  g.computeVertexNormals();
  return g;
};
const spike = (bend: number, r: number) => {
  const c = new THREE.QuadraticBezierCurve3(V(), V(0, 0.55, 0), V(bend, 1, 0));
  const g = new THREE.TubeGeometry(c, 7, 1, 7, false), p = g.attributes.position, n = 8;
  for (let i = 0; i <= 7; i++) {
    const k = i / 7, ctr = c.getPointAt(k), s = r * (k < 0.35 ? 0.75 + k * 0.7 : 1 - Math.pow((k - 0.35) / 0.65, 1.3) * 0.72);
    for (let j = 0; j < n; j++) { const q = i * n + j; p.setXYZ(q, ctr.x + (p.getX(q) - ctr.x) * s, ctr.y + (p.getY(q) - ctr.y) * s, p.getZ(q) * s); }
  }
  g.computeVertexNormals();
  return g;
};
const lathe = (pts: [number, number][], m: THREE.Material) => new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(40), 40), m);
const cap = (r: number, l: number, m: THREE.Material) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 10, 24), m);

export const buildCharacter = (o: { clip?: THREE.Plane[]; fog?: boolean } = {}) => {
  const M = (q: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ clippingPlanes: o.clip ?? null, fog: o.fog ?? true, ...q });
  const skin = M({ color: "#f7a578", roughness: 0.52, sheen: 0.5, sheenColor: new THREE.Color("#ff9c78"), sheenRoughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.5 });
  const hairM = M({ color: "#eef1fa", roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.35 });
  const black = M({ color: "#101014", roughness: 0.4 });
  const cloth = M({ color: "#f6f6f4", roughness: 0.85 }), sock = M({ color: "#dccfd8", roughness: 0.8 });
  const blue = M({ color: "#4cc3ea", roughness: 0.6 }), goldM = M({ color: "#f0b93a", metalness: 1, roughness: 0.22 }), silver = M({ color: "#c9ced8", metalness: 1, roughness: 0.25 });

  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body);

  /* ---- голова ---- */
  head.position.y = 2.95; body.add(head);
  const inner = new THREE.Group(); inner.position.y = 1.0; head.add(inner);
  inner.add(new THREE.Mesh(headGeo(), skin));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), skin); e.scale.set(0.55, 1.1, 0.8); e.position.set(s * 1.05, -0.12, -0.05); inner.add(e); const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), M({ color: "#d98d66", roughness: 0.6 })); e2.scale.set(0.5, 1.2, 0.7); e2.position.set(s * 1.12, -0.12, 0.07); inner.add(e2); }
  // глаза
  const eyeT = tex(512, 640, (c) => {
    c.fillStyle = "#fbf6fa"; c.beginPath(); c.ellipse(256, 320, 250, 314, 0, 0, 7); c.fill();
    const g = c.createRadialGradient(256, 330, 40, 256, 330, 260); g.addColorStop(0, "#03090f"); g.addColorStop(0.75, "#06202f"); g.addColorStop(1, "#0b3a55");
    c.fillStyle = g; c.beginPath(); c.ellipse(262, 318, 206, 264, 0, 0, 7); c.fill();
    c.strokeStyle = "#35a7ee"; c.lineCap = "round"; c.lineWidth = 38; c.beginPath(); c.ellipse(262, 318, 158, 208, 0, 1.75, 2.75); c.stroke();
    c.lineWidth = 22; c.beginPath(); c.ellipse(262, 318, 158, 200, 0, -0.1, 0.28); c.stroke();
    c.fillStyle = "#fff5fb"; c.beginPath(); c.ellipse(352, 148, 44, 66, -0.45, 0, 7); c.fill();
  });
  const eyeM = M({ map: eyeT, transparent: true, alphaTest: 0.5, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#ffffff", emissiveMap: eyeT, emissiveIntensity: 0.22 });
  const eyes = [-1, 1].map((s) => {
    const cx = s * 0.43, cy = 0.13, g = new THREE.Group(); g.position.set(cx, cy, 0);
    const m = new THREE.Mesh(patch(cx, cy, 0.68, 0.84, 0.012, 0.07).translate(-cx, -cy, 0), eyeM); g.add(m); inner.add(g);
    return g;
  });
  const brows = [-1, 1].map((s) => {
    const pts = [-0.24, -0.1, 0.04, 0.16, 0.25].map((x, i) => { const X = s * 0.43 + x, Y = 0.7 + [-0.06, 0.02, 0.04, 0.02, -0.05][i] + (s > 0 ? 0.06 - x * 0.1 : x * 0.2); return V(X, Y, surf(X, Y) + 0.05); });
    const b = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.05, 10), black);
    const g = new THREE.Group(); g.add(b); for (const q of [pts[0], pts[4]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), black); d.position.copy(q); g.add(d); }
    inner.add(g); return g;
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), skin); nose.scale.set(1.15, 0.7, 0.9); nose.position.set(0, -0.31, surf(0, -0.31) + 0.02); inner.add(nose);
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), M({ color: "#8a4a30", roughness: 0.8 })); n.position.set(s * 0.045, -0.35, surf(0, -0.35) + 0.09); inner.add(n); }
  // рот с редкими зубами
  const mouthPath = (c: CanvasRenderingContext2D) => { c.beginPath(); c.moveTo(20, 92); c.bezierCurveTo(140, 62, 360, 54, 492, 24); c.bezierCurveTo(506, 130, 420, 236, 256, 236); c.bezierCurveTo(110, 236, 26, 180, 20, 92); c.closePath(); };
  const mouthT = tex(512, 256, (c) => {
    mouthPath(c); c.save(); c.clip();
    c.fillStyle = "#220507"; c.fillRect(0, 0, 512, 256);
    const g = c.createRadialGradient(270, 230, 10, 270, 230, 150); g.addColorStop(0, "#ff4038"); g.addColorStop(0.7, "#c81d22"); g.addColorStop(1, "#5a0a10"); c.fillStyle = g; c.beginPath(); c.ellipse(270, 226, 130, 74, 0, 0, 7); c.fill();
    const tooth = (x: number, y: number, w: number, h: number) => { const q = c.createLinearGradient(0, y - h, 0, y + h); q.addColorStop(0, "#fff"); q.addColorStop(1, "#dcd2cc"); c.fillStyle = q; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, w * 0.42); c.fill(); };
    [[78, 88], [156, 76], [236, 68], [318, 58], [398, 48]].forEach(([x, y]) => tooth(x, y + 8, 70, 82));
    [[120, 226], [206, 240], [330, 238], [404, 206]].forEach(([x, y]) => tooth(x, y, 62, 62));
    c.restore(); mouthPath(c); c.strokeStyle = "#9c5638"; c.lineWidth = 9; c.stroke();
  });
  const mcx = -0.02, mcy = -0.62, mouth = new THREE.Group();
  mouth.position.set(mcx, mcy, 0);
  mouth.add(new THREE.Mesh(patch(mcx, mcy, 1.02, 0.5, 0.014).translate(-mcx, -mcy, 0), M({ map: mouthT, transparent: true, alphaTest: 0.35, roughness: 0.25, clearcoat: 0.6 }))); inner.add(mouth);
  // соска
  const pac = new THREE.Group();
  { const sh = new THREE.Shape(); const R = (a: number) => 0.235 + 0.035 * Math.cos(2 * a) - 0.02 * Math.cos(4 * a) + 0.01 * Math.sin(a);
    for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2; (i ? sh.lineTo : sh.moveTo).call(sh, Math.cos(a) * R(a), Math.sin(a) * R(a) * 0.95); }
    for (const s of [-1, 1]) { const h = new THREE.Path(); h.absarc(s * 0.145, 0.085, 0.03, 0, 7, true); sh.holes.push(h); }
    const lime = M({ color: "#7bef1c", roughness: 0.28, clearcoat: 0.8, emissive: "#3f9a00", emissiveIntensity: 0.25 });
    pac.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 4 }), lime));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 16), M({ color: "#ff9a2e", roughness: 0.3, clearcoat: 0.6 })); knob.scale.z = 0.5; knob.position.z = 0.07; pac.add(knob);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 10, 30, Math.PI), lime); ring.rotation.z = Math.PI; ring.position.set(0, -0.05, 0.09); pac.add(ring);
    pac.scale.setScalar(0.86); pac.position.set(0.34, -0.66, surf(0.34, -0.66) + 0.09); pac.rotation.set(0.12, 0.25, 0.16); inner.add(pac); }
  // волосы: шапка + ~620 загнутых прядей, зачёсанных набок и вверх
  const capG = headGeo(0.045, 48); { const p = capG.attributes.position, idx = capG.index!, keep: number[] = [];
    const ok = (i: number) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return y > (z > 0.1 ? 0.86 : z > -0.15 ? 0.05 : -0.2) || (Math.abs(x) > 0.93 && z < 0.4 && y > 0.1); };
    for (let i = 0; i < idx.count; i += 3) if (ok(idx.getX(i)) && ok(idx.getX(i + 1)) && ok(idx.getX(i + 2))) keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
    capG.setIndex(keep); }
  inner.add(new THREE.Mesh(capG, hairM));
  const up = V(0, 1, 0), N = 185;
  const tufts = [0.28, -0.22, 0.42, 0.1].map((b, k) => {
    const im = new THREE.InstancedMesh(spike(b, 0.075 + k * 0.006), hairM, N); im.frustumCulled = false;
    const items = Array.from({ length: N }, (_, i) => {
      const id = `h${k}-${i}`, a = rnd(id, 0, Math.PI * 2), e = Math.acos(rnd(id + "e", -0.02, 1));
      let d = V(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a));
      if (d.z > 0.45 && d.y < 0.62) d = V(d.x, rnd(id + "f", 0.66, 0.85), d.z * 0.8).normalize();
      if (i % 4 === 0) d = V(rnd(id + "bx", -0.9, 0.9), rnd(id + "by", -0.75, 0.3), -0.75).normalize();
      const pos = V(d.x * 0.9, 0.5 + d.y * 0.66, d.z * 0.78 - 0.03);
      const dir = V(d.x * 0.75 - 0.5 + (d.x > 0.75 ? 0.75 : 0), d.y * 0.75 + 0.42, d.z * 0.55).normalize();
      const len = rnd(id + "l", 0.45, 0.85) * (d.y > 0.35 ? 1.2 : 0.85) * (d.x > 0.7 ? 0.75 : 1);
      return { pos, q: new THREE.Quaternion().setFromUnitVectors(up, dir).multiply(new THREE.Quaternion().setFromAxisAngle(up, rnd(id + "r", -1.2, 1.2))), len, w: rnd(id + "w", 0.85, 1.35), s: rnd(id + "s", 0, 9) };
    });
    // чёлка: пряди лежат вдоль линии волос, зачёсаны вправо героя (влево в кадре)
    for (let i = 0; i < 34; i++) {
      const id = `fr${k}-${i}`, x = rnd(id, -0.72, 0.98), y = rnd(id + "y", 0.8, 1.12), z = Math.max(0.1, surf(Math.min(0.9, Math.abs(x)), Math.min(y, 1.1)) * 0.95);
      const dir = V(rnd(id + "a", -1, -0.6), rnd(id + "b", 0.1, 0.75) + (y - 0.8), rnd(id + "c", 0.1, 0.45)).normalize();
      items[N - 1 - i] = { pos: V(x, y, z), q: new THREE.Quaternion().setFromUnitVectors(up, dir).multiply(new THREE.Quaternion().setFromAxisAngle(up, rnd(id + "r", -0.8, 0.8))), len: rnd(id + "l", 0.45, 0.72), w: rnd(id + "w", 1, 1.5), s: rnd(id + "s", 0, 9) };
    }
    inner.add(im); return { im, items };
  });

  /* ---- тело ---- */
  const torso = lathe([[0.01, 1.05], [0.5, 1.1], [0.76, 1.35], [0.79, 1.75], [0.78, 2.3], [0.72, 2.72], [0.5, 2.98], [0.3, 3.05]], skin); torso.scale.z = 0.78; body.add(torso);
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), M({ color: "#d98a66", roughness: 0.7 })); n.scale.z = 0.3; n.position.set(s * 0.34, 2.4, 0.565); body.add(n); }
  const diaper = lathe([[0.01, 0.8], [0.35, 0.84], [0.68, 1.04], [0.83, 1.3], [0.84, 1.58], [0.81, 1.66]], cloth); diaper.scale.z = 0.84; body.add(diaper);
  { const fr = new THREE.TorusGeometry(0.815, 0.045, 8, 120), p = fr.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)); p.setZ(i, p.getZ(i) * 1.6 + Math.sin(a * 34) * 0.018); }
    const f = new THREE.Mesh(fr, cloth); f.rotation.x = Math.PI / 2; f.scale.y = 0.84; f.position.y = 1.68; body.add(f); }
  for (const s of [-1, 1]) for (const y of [1.34, 1.54]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.3), blue); b.position.set(s * 0.8, y, 0.16); body.add(b); }
  const legs = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.4, 1.1, 0); body.add(g);
    const l = lathe([[0.01, -0.85], [0.27, -0.8], [0.33, -0.45], [0.38, 0], [0.3, 0.2]], skin); g.add(l);
    const f = new THREE.Group(); f.position.y = -0.82; g.add(f);
    const roll = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.085, 14, 32), sock); roll.rotation.x = Math.PI / 2; roll.position.y = 0.1; f.add(roll);
    const ft = new THREE.Mesh(new THREE.SphereGeometry(0.33, 28, 20), sock); ft.scale.set(0.92, 0.8, 1.25); ft.position.set(0, -0.14, 0.12); f.add(ft);
    const sole = new THREE.Mesh(new THREE.SphereGeometry(0.325, 28, 20), M({ color: "#4a4d58", roughness: 0.8 })); sole.scale.set(0.9, 0.3, 1.22); sole.position.set(0, -0.3, 0.12); f.add(sole);
    if (s < 0) for (const r of [0.6, -0.9]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 4, 10), M({ color: "#ffb98d", roughness: 0.6 })); b.scale.z = 0.35; b.rotation.z = r; b.position.set(-0.03, -0.24, 0.345); g.add(b); }
    return g;
  });
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.66, 2.62, 0); body.add(sh);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 18), skin); sh.add(ball);
    const u = cap(0.225, 0.5, skin); u.position.y = -0.33; sh.add(u);
    const el = new THREE.Group(); el.position.y = -0.66; sh.add(el);
    const fo = cap(0.2, 0.36, skin); fo.position.y = -0.22; el.add(fo);
    const hand = new THREE.Group(); hand.position.y = -0.56; el.add(hand);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 18), skin); palm.scale.set(1, 1.05, 0.62); palm.position.y = -0.08; hand.add(palm);
    for (let i = 0; i < 4; i++) { const f = cap(0.068, 0.2, skin); const a = (i - 1.5) * 0.36; f.position.set(Math.sin(a) * 0.33, -0.09 - Math.cos(a) * 0.3, 0); f.rotation.z = a; hand.add(f); }
    const th = cap(0.07, 0.14, skin); th.position.set(-s * 0.22, -0.02, 0.05); th.rotation.z = -s * 1.0; hand.add(th);
    if (s < 0) { const t4 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.2), M({ transparent: true, depthWrite: false, map: tex(128, 128, (c) => { c.strokeStyle = "#16130f"; c.lineWidth = 7; c.lineCap = "round"; for (const l of [[20, 100, 42, 30], [42, 30, 60, 98], [26, 72, 56, 68], [78, 34, 72, 68], [72, 68, 108, 60], [96, 30, 92, 104]]) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); } }) })); t4.position.set(0, -0.08, 0.137); t4.rotation.z = Math.PI; hand.add(t4); }
    else {
      const w = new THREE.Group(); w.position.y = -0.36; el.add(w);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.215, 0.13, 30), silver); w.add(st);
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.07, 30), goldM); d.rotation.x = Math.PI / 2; d.position.z = 0.22; w.add(d);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.075, 30), M({ color: "#f4f6ff", roughness: 0.1, clearcoat: 1 })); f.rotation.x = Math.PI / 2; f.position.z = 0.223; w.add(f);
      for (const r of [0.5, 2.4]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.09, 0.01), black); h.position.set(Math.sin(r) * 0.035, Math.cos(r) * 0.035, 0.264); h.rotation.z = -r; w.add(h); }
    }
    return { sh, el, hand };
  });

  const tmp = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler();
  const pose = (t: number, p: Pose = {}) => {
    const v = p.mouth ?? voiceAt(t), w = p.walk ?? 0, A = p.walkAmp ?? 0;
    const sw = Math.sin(w) * A;
    legs[0].rotation.x = sw * 0.75; legs[1].rotation.x = -sw * 0.75;
    body.position.y = Math.abs(Math.cos(w)) * A * 0.14; body.rotation.set(p.lean ?? 0, 0, Math.sin(w) * A * 0.07);
    const set = (i: number, a: [number, number, number], s: number) => { arms[i].sh.rotation.set(a[0] + s * sw * 0.5, 0, (i ? 1 : -1) * a[1]); arms[i].el.rotation.set(-a[2], 0, 0); };
    set(0, p.armR ?? [-0.35, 0.5, 1.1], -1); set(1, p.armL ?? [-0.35, 0.5, 1.1], 1);
    const h = p.head ?? [0, 0, 0];
    head.rotation.set(h[0] - v * 0.07, h[1], h[2] + wobble(t, "hd", 2.2) * 0.05);
    mouth.scale.y = 0.72 + v * 0.62; mouth.scale.x = 1 - v * 0.05;
    pac.position.y = -0.66 - v * 0.05; pac.rotation.z = 0.16 + wobble(t, "pc", 11) * 0.12 * (0.3 + v);
    const bl = (t + 0.6) % 1.9, lid = bl < 0.12 ? Math.max(0.08, Math.abs(bl - 0.06) / 0.06) : 1, lk = p.look ?? [0, 0];
    eyes.forEach((e, i) => { e.scale.y = lid * (1 + v * 0.05); e.position.set((i ? 0.43 : -0.43) + lk[0], 0.13 + lk[1], 0); });
    brows.forEach((b) => { b.position.y = (p.brow ?? 0) + v * 0.06; });
    const wind = p.wind ?? 0;
    for (const { im, items } of tufts) {
      items.forEach((it, i) => {
        te.set(0, 0, Math.sin(t * 9 + it.s) * (0.04 + Math.abs(wind) * 0.22) + wind * 0.5);
        tq.setFromEuler(te).multiply(it.q);
        im.setMatrixAt(i, tmp.compose(it.pos, tq, V(it.w, it.len, it.w)));
      });
      im.instanceMatrix.needsUpdate = true;
    }
  };
  pose(0);
  return { root, pose, head, hands: [arms[0].hand, arms[1].hand] };
};
