import * as THREE from 'three';
import {Puppet,P0,pose} from './puppet.js';
import {Post} from './post.js';
import {loadHead,C,lerp} from './lib.js';
import {loadMasks,buildSets} from './sets.js';
import {makeFilm} from './film.js';
import {loadFonts,buildExtras} from './extras.js';
import {buildWorlds} from './worlds.js';
import {SHEETS} from './sheets.js';
const Q=new URLSearchParams(location.search),W=+(Q.get('w')||1080),H=+(Q.get('h')||1920);
const canvas=document.getElementById('c'),R=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
R.setPixelRatio(1);R.setSize(W,H,false);R.outputColorSpace=THREE.LinearSRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene,cam=new THREE.PerspectiveCamera(35,W/H,.15,260);
// studio environment: red / gold / cold-white softboxes for believable reflections
{const e=new THREE.Scene;const b=(c,i,x,y,z,sx,sy)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(sx,sy),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
 e.background=new THREE.Color(0x0a0507);b(0xffdcae,9,-6,7,6,4,4);b(0xff1a14,6,8,2,-3,3,9);b(0xff1a14,5,-8,1,-4,3,8);b(0xffa63d,5,0,-1,9,9,1);b(0xc9d8ff,7,4,9,-6,5,2);b(0x7a1a10,2,0,-8,0,14,14);for(let i=0;i<9;i++)b(0xffc070,14,-8+i*2,4.5,-9,.4,.4);
 const p=new THREE.PMREMGenerator(R);scene.environment=p.fromScene(e,.02).texture}
const L=scene.userData.L={key:new THREE.SpotLight(0xffffff,3,0,.5,.6,0),fill:new THREE.SpotLight(0xffffff,1,0,.9,1,0),rimL:new THREE.SpotLight(0xff2010,3,0,.9,1,0),rimR:new THREE.SpotLight(0xffffff,3,0,.9,1,0),pt:new THREE.PointLight(0xff3010,0,0,1)};
L.key.castShadow=true;L.key.shadow.mapSize.set(1536,1536);L.key.shadow.bias=-.0006;L.key.shadow.normalBias=.03;L.key.shadow.radius=3;L.key.shadow.camera.near=2;L.key.shadow.camera.far=60;
for(const k in L){scene.add(L[k]);L[k].target&&scene.add(L[k].target)}
const names=['hero','doll','clown','mech','bird','hero_lo','doll_lo','clown_lo','mech_lo','bird_lo','horse','giant'],heads={};
await Promise.all(names.map(async n=>heads[n]=await loadHead(n)));
const masks=await loadMasks(),music=await(await fetch('/data/music.json')).json();
const post=new Post(R,W,H,+(Q.get('aa')||4));
const ctx={scene,cam,L,R,heads,masks,music,post,W,H,hero:new Puppet('fitil',heads,masks)};scene.add(ctx.hero.g);
ctx.fonts=await loadFonts();ctx.sets=buildSets(ctx);buildExtras(ctx,ctx.sets);buildWorlds(ctx,ctx.sets);const film=makeFilm(ctx);
window.renderAt=t=>{const P=film.at(t),m=ctx.sets.mirror();R.shadowMap.autoUpdate=!m;post.render(scene,cam,P,t,W,H);R.shadowMap.autoUpdate=true;return 1};
window.renderSheet=(k,i)=>{const P=SHEETS[k](ctx,i);post.render(scene,cam,P,i,W,H);return P.label||1};
window.shots=film.shots.map(s=>[s.a,s.b,s.name]);
window.grab=async(q=.95)=>{const b=await new Promise(r=>canvas.toBlob(r,'image/jpeg',q));return b};
window.save=async(path,q)=>{await fetch('/save?p='+encodeURIComponent(path),{method:'POST',body:await window.grab(q)})};
window.ready=1;
