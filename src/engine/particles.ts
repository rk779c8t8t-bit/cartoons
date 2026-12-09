// Particles: dust in the moon beam, snow outside the window, and the light the
// partner dissolves into. All motion is a pure function of time (deterministic
// for frame-by-frame rendering).
import * as THREE from 'three';
import { mulberry32, GLSL_NOISE } from './noise';
import { U } from './uniforms';
import { WINDOW, ROOM } from './world';
import { DISSOLVE_DECL } from './materials';

const WIN_GLSL = /* glsl */ `
  // Is world point p lit by the moon through the window (with the mullion pattern)?
  float moonLit(vec3 p, vec3 md){
    float xw = ${(ROOM.x0 - 0.11).toFixed(3)};
    if (p.x < xw) return 1.0;
    float t = (p.x - xw) / md.x;
    vec3 h = p - md * t;
    float inZ = smoothstep(${WINDOW.z0.toFixed(3)} + 0.03, ${WINDOW.z0.toFixed(3)} + 0.07, h.z) * smoothstep(${WINDOW.z1.toFixed(3)} - 0.03, ${WINDOW.z1.toFixed(3)} - 0.07, h.z);
    float inY = smoothstep(${WINDOW.y0.toFixed(3)} + 0.03, ${WINDOW.y0.toFixed(3)} + 0.07, h.y) * smoothstep(${WINDOW.y1.toFixed(3)} - 0.03, ${WINDOW.y1.toFixed(3)} - 0.07, h.y);
    float mz = smoothstep(0.012, 0.035, abs(h.z - ${((WINDOW.z0 + WINDOW.z1) / 2).toFixed(3)}));
    float my = smoothstep(0.012, 0.035, abs(h.y - 1.2)) * smoothstep(0.012, 0.035, abs(h.y - 1.95));
    return inZ * inY * mz * my;
  }
`;
export { WIN_GLSL };

function points(n: number, gen: (i: number, r: () => number) => number[], extra: number, seed: number) {
  const r = mulberry32(seed);
  const pos = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = gen(i, r);
    pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2];
    for (let k = 0; k < 4; k++) rnd[i * 4 + k] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  void extra;
  return g;
}

const VS_HEAD = /* glsl */ `
  attribute vec4 aRnd; uniform float uTime; uniform float uPx; uniform float uMemory; uniform float uSnow; uniform float uSnowGlow;
  uniform vec3 uMoonDir; varying float vA; varying vec3 vC;
  ${GLSL_NOISE}
`;
const FS = /* glsl */ `
  varying float vA; varying vec3 vC;
  void main(){
    vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q,q);
    if (r > 1.0) discard;
    float a = exp(-r * 3.2) * vA;
    gl_FragColor = vec4(vC * a, a);
  }`;

