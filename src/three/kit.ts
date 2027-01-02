import * as THREE from "three";
import { random } from "remotion";

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Текстура, нарисованная на 2D-холсте. */
export const tex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number], srgb = true) => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};


/** Студийное окружение из софтбоксов — даёт «рекламные» блики на металле и лаке. */
export const softboxEnv = (r: THREE.WebGLRenderer, boxes: { p: [number, number, number]; s: [number, number]; c: string; i: number }[], ambient = "#101014") => {
  const s = new THREE.Scene();
  s.background = new THREE.Color(ambient);
  for (const b of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...b.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(b.c).multiplyScalar(b.i), side: THREE.DoubleSide }));
    m.position.set(...b.p); m.lookAt(0, 0, 0); s.add(m);
  }
  const g = new THREE.PMREMGenerator(r);
  const e = g.fromScene(s, 0.015).texture;
  g.dispose();
  return e;
};

export const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
export const glow = (c: string, i = 2, o: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), ...o });
export const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};

const dummy = new THREE.Object3D();
/** InstancedMesh с функцией размещения */
export const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, place: (i: number, o: THREE.Object3D) => void) => {
  const im = new THREE.InstancedMesh(g, m, n);
  im.frustumCulled = false;
  const set = (fn: typeof place) => {
    for (let i = 0; i < n; i++) {
      dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      fn(i, dummy); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  set(place);
  return { mesh: im, set };
};
export const rnd = (s: string, a = 0, b = 1) => a + random(s) * (b - a);

/** Мягкое световое пятно для спрайтов */
export const haloTex = () => tex(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.12, "rgba(255,255,255,.5)"); g.addColorStop(0.3, "rgba(255,255,255,.16)"); g.addColorStop(0.6, "rgba(255,255,255,.035)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});
export const halo = (map: THREE.Texture, color: string, size: number, opacity = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, opacity, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(size);
  return s;
};
