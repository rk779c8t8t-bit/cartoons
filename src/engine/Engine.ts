// Engine: owns the WebGL renderer, the set and the post chain; renders any clip time.
import * as THREE from 'three';
import { buildWorld, World } from './world';
import { buildBlanket } from './blanket';
import { buildPeople, People, updateCaress } from './people';
import { buildHair } from './hair';
import { buildParticles, buildDissolveParticles } from './particles';
import { Post } from './post';
import { U } from './uniforms';
import { frameState, LayerState, STAND_A, STAND_B, WorldState } from '../timeline/director';
import { FPS } from '../timeline/timeline';
import { blend, ellipsoid, SDF } from './sdf';

const LAMP_COL = new THREE.Color(1.0, 0.68, 0.42);
const MOON_COL = new THREE.Color(0.58, 0.7, 1.0);

export class Engine {
  renderer: THREE.WebGLRenderer;
  w: World; people!: People; post: Post;
  cam = new THREE.PerspectiveCamera(44, 1, 0.03, 60);
  hairPartner!: THREE.LineSegments; hairMemory!: THREE.LineSegments; hairPresent!: THREE.LineSegments;
  particles!: ReturnType<typeof buildParticles>;
  dissolvePts!: THREE.Points;
  ghosts: THREE.Mesh[] = [];
  envCold!: THREE.Texture; envWarm!: THREE.Texture;
  aspect: number;

  constructor(public canvas: HTMLCanvasElement, public width: number, public height: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.aspect = width / height;
    this.cam.aspect = this.aspect;
    this.w = buildWorld();
    this.post = new Post(this.renderer, width, height);
  }

