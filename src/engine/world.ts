// The bedroom set — one physical space shared by the present and the memory.
// Units: metres. Bed headboard against the back wall (-z); tall window in the left wall (-x).
import * as THREE from 'three';
import { U } from './uniforms';
import { linen, oak, plaster } from './textures';
import { blend, ellipsoid, polygonise, roundBox, roundCone, smax, SDF } from './sdf';
import { GLSL_NOISE } from './noise';

export const ROOM = { x0: -2.6, x1: 2.6, z0: -2.45, z1: 3.4, h: 2.85 };
export const WINDOW = { z0: -1.95, z1: -0.6, y0: 0.42, y1: 2.6, depth: 0.2 };
export const BED = { x0: -0.86, x1: 0.86, z0: -2.3, z1: -0.22, top: 0.58 };

export interface World {
  scene: THREE.Scene;
  moon: THREE.DirectionalLight;
  lampSpot: THREE.SpotLight;
  lampFill: THREE.PointLight;
  lampShadeMat: THREE.MeshStandardMaterial;
  lampBulb: THREE.Mesh;
  fill: THREE.HemisphereLight;
  bounce: THREE.PointLight;
  outsideMat: THREE.ShaderMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  curtainMat: THREE.MeshStandardMaterial;
  textures: { linen: ReturnType<typeof linen> };
  pillowEmpty: THREE.Mesh;
}

const patchCurtain = (m: THREE.MeshStandardMaterial) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.uTime; s.uniforms.uWind = U.uWind;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime; uniform float uWind;`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = position;
        float hang = clamp((1.3 - position.y) / 2.6, 0.0, 1.0);
        float pleat = sin(position.x * 38.0) * 0.035 + sin(position.x * 13.0 + 1.3) * 0.02;
        float sway = (sin(uTime * 0.7 + position.x * 3.0) * 0.6 + sin(uTime * 1.13 + 2.0) * 0.4) * 0.03 * hang * (0.4 + uWind);
        transformed.z += pleat * (0.6 + 0.4 * hang) + sway;
      `);
  };
};

