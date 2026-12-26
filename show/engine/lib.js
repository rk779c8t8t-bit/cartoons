// Shared materials, procedural textures and geometry helpers.
import * as THREE from 'three';
export const C={red:0x9c0a10,blood:0x5e0508,wine:0x3a060c,gold:0xd9a441,ivory:0xe9dcc0,black:0x0c0a0c,coal:0x25242a,wood:0xb9804f};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const N1=(t,s=0)=>Math.sin(t*1.7+s*12.9)*.5+Math.sin(t*2.9+s*7.1)*.3+Math.sin(t*5.3+s*3.7)*.2;
export function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);return c}
export function tex(w,h,f,o={}){const t=new THREE.CanvasTexture(canvas(w,h,f));t.colorSpace=o.linear?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(o.rep)t.repeat.set(...o.rep);return t}
// tiling value noise, 3 independent channels
function noiseTex(){const n=256,d=new Uint8Array(n*n*4),r=rng(7);
 for(let ch=0;ch<3;ch++){const acc=new Float32Array(n*n);let tot=0;
  for(let o=0;o<6;o++){const c=4<<o,a=Math.pow(.6,o),g=Array.from({length:c*c},r);tot+=a;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const fx=x/n*c,fy=y/n*c,x0=fx|0,y0=fy|0,u=fx-x0,v=fy-y0,su=u*u*(3-2*u),sv=v*v*(3-2*v),x1=(x0+1)%c,y1=(y0+1)%c;
    acc[y*n+x]+=a*lerp(lerp(g[y0*c+x0],g[y0*c+x1],su),lerp(g[y1*c+x0],g[y1*c+x1],su),sv)}}
  for(let i=0;i<n*n;i++)d[i*4+ch]=clamp((acc[i]/tot-.5)*1.7+.5)*255}
 for(let i=0;i<n*n;i++)d[i*4+3]=255;
 const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export const NOISE=noiseTex();