  async init() {
    const scene = this.w.scene;
    scene.add(buildBlanket(this.w.textures.linen.normal));
    this.people = buildPeople();
    const p = this.people;
    scene.add(p.present, p.memory, p.partner, p.standingA, p.standingB);

    // hair: grown once, colliding with the same SDFs the bodies were sculpted from
    const memChest: SDF = ellipsoid([0.33, 0.665, -1.48], [0.21, 0.115, 0.26]);
    const partnerBody: SDF = blend([
      { f: ellipsoid([-0.085, 0.765, -1.2], [0.115, 0.17, 0.25]), k: 0 },
      { f: ellipsoid([-0.06, 0.9, -1.37], [0.075, 0.065, 0.08]), k: 0.06 },
    ]);
    const pillowTop = (x: number, z: number) => (Math.abs(z + 1.98) < 0.22 && Math.abs(Math.abs(x) - 0.4) < 0.33 ? 0.725 : 0.6);
    this.hairPartner = buildHair({
      frame: p.partnerHeadFrame, count: 14000, length: [0.18, 0.36], segs: 18, fullCover: true, colliders: [memChest, partnerBody],
      ground: pillowTop, color: new THREE.Color().setRGB(0.085, 0.048, 0.028), seed: 5, hairline: 0.32, gravity: 0.55, frizz: 0.25, dissolve: true,
    });
    this.hairMemory = buildHair({
      frame: p.memoryHeadFrame, count: 7000, length: [0.045, 0.085], segs: 8, colliders: [], ground: pillowTop,
      color: new THREE.Color().setRGB(0.04, 0.028, 0.02), seed: 6, hairline: 0.22, gravity: 0.25, frizz: 0.5,
    });
    this.hairPresent = buildHair({
      frame: p.presentHeadFrame, count: 7000, length: [0.045, 0.085], segs: 8, colliders: [], ground: pillowTop,
      color: new THREE.Color().setRGB(0.04, 0.028, 0.02), seed: 7, hairline: 0.22, gravity: 0.25, frizz: 0.5,
    });
    p.partner.add(this.hairPartner);
    p.memory.add(this.hairMemory);
    p.present.add(this.hairPresent);

    this.particles = buildParticles();
    this.particles.setPixelHeight(this.height);
    scene.add(this.particles.group);
    this.dissolvePts = buildDissolveParticles(p.partnerSurface);
    (this.dissolvePts.material as THREE.ShaderMaterial).uniforms.uPx.value = this.height;
    p.partner.add(this.dissolvePts);

    // chromatic "ghosts" of the stranger for the temporal-decay moment
    const bMesh = p.standingB.children[0] as THREE.Mesh;
    for (const c of [new THREE.Color(1.0, 0.25, 0.3), new THREE.Color(0.25, 0.55, 1.0)]) {
      // fresnel-rim ghost: only the contour glows, like a chromatic double exposure
      const gm = new THREE.ShaderMaterial({
        uniforms: { color: { value: c }, opacity: { value: 0 } },
        vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 color; uniform float opacity; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), vV)), 2.5); gl_FragColor = vec4(color * (0.12 + f) * opacity * 0.6, 1.0); }`,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const g = new THREE.Mesh(bMesh.geometry, gm);
      g.visible = false; scene.add(g); this.ghosts.push(g);
    }

    // image-based lighting: two tiny environment rooms (moonlit / lamplit)
    const pm = new THREE.PMREMGenerator(this.renderer);
    const envScene = (warm: boolean) => {
      const s = new THREE.Scene();
      const room = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 6), new THREE.MeshBasicMaterial({ color: warm ? new THREE.Color(0.05, 0.03, 0.018) : new THREE.Color(0.012, 0.016, 0.026), side: THREE.BackSide }));
      room.position.y = 1.5; s.add(room);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.1), new THREE.MeshBasicMaterial({ color: warm ? new THREE.Color(0.25, 0.28, 0.34) : new THREE.Color(0.35, 0.45, 0.7) }));
      win.position.set(-2.45, 1.5, -1.2); win.rotation.y = Math.PI / 2; s.add(win);
      if (warm) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.3, 1.0) }));
        lamp.position.set(-1.2, 0.9, -2.2); s.add(lamp);
      }
      return pm.fromScene(s, 0.02).texture;
    };
    this.envCold = envScene(false); this.envWarm = envScene(true);
    pm.dispose();

    // warm up: compile every program for both looks so the first frames don't stall
    this.applyWorld(frameState(30).layers[0].world);
    this.renderer.compile(scene, this.cam);
    this.applyWorld(frameState(15).layers[0].world);
    this.renderer.compile(scene, this.cam);
  }

  private applyWorld(ws: WorldState) {
    const w = this.w, p = this.people;
    U.uMemory.value = ws.memory; U.uPartner.value = ws.partner; U.uPose.value = ws.pose; U.uDissolve.value = ws.dissolve;
    U.uBreath.value = ws.breath; U.uStir.value = ws.stir; U.uSnow.value = ws.snow; U.uSnowGlow.value = ws.snowGlow; U.uLamp.value = ws.lamp; U.uWind.value = ws.wind;
    w.moon.intensity = 2.8 * ws.moon;
    w.moon.color.copy(MOON_COL);
    w.lampSpot.intensity = 4.2 * ws.lamp;
    w.lampFill.intensity = 1.6 * ws.lamp;
    w.lampShadeMat.emissiveIntensity = 2.4 * ws.lamp;
    w.lampBulb.visible = ws.lamp > 0.01;
    (w.lampBulb.material as THREE.MeshBasicMaterial).color.copy(LAMP_COL).multiplyScalar(6 * ws.lamp);
    w.bounce.intensity = 0.35 * ws.moon;
    w.fill.intensity = 0.1 + 0.05 * ws.memory;
    w.curtainMat.emissive.setRGB(0.06, 0.075, 0.1).multiplyScalar(ws.moon).add(new THREE.Color(0.06, 0.035, 0.015).multiplyScalar(ws.lamp));
    w.scene.environment = ws.memory > 0.5 ? this.envWarm : this.envCold;
    w.scene.environmentIntensity = 0.6;
    p.present.visible = ws.show.present;
    p.memory.visible = ws.show.memory;
    p.partner.visible = ws.show.partner && ws.dissolve < 0.999;
    p.standingA.visible = ws.show.standing;
    p.standingB.visible = ws.show.standing && ws.standingB > 0.01;
    // breathing lifts the head resting on the chest
    p.partner.position.y = ws.breath * 0.007;
    for (const h of [this.hairPartner, this.hairMemory, this.hairPresent]) {
      const u = (h.material as THREE.ShaderMaterial).uniforms;
      u.uMoonCol.value.copy(MOON_COL).multiplyScalar(0.55 * ws.moon);
      u.uLampCol.value.copy(LAMP_COL).multiplyScalar(0.9 * ws.lamp);
      u.uAmb.value.setRGB(0.05, 0.06, 0.08).lerp(new THREE.Color(0.09, 0.06, 0.04), ws.memory);
    }
  }

  private placeCamera(cam: THREE.PerspectiveCamera, l: LayerState, t: number) {
    const c = l.cam;
    // fov is authored for the 9:16 frame; a landscape frame keeps the same short-side coverage
    const fov = this.aspect > 1 ? (2 * Math.atan(Math.tan((c.fov * Math.PI) / 360) / this.aspect) * 180) / Math.PI * 1.25 : c.fov;
    cam.fov = fov; cam.aspect = this.aspect;
    cam.position.copy(c.pos);
    cam.up.copy(c.up);
    // organic handheld: layered incommensurate sines (deterministic)
    const hh = l.handheld;
    const n = (f: number, ph: number) => Math.sin(t * f + ph) * 0.6 + Math.sin(t * f * 2.31 + ph * 1.7) * 0.3 + Math.sin(t * f * 5.13 + ph * 0.3) * 0.1;
    const tgt = c.tgt.clone();
    const dist = c.pos.distanceTo(c.tgt);
    cam.lookAt(tgt);
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const upv = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    cam.position.addScaledVector(right, n(0.9, 1.0) * 0.004 * hh).addScaledVector(upv, n(0.7, 2.0) * 0.004 * hh);
    tgt.addScaledVector(right, n(0.53, 3.0) * 0.006 * hh * dist).addScaledVector(upv, n(0.61, 4.0) * 0.005 * hh * dist);
    cam.lookAt(tgt);
    cam.rotateZ(c.roll + n(0.4, 5.0) * 0.003 * hh);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }

  render(t: number, frame: number, debugCam?: { pos?: number[]; tgt?: number[]; fov?: number }) {
    const fs = frameState(t);
    if (debugCam?.pos) {
      for (const l of fs.layers) {
        l.cam.pos.fromArray(debugCam.pos); l.cam.tgt.fromArray(debugCam.tgt ?? [0, 0.7, -1.4]);
        l.cam.fov = debugCam.fov ?? 50; l.cam.up.set(0, 1, 0); l.cam.roll = 0; l.handheld = 0; l.lens.blur = 0;
      }
    }
    const prev = frameState(Math.max(0, t - 1 / FPS));
    U.uTime.value = t;
    updateCaress(this.people, t);
    const prevCam = new THREE.PerspectiveCamera();
    fs.layers.forEach((l, i) => {
      this.applyWorld(l.world);
      this.placeCamera(this.cam, l, t);
      const pl = prev.layers.find(x => x.id === l.id) ?? l;
      this.placeCamera(prevCam, pl, Math.max(0, t - 1 / FPS));
      if (debugCam?.pos) this.placeCamera(prevCam, l, t);
      const prevVP = new THREE.Matrix4().multiplyMatrices(prevCam.projectionMatrix, prevCam.matrixWorldInverse);
      this.updateStanding(l, frame);
      const fwd = new THREE.Vector3(); this.cam.getWorldDirection(fwd);
      const focus = l.lens.focusPoint ? Math.max(0.05, new THREE.Vector3(...l.lens.focusPoint).sub(this.cam.position).dot(fwd)) : l.lens.focusDist ?? 2;
      this.post.renderLayer(i, this.w.scene, this.cam, {
        lens: { focus, blur: l.lens.blur, maxCoc: l.lens.maxCoc },
        fogDensity: l.fog.density, moonBeam: l.fog.moonBeam, lampBeam: l.fog.lampBeam,
        fogColor: new THREE.Color(...l.fog.color), prevViewProj: prevVP,
      }, t, U.uMoonDir.value, MOON_COL.clone().multiplyScalar(l.world.moon), LAMP_COL.clone().multiplyScalar(l.world.lamp));
    });
    // glitch region = projected bounds of the stranger (scene 2)
    const rect = new THREE.Vector4(0, 0, 0, 0);
    const s2 = fs.layers.find(l => l.id === 's2');
    if (s2 && fs.grade.glitch > 0) {
      this.placeCamera(this.cam, s2, t);
      let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
      for (const dx of [-0.4, 0.4]) for (const dy of [0, 1.8]) for (const dz of [-0.4, 0.4]) {
        const q = new THREE.Vector3(STAND_B.x + dx, dy, STAND_B.z + dz).project(this.cam);
        x0 = Math.min(x0, q.x * 0.5 + 0.5); x1 = Math.max(x1, q.x * 0.5 + 0.5); y0 = Math.min(y0, q.y * 0.5 + 0.5); y1 = Math.max(y1, q.y * 0.5 + 0.5);
      }
      rect.set(x0 - 0.04, y0 - 0.02, x1 + 0.04, y1 + 0.02);
    }
    this.post.finish(fs.layers.length, { mix: fs.mix, mixMode: fs.mixMode, reflect: fs.reflect, ...fs.grade, glitchRect: rect, frame });
    const gl = this.renderer.getContext();
    gl.finish();
  }

  private updateStanding(l: LayerState, frame: number) {
    const p = this.people;
    if (!l.world.show.standing) { this.ghosts.forEach(g => (g.visible = false)); return; }
    p.standingA.position.copy(STAND_A);
    p.standingA.lookAt(STAND_B.x, 0, STAND_B.z);
    p.standingB.position.copy(STAND_B);
    p.standingB.lookAt(STAND_A.x, 0, STAND_A.z);
    p.standingA.rotateY(0.25); // A half-turned towards the window
    const right = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0);
    const hash = (k: number) => { const s = Math.sin(frame * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
    this.ghosts.forEach((g, i) => {
      g.visible = l.world.ghost > 0.01;
      g.position.copy(p.standingB.position).addScaledVector(right, (i === 0 ? -1 : 1) * (0.03 + 0.09 * hash(i)) * l.world.ghost);
      g.quaternion.copy(p.standingB.quaternion);
      (g.material as THREE.ShaderMaterial).uniforms.opacity.value = l.world.ghost * (0.5 + 0.5 * hash(i + 5));
    });
    // the stranger thins out as they "decay"
    p.standingB.scale.setScalar(1);
    const mesh = p.standingB.children[0] as THREE.Mesh;
    (mesh.material as THREE.Material[]).forEach(m => { m.transparent = l.world.standingB < 0.999; m.opacity = l.world.standingB; });
  }
}
