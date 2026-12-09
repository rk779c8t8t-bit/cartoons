// The duvet: a single high-resolution cloth surface whose shape is computed in the
// vertex shader from the bodies lying underneath (smooth-max of capsule "tents"),
// soft folds, the breath of the sleeper and the ghost stir on the empty half.
// Because the shape is analytic, the partner can slowly "leave" the bed: the cloth
// sinks back where they were, frame-accurately.
import * as THREE from 'three';
import { U } from './uniforms';
import { BED } from './world';
import { GLSL_NOISE } from './noise';

type Cap = [number, number, number, number, number, number]; // ax, az, bx, bz, height, radius

// Protagonist — PRESENT: lying on the right side, knees drawn up, back to the empty half.
const PRESENT: Cap[] = [
  [0.37, -1.78, 0.33, -0.98, 0.33, 0.2],
  [0.33, -0.98, 0.54, -0.66, 0.17, 0.14],
  [0.54, -0.66, 0.42, -0.3, 0.12, 0.11],
  [0.3, -0.98, 0.48, -0.62, 0.13, 0.12],
];
// Protagonist — MEMORY: on the back, the partner on the chest.
const MEMORY: Cap[] = [
  [0.32, -1.62, 0.31, -0.98, 0.17, 0.25],
  [0.24, -0.98, 0.22, -0.32, 0.12, 0.1],
  [0.4, -0.98, 0.44, -0.32, 0.12, 0.1],
  [0.31, -1.0, 0.31, -0.98, 0.15, 0.2],
];
// Partner (memory only): curled on the side against the protagonist.
const PARTNER: Cap[] = [
  [-0.08, -1.36, -0.08, -0.88, 0.29, 0.19],
  [-0.08, -0.9, 0.12, -0.62, 0.18, 0.13],
  [0.12, -0.62, -0.02, -0.3, 0.12, 0.1],
  [0.02, -1.3, 0.24, -1.2, 0.2, 0.1], // arm across the protagonist
];

const vec4s = (caps: Cap[]) => caps.flatMap(c => [new THREE.Vector4(c[0], c[1], c[2], c[3]), new THREE.Vector4(c[4], c[5], 0, 0)]);

