import * as THREE from "three";
import { E as Ez, lerp, prog, wobble } from "../components/anim";
import { buildCharacter } from "./character";
import { glow, halo, haloTex, inst, rnd, softboxEnv, std, tex, V } from "./kit";
import { buildCan, buildCar, buildSlice } from "./props";
import type { World } from "./Stage";

/* ---------- «Салютую Fanta (ха), цвета» ---------- */
export const buildFanta = (r: THREE.WebGLRenderer, vertical = false): World => {
  const scene = new THREE.Scene();
  const bgU = { t: { value: 0 }, m: { value: 0 }, asp: { value: vertical ? 9 / 16 : 16 / 9 } };
  // живой фон: лучи + текущие цветовые волны
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: bgU,
    vertexShader: "varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `varying vec2 u; uniform float t,m,asp;
      void main(){ vec2 p=(u-.5)*(asp>1.?vec2(asp,1.):vec2(1.,1./asp)); float a=atan(p.y+.1,p.x), d=length(p+vec2(0.,.1));
      float ray=smoothstep(-.06,.06,sin(a*14.+t*2.2));
      vec3 c=mix(vec3(1.,.2,.0),vec3(1.,.50,.0),ray); c=mix(vec3(1.,.72,.08),c,smoothstep(0.,.75,d));
      float w=sin(p.x*5.+p.y*9.+sin(p.y*6.+t*5.)*1.4-t*9.);
      vec3 q=w>.55?vec3(1.,.8,0.):w>0.?vec3(1.,.08,.18):w>-.55?vec3(1.,.38,0.):vec3(.15,.75,.1);
      c=mix(c,q,m); gl_FragColor=vec4(pow(c,vec3(1.6))*.95,1.); }`,
  }));
  bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);
  scene.environment = softboxEnv(r, [{ p: [-6, 5, 5], s: [4, 9], c: "#ffffff", i: 7 }, { p: [7, 3, 3], s: [3, 9], c: "#ffe0a0", i: 6 }, { p: [0, -6, 3], s: [9, 3], c: "#ff6a00", i: 4 }], "#6b2a00");
  const kl = new THREE.DirectionalLight("#fff4df", 1.8); kl.position.set(-4, 6, 7); scene.add(kl);
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
  const hero = buildCharacter(); scene.add(hero.root);
  const can = buildCan(); scene.add(can);
  const slices = Array.from({ length: 13 }, () => { const s = buildSlice(); scene.add(s); return s; });
  const juice = new THREE.MeshPhysicalMaterial({ color: "#ff7a00", roughness: 0.04, clearcoat: 1, emissive: "#ff5a00", emissiveIntensity: 0.35 });
  const drops = inst(new THREE.SphereGeometry(1, 18, 14), juice, 260, () => {}); scene.add(drops.mesh);
  const bub = inst(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: "#fff3d0", transparent: true, opacity: 0.45, roughness: 0.02, clearcoat: 1 }), 130, () => {}); scene.add(bub.mesh);
  return {
    vertical: () => [1.35, 0, 0.1],
    scene, camera, bloom: [0.07, 0.5, 1.2], exposure: 1,
    update: (t) => {
      bgU.t.value = t; bgU.m.value = prog(t, 9.33, 9.4) ;
      const hit = prog(t, 8.54, 8.72, Ez.outExpo), ha = prog(t, 9.09, 9.18, Ez.outExpo), col = prog(t, 9.34, 9.5, Ez.outExpo);
      // салют банкой: герой слева-снизу поднимает руку
      const up = prog(t, 7.93, 8.2, Ez.back);
      hero.root.position.set(vertical ? lerp(-0.5, -1.15, hit) : lerp(-1.3, -2.9, hit) + col * 0.5, lerp(-5.2, -3.1, up) - hit * 0.5, 0);
      hero.root.rotation.y = lerp(0.1, 0.38, hit);
      hero.pose(t, { armL: [lerp(-0.6, -2.55, up) + Math.sin(t * 18) * 0.06, 0.35, 0.25], armR: [-0.5, 0.55, 1.5 + Math.sin(t * 20) * 0.2], head: [-0.1 - ha * 0.15 * (1 - col), 0.15, -0.08 + ha * 0.14], brow: 0.04 + ha * 0.06 });
      if (t < 8.54) {
        const h = hero.hands[1].getWorldPosition(V()); hero.root.updateMatrixWorld(true); hero.hands[1].getWorldPosition(h);
        can.position.set(h.x + 0.05, h.y + 0.35, h.z + 0.28); can.scale.setScalar(0.72); can.rotation.set(0.1, t * 3, -0.12);
      } else {
        const s = lerp(0.9, vertical ? 1.75 : 2.35, hit) * (1 + ha * 0.12 * (1 - col));
        can.scale.setScalar(s); can.position.set(lerp(0.5, vertical ? 1.75 : 2.5, hit), lerp(1.5, vertical ? 2.1 : -0.05, hit) + Math.sin(t * 5) * 0.1, lerp(3, 0.6, hit));
        can.rotation.set(0.18, t * 2.4 + (1 - hit) * 9, lerp(1.2, -0.24, hit) + ha * 0.16);
      }
      slices.forEach((s, i) => {
        const a = rnd("sa" + i, 0, 6.28), R = rnd("sr" + i, 4.2, 9), b = prog(t, 8.54, 9.0, Ez.outExpo);
        s.visible = t > 8.5;
        s.position.set(Math.cos(a + t * 0.25) * R * b + 1, Math.sin(a + t * 0.25) * R * 0.55 * b, rnd("sz" + i, -6, -1));
        s.scale.setScalar(rnd("ss" + i, 0.5, 1.15)); s.rotation.set(1.2 + t * rnd("s1" + i, -3, 3), t * rnd("s2" + i, -3, 3), 0);
      });
      const T = t - 8.56;
      drops.set((i, o) => {
        if (T < 0) { o.scale.setScalar(0); return; }
        const a = (i / 260) * Math.PI * 2 * 13.37, sp = rnd("ds" + i, 3, 13), q = 1 - Math.exp(-T * 3.2);
        o.position.set((vertical ? 1.6 : 2.5) + Math.cos(a) * sp * q * 0.75, (vertical ? 1.2 : -0.9) + Math.sin(a) * sp * q * 0.55 + rnd("du" + i, 0, 3) * q - T * T * 5, rnd("dz" + i, -1, 5) * q);
        if (o.position.x < (vertical ? 0.4 : -0.6)) o.position.z = -2; // не закрываем лицо героя
        const k = rnd("dk" + i, 0.04, 0.2) * (i % 11 ? 1 : 1.9); o.scale.set(k, k * (1 + 0.5 * Math.sin(t * 20 + i)), k);
      });
      bub.set((i, o) => { const y = ((rnd("by" + i) * 9 + t * rnd("bv" + i, 1.5, 4)) % 9) - 4.5; o.position.set(rnd("bx" + i, -8, 8) + Math.sin(t * 4 + i) * 0.15, y, rnd("bz" + i, -4, 2)); o.scale.setScalar(rnd("bs" + i, 0.03, 0.13)); });
      camera.position.set(lerp(1.2, 0, up) + wobble(t, "fc", 1.5) * 0.1, lerp(-1.5, 0.1, up), lerp(7, 11, up) - hit * 0.4 + ha * -0.7 + prog(t, 9.84, 10.01, Ez.in) * -7);
      camera.lookAt(0, 0.1, 0);
      camera.rotation.z = lerp(0.25, -0.03, up) + hit * 0.05 - col * 0.07;
      camera.fov = lerp(60, 42, up);
    },
  };
};

/* ---------- «будто ЛАМБА (Ламба)» ---------- */
export const buildLamba = (r: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0a0300"); scene.fog = new THREE.FogExp2("#2a0c00", 0.022);
  scene.environment = softboxEnv(r, [
    { p: [0, 9, 0], s: [3, 16], c: "#ffffff", i: 9 }, { p: [-9, 5, 0], s: [1.2, 18], c: "#ffd9a0", i: 8 }, { p: [9, 5, 0], s: [1.2, 18], c: "#ffd9a0", i: 8 }, { p: [0, 3, 12], s: [14, 1], c: "#ff5a00", i: 7 }, { p: [0, 3, -12], s: [14, 1], c: "#ff2a4a", i: 7 },
  ], "#160a06");
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
  const hm = haloTex(), up = new THREE.Group(); scene.add(up);
  const rings = inst(new THREE.TorusGeometry(7.4, 0.1, 6, 6), glow("#ff8a1e", 3.2), 22, () => {}); up.add(rings.mesh);
  const { car, spin } = buildCar(); const rig = new THREE.Group(); rig.add(car); up.add(rig);
  const hero = buildCharacter(); hero.root.scale.setScalar(0.3); hero.root.position.set(-0.25, 0.92, 0); hero.root.rotation.y = Math.PI / 2; car.add(hero.root);
  const hl = [-1, 1].map((s) => { const h = halo(hm, "#dcefff", 1, 1); h.position.set(2.15, 0.52, s * 0.82); car.add(h); return h; });
  const hx = [-1, 1].map((s) => { const h = halo(hm, "#9fd0ff", 1, 0.5); h.position.set(2.15, 0.52, s * 0.82); car.add(h); return h; });
  // отражение: зеркальная копия машины и колец
  const mir = new THREE.Group(); mir.scale.y = -1; scene.add(mir);
  const mr = new THREE.InstancedMesh(rings.mesh.geometry, rings.mesh.material, 22); mr.instanceMatrix = rings.mesh.instanceMatrix; mr.frustumCulled = false; mir.add(mr);
  const mCar = new THREE.Group(); mir.add(mCar); car.children.filter((c) => c !== hero.root && !(c as THREE.Sprite).isSprite).forEach((c) => mCar.add(c.clone()));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std({ color: "#0c0604", roughness: 0.35, metalness: 0.3, transparent: true, opacity: 0.78 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const streak = inst(new THREE.BoxGeometry(5, 0.03, 0.03), glow("#ffb45a", 2.2), 90, () => {}); scene.add(streak.mesh);
  const smT = tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const smoke = Array.from({ length: 34 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smT, color: "#ffb27a", transparent: true, depthWrite: false })); scene.add(s); return s; });
  const kl = new THREE.DirectionalLight("#ffe7c4", 1.7); kl.position.set(6, 8, 5); scene.add(kl);
  return {
    vertical: (t) => (t < 10.56 ? [1.95, 0.08, 0.12] : [2.25, 0, 0.1]),
    scene, camera, bloom: [0.15, 0.55, 1.15], exposure: 1.05,
    update: (t) => {
      const two = t >= 10.56;
      rings.set((i, o) => { const x = (((i * 6 - t * 46) % 132) + 132) % 132; o.position.set(70 - x, 2.6, 0); o.rotation.set(0, Math.PI / 2, 0); o.rotation.z = 0; });
      streak.set((i, o) => { const a = rnd("qa" + i, 0, Math.PI), R = rnd("qr" + i, 4, 5.8); o.position.set(40 - ((((rnd("qx" + i) * 80 + t * 90) % 80) + 80) % 80), Math.sin(a) * R + 0.2, Math.cos(a) * R); });
      // въезд в дрифте
      const k = prog(t, 9.98, 10.28, Ez.outExpo);
      rig.position.set(two ? 0 : lerp(-16, 0, k), 0, two ? 0 : lerp(-5, 0, k));
      rig.rotation.y = two ? 0.05 + wobble(t, "car", 4) * 0.02 : lerp(0.95, 0.0, k) + Math.sin(t * 9) * 0.015;
      car.position.y = Math.abs(wobble(t, "sus", 16)) * 0.02; spin(-t * 60);
      mCar.position.copy(rig.position); mCar.rotation.y = rig.rotation.y;
      hero.pose(t, { armR: [-2.7, 0.75, 0.3 + Math.sin(t * 22) * 0.2], armL: [-2.7, 0.75, 0.3 - Math.sin(t * 22) * 0.2], wind: two ? -0.9 : -0.5, brow: 0.08, lean: 0.05 });
      const fl = 0.9 + 2.2 * Math.max(Math.exp(-Math.max(0, t - 10.04) * 9) * (t > 10.0 ? 1 : 0), t > 10.23 ? Math.exp(-(t - 10.23) * 10) : 0, two ? Math.exp(-(t - 10.56) * 8) : 0);
      hl.forEach((h) => h.scale.setScalar(fl)); hx.forEach((h) => h.scale.set(fl * 6, fl * 0.28, 1));
      smoke.forEach((s, i) => {
        const life = ((t * 1.6 + rnd("sm" + i)) % 1), bx = rig.position.x - 1.9 - life * 6;
        s.position.set(bx, 0.3 + life * 0.9, (i % 2 ? 1 : -1) * 0.95 + rig.position.z + rnd("sz" + i, -0.5, 0.5)); s.scale.setScalar(0.5 + life * 3); s.material.opacity = (1 - life) * 0.32;
      });
      if (!two) {
        const z = prog(t, 9.98, 10.3, Ez.outExpo);
        camera.position.set(lerp(9, 5.6, z) - (t - 10) * 0.8, lerp(0.35, 0.8, z), lerp(1.2, 3.1, z)); camera.lookAt(0.1, 0.62, 0);
        camera.rotation.z += lerp(-0.3, 0.05, z); camera.fov = lerp(80, 43, z);
      } else {
        const z = prog(t, 10.56, 10.75, Ez.outExpo), q = prog(t, 10.82, 10.97, Ez.in);
        camera.position.set(lerp(-2, 0.9, z) + (t - 10.56) * 1.6, lerp(3.2, 1.0, z), lerp(6, 5.2, z)); camera.lookAt(0.2 + q * 6, 0.95, 0);
        camera.rotation.z += lerp(0.4, -0.08, z); camera.fov = lerp(90, 45, z) + q * 45;
        rig.position.x = q * 14; mCar.position.x = q * 14;
      }
    },
  };
};
