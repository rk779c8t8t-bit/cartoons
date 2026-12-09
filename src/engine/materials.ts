// Skin (wrap-lit pseudo-subsurface), cotton, hair-cap materials + the shared
// "memory dissolve" patch that lets the partner turn into light.
import * as THREE from 'three';
import { U } from './uniforms';
import { GLSL_NOISE } from './noise';

/** Adds the dissolve uniforms/varyings. Material vertices carry world position. */
export const DISSOLVE_DECL = /* glsl */ `
  uniform float uDissolve; uniform float uTime;
  varying vec3 vWPos;
  ${GLSL_NOISE}
  float dissolveMask(vec3 p){
    // noise front that sweeps from the edges of the body upwards into the air
    float n = fbm3(p * 16.0) * 0.6 + vnoise3(p * 70.0) * 0.4;
    float grad = clamp((p.y - 0.62) * 2.2, 0.0, 1.0);
    return n * 0.8 + grad * 0.25;
  }
`;

interface PatchOpts { sss?: boolean; dissolve?: boolean; edgeGlow?: THREE.Color }

export function patchMaterial(m: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial, o: PatchOpts) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    if (o.dissolve) {
      s.uniforms.uDissolve = U.uDissolve; s.uniforms.uTime = U.uTime;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + DISSOLVE_DECL)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float dm = dissolveMask(vWPos);
          float thr = uDissolve * 1.25 - 0.05;
          if (dm < thr) discard;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float edge = 1.0 - smoothstep(0.0, 0.025, dm - thr);
          totalEmissiveRadiance += vec3(${(o.edgeGlow ?? new THREE.Color(0.9, 0.45, 0.18)).toArray().map(v => v.toFixed(3)).join(',')}) * edge * step(0.001, uDissolve);`);
      // emissive chunk must exist even if emissive is black
    }
    if (o.sss) {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSkinP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSkinP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vSkinP;
          float sh(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.0-2.0*f);
            #define H(o) fract(sin(dot(i+o, vec3(127.1,311.7,74.7)))*43758.5453)
            return mix(mix(mix(H(vec3(0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z); }
          float skinH(vec3 p){ return sh(p*900.0)*0.6 + sh(p*260.0)*0.4; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float blotch = sh(vSkinP * 35.0) * 0.6 + sh(vSkinP * 110.0) * 0.4;
          diffuseColor.rgb *= mix(vec3(1.02, 0.99, 0.98), vec3(0.95, 0.9, 0.89), blotch);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {
            vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
            float hh = skinH(vSkinP);
            float hx = dFdx(hh), hy = dFdy(hh);
            vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
            float det = dot(dpx, r1);
            vec3 grad = sign(det) * (hx * r1 + hy * r2);
            normal = normalize(abs(det) * normal - grad * 0.00028);
          }`);
      // wrap lighting with a red-shifted terminator, applied to the diffuse lobe only
      const chunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        `float ndlS = dot( geometryNormal, directLight.direction );
         float wrapS = saturate( ( ndlS + 0.45 ) / 1.45 );
         vec3 scatterS = vec3( 1.0, 0.45, 0.3 ) * max( wrapS - saturate( ndlS ), 0.0 ) * 0.45;
         reflectedLight.directDiffuse += ( irradiance + scatterS * directLight.color ) * BRDF_Lambert( material.diffuseColor );`);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk);
    }
  };
  m.customProgramCacheKey = () => `p${o.sss ? 1 : 0}${o.dissolve ? 1 : 0}`;
  return m;
}

export function skinMaterial(tone: THREE.Color, dissolve = false) {
  const m = new THREE.MeshPhysicalMaterial({
    color: tone, roughness: 0.6, sheen: 0.2, sheenRoughness: 0.9, sheenColor: new THREE.Color(0.35, 0.22, 0.18),
    specularIntensity: 0.55, clearcoat: 0.05, clearcoatRoughness: 0.4, emissive: 0x000000,
  });
  return patchMaterial(m, { sss: true, dissolve });
}

export function clothMaterial(color: THREE.Color, normalMap?: THREE.Texture, dissolve = false) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.95, sheen: 0.25, sheenRoughness: 0.8, sheenColor: color.clone(), normalMap, emissive: 0x000000 });
  if (normalMap) m.normalScale.set(0.6, 0.6);
  return patchMaterial(m, { dissolve });
}

export function hairCapMaterial(color: THREE.Color, dissolve = false) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.7, emissive: 0x000000 });
  return patchMaterial(m, { dissolve });
}

/** Linear-space skin tones. */
export const SKIN_A = new THREE.Color().setRGB(0.62, 0.40, 0.31); // protagonist
export const SKIN_B = new THREE.Color().setRGB(0.7, 0.47, 0.37); // partner
