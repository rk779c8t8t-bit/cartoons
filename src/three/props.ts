import * as THREE from "three";
import { box, glow, std, tex, V } from "./kit";

/** Оранжевый гранёный суперкар. Собран из сечений, +x — нос. */
export const buildCar = () => {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: "#ff6a00", roughness: 0.28, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.03, flatShading: true, side: THREE.DoubleSide });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#05060a", roughness: 0.12, metalness: 0, envMapIntensity: 0.5, specularIntensity: 0.25, flatShading: true, side: THREE.DoubleSide });
  const dark = std({ color: "#0b0b0e", roughness: 0.45, metalness: 0.5, flatShading: true });
  // [x, порог, складка, плечо, верх, центр] — каждый [y, z]
  const S: [number, ...[number, number][]][] = [
    [2.32, [0.16, 0.66], [0.27, 0.78], [0.36, 0.72], [0.38, 0.42], [0.37, 0]],
    [2.05, [0.13, 0.9], [0.32, 0.97], [0.55, 0.88], [0.49, 0.5], [0.46, 0]],
    [1.45, [0.13, 0.95], [0.4, 1.01], [0.77, 0.93], [0.64, 0.5], [0.59, 0]],
    [0.95, [0.13, 0.93], [0.4, 0.97], [0.72, 0.92], [0.69, 0.66], [0.7, 0]],
    [0.05, [0.13, 0.9], [0.4, 0.95], [0.72, 0.9], [1.09, 0.56], [1.12, 0]],
    [-0.45, [0.13, 0.92], [0.44, 0.99], [0.77, 0.93], [1.11, 0.55], [1.14, 0]],
    [-1.25, [0.13, 0.98], [0.5, 1.05], [0.84, 0.97], [0.98, 0.6], [1.0, 0]],
    [-1.9, [0.15, 0.98], [0.5, 1.04], [0.85, 0.97], [0.89, 0.62], [0.89, 0]],
    [-2.28, [0.28, 0.9], [0.5, 1.0], [0.8, 0.94], [0.84, 0.62], [0.84, 0]],
  ];
  const P: number[] = [], G: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, gl: boolean) => { for (const q of [a, b, c, a, c, d]) (gl ? G : P).push(q.x, q.y, q.z); };
  for (let i = 0; i < S.length - 1; i++) for (let j = 1; j < 5; j++) for (const s of [1, -1]) {
    const A = S[i], B = S[i + 1], p = (Q: (typeof S)[0], n: number) => { const e = Q[n] as [number, number]; return V(Q[0], e[0], e[1] * s); };
    const isGlass = (i === 3 && j >= 3) || (i >= 4 && i <= 5 && j === 3) || (i === 5 && j === 4);
    quad(p(A, j), p(A, j + 1), p(B, j + 1), p(B, j), isGlass);
  }
  for (const k of [0, S.length - 1]) for (let j = 1; j < 5; j++) { const Q = S[k], a = Q[j] as [number, number], b = Q[j + 1] as [number, number]; quad(V(Q[0], a[0], a[1]), V(Q[0], b[0], b[1]), V(Q[0], b[0], -b[1]), V(Q[0], a[0], -a[1]), false); }
  const mk = (a: number[], m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); car.add(new THREE.Mesh(g, m)); };
  mk(P, paint); mk(G, glass);
  const poly = (pts: [number, number, number][], m: THREE.Material) => { const a: number[] = []; for (let i = 1; i < pts.length - 1; i++) a.push(...pts[0], ...pts[i], ...pts[i + 1]); const mm = m.clone(); mm.side = THREE.DoubleSide; mk(a, mm); };
  const Y = glow("#eaf6ff", 7), R = glow("#ff1626", 5);
  for (const s of [1, -1]) {
    // Y-образные фары
    poly([[2.2, 0.47, s * 0.84], [1.98, 0.62, s * 0.91], [1.6, 0.755, s * 0.94], [1.75, 0.65, s * 0.72], [2.16, 0.46, s * 0.6]], dark);
    for (const [a, b] of [[V(2.19, 0.49, s * 0.8), V(1.98, 0.61, s * 0.82)], [V(1.98, 0.61, s * 0.82), V(1.72, 0.745, s * 0.92)], [V(1.98, 0.61, s * 0.82), V(1.82, 0.64, s * 0.7)]]) {
      const d = b.clone().sub(a), m = box(d.length(), 0.022, 0.035, Y); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize()); car.add(m);
    }
    poly([[2.335, 0.17, s * 0.7], [2.335, 0.3, s * 0.76], [2.335, 0.29, s * 0.3], [2.335, 0.17, s * 0.2]], dark); // воздухозаборники
    poly([[-0.35, 0.25, s * 0.985], [-1.0, 0.72, s * 1.035], [-1.05, 0.3, s * 1.035]], dark);
    poly([[-0.75, 0.79, s * 0.975], [-1.2, 0.83, s * 0.985], [-1.2, 0.68, s * 1.02]], dark);
    for (const [a, b] of [[V(-2.3, 0.68, s * 0.9), V(-2.3, 0.68, s * 0.66)], [V(-2.3, 0.68, s * 0.66), V(-2.3, 0.75, s * 0.46)], [V(-2.3, 0.68, s * 0.66), V(-2.3, 0.6, s * 0.46)]]) { const d = b.clone().sub(a), m = box(d.length(), 0.035, 0.03, R); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize()); car.add(m); }
    car.add(box(0.5, 0.3, 0.04, dark, -2.1, 1.02, s * 0.6));
    const mirr = box(0.16, 0.1, 0.22, paint, 0.72, 0.86, s * 1.02); car.add(mirr, box(0.04, 0.05, 0.2, dark, 0.72, 0.8, s * 0.93));
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 20), std({ color: "#999", metalness: 1, roughness: 0.2 })); ex.rotation.z = Math.PI / 2; ex.position.set(-2.3, 0.42, s * 0.16); car.add(ex);
  }
  car.add(box(0.34, 0.035, 1.7, dark, -2.16, 1.18, 0), box(0.5, 0.03, 1.5, dark, 2.1, 0.12, 0), box(4.2, 0.08, 1.7, dark, 0, 0.13, 0), box(0.06, 0.2, 1.3, dark, -2.3, 0.38, 0));
  for (let i = 0; i < 5; i++) car.add(box(0.07, 0.02, 0.9, dark, -0.95 - i * 0.2, 1.07 - i * 0.03, 0)); // жалюзи мотора
  const wheels: THREE.Group[] = [];
  const tyre = std({ color: "#0a0a0b", roughness: 0.75 }), rim = std({ color: "#1e1f24", metalness: 1, roughness: 0.25 });
  for (const x of [1.42, -1.42]) for (const s of [1, -1]) {
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.385, 0.3, 36), std({ color: "#020203", roughness: 1 })); arch.rotation.x = Math.PI / 2; arch.position.set(x, 0.36, s * (x > 0 ? 0.865 : 0.9)); car.add(arch);
    const w = new THREE.Group(); w.position.set(x, 0.35, s * (x > 0 ? 0.885 : 0.92));
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.075, 14, 40), tyre); t.scale.z = 1.9; w.add(t);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 30), std({ color: "#55585f", metalness: 1, roughness: 0.35 })); disc.rotation.x = Math.PI / 2; w.add(disc);
    const cal = box(0.1, 0.16, 0.06, glow("#ffd000", 0.9), 0.15, 0.03, s * 0.07); w.add(cal);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; for (const q of [-0.16, 0.16]) { const sp = box(0.26, 0.032, 0.05, rim); sp.position.set(Math.cos(a + q * 0.6) * 0.14, Math.sin(a + q * 0.6) * 0.14, s * 0.13); sp.rotation.z = a + q; w.add(sp); } }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.014, 8, 40), std({ color: "#ff8a1e", metalness: 0.8, roughness: 0.3 })); lip.position.z = s * 0.14; w.add(lip);
    w.scale.setScalar(0.95); car.add(w); wheels.push(w);
  }
  return { car, spin: (a: number) => wheels.forEach((w) => { w.rotation.z = a; }) };
};

