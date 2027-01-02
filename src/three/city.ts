import * as THREE from "three";
import { E as Ez, key, lerp, prog, wobble } from "../components/anim";
import { box, glow, halo, haloTex, inst, rnd, softboxEnv, std, tex, V } from "./kit";
import { buildCharacter } from "./character";
import type { World } from "./Stage";

type Pal = { sky: [string, string, string]; fog: string; win: string[]; neon: string[] };
export const PINK: Pal = { sky: ["#090418", "#3a0c5e", "#ff3d8b"], fog: "#35104f", win: ["#ffcf8a", "#ff8ad0", "#8ad8ff", "#fff1d6"], neon: ["#ff2e93", "#34d6ff", "#8c4bff", "#ffb02e"] };
export const MONEY: Pal = { sky: ["#020806", "#06361f", "#ffc63b"], fog: "#0a2b1a", win: ["#ffd36a", "#fff0c0", "#7dffb0", "#ffb02e"], neon: ["#ffc63b", "#37ff8b", "#ffdf80", "#19c76b"] };

const windows = (seed: string, pal: Pal) => (c: CanvasRenderingContext2D) => {
  c.fillStyle = "#000"; c.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 12; x++) {
    const v = rnd(`${seed}${x},${y}`);
    if (v < 0.48) continue;
    c.globalAlpha = rnd(`${seed}a${x},${y}`, 0.25, 1);
    c.fillStyle = pal.win[Math.floor(rnd(`${seed}c${y >> 2}`) * pal.win.length)];
    c.fillRect(x * 21.3 + 3, y * 16 + 4, 15, 9);
  }
  c.globalAlpha = 1;
};

const sky = (pal: Pal) => new THREE.Mesh(
  new THREE.SphereGeometry(380, 32, 20),
  new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: tex(64, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.1, pal.sky[0]); g.addColorStop(0.36, pal.sky[1]); g.addColorStop(0.5, pal.sky[2]); g.addColorStop(0.53, pal.sky[1]); g.addColorStop(1, "#000");
    c.fillStyle = g; c.fillRect(0, 0, 64, 512);
  }) }),
);

/** Улица-каньон: здания, неон, поток машин и отражение в мокром асфальте. */
const street = (pal: Pal, hm: THREE.Texture) => {
  const g = new THREE.Group(), up = new THREE.Group();
  const mats = Array.from({ length: 5 }, (_, i) => std({ color: "#0d0f1a", roughness: 0.3, metalness: 0.5, emissive: "#fff", emissiveIntensity: 1.15, emissiveMap: tex(256, 512, windows("w" + i, pal)) }));
  const roof = std({ color: "#07080d" });
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 15; i++) {
    const id = `${s}${row}${i}`;
    const w = rnd("bw" + id, 9, 13), h = rnd("bh" + id, 18, 44) + row * 22, d = rnd("bd" + id, 9, 12);
    const m = mats[Math.floor(rnd("bm" + id) * 5)];
    const b = box(w, h, d, [m, m, roof, roof, m, m], s * (15 + row * 14 + w / 2 - 4), h / 2, 10 - i * 13.5);
    up.add(b);
    if (row === 0 && rnd("ne" + id) > 0.35) {
      const col = pal.neon[Math.floor(rnd("nc" + id) * 4)], nh = rnd("nh" + id, 4, 12);
      const edge = s * (15 - 4) - s * 0.25;
      up.add(box(0.25, nh, 0.25, glow(col, 3.2), edge, rnd("ny" + id, 6, 12), b.position.z + d / 2));
      up.add(box(0.2, 0.25, d * 0.8, glow(col, 2.6), edge, rnd("nz" + id, 3.5, 6), b.position.z));
      // экраны без надписей
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.7, 5), new THREE.MeshBasicMaterial({ map: tex(64, 64, (c) => {
        const q = c.createLinearGradient(0, 0, 64, 64); q.addColorStop(0, col); q.addColorStop(1, pal.neon[(i + 1) % 4]); c.fillStyle = q; c.fillRect(0, 0, 64, 64);
        c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(rnd(id, 10, 54), rnd(id + "q", 10, 54), 16, 0, 7); c.fill(); c.fillStyle = "rgba(0,0,0,.4)"; for (let k = 0; k < 64; k += 4) c.fillRect(0, k, 64, 1.5);
      }) }));
      sc.position.set(edge, rnd("sy" + id, 10, 17), b.position.z); sc.rotation.y = -s * Math.PI / 2; up.add(sc);
    }
    if (h > 50) { const bl = halo(hm, "#ff3040", 4, 0.9); bl.position.set(b.position.x, h + 1, b.position.z); up.add(bl); }
  }
  const head = inst(new THREE.BoxGeometry(0.5, 0.18, 3.4), glow("#fff3d6", 3), 46, () => {});
  const tail = inst(new THREE.BoxGeometry(0.5, 0.18, 3.4), glow("#ff1f3a", 3), 46, () => {});
  up.add(head.mesh, tail.mesh);
  g.add(up);
  const mir = new THREE.Group(); mir.scale.y = -1; g.add(mir);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(22, 240), std({ color: "#0a0b12", roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.72 }));
  road.rotation.x = -Math.PI / 2; road.position.z = -90; g.add(road);
  for (const s of [-1, 1]) g.add(box(0.2, 0.04, 240, glow("#ffffff", 0.35), s * 0.3, 0.03, -90));
  const finish = () => { const c = up.clone(); mir.add(c); };
  const cars = (t: number) => {
    const put = (s: number, sp: number) => (i: number, o: THREE.Object3D) => {
      const z = (((rnd(`cz${s}${i >> 1}`) * 200 + t * sp) % 200) + 200) % 200;
      o.position.set(s * (3 + ((i >> 1) % 2) * 3.6) + (i % 2 ? 0.7 : -0.7), 0.75, s < 0 ? z - 185 : 15 - z);
    };
    head.set(put(-1, 55)); tail.set(put(1, 45));
  };
  return { g, up, finish, cars };
};