export function buildParticles() {
  const group = new THREE.Group();
  const common = { uTime: U.uTime, uPx: { value: 1920 }, uMemory: U.uMemory, uSnow: U.uSnow, uSnowGlow: U.uSnowGlow, uMoonDir: U.uMoonDir };

  // ---- dust motes drifting through the moon beam / lamp light ----
  const dust = new THREE.Points(points(3200, (_, r) => [-2.5 + r() * 3.6, 0.3 + r() * 2.3, -2.3 + r() * 3.0], 0, 7), new THREE.ShaderMaterial({
    uniforms: { ...common, uLamp: U.uLamp },
    vertexShader: VS_HEAD + WIN_GLSL + `
      uniform float uLamp;
      void main(){
        vec3 p = position;
        float t = uTime;
        p += vec3(sin(t*0.13 + aRnd.x*30.0), sin(t*0.09 + aRnd.y*20.0)*0.6 - 0.15*fract(t*0.004+aRnd.z), cos(t*0.11 + aRnd.z*25.0)) * (0.06 + 0.1*aRnd.w);
        p.y = mod(p.y - t * 0.006 * (0.5 + aRnd.w) - 0.3, 2.3) + 0.3;
        float lit = moonLit(p, uMoonDir) * (1.0 - uMemory);
        vec3 lampP = vec3(-1.24, 0.92, -2.2);
        float lampLit = uLamp * 0.35 / (1.0 + 6.0 * dot(p - lampP, p - lampP));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = (0.0035 + 0.004 * aRnd.x) * uPx / -mv.z * projectionMatrix[1][1] * 0.5;
        gl_PointSize = clamp(size, 1.5, 40.0);
        // tiny motes that shrink below a pixel keep their energy instead of flickering
        float energy = (0.0035 + 0.004 * aRnd.x) * uPx / -mv.z * projectionMatrix[1][1] * 0.5 / gl_PointSize;
        float tw = 0.7 + 0.3 * sin(t * (0.8 + aRnd.y) + aRnd.x * 40.0);
        vA = clamp((lit * 0.9 + 0.03 + lampLit) * tw * min(1.0, energy * energy + 0.25), 0.0, 1.0);
        vC = mix(vec3(0.75, 0.85, 1.0) * 2.2, vec3(1.6, 1.05, 0.6), clamp(lampLit*6.0,0.0,1.0));
      }`,
    fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  dust.frustumCulled = false; group.add(dust);

  // ---- snow outside the window (becomes glowing memory light in scene 4) ----
  const snow = new THREE.Points(points(6500, (_, r) => [-2.75 - Math.pow(r(), 1.6) * 6.0, -1.5 + r() * 6.0, -4.5 + r() * 7.0], 0, 11), new THREE.ShaderMaterial({
    uniforms: { ...common },
    vertexShader: VS_HEAD + `
      void main(){
        vec3 p = position;
        float t = uTime;
        float fall = mix(0.32, 0.05, uSnowGlow) * (0.6 + 0.6 * aRnd.w);
        p.y = mod(p.y - t * fall + aRnd.x * 6.0, 6.0) - 1.5;
        p.z += sin(t * 0.5 * (0.5 + aRnd.y) + aRnd.z * 6.28) * 0.18 + t * 0.03;
        p.x += cos(t * 0.37 + aRnd.x * 6.28) * 0.1;
        // the memory lifts: flakes float upwards and towards the glass
        p.y += uSnowGlow * (0.25 + 0.4 * aRnd.y) * sin(t * 0.3 + aRnd.z * 6.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = mix(0.02 + 0.022 * aRnd.x, 0.026 + 0.034 * aRnd.x, uSnowGlow);
        float size = s * uPx / -mv.z * projectionMatrix[1][1] * 0.5;
        gl_PointSize = clamp(size, 1.0, 64.0);
        float energy = s * uPx / -mv.z * projectionMatrix[1][1] * 0.5 / gl_PointSize;
        float glowOn = smoothstep(aRnd.y * 0.6, aRnd.y * 0.6 + 0.4, uSnowGlow);
        vA = uSnow * min(1.0, energy * energy + 0.3) * mix(0.55, 1.0, glowOn);
        vC = mix(vec3(0.85, 0.9, 1.0) * 2.0, vec3(2.6, 1.6, 0.8) * (1.5 + 2.0 * aRnd.z), glowOn);
      }`,
    fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  snow.frustumCulled = false; group.add(snow);

  return { group, dust, snow, setPixelHeight: (px: number) => { (dust.material as THREE.ShaderMaterial).uniforms.uPx.value = px; (snow.material as THREE.ShaderMaterial).uniforms.uPx.value = px; } };
}

/** The partner turns into warm light: particles born exactly where the dissolve front passes. */
export function buildDissolveParticles(surface: Float32Array) {
  const n = surface.length / 3;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(surface, 3));
  const r = mulberry32(99), rnd = new Float32Array(n * 4);
  for (let i = 0; i < rnd.length; i++) rnd[i] = r();
  g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uDissolve: U.uDissolve, uPx: { value: 1920 } },
    vertexShader: `
      attribute vec4 aRnd; uniform float uPx; varying float vA; varying vec3 vC;
      ${DISSOLVE_DECL.replace('varying vec3 vWPos;', '')}
      void main(){
        float dm = dissolveMask(position);
        float thr = uDissolve * 1.25 - 0.05;
        float age = (thr - dm) * 6.0; // seconds-ish since the front passed
        vec3 p = position;
        float alive = step(0.0, age) * step(0.001, uDissolve);
        float a = max(age, 0.0);
        p += vec3(sin(a * 1.3 + aRnd.x * 6.28) * 0.05, a * (0.06 + 0.1 * aRnd.y), cos(a * 1.1 + aRnd.z * 6.28) * 0.05) * (0.6 + a * 0.5);
        p += (vec3(fbm3(p*3.0 + uTime*0.1), fbm3(p*3.0+7.0), fbm3(p*3.0 + 13.0 - uTime*0.1)) - 0.5) * 0.08 * a;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = (0.0012 + 0.0022 * aRnd.w) * (1.0 + a * 0.3);
        float size = s * uPx / -mv.z * projectionMatrix[1][1] * 0.5;
        gl_PointSize = clamp(size, 1.2, 48.0);
        float energy = size / gl_PointSize;
        vA = alive * exp(-a * 0.55) * smoothstep(0.0, 0.08, a) * min(1.0, energy + 0.35);
        vC = mix(vec3(3.2, 1.8, 0.8), vec3(1.6, 1.5, 1.6), smoothstep(1.0, 4.0, a)) * (0.8 + aRnd.z);
      }`,
    fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}