/* mat(): MeshStandard + solid carved-wood grain, baked AO, front-projected face paint, smile/brow morphs, dirt */
export function mat(o){
 const {wood=0,face=null,ao=0,morph=null,dirt=.35,sway=null,...p}=o;const m=new THREE.MeshStandardMaterial({roughness:.6,metalness:0,...p});
 m.defines={...(wood?{WOOD:1}:{}),...(face?{FACE:1}:{}),...(ao?{AOV:1}:{}),...(morph?{MORPH:1}:{}),...(sway?{SWAY:1}:{})};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN:{value:NOISE},uWood:{value:wood},uFace:{value:face},uDirt:{value:dirt},...(morph||{}),...(sway||{})});
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
varying vec3 vOP;varying float vAO;
#ifdef AOV
attribute float ao;
#endif
#ifdef MORPH
uniform float uSmile,uBrow;
#endif
#ifdef SWAY
uniform vec3 uSway;uniform float uT;
#endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
vOP=position;vAO=1.;
#ifdef AOV
vAO=ao;
#endif
#ifdef MORPH
{vec3 c=vec3(sign(position.x)*.33,-.47,.62);vec3 dd=position-c;float w=exp(-dot(dd,dd)/.022);
transformed+=vec3(sign(position.x)*.05,.11,-.03)*w*uSmile;
vec3 c2=vec3(sign(position.x)*.42,-.14,.55);dd=position-c2;transformed+=vec3(0.,.05,.03)*exp(-dot(dd,dd)/.03)*uSmile;
float b=smoothstep(.16,.26,position.y)*smoothstep(.55,.40,position.y)*smoothstep(.35,.6,position.z);
transformed.y+=b*uBrow*(.05-.10*(1.-smoothstep(.05,.4,abs(position.x)))*step(uBrow,0.));}
#endif
#ifdef SWAY
{float k=position.y*position.y;
#ifdef USE_INSTANCING
float ph=instanceMatrix[3][0]*9.+instanceMatrix[3][1]*7.;
#else
float ph=0.;
#endif
transformed.xz+=k*(uSway.xz*(.8+.4*sin(ph))+.10*vec2(sin(uT*3.1+ph),cos(uT*2.7+ph*1.3)));}
#endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vOP;varying float vAO;uniform sampler2D uN;uniform sampler2D uFace;uniform float uWood,uDirt;float gH;`)
  .replace('#include <map_fragment>',`#include <map_fragment>
gH=0.;
#ifdef WOOD
{vec3 q=vOP*uWood;float n=texture2D(uN,q.xy*vec2(.33,.08)+q.z*.21).r;
float g=.5+.5*sin((length(q.xz*vec2(1.,.8)+vec2(1.1,1.7)+(n-.5)*.6)*8.+q.y*.7)*6.283);
float fb=texture2D(uN,vec2((q.x+q.z*.8)*2.7,q.y*.12)).g;
float w=g*.4+fb*.6;diffuseColor.rgb*=mix(vec3(.44,.33,.26),vec3(1.20,1.14,1.06),w);float kn=texture2D(uN,q.xy*.55+q.z*.4).b;diffuseColor.rgb*=mix(1.,.62,smoothstep(.70,.86,kn));float sc=texture2D(uN,vec2((q.x-q.z)*9.,q.y*.5)).r;diffuseColor.rgb*=.90+.2*sc;gH=w*.007+sc*.002;}
#else
{float d=texture2D(uN,vOP.xy*.35+vOP.z*.27).b;diffuseColor.rgb*=1.-uDirt*(1.-smoothstep(.2,.65,d));}
#endif
#ifdef FACE
{vec2 u=vOP.xy/2.2+.5;vec4 f=texture2D(uFace,u);float k=f.a*smoothstep(-.05,.22,vOP.z);diffuseColor.rgb=mix(diffuseColor.rgb,f.rgb*(.8+gH*50.),k);gH+=k*.002;}
#endif
diffuseColor.rgb*=mix(.25,1.,vAO);`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor*(.8+.5*texture2D(uN,vOP.xz*.6+vOP.y*.4).g),.05,1.);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
#if defined(WOOD)||defined(FACE)
{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec3 r1=cross(b,normal),r2=cross(normal,a);float dt=dot(a,r1);
vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(dt)*normal-gr);}
#endif`)
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
reflectedLight.indirectDiffuse*=vAO;reflectedLight.indirectSpecular*=vAO*vAO;`)};
 m.customProgramCacheKey=()=>JSON.stringify(m.defines);return m}
// Closed-loop tube: rows [y,rx,rz,cx=0,cz=0]; u=.5 faces +z
export function tube(rows,seg=40,wr=0,seed=1,sub=6){const P=[],U=[],I=[],R=[];
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<sub;j++){const k=j/sub,g=n=>{const p=rows[Math.max(0,i-1)][n]||0,a=rows[i][n]||0,b=rows[i+1][n]||0,c=rows[Math.min(rows.length-1,i+2)][n]||0;const m0=(b-p)/2,m1=(c-a)/2,k2=k*k,k3=k2*k;return n==0?lerp(a,b,k):(2*k3-3*k2+1)*a+(k3-2*k2+k)*m0+(-2*k3+3*k2)*b+(k3-k2)*m1};R.push([0,1,2,3,4].map(g))}
 R.push([0,1,2,3,4].map(n=>rows.at(-1)[n]||0));
 R.forEach((r,j)=>{for(let i=0;i<=seg;i++){const a=(i/seg-.5)*2*Math.PI,w=wr?1+wr*(Math.sin(r[0]*17+Math.sin(a*2+seed)*1.6+seed)*.6+Math.sin(r[0]*31+a*3+seed*2)*.4)*Math.min(1,j/3,(R.length-1-j)/3):1;
  P.push(r[3]+Math.sin(a)*Math.max(r[1],0)*w,r[0],r[4]+Math.cos(a)*Math.max(r[2],0)*w);U.push(i/seg,(r[0]-Math.min(rows[0][0],rows.at(-1)[0]))/Math.abs(rows.at(-1)[0]-rows[0][0]))}});
 const n=seg+1,up=rows.at(-1)[0]>rows[0][0];for(let j=0;j<R.length-1;j++)for(let i=0;i<seg;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;up?I.push(a,b,d,a,d,c):I.push(a,d,b,a,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 const N=g.attributes.normal;for(let j=0;j<R.length;j++){const a=j*n,b=a+seg,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;for(const q of[a,b])N.setXYZ(q,x/l,y/l,z/l)}return g}
export function merge(list){ // [geometry, matrix|undefined]
 const P=[],N=[],U=[],I=[];let o=0;const v=new THREE.Vector3(),nm=new THREE.Matrix3();
 for(const [g0,m] of list){const g=g0,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;if(m)nm.getNormalMatrix(m);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(m)v.applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i);if(m)v.applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0)}
  if(g.index)for(const k of g.index.array)I.push(k+o);else for(let i=0;i<p.count;i++)I.push(i+o);o+=p.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
export function M4(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz))}
export async function loadHead(n){const meta=await(await fetch(`/data/${n}.json`)).json(),b=await(await fetch(`/data/${n}.bin`)).arrayBuffer(),out={};
 for(const k in meta){const {off,nv,ni}=meta[k],g=new THREE.BufferGeometry();let o=off;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b,o,nv*3),3));o+=nv*12;g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(b,o,nv*3),3));o+=nv*12;
  g.setAttribute('ao',new THREE.BufferAttribute(new Float32Array(b,o,nv),1));o+=nv*4;g.setIndex(new THREE.BufferAttribute(new Uint32Array(b,o,ni),1));out[k]=g}return out}
export function star(x,cx,cy,r,rot=0,n=5,inr=.42){x.beginPath();for(let i=0;i<n*2;i++){const a=rot-Math.PI/2+i*Math.PI/n,q=i%2?r*inr:r;x[i?'lineTo':'moveTo'](cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath()}
export function grunge(x,w,h,r,n,a,cols=['0,0,0']){for(let i=0;i<n;i++){const s=(4+r()*60)*w/1024,X=r()*w,Y=r()*h,g=x.createRadialGradient(X,Y,0,X,Y,s),c=cols[r()*cols.length|0];g.addColorStop(0,`rgba(${c},${a*r()})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(X-s,Y-s,2*s,2*s)}}