const orangeSlice = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.save(); c.translate(x, y);
  c.fillStyle = "#ff8a00"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = "#fff3d6"; c.beginPath(); c.arc(0, 0, r * 0.92, 0, 7); c.fill();
  for (let i = 0; i < 9; i++) {
    c.save(); c.rotate((i / 9) * Math.PI * 2);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, "#ffc24a"); g.addColorStop(1, "#ff7a00"); c.fillStyle = g;
    c.beginPath(); c.moveTo(r * 0.09, 0); c.arc(0, 0, r * 0.84, -0.3, 0.3); c.closePath(); c.lineJoin = "round"; c.fill();
    c.restore();
  }
  c.restore();
};
export const buildSlice = () => {
  const face = new THREE.MeshPhysicalMaterial({ map: tex(512, 512, (c) => orangeSlice(c, 256, 256, 256)), roughness: 0.25, clearcoat: 1, emissive: "#ff7a00", emissiveIntensity: 0.18 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 48), [new THREE.MeshPhysicalMaterial({ color: "#ff7a00", roughness: 0.4, clearcoat: 0.6 }), face, face]);
  return m;
};
/** Банка апельсиновой газировки: собственная этикетка, без чужого логотипа. */
export const buildCan = () => {
  const g = new THREE.Group();
  const label = tex(2048, 1024, (c) => {
    const q = c.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, "#ff9a00"); q.addColorStop(0.6, "#ff6a00"); q.addColorStop(1, "#e63e00"); c.fillStyle = q; c.fillRect(0, 0, 2048, 1024);
    for (const [o, col] of [[0, "#ffd000"], [70, "#1a4bff"], [120, "#fff"]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 700 + o); for (let x = 0; x <= 2048; x += 16) c.lineTo(x, 700 + o + Math.sin((x / 2048) * Math.PI * 4) * 90); c.lineTo(2048, 860 + o * 0.6); for (let x = 2048; x >= 0; x -= 16) c.lineTo(x, 790 + o * 0.9 + Math.sin((x / 2048) * Math.PI * 4 + 0.35) * 90); c.fill(); }
    for (const x of [512, 1536]) { orangeSlice(c, x, 400, 250); c.fillStyle = "#39b31c"; c.save(); c.translate(x + 170, 180); c.rotate(-0.6); c.beginPath(); c.ellipse(0, 0, 130, 52, 0, 0, 7); c.fill(); c.strokeStyle = "#b5ff8a"; c.lineWidth = 6; c.beginPath(); c.moveTo(-110, 0); c.lineTo(110, 0); c.stroke(); c.restore(); }
    for (let i = 0; i < 90; i++) { c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.arc((i * 397) % 2048, (i * 211) % 1024, 4 + (i % 9), 0, 7); c.fill(); }
  });
  const al = std({ color: "#dfe4ea", metalness: 1, roughness: 0.22 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 64, 1, true), new THREE.MeshPhysicalMaterial({ map: label, metalness: 0.45, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })));
  const ring = (pts: [number, number][]) => new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 64), al);
  const top = ring([[0.5, 0.75], [0.43, 0.86], [0.43, 0.9], [0.4, 0.9], [0.39, 0.86], [0, 0.86]]), bot = ring([[0.5, -0.75], [0.42, -0.86], [0.38, -0.86], [0.3, -0.82], [0, -0.82]]); al.side = THREE.DoubleSide;
  g.add(top, bot);
  const tab = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 24), al); tab.rotation.x = Math.PI / 2; tab.scale.y = 1.5; tab.position.set(0, 0.89, 0.08); g.add(tab);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), std({ color: "#120600" })); hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.866, 0.23); g.add(hole);
  return g;
};
/** Бриллиант с обложки */
export const diamondGeo = () => {
  const g = new THREE.LatheGeometry([[0, -0.72], [0.62, 0], [0.62, 0.05], [0.36, 0.3], [0, 0.3]].map((p) => new THREE.Vector2(...(p as [number, number]))), 8).toNonIndexed();
  g.computeVertexNormals(); return g;
};
