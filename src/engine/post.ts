// Cinematic post pipeline (HDR, linear):
//   scene (MSAA, depth) -> volumetric light & fog (half res, raymarched)
//   -> depth of field (scatter-as-gather bokeh) + camera motion blur
//   -> layer composite (crossfade / glass reflection) -> bloom + halation
//   -> grade (cold present / warm memory), filmic tone curve, CA, light leaks,
//      vignette, film grain, fade.
import * as THREE from 'three';
import { GLSL_NOISE } from './noise';
import { WIN_GLSL } from './particles';
import { ROOM } from './world';

const FS_TRI = new THREE.BufferGeometry();
FS_TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const VS = `varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const pass = (fs: string, uniforms: Record<string, THREE.IUniform>) => {
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(FS_TRI, m);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(mesh);
  return { m, scene, u: m.uniforms };
};

const rt = (w: number, h: number, o: Partial<THREE.RenderTargetOptions> = {}) =>
  new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });

export interface LensParams {
  focus: number; // metres
  blur: number; // CoC (px at 1080 wide) for objects at infinity
  maxCoc: number;
}

export interface LayerPost {
  lens: LensParams;
  fogDensity: number;
  moonBeam: number; // god-ray strength
  lampBeam: number;
  fogColor: THREE.Color;
  prevViewProj: THREE.Matrix4;
}

export interface FinalParams {
  mix: number; // layer B weight
  mixMode: number; // 0 crossfade, 1 glass reflection
  reflect: number; // reflection amount (mode 1)
  exposure: number;
  memory: number; // grade: 0 cold present -> 1 warm memory
  bloom: number;
  halation: number;
  leak: number;
  leakPhase: number;
  ca: number;
  glitch: number;
  glitchRect: THREE.Vector4; // uv rect of the glitch region
  fade: number; // 0 = black, 1 = full image
  vignette: number;
  frame: number;
}

export class Post {
  w: number; h: number;
  scene: THREE.WebGLRenderTarget[];
  vol: THREE.WebGLRenderTarget;
  dof: THREE.WebGLRenderTarget[];
  comp: THREE.WebGLRenderTarget;
  mips: THREE.WebGLRenderTarget[];
  ups: THREE.WebGLRenderTarget[];
  pVol; pDof; pComp; pDown; pUp; pFinal;

  constructor(private r: THREE.WebGLRenderer, w: number, h: number) {
    this.w = w; this.h = h;
    const mk = () => {
      const t = rt(w, h, { depthBuffer: true, samples: 4 });
      t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
      return t;
    };
    this.scene = [mk(), mk()];
    this.vol = rt(Math.ceil(w / 2), Math.ceil(h / 2));
    this.dof = [rt(w, h), rt(w, h)];
    this.comp = rt(w, h);
    this.mips = []; this.ups = [];
    let mw = w, mh = h;
    for (let i = 0; i < 7; i++) { mw = Math.max(1, Math.ceil(mw / 2)); mh = Math.max(1, Math.ceil(mh / 2)); this.mips.push(rt(mw, mh)); this.ups.push(rt(mw, mh)); }

    const camU = () => ({
      tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
      uNear: { value: 0.05 }, uFar: { value: 60 },
    });
    const DEPTH = `
      uniform sampler2D tDepth; uniform mat4 uInvProj; uniform mat4 uCamWorld; uniform float uNear, uFar;
      float linDepth(vec2 uv){ float d = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
      vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 c = vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); vec4 v = uInvProj * c; return v.xyz / v.w; }
    `;

    // ---- volumetric light: raymarch the room's air (moon through the window, the lamp) ----
    this.pVol = pass(`
      ${GLSL_NOISE}
      ${WIN_GLSL}
      ${DEPTH}
      varying vec2 vUv;
      uniform vec3 uMoonDir, uMoonCol, uLampPos, uLampCol, uFogCol; uniform float uDensity, uMoonBeam, uLampBeam, uTime;
      uniform vec2 uRes;
      void main(){
        vec3 vp = viewPos(vUv);
        float maxT = min(length(vp), 9.0);
        vec3 ro = (uCamWorld * vec4(0,0,0,1)).xyz;
        vec3 rd = normalize((uCamWorld * vec4(vp, 0.0)).xyz);
        const int N = 26;
        float stepL = maxT / float(N);
        float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec3 acc = vec3(0); float T = 1.0;
        for (int i = 0; i < N; i++){
          float t = (float(i) + jit) * stepL;
          vec3 p = ro + rd * t;
          if (p.x < ${(ROOM.x0 - 0.12).toFixed(3)}) break;
          float n = fbm3(p * 1.6 + vec3(uTime * 0.03, uTime * 0.012, -uTime*0.02));
          float dens = uDensity * (0.45 + 1.1 * n) * (0.75 + 0.25 * smoothstep(2.6, 0.2, p.y));
          float lit = moonLit(p, uMoonDir);
          // forward-scattering phase towards the moon
          float ph = 0.55 + 0.9 * pow(max(dot(rd, uMoonDir), 0.0), 6.0);
          vec3 Li = uMoonCol * lit * uMoonBeam * ph;
          vec3 ld = uLampPos - p; float l2 = dot(ld, ld);
          float shadeCone = 0.35 + 0.65 * smoothstep(-0.3, 0.6, -ld.y / sqrt(l2));
          Li += uLampCol * uLampBeam * shadeCone / (0.05 + l2);
          Li += uFogCol;
          acc += T * Li * dens * stepL;
          T *= exp(-dens * stepL * 0.6);
        }
        gl_FragColor = vec4(acc, T);
      }`, {
      ...camU(), uMoonDir: { value: new THREE.Vector3() }, uMoonCol: { value: new THREE.Color() }, uLampPos: { value: new THREE.Vector3(-1.24, 0.92, -2.2) },
      uLampCol: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() }, uDensity: { value: 0.1 }, uMoonBeam: { value: 1 }, uLampBeam: { value: 0 },
      uTime: { value: 0 }, uRes: { value: new THREE.Vector2(w, h) },
    });

    // ---- depth of field + camera motion blur ----
    this.pDof = pass(`
      ${DEPTH}
      varying vec2 vUv;
      uniform sampler2D tColor, tVol; uniform vec2 uRes; uniform float uFocus, uBlur, uMaxCoc, uScale;
      uniform mat4 uPrevViewProj;
      float coc(float z){ return clamp(uBlur * uScale * (z - uFocus) / z, -uMaxCoc * uScale, uMaxCoc * uScale); }
      vec3 src(vec2 uv){
        vec4 v = texture2D(tVol, uv);
        return texture2D(tColor, uv).rgb * v.a + v.rgb;
      }
      void main(){
        float zc = linDepth(vUv);
        float cc = coc(zc);
        // camera motion blur via depth reprojection
        vec3 wp = (uCamWorld * vec4(viewPos(vUv), 1.0)).xyz;
        vec4 pp = uPrevViewProj * vec4(wp, 1.0);
        vec2 prevUv = pp.xy / pp.w * 0.5 + 0.5;
        vec2 vel = (vUv - prevUv) * 0.5; // 180-degree shutter
        float vlen = length(vel * uRes);
        if (vlen > 40.0) vel *= 40.0 / vlen;
        vec3 sum = vec3(0); float wsum = 0.0;
        const int TAPS = 44;
        float R = abs(cc);
        float GA = 2.39996323;
        vec2 px = 1.0 / uRes;
        for (int i = 0; i < TAPS; i++){
          float fi = float(i) + 0.5;
          float r = sqrt(fi / float(TAPS)) * uMaxCoc * uScale;
          vec2 o = vec2(cos(fi * GA), sin(fi * GA)) * r;
          float mb = (fract(fi * 0.618) - 0.5);
          vec2 uv = vUv + o * px + vel * mb;
          float zt = linDepth(uv);
          float ct = abs(coc(zt));
          float use = zt > zc ? min(ct, R) : ct; // background never bleeds over a sharp foreground
          float w = clamp(use - r + 1.0, 0.0, 1.0);
          vec3 c = src(uv);
          w *= 1.0 + 0.6 * smoothstep(1.0, 6.0, dot(c, vec3(0.3,0.5,0.2))); // bokeh highlights
          sum += c * w; wsum += w;
        }
        vec3 center = vec3(0);
        for (int j = 0; j < 4; j++) center += src(vUv + vel * (float(j)/3.0 - 0.5));
        center *= 0.25;
        float wc = clamp(1.0 - R, 0.0, 1.0) * 2.0 + 0.001;
        gl_FragColor = vec4((sum + center * wc) / (wsum + wc), 1.0);
      }`, { ...camU(), tColor: { value: null }, tVol: { value: null }, uRes: { value: new THREE.Vector2(w, h) }, uFocus: { value: 2 }, uBlur: { value: 10 }, uMaxCoc: { value: 24 }, uScale: { value: w / 1080 }, uPrevViewProj: { value: new THREE.Matrix4() } });

    // ---- layer composite: crossfade or reflection in window glass ----
    this.pComp = pass(`
      ${GLSL_NOISE}
      varying vec2 vUv; uniform sampler2D tA, tB; uniform float uMix, uMode, uReflect, uTime;
      void main(){
        vec3 a = texture2D(tA, vUv).rgb;
        vec3 c;
        if (uMode < 0.5) {
          c = mix(a, texture2D(tB, vUv).rgb, uMix);
        } else {
          // reflection on old float glass: wavy distortion + faint second-surface ghost
          vec2 w = vec2(fbm3(vec3(vUv * vec2(3.0, 1.5), 1.0)), fbm3(vec3(vUv * vec2(3.0,1.5), 5.0))) - 0.5;
          vec2 uvR = vUv + w * 0.012 * (1.0 - uMix);
          vec3 r = texture2D(tB, uvR).rgb + 0.28 * texture2D(tB, uvR + vec2(0.006, -0.003)).rgb * (1.0 - uMix);
          vec3 refl = r * uReflect;
          c = mix(a + refl, texture2D(tB, vUv).rgb, uMix);
        }
        gl_FragColor = vec4(c, 1.0);
      }`, { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uMode: { value: 0 }, uReflect: { value: 0 }, uTime: { value: 0 } });

    // ---- bloom chain ----
    this.pDown = pass(`
      varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst, uThresh;
      vec3 s(vec2 o){ return texture2D(tSrc, vUv + o * uTexel).rgb; }
      void main(){
        vec3 c = s(vec2(0)) * 0.25 + (s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1))) * 0.125
               + (s(vec2(-2,0)) + s(vec2(2,0)) + s(vec2(0,-2)) + s(vec2(0,2))) * 0.0625;
        if (uFirst > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThresh, uThresh + 1.8, l) ; c = min(c, vec3(40.0)); }
        gl_FragColor = vec4(c, 1.0);
      }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uThresh: { value: 0.35 } });
    this.pUp = pass(`
      varying vec2 vUv; uniform sampler2D tSrc, tPrev; uniform vec2 uTexel; uniform float uHasPrev;
      void main(){
        vec3 c = vec3(0);
        for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++){ float w = (x==0?2.0:1.0)*(y==0?2.0:1.0)/16.0; c += texture2D(tSrc, vUv + vec2(x,y)*uTexel).rgb * w; }
        if (uHasPrev > 0.5) c += texture2D(tPrev, vUv).rgb;
        gl_FragColor = vec4(c, 1.0);
      }`, { tSrc: { value: null }, tPrev: { value: null }, uTexel: { value: new THREE.Vector2() }, uHasPrev: { value: 0 } });

    // ---- final grade ----
    this.pFinal = pass(`
      ${GLSL_NOISE}
      varying vec2 vUv;
      uniform sampler2D tSrc, tBloom, tBloomWide; uniform vec2 uRes; uniform float uExposure, uMemory, uBloom, uHalation, uLeak, uLeakPhase, uCA, uGlitch, uFade, uVignette, uFrame, uMist;
      uniform vec4 uGlitchRect;
      vec3 filmic(vec3 x){ // soft-shoulder ACES-like curve (Narkowicz) with lifted toe
        x *= 0.85;
        return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0);
      }
      vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
      float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
      void main(){
        vec2 uv = vUv;
        // glitch: horizontal slice displacement inside the figure's region
        if (uGlitch > 0.001) {
          float inR = step(uGlitchRect.x, uv.x) * step(uv.x, uGlitchRect.z) * step(uGlitchRect.y, uv.y) * step(uv.y, uGlitchRect.w);
          float band = floor(uv.y * 90.0);
          float h = hash12(vec2(band, floor(uFrame * 0.5)));
          float shift = (h - 0.5) * 0.035 * step(0.72, hash12(vec2(band * 1.7, floor(uFrame * 0.5) + 3.0)));
          uv.x += shift * uGlitch * inR;
        }
        vec2 dc = uv - 0.5;
        float ca = uCA * 0.0025 + uGlitch * 0.006;
        vec3 col;
        col.r = texture2D(tSrc, uv + dc * ca).r;
        col.g = texture2D(tSrc, uv).g;
        col.b = texture2D(tSrc, uv - dc * ca).b;
        vec3 bl = texture2D(tBloom, uv).rgb;
        vec3 blw = texture2D(tBloomWide, uv).rgb;
        col += bl * uBloom * 0.05 + blw * uBloom * 0.03;
        // diffusion filter (Pro-Mist): highlights bleed softly into the frame, lifting the shadows
        col = mix(col, max(col, bl * 0.35 + blw * 0.25), uMist) + blw * uMist * 0.12;
        // halation: red-orange glow bleeding from highlights, like film
        col += blw * vec3(1.0, 0.35, 0.12) * uHalation * 0.06;
        col *= uExposure;
        // light leaks (memory): warm soft gradients drifting in from the frame edge
        float lk = 0.0;
        vec2 lp = vec2(uv.x * 0.5625, uv.y);
        lk += smoothstep(0.75, 0.0, length(lp - vec2(-0.05 + 0.08*sin(uLeakPhase*0.7), 0.75 + 0.2*sin(uLeakPhase*0.5))));
        lk += 0.7 * smoothstep(0.6, 0.0, length(lp - vec2(0.6 + 0.05*cos(uLeakPhase), 0.1 + 0.25*sin(uLeakPhase*0.33))));
        col += uLeak * lk * mix(vec3(1.4, 0.45, 0.12), vec3(1.6, 0.95, 0.5), lk) * 0.9;
        // grade in linear: split-tone present (cold) vs memory (warm)
        vec3 coldShadow = vec3(0.80, 0.92, 1.18), coldHigh = vec3(0.92, 0.98, 1.06);
        vec3 warmShadow = vec3(1.06, 0.95, 0.84), warmHigh = vec3(1.08, 1.0, 0.9);
        float L = lum(col);
        float hl = smoothstep(0.02, 0.8, L);
        vec3 tint = mix(mix(coldShadow, coldHigh, hl), mix(warmShadow, warmHigh, hl), uMemory);
        col *= tint;
        float sat = mix(0.72, 0.82, uMemory);
        col = mix(vec3(lum(col)), col, sat);
        col = filmic(col);
        // lift blacks (deep but not crushed), cooler lift in the present
        col = col + mix(vec3(0.006, 0.010, 0.020), vec3(0.020, 0.012, 0.006), uMemory) * (1.0 - col);
        // vignette
        vec2 vv = (vUv - 0.5) * vec2(0.85, 1.0);
        col *= mix(1.0, smoothstep(0.85, 0.15, length(vv)), uVignette);
        vec3 c = toSRGB(col);
        // film grain (luminance dependent, 2px grain, deterministic per frame)
        vec2 g = floor(gl_FragCoord.xy / 1.6);
        float n = hash12(g + vec2(uFrame * 37.0, uFrame * 91.0)) + hash12(g * 1.3 + vec2(uFrame * 11.0, 5.0)) - 1.0;
        float gl = lum(c);
        c += n * 0.045 * (0.35 + 0.65 * (1.0 - abs(gl - 0.35) * 1.6));
        c *= uFade;
        // ordered dither against banding in dark gradients
        c += (hash12(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`, {
      tSrc: { value: null }, tBloom: { value: null }, tBloomWide: { value: null }, uRes: { value: new THREE.Vector2(w, h) },
      uExposure: { value: 1 }, uMemory: { value: 0 }, uBloom: { value: 1 }, uHalation: { value: 0 }, uLeak: { value: 0 }, uLeakPhase: { value: 0 },
      uCA: { value: 1 }, uMist: { value: 0 }, uGlitch: { value: 0 }, uGlitchRect: { value: new THREE.Vector4() }, uFade: { value: 1 }, uVignette: { value: 0.6 }, uFrame: { value: 0 },
    });
  }

  private draw(p: { scene: THREE.Scene }, target: THREE.WebGLRenderTarget | null) {
    this.r.setRenderTarget(target);
    this.r.render(p.scene, POST_CAM);
  }

  /** Render one camera layer: scene -> volumetrics -> DOF. Output in this.dof[i]. */
  renderLayer(i: number, scene: THREE.Scene, cam: THREE.PerspectiveCamera, lp: LayerPost, time: number, moonDir: THREE.Vector3, moonCol: THREE.Color, lampCol: THREE.Color) {
    const r = this.r;
    r.setRenderTarget(this.scene[i]);
    r.clear();
    r.render(scene, cam);
    const setCam = (u: Record<string, THREE.IUniform>) => {
      u.tDepth.value = this.scene[i].depthTexture;
      u.uInvProj.value.copy(cam.projectionMatrixInverse);
      u.uCamWorld.value.copy(cam.matrixWorld);
      u.uNear.value = cam.near; u.uFar.value = cam.far;
    };
    const v = this.pVol.u;
    setCam(v);
    v.uMoonDir.value.copy(moonDir); v.uMoonCol.value.copy(moonCol); v.uLampCol.value.copy(lampCol);
    v.uFogCol.value.copy(lp.fogColor); v.uDensity.value = lp.fogDensity; v.uMoonBeam.value = lp.moonBeam; v.uLampBeam.value = lp.lampBeam; v.uTime.value = time;
    this.draw(this.pVol, this.vol);
    const d = this.pDof.u;
    setCam(d);
    d.tColor.value = this.scene[i].texture; d.tVol.value = this.vol.texture;
    d.uFocus.value = lp.lens.focus; d.uBlur.value = lp.lens.blur; d.uMaxCoc.value = lp.lens.maxCoc;
    d.uPrevViewProj.value.copy(lp.prevViewProj);
    this.draw(this.pDof, this.dof[i]);
  }

  finish(nLayers: number, f: FinalParams) {
    const c = this.pComp.u;
    c.tA.value = this.dof[0].texture; c.tB.value = this.dof[nLayers > 1 ? 1 : 0].texture;
    c.uMix.value = nLayers > 1 ? f.mix : 0; c.uMode.value = f.mixMode; c.uReflect.value = f.reflect;
    this.draw(this.pComp, this.comp);
    // bloom
    let src = this.comp.texture, sw = this.w, sh = this.h;
    for (let i = 0; i < this.mips.length; i++) {
      this.pDown.u.tSrc.value = src; this.pDown.u.uTexel.value.set(1 / sw, 1 / sh); this.pDown.u.uFirst.value = i === 0 ? 1 : 0;
      this.pDown.u.uThresh.value = 0.38 - 0.24 * f.memory;
      this.draw(this.pDown, this.mips[i]);
      src = this.mips[i].texture; sw = this.mips[i].width; sh = this.mips[i].height;
    }
    for (let i = this.mips.length - 1; i >= 0; i--) {
      const u = this.pUp.u;
      u.tSrc.value = i === this.mips.length - 1 ? this.mips[i].texture : this.ups[i + 1].texture;
      u.tPrev.value = this.mips[i].texture; u.uHasPrev.value = i === this.mips.length - 1 ? 0 : 1;
      u.uTexel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      this.draw(this.pUp, this.ups[i]);
    }
    const u = this.pFinal.u;
    u.tSrc.value = this.comp.texture; u.tBloom.value = this.ups[1].texture; u.tBloomWide.value = this.ups[3].texture;
    u.uExposure.value = f.exposure; u.uMist.value = 0.15 + 0.6 * f.memory; u.uMemory.value = f.memory; u.uBloom.value = f.bloom; u.uHalation.value = f.halation;
    u.uLeak.value = f.leak; u.uLeakPhase.value = f.leakPhase; u.uCA.value = f.ca; u.uGlitch.value = f.glitch; u.uGlitchRect.value.copy(f.glitchRect);
    u.uFade.value = f.fade; u.uVignette.value = f.vignette; u.uFrame.value = f.frame;
    this.draw(this.pFinal, null);
  }
}

const POST_CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