/* ================= СЦЕНА 3: баннер ================= */
export const buildBannerCity = (r: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(PINK.fog, 0.0075);
  scene.environment = softboxEnv(r, [{ p: [0, 8, -10], s: [20, 6], c: "#ff4fa0", i: 2 }, { p: [-10, 4, 6], s: [4, 12], c: "#39c8ff", i: 2 }], "#120822");
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 800);
  const hm = haloTex();
  scene.add(sky(PINK), new THREE.HemisphereLight("#b070ff", "#200818", 0.8));
  const st = street(PINK, hm); scene.add(st.g);
  // баннер на башне в конце улицы
  const W = 34, H = 21, bb = new THREE.Group(); bb.position.set(0, 21, -128);
  const img = tex(1360, 840, (c) => {
    const g = c.createLinearGradient(0, 0, 1360, 840); g.addColorStop(0, "#ffb300"); g.addColorStop(0.5, "#ff2e7e"); g.addColorStop(1, "#5a1cff"); c.fillStyle = g; c.fillRect(0, 0, 1360, 840);
    c.save(); c.translate(680, 420);
    for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.fillStyle = "rgba(255,255,255,.13)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(1100, -75); c.lineTo(1100, 75); c.fill(); }
    c.restore();
    c.fillStyle = "rgba(20,0,60,.35)"; for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) { const q = Math.max(0, 9 - Math.hypot(x - 32, y - 20) * -0.3 - 11); c.beginPath(); c.arc(x * 22, y * 22, q, 0, 7); c.fill(); }
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: img, fog: false })); face.position.z = 1.1;
  (face.material as THREE.MeshBasicMaterial).color.setScalar(1.15);
  const frameM = std({ color: "#1a1c28", metalness: 0.9, roughness: 0.3 });
  bb.add(box(W + 2, H + 2, 1.8, frameM), face);
  for (const s of [-1, 1]) {
    bb.add(box(W + 1.2, 0.3, 0.3, glow("#ffffff", 3), 0, s * (H / 2 + 0.5), 1), box(0.3, H + 1.2, 0.3, glow("#ffffff", 3), s * (W / 2 + 0.5), 0, 1));
    bb.add(box(1.6, 34, 1.6, frameM, s * 9, -26, -0.6));
  }
  const beams: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const x = -14 + i * 7;
    bb.add(box(1, 0.5, 1, frameM, x, -H / 2 - 2, 4)); const h = halo(hm, "#fff", 4, 0.9); h.position.set(x, -H / 2 - 1.5, 4); bb.add(h);
    const g = new THREE.CylinderGeometry(3, 0.3, 46, 16, 1, true); g.translate(0, 23, 0);
    const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i % 2 ? "#ff9ad0" : "#9ad8ff", transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    b.position.set(x, H / 2 + 1, -2); bb.add(b); beams.push(b);
  }
  st.up.add(box(44, 78, 14, std({ color: "#0c0e18", roughness: 0.3, emissive: "#fff", emissiveIntensity: 0.9, emissiveMap: tex(256, 512, windows("big", PINK)) }), 0, 39, -142));
  st.up.add(bb); st.finish();
  // герой — объёмная реклама: голова выходит за рамку экрана, низ отрезан кромкой баннера
  r.localClippingEnabled = true;
  const hero = buildCharacter({ clip: [new THREE.Plane(V(0, 1, 0), -(21 - H / 2))] });
  hero.root.scale.setScalar(6.6); hero.root.position.set(0, 21 - 24.5, -124.5); scene.add(hero.root);
  const key1 = new THREE.PointLight("#fff1e0", 1100, 90, 1.6); key1.position.set(-14, 34, -96); scene.add(key1);
  const key2 = new THREE.PointLight("#48b4ff", 900, 70, 1.6); key2.position.set(20, 22, -104); scene.add(key2);
  const rain = inst(new THREE.BoxGeometry(0.02, 1, 0.02), glow("#bfe0ff", 0.9, { transparent: true, opacity: 0.5 }), 500, () => {}); scene.add(rain.mesh);
  return {
    vertical: (t) => (t < 6.07 ? [1.45, 0, 0.05] : [1.95, 0, 0.12]),
    scene, camera, bloom: [0.15, 0.6, 1.1], exposure: 0.95,
    update: (t) => {
      st.cars(t);
      beams.forEach((b, i) => { b.rotation.z = Math.sin(t * 2.2 + i * 1.7) * 0.5; });
      const wink = prog(t, 6.95, 7.1, Ez.back);
      hero.root.rotation.y = lerp(-0.35, 0, prog(t, 6.1, 6.5, Ez.back)) + wobble(t, "hr", 1.5) * 0.08;
      hero.pose(t, { armR: [-2.5 + Math.sin(t * 16) * 0.2, 0.75, 0.5], armL: [-0.9, 0.5, 1.5], brow: 0.05 + wink * 0.06 });
      const a = t < 6.07;
      if (a) {
        // пролёт низко над дорогой, затем свеча вверх
        const k = prog(t, 5.0, 6.07);
        camera.position.set(lerp(-4, 1.5, Ez.inOut(k)) , lerp(1.0, 9, Math.pow(k, 2.4)), lerp(14, -62, Math.pow(k, 0.8)));
        camera.rotation.set(lerp(0.13, 0.17, k), lerp(-0.04, 0.0, k), key(t, [5, 5.26, 5.84, 6.07], [-0.3, 0.05, -0.1, 0.22]));
        camera.fov = key(t, [5, 5.25, 5.9, 6.07], [115, 78, 70, 96]);
      } else {
        const z = prog(t, 6.07, 6.3, Ez.outExpo), q = prog(t, 6.48, 6.98, Ez.in);
        if (t >= 6.95) {
          // «ЛИЦОМ» — крупный план лица, на «о да» камера отскакивает вбок
          const p = prog(t, 6.95, 7.2, Ez.outExpo), o = prog(t, 7.47, 7.62, Ez.outExpo);
          camera.position.set(lerp(3, -2, p) + o * 11, lerp(23, 20, p) + o * 4, lerp(-112, -98, p) + (t - 6.95) * -2.5 + o * 2);
          camera.lookAt(o * 1.5, 22.5, -122); camera.rotation.z += lerp(-0.35, 0.05, p) - o * 0.16;
          camera.fov = lerp(95, 52, p) - prog(t, 7.8, 7.93, Ez.in) * 30;
        } else {
        camera.position.set(lerp(-13, -7, z) + q * 7 + (t - 6.1) * 2, lerp(8, 13, z) + q * 9, lerp(-60, -88, z) - q * 30);
        camera.lookAt(0, 21 + q * 1.5, -127);
        camera.rotation.z += lerp(0.3, -0.07, z) + q * 0.1;
        camera.fov = lerp(95, 50, z) - q * 8;
        }
      }
      const c = camera.position;
      rain.set((i, o) => { o.position.set(c.x + rnd("rx" + i, -14, 14), c.y + 9 - ((rnd("ry" + i) * 18 + t * 34) % 18), c.z - rnd("rz" + i, 1, 26)); o.rotation.z = 0.08; });
    },
  };
};