export function buildWorld(): World {
  const scene = new THREE.Scene();
  const lin = linen();
  const pl = plaster();
  const wood = oak();

  // ---------------- room shell ----------------
  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.52, 0.53, 0.55), roughness: 0.92, normalMap: pl.normal, roughnessMap: pl.roughness, normalScale: new THREE.Vector2(0.5, 0.5) });
  pl.normal.repeat.set(2.5, 2.5); pl.roughness.repeat.set(2.5, 2.5);
  const floorMat = new THREE.MeshPhysicalMaterial({ map: wood.map, roughnessMap: wood.roughness, normalMap: wood.normal, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.22, normalScale: new THREE.Vector2(0.6, 0.6) });
  for (const t of [wood.map, wood.roughness, wood.normal]) t.repeat.set(2.2, 2.2);

  const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (ROOM.z0 + ROOM.z1) / 2);
  floor.receiveShadow = true; scene.add(floor);

  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, cast = true) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; scene.add(b); return b;
  };
  const t = 0.25; // wall thickness (outside the room)
  box(W + 2 * t, t, D + 2 * t, 0, ROOM.h + t / 2, (ROOM.z0 + ROOM.z1) / 2, wallMat); // ceiling (casts the moon's shadow)
  box(W + 2 * t, ROOM.h, t, 0, ROOM.h / 2, ROOM.z0 - t / 2, wallMat); // back
  box(W + 2 * t, ROOM.h, t, 0, ROOM.h / 2, ROOM.z1 + t / 2, wallMat); // front
  box(t, ROOM.h, D, ROOM.x1 + t / 2, ROOM.h / 2, (ROOM.z0 + ROOM.z1) / 2, wallMat); // right
  // left wall with the window opening (deep reveal shapes the moonlight)
  const wx = ROOM.x0 - WINDOW.depth / 2;
  const wd = WINDOW.depth;
  box(wd, ROOM.h, WINDOW.z0 - ROOM.z0, wx, ROOM.h / 2, (ROOM.z0 + WINDOW.z0) / 2, wallMat);
  box(wd, ROOM.h, ROOM.z1 - WINDOW.z1, wx, ROOM.h / 2, (WINDOW.z1 + ROOM.z1) / 2, wallMat);
  box(wd, WINDOW.y0, WINDOW.z1 - WINDOW.z0, wx, WINDOW.y0 / 2, (WINDOW.z0 + WINDOW.z1) / 2, wallMat);
  box(wd, ROOM.h - WINDOW.y1, WINDOW.z1 - WINDOW.z0, wx, (ROOM.h + WINDOW.y1) / 2, (WINDOW.z0 + WINDOW.z1) / 2, wallMat);
  // skirting
  const skirt = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.6 });
  box(W, 0.08, 0.015, 0, 0.04, ROOM.z0 + 0.008, skirt, false);
  box(0.015, 0.08, D, ROOM.x1 - 0.008, 0.04, (ROOM.z0 + ROOM.z1) / 2, skirt, false);

  // window frame: painted timber, 6 panes
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x9a9c9f, roughness: 0.5 });
  const fx = ROOM.x0 - WINDOW.depth * 0.55;
  const zc = (WINDOW.z0 + WINDOW.z1) / 2, wz = WINDOW.z1 - WINDOW.z0;
  const fw = 0.055;
  box(0.07, WINDOW.y1 - WINDOW.y0, fw, fx, (WINDOW.y0 + WINDOW.y1) / 2, WINDOW.z0 + fw / 2, frameMat);
  box(0.07, WINDOW.y1 - WINDOW.y0, fw, fx, (WINDOW.y0 + WINDOW.y1) / 2, WINDOW.z1 - fw / 2, frameMat);
  box(0.07, WINDOW.y1 - WINDOW.y0, 0.04, fx, (WINDOW.y0 + WINDOW.y1) / 2, zc, frameMat);
  for (const y of [WINDOW.y0 + 0.03, 1.2, 1.95, WINDOW.y1 - 0.03]) box(0.07, 0.045, wz, fx, y, zc, frameMat);
  // sill
  box(0.32, 0.04, wz + 0.12, ROOM.x0 + 0.02, WINDOW.y0 - 0.02, zc, frameMat);

  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.08, envMapIntensity: 1.6, specularIntensity: 1 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(wz, WINDOW.y1 - WINDOW.y0), glassMat);
  glass.rotation.y = Math.PI / 2; glass.position.set(fx + 0.01, (WINDOW.y0 + WINDOW.y1) / 2, zc);
  scene.add(glass);

  // ---------------- outside: winter night ----------------
  const outsideMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uMemory: U.uMemory, uSnow: U.uSnow },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      ${GLSL_NOISE}
      varying vec2 vUv; uniform float uTime; uniform float uMemory; uniform float uSnow;
      void main(){
        vec2 p = vUv;
        // night sky — cold indigo, lifted near the horizon by city glow
        vec3 sky = mix(vec3(0.05,0.075,0.14), vec3(0.012,0.018,0.04), smoothstep(0.25, 0.95, p.y));
        sky += vec3(0.10,0.12,0.18) * exp(-pow((p.y-0.28)*5.0,2.0)) * 0.6;
        // moon halo (moon itself is off-frame up-left)
        sky += vec3(0.35,0.42,0.6) * 0.5 * exp(-length((p - vec2(0.18, 0.92)) * vec2(1.6,1.0)) * 4.0);
        // a soft, far skyline: rooftops dissolve into haze, a scatter of distant windows
        float ridge = 0.2 + 0.06 * fbm3(vec3(p.x * 6.0, 0.0, 2.0)) + 0.05 * step(0.6, vnoise3(vec3(p.x * 14.0, 0.0, 5.0)));
        float b = smoothstep(ridge + 0.006, ridge - 0.006, p.y);
        vec3 col = mix(sky, vec3(0.01,0.013,0.022), b);
        vec2 wg = vec2(p.x * 90.0, p.y * 70.0);
        vec2 cell = floor(wg); vec2 f = fract(wg) - 0.5;
        float on = step(0.9, hash12(cell)) * b * step(p.y, ridge - 0.02);
        vec3 winCol = mix(vec3(1.0,0.66,0.36), vec3(0.7,0.8,1.0), step(0.6, hash12(cell+3.1)));
        col += on * winCol * exp(-dot(f,f) * 18.0) * 0.55 * (0.6 + 0.4*uMemory);
        // trees in the foreground garden: dark, out of focus masses
        float tree = smoothstep(0.02, -0.02, p.y - (0.12 + 0.1 * fbm3(vec3(p.x * 9.0, 1.0, 7.0))));
        col = mix(col, vec3(0.006,0.008,0.012), tree);
        // snowy haze in the memory
        col = mix(col, col + vec3(0.06,0.065,0.08), uSnow * smoothstep(0.6, 0.0, p.y));
        // warmer, softer world in the memory
        col *= mix(vec3(1.0), vec3(1.08,1.0,0.92), uMemory);
        gl_FragColor = vec4(col * 0.9, 1.0);
      }`,
    depthWrite: true,
  });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), outsideMat);
  outside.rotation.y = Math.PI / 2; outside.position.set(-14, 4.5, -1.0);
  scene.add(outside);
  // ground outside, catching snow light
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(-12, -4, 0); scene.add(ground);

  // ---------------- curtains (sheer voile) ----------------
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xd8dde4, roughness: 0.9, transparent: true, opacity: 0.38, side: THREE.DoubleSide, emissive: new THREE.Color(0.08, 0.1, 0.14), depthWrite: false });
  patchCurtain(curtainMat);
  for (const [z, w] of [[WINDOW.z0 - 0.2, 0.62], [WINDOW.z1 + 0.18, 0.55]] as const) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.72, 96, 8), curtainMat);
    c.rotation.y = Math.PI / 2; c.position.set(ROOM.x0 + 0.1, 1.36, z);
    scene.add(c);
  }
  box(0.03, 0.03, 2.4, ROOM.x0 + 0.1, 2.73, zc, new THREE.MeshStandardMaterial({ color: 0x222, metalness: 0.8, roughness: 0.4 }));

  // ---------------- bed ----------------
  const walnut = new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: 0.48 });
  box(BED.x1 - BED.x0 + 0.08, 0.24, BED.z1 - BED.z0 + 0.06, 0, 0.26, (BED.z0 + BED.z1) / 2, walnut);
  const headMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.34, 0.37, 0.42), roughness: 0.95, normalMap: lin.normal });
  const headboard = new THREE.Mesh(polygonise(roundBox([0, 0.88, -2.36], [0.98, 0.5, 0.06], 0.05), { min: [-1.05, 0.3, -2.45], max: [1.05, 1.42, -2.27], res: 0.012 }), headMat);
  headboard.castShadow = headboard.receiveShadow = true; scene.add(headboard);
  // headboard UVs for the weave: planar
  planarUV(headboard.geometry, 'xy', 3);

  const sheetMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.86, 0.87, 0.88), roughness: 0.95, normalMap: lin.normal, normalScale: new THREE.Vector2(0.7, 0.7) });
  const mattress = new THREE.Mesh(polygonise(roundBox([0, 0.48, (BED.z0 + BED.z1) / 2], [0.84, 0.1, (BED.z1 - BED.z0) / 2 - 0.01], 0.05), { min: [-0.9, 0.36, BED.z0 - 0.03], max: [0.9, 0.6, BED.z1 + 0.03], res: 0.015 }), sheetMat);
  planarUV(mattress.geometry, 'xz', 5);
  mattress.castShadow = mattress.receiveShadow = true; scene.add(mattress);

  // pillows — the empty one keeps the soft dent of a head that is no longer there
  const pillowSDF = (cx: number, dent: number): SDF => {
    const base = roundBox([0, 0, 0], [0.34, 0.09, 0.23], 0.085);
    return (x, y, z) => {
      const lx = x - cx, ly = y - (BED.top + 0.07), lz = z + 1.98;
      const pinch = (1 - Math.pow(Math.abs(lx) / 0.36, 6)) * (1 - Math.pow(Math.abs(lz) / 0.25, 6));
      const s = 0.42 + 0.58 * Math.max(0, pinch);
      let d = base(lx, ly / s + 0.02, lz) * Math.min(1, s + 0.2);
      if (dent > 0) d = smax(d, -ellipsoid([0.03, 0.135, -0.01], [0.13, 0.07, 0.1])(lx, ly, lz), 0.07 * dent);
      return d;
    };
  };
  const pillowMat = sheetMat.clone(); pillowMat.color = new THREE.Color(0.9, 0.9, 0.9);
  const mkPillow = (cx: number, dent: number) => {
    const m = new THREE.Mesh(polygonise(pillowSDF(cx, dent), { min: [cx - 0.4, BED.top - 0.06, -2.25], max: [cx + 0.4, BED.top + 0.22, -1.7], res: 0.009 }), pillowMat);
    planarUV(m.geometry, 'xz', 4);
    m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  };
  const pillowEmpty = mkPillow(-0.4, 1);
  mkPillow(0.4, 1);

  // ---------------- nightstands, lamp, glass ----------------
  const standMat = walnut;
  box(0.46, 0.5, 0.4, -1.24, 0.25, -2.18, standMat);
  box(0.46, 0.5, 0.4, 1.24, 0.25, -2.18, standMat);
  // lamp (left — window side): ceramic base + linen shade
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xb9b2a6, roughness: 0.25, clearcoat: 0.6 });
  const lampBase = new THREE.Mesh(polygonise(blend([
    { f: ellipsoid([0, 0.62, 0], [0.085, 0.11, 0.085]), k: 0 },
    { f: roundCone([0, 0.5, 0], [0, 0.82, 0], 0.03, 0.012), k: 0.03 },
  ]), { min: [-0.1, 0.49, -0.1], max: [0.1, 0.84, 0.1], res: 0.006 }), ceramic);
  lampBase.position.set(-1.24, 0.01, -2.2); lampBase.castShadow = true; scene.add(lampBase);
  const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 1, side: THREE.DoubleSide, emissive: new THREE.Color(1.0, 0.62, 0.3), emissiveIntensity: 0, normalMap: lin.normal });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.2, 64, 1, true), lampShadeMat);
  shade.position.set(-1.24, 0.92, -2.2); scene.add(shade);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.7, 0.4) }));
  lampBulb.position.set(-1.24, 0.9, -2.2); scene.add(lampBulb);
  // water glass + book on the right stand
  const glassObj = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.11, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
  glassObj.position.set(1.32, 0.556, -2.1); scene.add(glassObj);
  box(0.17, 0.035, 0.24, 1.16, 0.518, -2.2, new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.8 }));

  // dresser on the right wall, a chair with a jumper near the window
  box(0.5, 0.82, 1.2, ROOM.x1 - 0.26, 0.41, 0.9, walnut);
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.6 });
  box(0.42, 0.04, 0.42, -1.95, 0.45, 0.55, chairMat);
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.025, 0.45, 0.025, -1.95 + dx, 0.225, 0.55 + dz, chairMat);
  box(0.42, 0.5, 0.03, -1.95, 0.72, 0.75, chairMat);

  // ---------------- lights ----------------
  const moon = new THREE.DirectionalLight(new THREE.Color(0.58, 0.7, 1.0), 4.2);
  const md = U.uMoonDir.value;
  moon.target.position.set(-0.3, 0.6, -1.6);
  moon.position.copy(moon.target.position).addScaledVector(md, -9);
  moon.castShadow = true;
  moon.shadow.mapSize.set(3072, 3072);
  const sc = moon.shadow.camera as THREE.OrthographicCamera;
  sc.left = -4.8; sc.right = 4.8; sc.top = 4.8; sc.bottom = -4.8; sc.near = 2; sc.far = 18;
  moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.015; moon.shadow.radius = 3;
  scene.add(moon, moon.target);

  const fill = new THREE.HemisphereLight(new THREE.Color(0.3, 0.38, 0.55), new THREE.Color(0.06, 0.05, 0.05), 0.12);
  scene.add(fill);
  const bounce = new THREE.PointLight(new THREE.Color(0.5, 0.62, 0.9), 0.35, 6, 2);
  bounce.position.set(-0.2, 0.9, -0.6); scene.add(bounce);

  const lampSpot = new THREE.SpotLight(new THREE.Color(1.0, 0.7, 0.46), 0, 7, 1.25, 0.9, 2);
  lampSpot.position.set(-1.24, 0.9, -2.2);
  lampSpot.target.position.set(-0.1, 0.55, -1.3);
  lampSpot.castShadow = true; lampSpot.shadow.mapSize.set(1024, 1024); lampSpot.shadow.bias = -0.0006; lampSpot.shadow.radius = 4;
  lampSpot.shadow.camera.near = 0.05;
  scene.add(lampSpot, lampSpot.target);
  const lampFill = new THREE.PointLight(new THREE.Color(1.0, 0.68, 0.44), 0, 8, 2);
  lampFill.position.set(-1.24, 1.05, -2.15); scene.add(lampFill);

  return { scene, moon, lampSpot, lampFill, lampShadeMat, lampBulb, fill, bounce, outsideMat, glassMat, curtainMat, textures: { linen: lin }, pillowEmpty };
}

/** Planar UV projection (metres * scale) for procedurally meshed objects. */
export function planarUV(g: THREE.BufferGeometry, plane: 'xy' | 'xz' | 'yz', scale: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [a, b] = plane === 'xy' ? [x, y] : plane === 'xz' ? [x, z] : [y, z];
    uv[i * 2] = a * scale; uv[i * 2 + 1] = b * scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
