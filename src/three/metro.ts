import * as THREE from "three";
import { E as Ez, clamp, key, lerp, prog, wobble } from "../components/anim";
import { box, glow, halo, haloTex, inst, rnd, softboxEnv, std, tex, V } from "./kit";
import { buildCharacter } from "./character";
import type { World } from "./Stage";

/** Моменты смены планов внутри сцены */
export const METRO_CUTS = { hall: 3.12, train: 4.05 };

const marble = (base: string, vein: string, seed: string, tiles: [number, number]) => (c: CanvasRenderingContext2D) => {
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) {
    c.strokeStyle = vein; c.globalAlpha = rnd(seed + i, 0.05, 0.35); c.lineWidth = rnd(seed + "w" + i, 0.5, 4);
    c.beginPath(); let x = rnd(seed + "x" + i) * 512, y = rnd(seed + "y" + i) * 512; c.moveTo(x, y);
    for (let j = 0; j < 7; j++) { x += rnd(seed + i + j, -60, 60); y += rnd(seed + j + "k" + i, 5, 70); c.lineTo(x, y); }
    c.stroke();
  }
  c.globalAlpha = 1; c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 3;
  for (let i = 0; i <= tiles[0]; i++) { c.beginPath(); c.moveTo((i * 512) / tiles[0], 0); c.lineTo((i * 512) / tiles[0], 512); c.stroke(); }
  for (let i = 0; i <= tiles[1]; i++) { c.beginPath(); c.moveTo(0, (i * 512) / tiles[1]); c.lineTo(512, (i * 512) / tiles[1]); c.stroke(); }
};

const train = (hm: THREE.Texture) => {
  const g = new THREE.Group();
  const side = (em: boolean) => (c: CanvasRenderingContext2D) => {
    c.fillStyle = em ? "#000" : "#e9eef5"; c.fillRect(0, 0, 1024, 192);
    if (!em) { c.fillStyle = "#0b5fd0"; c.fillRect(0, 118, 1024, 46); c.fillStyle = "#e3232e"; c.fillRect(0, 110, 1024, 8); c.fillStyle = "#1b1f27"; c.fillRect(0, 164, 1024, 28); }
    for (let i = 0; i < 4; i++) {
      const x = 40 + i * 250;
      c.fillStyle = em ? "#fff0cf" : "#222"; c.fillRect(x, 40, 110, 62);
      if (!em) { c.fillStyle = "#c9d2de"; c.fillRect(x + 135, 22, 86, 142); c.strokeStyle = "#555"; c.lineWidth = 3; c.strokeRect(x + 135, 22, 43, 142); c.strokeRect(x + 178, 22, 43, 142); }
      c.fillStyle = em ? "#fff0cf" : "#222"; c.fillRect(x + 143, 40, 28, 60); c.fillRect(x + 186, 40, 28, 60);
      if (em) { c.fillStyle = "#2a1c10"; for (let p = 0; p < 3; p++) { const px = x + 14 + p * 34; c.beginPath(); c.arc(px, 74, 9, 0, 7); c.fill(); c.fillRect(px - 13, 82, 26, 30); } }
    }
  };
  const sideM = std({ map: tex(1024, 192, side(false)), emissiveMap: tex(1024, 192, side(true)), emissive: "#ffffff", emissiveIntensity: 1.6, roughness: 0.25, metalness: 0.3 });
  const roof = std({ color: "#8b95a3", roughness: 0.5, metalness: 0.6 });
  const front = (em: boolean) => (c: CanvasRenderingContext2D) => {
    c.fillStyle = em ? "#000" : "#e9eef5"; c.fillRect(0, 0, 512, 512);
    if (!em) {
      c.fillStyle = "#0b5fd0"; c.beginPath(); c.moveTo(0, 330); c.lineTo(256, 390); c.lineTo(512, 330); c.lineTo(512, 512); c.lineTo(0, 512); c.fill();
      c.fillStyle = "#e3232e"; c.beginPath(); c.moveTo(0, 312); c.lineTo(256, 372); c.lineTo(512, 312); c.lineTo(512, 330); c.lineTo(256, 390); c.lineTo(0, 330); c.fill();
      c.fillStyle = "#14161c"; c.fillRect(0, 462, 512, 50);
      c.fillStyle = "#0a0c12"; c.beginPath(); c.roundRect(40, 60, 432, 228, 40); c.fill();
      c.fillStyle = "rgba(120,190,255,.28)"; c.beginPath(); c.moveTo(70, 80); c.lineTo(210, 80); c.lineTo(110, 270); c.lineTo(60, 270); c.fill();
    } else {
      c.fillStyle = "#59482a"; c.beginPath(); c.roundRect(60, 84, 392, 180, 30); c.fill();
      c.fillStyle = "#1a1008"; c.beginPath(); c.arc(170, 180, 30, 0, 7); c.fill(); c.fillRect(126, 208, 88, 60);
      c.fillStyle = "#ffb43c"; c.fillRect(176, 26, 160, 16);
    }
    c.fillStyle = em ? "#ffffff" : "#ddd";
    for (const x of [78, 434]) { c.beginPath(); c.ellipse(x, 408, 36, 18, x < 256 ? 0.25 : -0.25, 0, 7); c.fill(); }
  };
  const frontM = std({ map: tex(512, 512, front(false)), emissiveMap: tex(512, 512, front(true)), emissive: "#fff", emissiveIntensity: 3, roughness: 0.2, metalness: 0.2 });
  for (let i = 0; i < 5; i++) {
    g.add(box(2.9, 3.2, 18.6, [sideM, sideM, roof, roof, i ? roof : frontM, roof], 0, 2.1, -i * 19 - 9.3));
    g.add(box(2.3, 2.6, 0.6, std({ color: "#111" }), 0, 2, -i * 19 - 19));
  }
  const nose = box(2.5, 0.5, 0.7, std({ color: "#1b1f27", roughness: 0.4 }), 0, 0.55, 0.1); g.add(nose);
  for (const x of [-0.95, 0.95]) { const h = halo(hm, "#fff2d0", 3.4, 0.85); h.position.set(x, 1.15, 0.3); g.add(h); }
  return g;
};