/* ================= СЦЕНА 5: «большой мальчик» над городом ================= */
export const buildBigBoy = (r: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(MONEY.fog, 0.006);
  scene.environment = softboxEnv(r, [{ p: [0, 8, -10], s: [20, 6], c: "#ffc63b", i: 3 }], "#06120c");
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 800);
  const hm = haloTex();
  scene.add(sky(MONEY), new THREE.HemisphereLight("#ffe29a", "#04140a", 0.9));
  const st = street(MONEY, hm); scene.add(st.g); st.finish();
  const sun = halo(hm, "#ffb52e", 330, 0.75); sun.position.set(0, 80, -190); scene.add(sun);
  const hero = buildCharacter({ fog: false }); const S = 17; hero.root.scale.setScalar(S); scene.add(hero.root);
  const k1 = new THREE.DirectionalLight("#ffe9c4", 3.6); k1.position.set(-30, 40, 60); scene.add(k1);
  const bills = inst(new THREE.PlaneGeometry(1.5, 0.66), new THREE.MeshBasicMaterial({ map: billTex(), side: THREE.DoubleSide }), 170, () => {}); scene.add(bills.mesh);
  return {
    vertical: () => [1.3, 0, 0.1],
    scene, camera, bloom: [0.14, 0.6, 1.1], exposure: 0.95,
    update: (t) => {
      st.cars(t * 0.8);
      const k = prog(t, 10.97, 12.14), rise = prog(t, 10.9, 11.6, Ez.outExpo);
      // великан перешагивает город: шаги попадают в бочку
      hero.root.position.set(0, lerp(-50, -12, rise), lerp(-150, -112, k));
      hero.pose(t, { walk: (t - 10.97) * Math.PI * 2 * 1.03, walkAmp: 0.8, armR: [-2.2, 0.9, 0.9], armL: [-2.2, 0.9, 0.9], head: [0.22, 0, 0], brow: -0.02 });
      camera.position.set(lerp(3.5, -2.5, k), lerp(3, 1.6, k), lerp(-18, 6, k) - prog(t, 11.95, 12.14, Ez.in) * 60);
      camera.rotation.set(lerp(0.2, 0.3, k), 0, key(t, [10.97, 11.2, 12.14], [0.25, 0.03, -0.06]));
      camera.fov = key(t, [10.97, 11.2, 11.9, 12.14], [100, 70, 62, 85]);
      const c = camera.position;
      bills.set((i, o) => {
        const bx = rnd("x" + i, -13, 13); o.position.set(c.x + bx + Math.sign(bx) * 2.5, c.y + 14 - ((rnd("y" + i) * 24 + t * rnd("v" + i, 5, 9)) % 24), c.z - rnd("z" + i, 3, 34));
        o.rotation.set(t * rnd("a" + i, -5, 5), t * rnd("b" + i, -4, 4), rnd("c" + i, 0, 6));
      });
    },
  };
};

/** Собственная графическая купюра (не копия реальной). */
export const billTex = () => tex(512, 224, (c) => {
  const g = c.createLinearGradient(0, 0, 512, 224); g.addColorStop(0, "#6fe0a0"); g.addColorStop(0.5, "#c9f7d9"); g.addColorStop(1, "#4cc585");
  c.fillStyle = g; c.fillRect(0, 0, 512, 224);
  c.strokeStyle = "#0b5a33"; c.lineWidth = 8; c.strokeRect(12, 12, 488, 200); c.lineWidth = 2; c.strokeRect(24, 24, 464, 176);
  for (let i = 0; i < 26; i++) { c.globalAlpha = 0.35; c.beginPath(); c.ellipse(256, 112, 60 + i * 7, 30 + i * 3, 0, 0, 7); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = "#0b5a33"; c.beginPath(); c.ellipse(256, 112, 66, 76, 0, 0, 7); c.fill();
  c.fillStyle = "#d9ffe6"; c.font = '120px "Dela Gothic One"'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", 256, 116);
  c.fillStyle = "#0b5a33"; c.font = '46px "Dela Gothic One"'; for (const [x, y] of [[62, 56], [450, 56], [62, 170], [450, 170]]) c.fillText("$", x, y);
});
