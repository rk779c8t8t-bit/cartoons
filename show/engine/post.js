// HDR post chain: bloom, focus falloff, directional blur, mirror kaleidoscope, CA, VHS, grain, flash.
import * as THREE from 'three';
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
 constructor(r,w,h,samples){this.r=r;const o={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
  this.rt=new THREE.WebGLRenderTarget(w,h,{...o,samples,depthTexture:new THREE.DepthTexture(w,h)});this.m=[];for(let i=1;i<=6;i++)this.m.push([0,1].map(()=>new THREE.WebGLRenderTarget(Math.max(2,w>>i),Math.max(2,h>>i),{...o,depthBuffer:false})));
  this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.s=new THREE.Scene;this.s.add(this.q);this.q.frustumCulled=false;
  const sm=(f,u)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
  this.down=sm(`varying vec2 v;uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,v).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(a,v+o*p).rgb,vec3(12.))*.1875;}gl_FragColor=vec4(c,1.);}`,{a:{value:null},p:{value:new THREE.Vector2}});
  this.up=sm(`varying vec2 v;uniform sampler2D a,b;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(a,v+o*p*.75).rgb*.25;}gl_FragColor=vec4(mix(texture2D(b,v).rgb,c,k),1.);}`,{a:{value:null},b:{value:null},p:{value:new THREE.Vector2},k:{value:.6}});
  this.u={t:{value:0},a:{value:null},b1:{value:null},b2:{value:null},bl:{value:null},d:{value:null},nf:{value:new THREE.Vector2},foc:{value:new THREE.Vector2(8,0)},bloom:{value:.2},blur:{value:new THREE.Vector2},zoom:{value:0},kal:{value:0},ca:{value:.0012},vhs:{value:0},grain:{value:.05},flash:{value:0},fcol:{value:new THREE.Color(1,1,1)},fade:{value:1},vig:{value:1},expo:{value:1},asp:{value:h/w},wob:{value:0},sat:{value:1}};
  this.fin=sm(`varying vec2 v;uniform sampler2D a,b1,b2,bl,d;uniform float t,bloom,zoom,kal,ca,vhs,grain,flash,fade,vig,expo,asp,wob,sat;uniform vec2 nf,foc,blur;uniform vec3 fcol;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}
vec3 S(vec2 u){vec3 c=texture2D(a,u).rgb;if(foc.y>0.){float z=texture2D(d,u).x*2.-1.;float L=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));float k=clamp(abs(L-foc.x)/L*foc.y,0.,1.);if(k>.02){vec3 q=texture2D(b1,u).rgb,w=texture2D(b2,u).rgb;c=k<.5?mix(c,q,k*2.):mix(q,w,k*2.-1.);}}return c;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=v;
if(kal>0.){vec2 c=(u-.5)*vec2(1.,asp);if(kal<1.5){c.x=abs(c.x)-.25;u=c/vec2(1.,asp)+.5;}else{float an=atan(c.x,c.y),r=length(c),s=3.14159/3.;an=abs(mod(an+s,2.*s)-s);c=vec2(sin(an),cos(an))*r;u=vec2(c.x,c.y-.18)/vec2(1.,asp)+.5;}}
u.x+=wob*sin(u.y*14.+t*7.)*.02;u.y+=wob*sin(u.x*11.-t*5.)*.012;
if(vhs>0.){float b=floor(u.y*240.);float n=h(vec2(b*.013,floor(t*30.)*.071));u.x+=(n-.5)*.004*vhs;float bar=smoothstep(.04,0.,abs(fract(u.y+t*.23)-.5));u.x+=bar*.02*vhs*(n-.3);}
vec2 e=(u-.5);vec3 c=vec3(0.);
if(dot(blur,blur)+zoom*zoom>1e-7){for(int i=0;i<9;i++){float k=float(i)/8.-.5;c+=S(clamp(u+blur*k-e*zoom*k,.001,.999));}c/=9.;}
else{vec2 o=e*ca*(1.+6.*vhs);c=S(u);c.r=S(u+o*2.).r;c.b=S(u-o*2.).b;}
c=mix(c,texture2D(bl,u).rgb,bloom);
c*=expo*(1.+flash*6.*fcol);c+=flash*.10*fcol;float vg=1.-vig*smoothstep(.35,1.05,length((v-.5)*vec2(1.15,1.25))*1.25);c*=vg;
c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);
c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.35);

float g=h(v*vec2(1.,asp)*1.7+fract(floor(t*30.)*.137));c+=(g-.5)*grain*(1.2-l);
gl_FragColor=vec4(c*fade,1.);}`,this.u)}
 pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.s,this.cam)}
 render(scene,cam,P,t,w,h,out=null){const r=this.r,m=this.m;r.setRenderTarget(this.rt);r.render(scene,cam);const sh=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;
  let src=this.rt;for(let i=0;i<6;i++){this.down.uniforms.a.value=src.texture;this.down.uniforms.p.value.set(1/src.width,1/src.height);this.pass(this.down,m[i][0]);src=m[i][0]}
  let s=m[5][0];for(let i=4;i>=0;i--){const u=this.up.uniforms;u.a.value=s.texture;u.b.value=m[i][0].texture;u.p.value.set(1/s.width,1/s.height);this.pass(this.up,m[i][1]);s=m[i][1]}
  const u=this.u;u.t.value=t;u.a.value=this.rt.texture;u.b1.value=m[0][0].texture;u.b2.value=m[2][0].texture;u.bl.value=s.texture;u.d.value=this.rt.depthTexture;u.nf.value.set(cam.near,cam.far);
  const D={bloom:.2,zoom:0,kal:0,ca:.0014,vhs:.12,grain:.06,flash:0,fade:1,vig:.85,expo:1,wob:0,sat:1.05};for(const k in D)u[k].value=P[k]??D[k];u.blur.value.set(...(P.blur||[0,0]));u.foc.value.set(...(P.foc||[8,0]));u.fcol.value.set(P.fcol??0xffffff);
  this.pass(this.fin,out);r.shadowMap.autoUpdate=sh}
}