export function buildBlanket(normalMap: THREE.Texture) {
  const seg = [300, 260];
  const g = new THREE.PlaneGeometry(1, 1, seg[0], seg[1]);
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.8, 0.8, 0.79), roughness: 0.93, normalMap, normalScale: new THREE.Vector2(0.6, 0.6), side: THREE.DoubleSide,
  });
  const common = (s: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, {
      uTime: U.uTime, uPose: U.uPose, uPartner: U.uPartner, uDissolve: U.uDissolve, uBreath: U.uBreath, uStir: U.uStir,
      uPresent: { value: vec4s(PRESENT) }, uMem: { value: vec4s(MEMORY) }, uPart: { value: vec4s(PARTNER) },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        ${GLSL_NOISE}
        uniform float uTime, uPose, uPartner, uDissolve, uBreath, uStir;
        uniform vec4 uPresent[8]; uniform vec4 uMem[8]; uniform vec4 uPart[8];
        const float TOP = ${(BED.top + 0.005).toFixed(3)};
        const float HX = 0.85; const float ZFOOT = ${BED.z1.toFixed(3)};
        float segD(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h); }
        float tent(vec2 p, vec4 s, vec4 hr){
          // a duvet does not hug: a rounded crown over the body plus a wide, slack skirt
          float d = segD(p, s.xy, s.zw)/hr.y;
          float crown = hr.x * pow(clamp(1.0-d*d*0.8,0.0,1.0), 0.6);
          float skirt = hr.x * 0.8 * exp(-d*d*0.55);
          return max(crown, skirt);
        }
        float smaxk(float a, float b, float k){ float h = clamp(0.5+0.5*(a-b)/k,0.,1.); return mix(b,a,h)+k*h*(1.-h); }
        float bodies(vec2 p){
          float h = 0.0;
          for(int i=0;i<4;i++){
            float a = tent(p, uPresent[i*2], uPresent[i*2+1]);
            float b = tent(p, uMem[i*2], uMem[i*2+1]);
            h = smaxk(h, mix(a, b, uPose), 0.12);
          }
          float pres = uPartner * (1.0 - smoothstep(0.0, 0.85, uDissolve));
          for(int i=0;i<4;i++) h = smaxk(h, tent(p, uPart[i*2], uPart[i*2+1]) * pres, 0.12);
          // breathing: the chest under the duvet rises
          h += uBreath * 0.012 * exp(-pow(length((p - vec2(0.31,-1.4))*vec2(3.0,4.0)),2.0)) * uPose;
          return h;
        }
        float zEdge(float x){
          float part = mix(-1.5, -1.24, uPartner * (1.0 - uDissolve));
          return mix(mix(-1.8, -1.2, uPose), part, smoothstep(0.12, -0.05, x));
        }
        vec3 duvet(vec2 uv, out vec2 tc){
          float S = (uv.x - 0.5) * 2.0 * 1.23;
          float x, y = 0.0, R = 0.08;
          float e = abs(S) - HX;
          if (e <= 0.0) { x = S; }
          else if (e < 1.5708*R) { float th = e/R; x = sign(S)*(HX + R*sin(th)); y = -R*(1.0-cos(th)); }
          else { float f = e - 1.5708*R; x = sign(S)*(HX + R + f*0.12); y = -R - f; }
          float ze = zEdge(x);
          float W = (1.0 - uv.y) * (ZFOOT - ze + 0.36);
          float z, yz = 0.0; float L = ZFOOT - ze;
          if (W <= L) z = ze + W;
          else { float f = W - L; if (f < 1.5708*R){ float th=f/R; z = ZFOOT + R*sin(th); yz = -R*(1.0-cos(th)); } else { z = ZFOOT + R + (f-1.5708*R)*0.1; yz = -R - (f-1.5708*R); } }
          y = min(y, 0.0) + min(yz, 0.0);
          float top = smoothstep(-0.25, 0.0, y);
          vec2 p = vec2(x, z);
          float h = 0.055 + bodies(p) * top;
          // folds: large soft puffs + directional creases toward the bodies
          float n1 = fbm3(vec3(p*2.2, 1.3));
          float n2 = fbm3(vec3(p.x*5.0 + p.y*2.0, p.y*6.0, 4.1));
          h += ((n1-0.5)*0.035 + (n2-0.5)*0.016) * top;
          // folded edge near the head: a soft rolled lip
          float fromEdge = z - ze;
          h *= smoothstep(-0.005, 0.045, fromEdge) * 0.75 + 0.25;
          h += 0.018 * exp(-pow((fromEdge-0.03)/0.025,2.0)) * top;
          // ghost stir on the empty half
          float rr = length((p - vec2(-0.42,-1.15))*vec2(1.0,0.8));
          h += uStir * top * 0.03 * exp(-rr*rr*9.0) * sin(rr*16.0 - uStir*5.0 + 1.0);
          // sides: let the drape swell outwards a touch
          float side = 1.0 - top;
          vec3 P = vec3(x + sign(x)*side*(0.02 + 0.03*n1), TOP + y + yz*0.0 + h, z);
          P.y = max(P.y, 0.08);
          tc = vec2(S, W) * 7.0;
          return P;
        }
      `);
  };
  mat.onBeforeCompile = (s) => {
    common(s);
    s.vertexShader = s.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec2 tc0, tc1;
        float du = 1.0/${seg[0]}.0, dv = 1.0/${seg[1]}.0;
        vec3 P0 = duvet(uv, tc0);
        vec3 Pu = duvet(uv + vec2(du, 0.0), tc1);
        vec3 Pv = duvet(uv + vec2(0.0, dv), tc1);
        vec3 objectNormal = normalize(cross(Pu - P0, Pv - P0));
        if (objectNormal.y < -0.2 && abs(P0.x) < 0.8) objectNormal = -objectNormal;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(1.0,0.0,0.0);
        #endif
      `)
      .replace('#include <begin_vertex>', `vec3 transformed = P0;
        #if defined( USE_NORMALMAP )
          vNormalMapUv = ( normalMapTransform * vec3( tc0, 1 ) ).xy;
        #endif`);
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  // A custom depth material is needed so the shadow follows the displaced cloth.
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (s) => {
    common(s);
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec2 tcD; vec3 transformed = duvet(uv, tcD);`);
  };
  mesh.customDepthMaterial = depth;
  return mesh;
}
