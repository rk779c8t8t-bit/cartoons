import * as THREE from "three";
import { E as Ez, lerp, prog, wobble } from "../components/anim";
import { buildCharacter } from "./character";
import { billTex } from "./city";
import { halo, haloTex, inst, rnd, softboxEnv, std, tex, V } from "./kit";
import { diamondGeo } from "./props";
import type { World } from "./Stage";

/** Контракт: «текст» намеренно показан линиями — лишних надписей в кадре нет. */
const paper = (signed: boolean) => tex(768, 1024, (c) => {
  c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 768, 1024); c.strokeStyle = "#c99a2e"; c.lineWidth = 12; c.strokeRect(26, 26, 716, 972); c.lineWidth = 3; c.strokeRect(44, 44, 680, 936);
  c.fillStyle = "#1a1a22"; c.fillRect(220, 96, 328, 34); c.fillStyle = "#8a8a94"; c.fillRect(280, 150, 208, 14);
  for (let i = 0; i < 19; i++) c.fillRect(90, 220 + i * 28, i % 6 === 5 ? 320 : 540 + rnd("pl" + i, 0, 50), 11);
  c.fillStyle = "#1a1a22"; c.fillRect(90, 890, 260, 4); c.fillRect(430, 890, 250, 4);
  c.fillStyle = "#d9232e"; c.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 74 : 62; c.lineTo(590 + Math.cos(a) * r, 830 + Math.sin(a) * r); } c.fill(); c.strokeStyle = "#ffb3a8"; c.lineWidth = 4; c.beginPath(); c.arc(590, 830, 48, 0, 7); c.stroke();
  if (signed) { c.strokeStyle = "#1638c9"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(100, 870); c.bezierCurveTo(140, 760, 170, 780, 150, 870); c.bezierCurveTo(190, 800, 210, 820, 215, 868); c.bezierCurveTo(250, 800, 270, 880, 345, 820); c.stroke(); }
});