export const buildMetro = (r: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#04070d");
  scene.fog = new THREE.FogExp2("#0a1420", 0.012);
  scene.environment = softboxEnv(r, [
    { p: [0, 10, 0], s: [6, 30], c: "#ffe2b0", i: 4 }, { p: [-12, 3, 0], s: [20, 3], c: "#4fb6ff", i: 2 }, { p: [12, 3, 0], s: [20, 3], c: "#4fb6ff", i: 2 },
  ], "#0c1016");
  scene.environmentIntensity = 0.3;
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 400);
  const hm = haloTex();

  /* ---------- ЭСКАЛАТОР ---------- */
  const esc = new THREE.Group(); scene.add(esc);
  const incl = new THREE.Group(); incl.rotation.x = -0.5; esc.add(incl);
  const vaultT = tex(512, 512, (c) => { marble("#cdbfa6", "#8d7c60", "ev", [4, 4])(c); }, [6, 30]);
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 200, 40, 1, true, -Math.PI / 2, Math.PI), std({ map: vaultT, side: THREE.BackSide, roughness: 0.55 }));
  vault.rotation.x = -Math.PI / 2; vault.rotation.y = 0; vault.position.y = 0; vault.scale.z = 1; incl.add(vault);
  const ribs = inst(new THREE.TorusGeometry(5.45, 0.09, 6, 40, Math.PI), glow("#ffd9a0", 2.2), 40, (i, o) => { o.position.z = -i * 5; });
  incl.add(ribs.mesh);
  const stepM = std({ color: "#565d68", metalness: 0.85, roughness: 0.35 });
  const lanes = [-3, 0, 3].map((x) => {
    const s = inst(new THREE.BoxGeometry(1.5, 0.3, 0.7), stepM, 110, () => {});
    const e = inst(new THREE.BoxGeometry(1.5, 0.03, 0.05), glow("#ffc400", 0.9), 110, () => {});
    incl.add(s.mesh, e.mesh);
    return { x, s, e, dir: x === 3 ? -1 : 1 };
  });
  const wood = std({ color: "#5b2d14", roughness: 0.3, metalness: 0.1 }), rail = std({ color: "#0c0c0e", roughness: 0.25 });
  for (const x of [-4.2, -1.9, -1.1, 1.1, 1.9, 4.2]) { incl.add(box(0.28, 1.2, 200, wood, x, 0.55, -90)); incl.add(box(0.2, 0.1, 200, rail, x, 1.2, -90)); }
  const lampP: THREE.Vector3[] = [];
  for (const x of [-1.5, 1.5]) for (let i = 0; i < 26; i++) lampP.push(V(x, 2.1, -i * 6 - 2));
  incl.add(inst(new THREE.SphereGeometry(0.24, 16, 12), glow("#fff0cc", 3.2), lampP.length, (i, o) => { o.position.copy(lampP[i]); }).mesh);
  incl.add(inst(new THREE.CylinderGeometry(0.05, 0.09, 1.6, 8), std({ color: "#c79a3c", metalness: 1, roughness: 0.25 }), lampP.length, (i, o) => { o.position.copy(lampP[i]); o.position.y -= 0.9; }).mesh);
  incl.add(box(0.8, 0.1, 200, wood, -1.5, 1.1, -90), box(0.8, 0.1, 200, wood, 1.5, 1.1, -90));
  lampP.slice(0, 10).concat(lampP.slice(26, 36)).forEach((p) => { const h = halo(hm, "#ffcf87", 1.7, 0.4); h.position.copy(p); incl.add(h); });
  const escL = [0, 1, 2].map(() => { const l = new THREE.PointLight("#ffc98a", 16, 30, 1.8); incl.add(l); return l; });

  /* ---------- СТАНЦИЯ ---------- */
  const st = new THREE.Group(); scene.add(st);
  const hall = new THREE.Group();
  const colM = std({ map: tex(512, 512, marble("#d9dfe8", "#5a6b86", "cm", [1, 3])), roughness: 0.18, metalness: 0.05 });
  const gold = std({ color: "#d9a441", metalness: 1, roughness: 0.25 });
  const N = 22, cz = (i: number) => -Math.floor(i / 2) * 7, cx = (i: number) => (i % 2 ? 4.6 : -4.6);
  hall.add(inst(new THREE.BoxGeometry(1.15, 4.4, 1.7), colM, N * 2, (i, o) => { o.position.set(cx(i), 2.2, cz(i)); }).mesh);
  hall.add(inst(new THREE.BoxGeometry(1.4, 0.35, 1.95), gold, N * 2, (i, o) => { o.position.set(cx(i), 4.4, cz(i)); }).mesh);
  hall.add(inst(new THREE.BoxGeometry(1.35, 0.3, 1.9), std({ color: "#26303f", roughness: 0.2 }), N * 2, (i, o) => { o.position.set(cx(i), 0.15, cz(i)); }).mesh);
  const white = std({ color: "#e8e4da", roughness: 0.7, side: THREE.DoubleSide });
  const centre = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 170, 40, 1, true, -Math.PI / 2, Math.PI), white);
  centre.rotation.x = -Math.PI / 2; centre.scale.set(1, 1, 0.62); centre.position.set(0, 4.5, -75); hall.add(centre);
  hall.add(inst(new THREE.TorusGeometry(4.6, 0.16, 8, 32, Math.PI), gold, N, (i, o) => { o.position.set(0, 4.5, -i * 7); o.scale.y = 0.62; }).mesh);
  hall.add(inst(new THREE.TorusGeometry(4.5, 0.05, 6, 32, Math.PI), glow("#8fd8ff", 2.6), N, (i, o) => { o.position.set(0, 4.45, -i * 7 - 0.35); o.scale.y = 0.61; }).mesh);
  const chand: THREE.Vector3[] = Array.from({ length: 11 }, (_, i) => V(0, 5.5, -i * 14 - 3.5));
  hall.add(inst(new THREE.TorusGeometry(1.1, 0.09, 8, 32), glow("#fff1d2", 3.4), 11, (i, o) => { o.position.copy(chand[i]); o.rotation.x = Math.PI / 2; }).mesh);
  hall.add(inst(new THREE.TorusGeometry(0.6, 0.07, 8, 24), glow("#fff1d2", 3.4), 11, (i, o) => { o.position.copy(chand[i]); o.position.y += 0.4; o.rotation.x = Math.PI / 2; }).mesh);
  hall.add(inst(new THREE.CylinderGeometry(0.04, 0.04, 2), gold, 11, (i, o) => { o.position.copy(chand[i]); o.position.y += 1; }).mesh);
  chand.slice(0, 7).forEach((p) => { const h = halo(hm, "#ffd59a", 5, 0.28); h.position.copy(p); hall.add(h); });
  // боковые платформы: потолок, путевая стена
  for (const s of [-1, 1]) {
    hall.add(box(7.4, 0.2, 170, white, s * 8.4, 5.2, -75));
    hall.add(box(0.2, 7, 170, std({ map: tex(512, 512, marble("#2c5f86", "#0e2b44", "tw" + s, [8, 8]), [30, 1]), roughness: 0.25 }), s * 11.9, 2, -75));
    hall.add(box(0.1, 0.14, 170, glow("#ffffff", 2.4), s * 7.2, 5.04, -75));
    hall.add(box(0.12, 0.16, 170, glow("#56c8ff", 1.8), s * 11.7, 4.3, -75));
  }
  st.add(hall);
  const mir = hall.clone(); mir.scale.y = -1; st.add(mir);
  const floorM = std({ map: tex(512, 512, marble("#55606e", "#1a2432", "fl", [4, 4]), [5, 54]), transparent: true, opacity: 0.8, roughness: 0.16, metalness: 0.1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 170), floorM); floor.rotation.x = -Math.PI / 2; floor.position.z = -75; st.add(floor);
  for (const s of [-1, 1]) {
    st.add(box(0.35, 0.03, 170, glow("#ffe14a", 0.9), s * 7.2, 0.02, -75));
    st.add(box(0.1, 1.4, 170, std({ color: "#222" }), s * 7.75, -0.7, -75));
    st.add(box(4.2, 0.1, 170, std({ color: "#15171b", roughness: 0.9 }), s * 9.8, -1.3, -75));
    for (const q of [-0.75, 0.75]) st.add(box(0.1, 0.16, 170, std({ color: "#b8c2cc", metalness: 1, roughness: 0.2 }), s * 9.6 + q, -1.1, -75));
  }
  const tr = train(hm); tr.position.set(9.55, -1.1, -150); st.add(tr);
  const trL = new THREE.PointLight("#fff0cf", 0, 40, 1.4); st.add(trL);
  const hallL = [0, 1, 2].map(() => { const l = new THREE.PointLight("#ffdcae", 26, 34, 1.6); st.add(l); return l; });
  scene.add(new THREE.HemisphereLight("#a9cfff", "#1a130c", 0.35));
  const hero = buildCharacter(); hero.root.scale.setScalar(0.42); scene.add(hero.root);
  const heroL = new THREE.PointLight("#ffffff", 9, 9, 1.5); scene.add(heroL);
  // пыль в воздухе
  const dust = inst(new THREE.SphereGeometry(0.012, 5, 4), glow("#fff3d8", 1.5), 260, () => {}); scene.add(dust.mesh);

  return {
    vertical: (t) => (t < METRO_CUTS.hall ? [1.35, 0, 0] : t < METRO_CUTS.train ? [1.15, 0, 0.02] : [1.75, -0.42, 0.1]),
    scene, camera, bloom: [0.16, 0.55, 1.15], exposure: 0.8,
    update: (t) => {
      const a = t < METRO_CUTS.hall, b = !a && t < METRO_CUTS.train;
      esc.visible = a; st.visible = !a;
      if (a) {
        const k = t - 2.1, z = -k * 20 - Math.pow(k, 2) * 6;
        const p = V(key(t, [2.1, 2.96, 3.12], [-3, -3, 0]), 2.2 + wobble(t, "ey", 3) * 0.05, z).applyAxisAngle(V(1, 0, 0), -0.5);
        camera.position.copy(p);
        camera.fov = key(t, [2.1, 2.5, 2.95, 3.12], [115, 80, 74, 100]);
        camera.rotation.set(-0.5 - 0.02, 0, key(t, [2.1, 2.5, 2.96, 3.1], [0.5, 0.06, -0.05, -0.35]));
        lanes.forEach((l) => {
          const put = (dz: number, dy: number) => (i: number, o: THREE.Object3D) => {
            const off = (((t * 2.2 * l.dir) % 0.72) + 0.72) % 0.72;
            o.position.set(l.x, 0.1 + dy, -i * 0.72 - off + dz + Math.round(z / 0.72) * 0.72 + 3); o.rotation.x = 0.5;
          };
          l.s.set(put(0, 0)); l.e.set(put(0.34, 0.16));
        });
        // герой едет вниз спиной к стене, оглядывается в камеру
        const hp = V(-3, 0.3, z - lerp(9, 3.5, prog(t, 2.2, 3.12))).applyAxisAngle(V(1, 0, 0), -0.5);
        hero.root.position.copy(hp); hero.root.rotation.set(0, 0.35 + Math.sin(t * 6) * 0.08, 0);
        hero.pose(t, { armR: [-2.6 + Math.sin(t * 17) * 0.25, 0.35, 0.5], armL: [-0.3, 0.45, 0.9], head: [-0.12, 0.05, 0.08], brow: 0.05 });
        heroL.position.copy(hp).add(V(0.8, 2, 3));
        escL.forEach((l, i) => l.position.set(0, 3.4, z - 4 - i * 14));
      } else if (b) {
        // камера отъезжает спиной, герой шагает прямо на зрителя
        const k = prog(t, METRO_CUTS.hall, METRO_CUTS.train), hz = -30 + k * 17;
        camera.position.set(lerp(-1.5, 0.7, k), lerp(0.5, 1.15, k), hz + lerp(2.6, 4.2, Ez.out(k)) );
        camera.lookAt(lerp(0.3, 0, k), lerp(1.45, 1.2, k), hz);
        camera.rotation.z += lerp(0.16, -0.05, k); camera.rotation.y += prog(t, 3.95, 4.05, Ez.in) * -0.9;
        camera.fov = key(t, [3.12, 3.32, 3.9, 4.05], [112, 68, 62, 92]);
        hero.root.position.set(0, 0.28, hz); hero.root.rotation.set(0, 0, 0);
        hero.pose(t, { walk: (t - 2.96) * Math.PI * 2 * 1.375, walkAmp: 1, lean: 0.08, armR: [-0.5, 0.45, 1.2], armL: [-0.5, 0.45, 1.2] });
        heroL.position.set(-1.2, 2.3, hz + 2.6);
        tr.position.z = -150;
      } else {
        // поезд врывается на станцию
        const k = prog(t, 4.0, 4.6, Ez.out);
        const trz = lerp(-130, -44, k) + (t - 4.6) * (t > 4.6 ? 10 : 0);
        tr.position.z = trz;
        const zoom = prog(t, 4.2, 4.42, Ez.outExpo);
        camera.position.set(lerp(5.6, 6.6, zoom), lerp(1.3, 1.25, zoom), -30 + (t - 4.05) * 4);
        camera.rotation.set(0.05, -0.2 + 0.03 * Math.sin(t * 5), key(t, [4.05, 4.22, 5], [0.25, -0.06, -0.1]));
        camera.fov = lerp(88, 42, zoom) - (t - 4.4) * 6 + prog(t, 4.9, 5.02, Ez.in) * 60;
      }
      if (!a && !b) {
        const turn = prog(t, 4.35, 4.6, Ez.back);
        hero.root.position.set(5.35, 0.28, -33.6); hero.root.rotation.set(0, lerp(1.7, 0.45, turn), 0);
        hero.pose(t, { wind: key(t, [4.1, 4.3, 5], [0, -1, -0.5]), armR: [lerp(-0.3, -2.5, turn), 0.5, 0.7], armL: [-0.4, 0.5, 1.1], brow: 0.08, head: [-0.05, 0, 0.1] });
        heroL.position.set(5.4, 2.2, -31);
      }
      const near = camera.position.z + (b ? -3 : 0);
      hallL.forEach((l, i) => l.position.set(0, 4.2, near - 5 - i * 11));
      trL.position.set(9.5, 0.6, tr.position.z + 4); trL.intensity = b || a ? 0 : 22;
      const cp = camera.position;
      dust.set((i, o) => {
        o.position.set(cp.x + rnd("dx" + i, -6, 6), cp.y + rnd("dy" + i, -3, 4), cp.z - clamp((rnd("dz" + i) * 20 + t * 2) % 20, 0.4, 20));
        o.scale.set(1, 1, a || b ? 14 : 5);
      });
    },
  };
};