/* ---------- «огромные контракты (cash)» ---------- */
export const buildContracts = (r: THREE.WebGLRenderer, vertical = false): World => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#04150c"); scene.fog = new THREE.FogExp2("#06301b", 0.018);
  scene.environment = softboxEnv(r, [{ p: [-6, 7, 5], s: [5, 8], c: "#fff0c8", i: 7 }, { p: [8, 3, 3], s: [2, 10], c: "#ffc63b", i: 7 }, { p: [0, 2, -9], s: [14, 3], c: "#37ff8b", i: 5 }], "#0a2014");
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 300);
  const hm = haloTex(); const sun = halo(hm, "#ffc24a", 60, 0.9); sun.position.set(0, 7, -34); scene.add(sun);
  const kl = new THREE.DirectionalLight("#fff0cf", 2); kl.position.set(-5, 9, 8); scene.add(kl);
  // башни из пачек контрактов
  const pT = paper(true), edge = std({ color: "#efe6d2", roughness: 0.9, map: tex(64, 64, (c) => { c.fillStyle = "#f5ecd8"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#b8aa8a"; for (let i = 0; i < 64; i += 4) c.fillRect(0, i, 64, 1.3); }) });
  const top = std({ map: pT, roughness: 0.7 });
  const stacks: THREE.Group[] = [];
  const gB = new THREE.BoxGeometry(2.1, 0.55, 2.8), gold = std({ color: "#ffbf3a", metalness: 1, roughness: 0.2 }), gS = new THREE.BoxGeometry(2.14, 0.12, 0.3);
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(), n = Math.floor(rnd("sn" + i, 5, 17));
    const blocks = new THREE.InstancedMesh(gB, [edge, edge, top, edge, edge, edge], n), straps = new THREE.InstancedMesh(gS, gold, n); const m = new THREE.Matrix4();
    for (let j = 0; j < n; j++) { m.makeRotationY(rnd(`r${i}${j}`, -0.2, 0.2)); m.setPosition(rnd(`x${i}${j}`, -0.12, 0.12), j * 0.56 + 0.28, 0); blocks.setMatrixAt(j, m); straps.setMatrixAt(j, m); }
    g.add(blocks, straps); const s = i % 2 ? 1 : -1, row = i >> 1; g.position.set(s * ((vertical ? 3.1 : 3.8) + (row % 3) * (vertical ? 2.2 : 2.9) + rnd("sx" + i) ), 0, 1 - row * 2.6); scene.add(g); stacks.push(g);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std({ color: "#0c2a19", metalness: 0.85, roughness: 0.28 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // герой на троне из контрактов
  const hero = buildCharacter(); scene.add(hero.root);
  const th = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 0.55, 3.2), [edge, edge, top, edge, edge, edge], 5); { const m = new THREE.Matrix4(); for (let i = 0; i < 5; i++) { m.makeRotationY(rnd("th" + i, -0.1, 0.1)); m.setPosition(0, i * 0.56 + 0.28, -2); th.setMatrixAt(i, m); } } scene.add(th);
  const sheets = inst(new THREE.PlaneGeometry(1.05, 1.4, 1, 1), new THREE.MeshStandardMaterial({ map: pT, side: THREE.DoubleSide, roughness: 0.8 }), 70, () => {}); scene.add(sheets.mesh);
  const big = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 5.6, 24, 24), new THREE.MeshStandardMaterial({ map: pT, side: THREE.DoubleSide, roughness: 0.75 })); scene.add(big);
  const bp = (big.geometry as THREE.PlaneGeometry).attributes.position, bx = Float32Array.from(bp.array as Float32Array);
  const bills = inst(new THREE.PlaneGeometry(1.5, 0.66), new THREE.MeshBasicMaterial({ map: billTex(), side: THREE.DoubleSide }), 320, () => {}); scene.add(bills.mesh);
  const dia = inst(diamondGeo(), new THREE.MeshPhysicalMaterial({ color: "#dff4ff", roughness: 0, metalness: 0.35, clearcoat: 1, flatShading: true, emissive: "#6fb8ff", emissiveIntensity: 0.18 }), 46, () => {}); scene.add(dia.mesh);
  return {
    vertical: () => [1.6, 0, 0.12],
    scene, camera, bloom: [0.13, 0.6, 1.15], exposure: 1.05,
    update: (t) => {
      const a = prog(t, 12.1, 12.34, Ez.outExpo), k2 = prog(t, 12.74, 12.95, Ez.outExpo), c3 = prog(t, 13.44, 13.6, Ez.outExpo), T = t - 13.45;
      stacks.forEach((s, i) => { const q = prog(t, 12.1 + (i >> 1) * 0.025, 12.34 + (i >> 1) * 0.03, Ez.back); s.scale.set(1, Math.max(0.01, q), 1); });
      hero.root.position.set(0, 2.55, -1.9);
      hero.pose(t, c3 > 0 ? { armR: [-2.7, 0.8, 0.2], armL: [-2.7, 0.8, 0.2], brow: 0.14, head: [-0.1, 0, 0] } : { armR: [-1.3 - Math.sin(t * 17.3) * 0.2, 1.1, 0.7], armL: [-1.3 + Math.sin(t * 17.3) * 0.2, 1.1, 0.7], head: [0.05, 0, Math.sin(t * 8.6) * 0.09], brow: 0.05 });
      sheets.set((i, o) => { const y = 12 - ((rnd("py" + i) * 14 + (t - 12) * rnd("pv" + i, 2.5, 6)) % 14); o.position.set(rnd("px" + i, -10, 10) + Math.sin(t * 2 + i) * 0.5, y, rnd("pz" + i, -14, 4)); o.rotation.set(t * rnd("p1" + i, -4, 4), t * rnd("p2" + i, -3, 3), i); });
      // большой подписанный контракт влетает на «контракты»
      big.visible = t > 12.74 && T < 0.1;
      big.position.set(lerp(9, vertical ? 2.0 : 3.1, k2), lerp(1, vertical ? 11.2 : 4.5, k2), lerp(7, vertical ? 0.5 : 2.4, k2)); big.rotation.set(-0.08, lerp(-2.4, -0.3, k2), lerp(1.2, -0.12, k2) + wobble(t, "bg", 3) * 0.03);
      for (let i = 0; i < bp.count; i++) bp.setZ(i, Math.sin(bx[i * 3] * 1.3 + t * 9) * 0.09 + Math.cos(bx[i * 3 + 1] * 0.9 - t * 6) * 0.1); bp.needsUpdate = true;
      bills.set((i, o) => {
        if (T < 0) { if (i > 60) { o.scale.setScalar(0); return; } o.position.set(rnd("bx" + i, -9, 9), 12 - ((rnd("by" + i) * 14 + (t - 12) * 6) % 14), rnd("bz" + i, -10, 3)); }
        else { const q = 1 - Math.exp(-T * 5), an = rnd("ba" + i, 0, 6.28), R = rnd("br" + i, 4.2, 13); o.position.set(Math.cos(an) * R * q, 5.4 + Math.sin(an) * R * 0.66 * q, -2 + rnd("bq" + i, 2, 12.5) * q); }
        o.rotation.set(t * rnd("b1" + i, -9, 9), t * rnd("b2" + i, -7, 7), i);
      });
      dia.set((i, o) => { const y = 11 - ((rnd("dy" + i) * 11 + (t - 12) * rnd("dv" + i, 3, 6)) % 11); o.position.set(rnd("dx" + i, -8, 8), y, rnd("dz" + i, -6, 4)); o.scale.setScalar(rnd("dk" + i, 0.2, 0.55)); o.rotation.set(t * 3 + i, t * 4 + i, 0); });
      const z = prog(t, 13.6, 13.75, Ez.in);
      camera.position.set(lerp(-3, 0, a) + k2 * 0.9 * (1 - c3), lerp(0.6, 2.9, a) + c3 * 2.4, lerp(7, 15, a) - (t - 12.14) * 1.1 - c3 * 3.2 - z * 6.5);
      camera.lookAt(V(lerp(0, 0.6, k2) * (1 - c3), lerp(8, 4.3, a) + c3 * 1.9, 0)); camera.rotation.z += lerp(0.35, 0.0, a) - k2 * 0.05 * (1 - c3) + wobble(t, "cr", 2) * 0.01;
      camera.fov = lerp(85, 48, a) + z * 20;
    },
  };
};
