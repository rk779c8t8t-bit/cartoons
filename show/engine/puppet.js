// Marionette rig: one skeleton, six costumes. "fitil" is the hero.
import * as THREE from 'three';
import {C,rng,clamp,lerp,ss,tex,mat,tube,merge,M4,star,grunge} from './lib.js';
const S=1024,T=Math.PI*2,mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o},grp=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p&&p.add(g);return g};
// ---------- face paint (front projection: head units -1.1..1.1) ----------
const hx=x=>(x/2.2+.5)*S,hy=y=>(.5-y/2.2)*S,hr=r=>r/2.2*S;
function stroke(x,pts,w0,w1,col){for(let i=0;i<=60;i++){const u=i/60,n=pts.length-1,k=Math.min(n-1,u*n|0),f=u*n-k,q=j=>pts[clamp(j,0,n)],cr=d=>{const a=q(k-1)[d],b=q(k)[d],c=q(k+1)[d],e=q(k+2)[d];return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-e)*f*f+(3*b-a-3*c+e)*f*f*f)};x.fillStyle=col;x.beginPath();x.arc(hx(cr(0)),hy(cr(1)),hr(lerp(w0,w1,Math.abs(u*2-1)**2)),0,T);x.fill()}}
const both=f=>{f(1);f(-1)};
function crack(x,r,X,Y,a,n,w){x.strokeStyle='rgba(20,10,8,.85)';for(let i=0;i<n;i++){const b=a+(r()-.5)*1.3,l=.03+r()*.05;x.lineWidth=w*(1-i/n)+.6;x.beginPath();x.moveTo(hx(X),hy(Y));X+=Math.cos(b)*l;Y+=Math.sin(b)*l;x.lineTo(hx(X),hy(Y));x.stroke();if(r()<.3&&n>3)crack(x,r,X,Y,a+(r()-.5)*2.4,n>>1,w*.6)}}
function chips(x,r,n,big){x.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){const X=r()*S,Y=r()*S,s=big*r()*r();x.globalAlpha=.4+.6*r();x.beginPath();for(let k=0;k<7;k++){const a=k/7*T,q=s*(.5+r()*.7);x[k?'lineTo':'moveTo'](X+Math.cos(a)*q,Y+Math.sin(a)*q*1.8)}x.fill()}x.globalAlpha=1;x.globalCompositeOperation='source-over'}
function six(x,cx,cy,s){x.save();x.translate(hx(cx),hy(cy));x.rotate(.10);x.fillStyle='#15090a';for(let i=-1;i<2;i++){x.save();x.translate(hr(i*s*.78),hr(Math.abs(i)*.01));const u=hr(s);
 x.beginPath();x.moveTo(u*.22,-u*.95);x.lineTo(-u*.20,-u*.45);x.lineTo(-u*.36,u*.35);x.lineTo(-u*.05,u*.78);x.lineTo(u*.33,u*.42);x.lineTo(u*.30,-u*.08);x.lineTo(u*.05,-u*.26);x.lineTo(-u*.10,-u*.12);x.lineTo(u*.05,-u*.55);x.closePath();x.moveTo(-u*.08,u*.05);x.lineTo(-u*.10,u*.38);x.lineTo(u*.02,u*.5);x.lineTo(u*.10,u*.32);x.lineTo(u*.08,u*.05);x.closePath();x.fill('evenodd');x.restore()}x.restore()}
function lips(x,col){x.fillStyle=col;x.beginPath();x.moveTo(hx(-.31),hy(-.455));x.quadraticCurveTo(hx(-.12),hy(-.44),hx(-.05),hy(-.43));x.lineTo(hx(0),hy(-.455));x.lineTo(hx(.05),hy(-.43));x.quadraticCurveTo(hx(.12),hy(-.44),hx(.31),hy(-.455));x.quadraticCurveTo(hx(.16),hy(-.66),hx(0),hy(-.675));x.quadraticCurveTo(hx(-.16),hy(-.66),hx(-.31),hy(-.455));x.fill()}
const FACES={
 fitil(x){const r=rng(3);x.fillStyle='#dcbd98';x.fillRect(0,0,S,S);
  both(s=>{const g=x.createRadialGradient(hx(s*.27),hy(.05),hr(.12),hx(s*.27),hy(.05),hr(.31));g.addColorStop(0,'rgba(38,8,10,.95)');g.addColorStop(.45,'rgba(80,16,18,.6)');g.addColorStop(1,'rgba(80,16,18,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
   const c=x.createRadialGradient(hx(s*.46),hy(-.22),0,hx(s*.46),hy(-.22),hr(.17));c.addColorStop(0,'rgba(170,40,30,.55)');c.addColorStop(1,'rgba(170,40,30,0)');x.fillStyle=c;x.fillRect(0,0,S,S);
   stroke(x,[[s*.09,.20],[s*.24,.33],[s*.40,.36],[s*.58,.23]],.036,.010,'#2a100c');
   stroke(x,[[s*.03,-.385],[s*.17,-.42],[s*.28,-.385],[s*.375,-.31]],.030,.010,'#2a100c')});
  lips(x,'#7a1218');stroke(x,[[0,-.72],[0,-.84],[0,-1.0]],.045,.03,'#2a100c');
  six(x,.36,.56,.115);
  // own ornaments: thorn-star on the cheek, note at the temple, dots under the eye
  x.fillStyle='#1b0c0e';star(x,hx(-.47),hy(-.24),hr(.105),.2,4,.28);x.fill();x.fillStyle='#8f1118';star(x,hx(-.47),hy(-.24),hr(.05),.2,4,.3);x.fill();
  x.strokeStyle='#1b0c0e';x.lineWidth=5;x.beginPath();x.moveTo(hx(-.50),hy(.43));x.lineTo(hx(-.50),hy(.56));x.lineTo(hx(-.42),hy(.585));x.lineTo(hx(-.42),hy(.455));x.stroke();x.fillStyle='#1b0c0e';for(const[a,b]of[[-.515,.43],[-.435,.455]]){x.beginPath();x.ellipse(hx(a),hy(b),9,6,-.4,0,T);x.fill()}
  for(let i=0;i<3;i++){x.beginPath();x.arc(hx(.30+i*.055),hy(-.17-i*.012),6-i,0,T);x.fill()}
  x.strokeStyle='#1b0c0e';x.lineWidth=3;for(let k=0;k<3;k++){x.beginPath();x.moveTo(hx(.58),hy(-.05-k*.045));x.lineTo(hx(.66-k*.012),hy(-.03-k*.045));x.stroke()}x.lineWidth=4;x.beginPath();for(let k=0;k<=8;k++){const a=.56+k*.02;x[k?'lineTo':'moveTo'](hx(-a),hy(.16+(k%2?.035:0)))}x.stroke();crack(x,r,.52,.05,-.6,7,3);crack(x,r,-.12,.72,-1.9,6,2.5);crack(x,r,.2,-.78,.9,4,2);grunge(x,S,S,r,70,.22,['60,25,10','30,10,8']);chips(x,r,150,13);x.fillStyle='#120506';for(const s of[-1,1])x.fillRect(hx(s*.31)-6,hy(-.44),12,hy(-1.1)-hy(-.44))},
 doll(x){const r=rng(5);x.fillStyle='#efe6d6';x.fillRect(0,0,S,S);both(s=>{const c=x.createRadialGradient(hx(s*.42),hy(-.24),0,hx(s*.42),hy(-.24),hr(.2));c.addColorStop(0,'rgba(190,40,50,.7)');c.addColorStop(1,'rgba(190,40,50,0)');x.fillStyle=c;x.fillRect(0,0,S,S);
   const g=x.createRadialGradient(hx(s*.27),hy(.05),hr(.12),hx(s*.27),hy(.05),hr(.27));g.addColorStop(0,'rgba(10,8,12,1)');g.addColorStop(1,'rgba(10,8,12,0)');x.fillStyle=g;x.fillRect(0,0,S,S);stroke(x,[[s*.1,.36],[s*.3,.45],[s*.5,.36]],.012,.004,'#1a1216');
   for(let i=0;i<4;i++)stroke(x,[[s*(.17+i*.07),-.17],[s*(.165+i*.075),-.24]],.008,.003,'#1a1216')});
  lips(x,'#8a0f1c');crack(x,r,.15,.75,-1.2,12,4);crack(x,r,-.5,.2,-1.5,10,3.5);crack(x,r,.5,-.4,2,7,3);grunge(x,S,S,r,50,.14,['70,40,30'])},
 clown(x){const r=rng(9);x.fillStyle='#e6ddcc';x.fillRect(0,0,S,S);both(s=>{x.fillStyle=s>0?'#141016':'#7e0d14';x.beginPath();x.moveTo(hx(s*.28),hy(.52));x.lineTo(hx(s*.45),hy(.05));x.lineTo(hx(s*.28),hy(-.42));x.lineTo(hx(s*.11),hy(.05));x.fill()});
  x.fillStyle='#7e0d14';x.beginPath();x.moveTo(hx(-.5),hy(-.28));x.quadraticCurveTo(hx(0),hy(-.52),hx(.5),hy(-.28));x.quadraticCurveTo(hx(.38),hy(-.8),hx(0),hy(-.8));x.quadraticCurveTo(hx(-.38),hy(-.8),hx(-.5),hy(-.28));x.fill();lips(x,'#140609');
  x.fillStyle='#a5101a';x.beginPath();x.arc(hx(0),hy(-.2),hr(.19),0,T);x.fill();crack(x,r,-.3,.7,-1.4,8,3);grunge(x,S,S,r,90,.25,['50,20,10','20,10,10']);chips(x,r,60,16)},
 bird(x){const r=rng(2);x.fillStyle='#16131a';x.fillRect(0,0,S,S);both(s=>{x.strokeStyle='#c8953c';x.lineWidth=16;x.beginPath();x.arc(hx(s*.33),hy(.15),hr(.21),0,T);x.stroke();stroke(x,[[s*.1,.5],[s*.35,.62],[s*.6,.45]],.02,.006,'#c8953c');stroke(x,[[s*.1,.62],[s*.3,.78],[s*.5,.7]],.015,.005,'#c8953c')});grunge(x,S,S,r,60,.3)}};
// ---------- costumes (cylindrical wrap, u=.5 = front) ----------
function brushStripe(x,r,X,w,h,col){x.fillStyle=col;x.beginPath();const a=[],b=[];for(let i=0;i<=40;i++){const y=i/40*h;a.push([X-w/2+(r()-.5)*w*.22,y]);b.push([X+w/2+(r()-.5)*w*.22,y])}a.concat(b.reverse()).forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.fill()}
const stitch=(x,X,h,c='#cdbf9f')=>{x.strokeStyle=c;x.lineWidth=3;x.setLineDash([15,10]);x.beginPath();x.moveTo(X,0);x.lineTo(X,h);x.stroke();x.setLineDash([])};
function weave(x,w,h,r,a=.10){for(let i=0;i<h;i+=3){x.fillStyle=`rgba(${r()<.5?'0,0,0':'255,240,220'},${r()*a})`;x.fillRect(0,i,w,1.5)}for(let i=0;i<w;i+=3){x.fillStyle=`rgba(${r()<.5?'0,0,0':'255,240,220'},${r()*a})`;x.fillRect(i,0,1.5,h)}}
function dia(x,X,Y,a,b,c){x.fillStyle=c;x.beginPath();x.moveTo(X,Y-b);x.lineTo(X+a,Y);x.lineTo(X,Y+b);x.lineTo(X-a,Y);x.fill()}
const cloth=(base,f,sd=1)=>tex(S,S,(x,w,h)=>{const r=rng(sd);x.fillStyle=base;x.fillRect(0,0,w,h);f(x,w,h,r);grunge(x,w,h,r,120,.28,['0,0,0','20,8,6','120,100,80']);weave(x,w,h,r)});
const TX={
 coat:()=>cloth('#2b2a31',(x,w,h,r)=>{for(const u of[.09,.24,.385,.615,.76,.91]){brushStripe(x,r,u*w,62,h,'#8e0f17');stitch(x,u*w-40,h);stitch(x,u*w+40,h)}
  for(const[a,b,s,q]of[[.312,.34,46,.2],[.688,.44,48,-.2],[.31,.60,40,-.1],[.69,.72,42,.3],[.165,.4,36,0],[.835,.5,36,.4],[.5,.86,0,0],[.0,.35,40,0]]){x.fillStyle='#e6dabd';star(x,a*w,b*h,s,q);x.fill()}
  x.fillStyle='#120d10';x.fillRect(.492*w,0,.016*w,h);for(let i=0;i<24;i++)dia(x,(i+.5)*w/24,h*.03,w/50,h*.075,i%2?'#c08f3a':'#8e0f17');x.fillStyle='#17141a';x.fillRect(0,h*.90,w,h*.1);for(let i=0;i<32;i++)dia(x,(i+.5)*w/32,h*.95,w/64,h*.045,i%2?'#c08f3a':'#8e0f17')},4),
 sleeve:()=>cloth('#2b2a31',(x,w,h,r)=>{for(const u of[.2,.5,.8]){brushStripe(x,r,u*w,95,h,'#8e0f17');stitch(x,u*w-60,h);stitch(x,u*w+60,h)}for(const[a,b]of[[.35,.3],[.65,.55],[.35,.8],[.05,.5]]){x.fillStyle='#e6dabd';star(x,a*w,b*h,48,.2);x.fill()}},6),
 pants:()=>cloth('#232228',(x,w,h,r)=>{for(const u of[.12,.37,.63,.88]){brushStripe(x,r,u*w,80,h,'#7c0d14');stitch(x,u*w-52,h);stitch(x,u*w+52,h)}for(const[a,b]of[[.5,.25],[.5,.7],[.25,.5],[.75,.45]]){x.fillStyle='#e6dabd';star(x,a*w,b*h,44,-.2);x.fill()}},8),
 dress:()=>cloth('#4a0a12',(x,w,h,r)=>{for(let j=0;j<6;j++)for(let i=0;i<16;i++)dia(x,(i+j%2*.5)*w/16,(j+.5)*h/6,w/42,h/18,j%2?'#2a060b':'#6d1220');x.fillStyle='#d9c9a6';x.fillRect(0,h*.93,w,h*.07);for(let i=0;i<40;i++){x.beginPath();x.arc(i*w/40,h*.93,w/80,0,T);x.fill()}},11),
 pierrot:()=>cloth('#d8ccb2',(x,w,h,r)=>{for(let j=0;j<5;j++)for(let i=0;i<10;i++)if((i+j)%2)dia(x,(i+.5)*w/10,(j+.5)*h/5,w/20,h/10,(i*3+j)%4?'#17141a':'#7c0d14')},13),
 robe:()=>cloth('#131117',(x,w,h,r)=>{for(let i=0;i<12;i++){x.strokeStyle='#9b7430';x.lineWidth=5;x.beginPath();x.moveTo((i+.5)*w/12,h);x.quadraticCurveTo((i+.8)*w/12,h*.85,(i+.5)*w/12,h*.72);x.quadraticCurveTo((i+.2)*w/12,h*.85,(i+.5)*w/12,h);x.stroke()}},15)};
const cache={},once=(k,f)=>cache[k]??=f();
export function eyeTex(iris,glow){return tex(512,256,(x,w,h)=>{const r=rng(4);x.fillStyle='#e8dcc4';x.fillRect(0,0,w,h);const X=w*.25,Y=h/2;x.strokeStyle='rgba(150,20,20,.45)';for(let i=0;i<26;i++){const a=r()*T;x.lineWidth=1+r();x.beginPath();x.moveTo(X+Math.cos(a)*60,Y+Math.sin(a)*60);x.quadraticCurveTo(X+Math.cos(a+.2)*48,Y+Math.sin(a+.2)*48,X+Math.cos(a)*36,Y+Math.sin(a)*36);x.stroke()}
 const g=x.createRadialGradient(X,Y,8,X,Y,31);g.addColorStop(0,glow);g.addColorStop(.75,iris);g.addColorStop(1,'#120505');x.fillStyle=g;x.beginPath();x.arc(X,Y,31,0,T);x.fill();for(let i=0;i<40;i++){const a=i/40*T;x.strokeStyle='rgba(20,0,0,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(X+Math.cos(a)*13,Y+Math.sin(a)*13);x.lineTo(X+Math.cos(a)*28,Y+Math.sin(a)*28);x.stroke()}x.fillStyle='#050203';x.beginPath();x.arc(X,Y,13,0,T);x.fill()})}
// ---------- shared geometry ----------
const G={
 ball:()=>new THREE.SphereGeometry(1,20,14),
 up:()=>tube([[0,.02,.02],[-.02,.15,.15],[-.16,.185,.175],[-.38,.15,.15],[-.57,.125,.125],[-.60,.02,.02]],24,.05,2,5),
 lo:()=>tube([[-.05,.02,.02],[-.07,.115,.115],[-.25,.125,.125],[-.46,.15,.15],[-.50,.165,.165],[-.505,.06,.06]],24,.05,5,5),
 cuff:()=>tube([[-.36,.142,.142],[-.39,.175,.175],[-.51,.20,.20],[-.53,.19,.19],[-.51,.12,.12]],24,0,1,4),
 th:()=>tube([[.06,.03,.03],[.03,.17,.17],[-.2,.225,.215],[-.5,.20,.19],[-.82,.165,.16],[-.87,.02,.02]],28,.06,3,6),
 sh:()=>tube([[-.06,.02,.02],[-.09,.15,.15],[-.35,.175,.17],[-.65,.20,.19],[-.80,.235,.225],[-.83,.1,.1]],28,.07,7,6),
 torso:()=>tube([[-.50,.40,.28],[-.47,.60,.45],[-.2,.50,.38],[.12,.37,.28],[.5,.44,.315],[.95,.55,.345],[1.2,.53,.315],[1.36,.33,.235],[1.46,.17,.16],[1.47,.02,.02]],64,.022,3,7),
 fat:()=>tube([[-.5,.3,.25],[-.46,.55,.48],[-.1,.74,.66],[.35,.78,.70],[.8,.66,.52],[1.15,.52,.34],[1.36,.33,.235],[1.46,.17,.16],[1.47,.02,.02]],48,.02,3,6),
 bodice:()=>tube([[-.1,.36,.28],[.15,.29,.22],[.5,.36,.27],[.95,.46,.30],[1.2,.44,.27],[1.38,.24,.18],[1.46,.12,.12],[1.47,.02,.02]],40,.01,3,5),
 skirt:()=>{const g=tube([[-1.75,1.02,.92],[-1.3,.92,.84],[-.7,.70,.62],[-.2,.44,.36],[.08,.32,.25]],96,0,1,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),k=clamp((.05-p.getY(i))/1.8),w=1+.10*k*Math.sin(a*14+Math.sin(a*3)*1.2);p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*w)}g.computeVertexNormals();return g},
 robe:()=>{const g=tube([[-2.0,.85,.75],[-1.2,.70,.60],[-.3,.52,.42],[.5,.50,.38],[1.1,.56,.36],[1.36,.36,.26],[1.5,.2,.18],[1.51,.02,.02]],80,0,1,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),k=clamp((1.0-p.getY(i))/2.4),w=1+.13*k*Math.sin(a*11+Math.sin(a*2)*2);p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*w)}g.computeVertexNormals();return g},
 ruff:()=>{const P=[],I=[],n=220;for(let i=0;i<=n;i++){const a=i/n*T,w=Math.sin(a*22);for(const[r,y]of[[.2,0],[.42,w*.05],[.60,w*.10]])P.push(Math.sin(a)*r,y,Math.cos(a)*r*.92)}for(let i=0;i<n;i++)for(let k=0;k<2;k++){const a=i*3+k;I.push(a,a+1,a+4,a,a+4,a+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g},
 shoe:()=>merge([[new THREE.SphereGeometry(1,24,16),M4(0,-.02,.13,0,0,0,.145,.12,.27)],[new THREE.SphereGeometry(1,20,12),M4(0,.03,-.03,0,0,0,.13,.17,.16)],[new THREE.BoxGeometry(1,1,1),M4(0,-.12,.12,0,0,0,.22,.05,.44)],[new THREE.BoxGeometry(1,1,1),M4(0,-.13,-.08,0,0,0,.2,.08,.14)]]),
 palm:()=>{const g=new THREE.SphereGeometry(1,24,18),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*Math.abs(v)**.62;p.setXYZ(i,f(p.getX(i))*.105*(1-.12*p.getY(i)),f(p.getY(i))*.13-.15,f(p.getZ(i))*.042)}g.computeVertexNormals();return g},
 seg:()=>{const g=new THREE.CapsuleGeometry(.026,.05,4,10);g.translate(0,-.045,0);return g},
 hand:()=>{const L=[[G2('palm'),M4()]];for(let i=0;i<4;i++)for(let k=0;k<3;k++)L.push([G2('seg'),M4((i-1.5)*.056,-.27-k*.072,.01+k*k*.018,-.35*k,0,(i-1.5)*.06,.9)]);for(let k=0;k<2;k++)L.push([G2('seg'),M4(.115+k*.03,-.12-k*.065,.03,-.2,0,.6,1.05)]);return merge(L)},
 epau:()=>{const L=[[new THREE.SphereGeometry(1,24,10,0,T,0,1.5),M4(0,-.02,0,0,0,0,.23,.10,.21)]];for(let i=0;i<30;i++){const a=i/30*T;L.push([new THREE.CylinderGeometry(.012,.016,.13,5),M4(Math.cos(a)*.215,-.075,Math.sin(a)*.195,Math.sin(a)*.12,0,Math.cos(a)*.12)])}return merge(L)},
 collar:()=>tube([[1.34,.20,.18],[1.44,.235,.215],[1.60,.33,.29],[1.61,.315,.275],[1.45,.21,.19]],36,0,1,4),
 buttons:()=>{const L=[];for(const s of[-1,1])for(let i=0;i<4;i++){const y=.22+i*.24,rx=[.40,.46,.53,.54][i],rz=[.295,.32,.34,.335][i],a=s*.25;L.push([new THREE.SphereGeometry(.034,12,8),M4(Math.sin(a)*rx,y,Math.cos(a)*rz+.005,0,0,0,1,1,.6)])}return merge(L)},
 lock:()=>{const c=new THREE.CatmullRomCurve3(Array.from({length:9},(_,i)=>{const u=i/8;return new THREE.Vector3(Math.sin(u*9)*.085*u**.6,u,Math.cos(u*9)*.085*u**.6-.085*u)}));const g=new THREE.TubeGeometry(c,16,.036,5),p=g.attributes.position,v=new THREE.Vector3;for(let i=0;i<p.count;i++){const u=Math.floor(i/6)/16;c.getPointAt(u,v);const k=(1-u*u*.85)*Math.min(1,.25+u*7);p.setXYZ(i,v.x+(p.getX(i)-v.x)*k,v.y+(p.getY(i)-v.y)*k,v.z+(p.getZ(i)-v.z)*k)}g.computeVertexNormals();return g},
 bones:()=>{const L=[[new THREE.CapsuleGeometry(.07,1.1,4,10),M4(0,.65,-.05)],[new THREE.CapsuleGeometry(.05,.75,4,8),M4(0,1.25,0,0,0,1.57)],[new THREE.SphereGeometry(.26,20,14),M4(0,-.05,0,0,0,0,1.1,.7,.8)]];for(let i=0;i<6;i++)L.push([new THREE.TorusGeometry(.3+.03*i-(i>3?.06*(i-3):0),.03,8,28),M4(0,.32+i*.16,.02,1.45,0,0,1.2,.85,1)]);return merge(L)},
 rod:()=>merge([[new THREE.CylinderGeometry(.045,.045,.56,10),M4(0,-.3,0)],[new THREE.CylinderGeometry(.075,.06,.18,12),M4(0,-.16,0)],[new THREE.CylinderGeometry(.075,.06,.1,12),M4(0,-.46,0)]]),
 rodL:()=>merge([[new THREE.CylinderGeometry(.055,.055,.8,10),M4(0,-.42,0)],[new THREE.CylinderGeometry(.1,.07,.3,12),M4(0,-.22,0)],[new THREE.CylinderGeometry(.09,.07,.12,12),M4(0,-.7,0)]]),
 gear:()=>{const s=new THREE.Shape(),n=12;for(let i=0;i<n*4;i++){const a=i/(n*4)*T,r=(i%4<2)?1:.8;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}const h=new THREE.Path();h.absarc(0,0,.4,0,T,true);s.holes.push(h);const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelSize:.03,bevelThickness:.03,bevelSegments:1});return g},
 teeth:()=>{const L=[];for(let i=0;i<9;i++){const a=(i-4)*.112;L.push([new THREE.SphereGeometry(1,10,8),M4(Math.sin(a)*.5,0,Math.cos(a)*.5+.17,0,a,0,.036,.052,.026)])}return merge(L)},
};
export const G2=k=>once('g'+k,G[k]);
export const faceTex=()=>FT('fitil');export const paintOf=k=>FT(k);
const TT=k=>once('t'+k,TX[k]),FT=k=>once('f'+k,()=>tex(S*2,S*2,x=>{x.scale(2,2);FACES[k](x)}));
const M=(k,o)=>once('m'+k,()=>mat(typeof o==='function'?o():o));
// ---------- pose helpers ----------
export const P0={x:0,y:0,z:0,rx:0,ry:0,rz:0,sp:[0,0,0],hd:[0,0,0],aL:[.18,.08,0,.25],aR:[.18,.08,0,.25],lL:[.05,0,.06],lR:[.05,0,.06],hL:[0,0,0],hR:[0,0,0],cL:.25,cR:.25,jaw:0,smile:0,lid:.0,eye:[0,0],brow:0};
export const pose=(o={},b=P0)=>({...b,...o});
export function mix(a,b,k){if(typeof a==='number')return a+(b-a)*k;if(Array.isArray(a))return a.map((v,i)=>mix(v,b[i],k));const o={};for(const q in a)o[q]=mix(a[q],b[q]??a[q],k);return o}
export const add=(a,b)=>{const o={...a};for(const k in b)o[k]=Array.isArray(b[k])?a[k].map((v,i)=>v+b[k][i]):a[k]+b[k];return o};
export class Puppet{
 constructor(kind,heads,masks,lo=false,seed=1){
  this.kind=kind;const r=rng(seed*77+5),hero=kind==='fitil',g=this.g=new THREE.Group(),J=this.J={};this.seed=seed;
  const HK={fitil:'hero',doll:'doll',clown:'clown',mech:'mech',bird:'bird',cloak:'bird',cloak2:'bird'}[kind];
  this.morph={uSmile:{value:0},uBrow:{value:0}};this.sway={uSway:{value:new THREE.Vector3},uT:{value:0}};
  const wood=M('wood',{color:0xc48a58,wood:1.6,roughness:.42}),dark=M('dwood',{color:0x8a5230,wood:.22,roughness:.38}),gold=M('gold',{color:C.gold,metalness:1,roughness:.28,dirt:.6}),porc=M('porc',{color:0xeee4d4,roughness:.18,dirt:.15}),steel=M('steel',{color:0x8c6a3a,metalness:1,roughness:.35,dirt:.8});
  const white=M('white',{color:0xd8ccb2,roughness:.7});
  const cl=(k)=>M('c'+k,()=>({map:TT(k),roughness:.78,dirt:.2,side:THREE.DoubleSide}));
  const set={fitil:{t:'torso',tm:cl('coat'),a:cl('sleeve'),l:cl('pants'),skin:wood,joint:dark,hand:wood,shoe:dark},doll:{t:'bodice',tm:cl('dress'),a:cl('dress'),l:white,skin:porc,joint:gold,hand:porc,shoe:M('blk',{color:0x141015,roughness:.25})},clown:{t:'fat',tm:cl('pierrot'),a:cl('pierrot'),l:cl('pierrot'),skin:white,joint:dark,hand:white,shoe:M('rsh',{color:0x6d0d13,roughness:.3})},mech:{t:'bones',tm:steel,a:steel,l:steel,skin:steel,joint:gold,hand:steel,shoe:gold},bird:{t:'robe',tm:cl('robe'),a:cl('robe'),l:null,skin:dark,joint:gold,hand:dark},cloak:{t:'robe',tm:cl('robe'),a:cl('robe'),l:null,skin:dark,joint:gold,hand:porc},cloak2:{t:'robe',tm:cl('dress'),a:cl('robe'),l:null,skin:dark,joint:gold,hand:dark}}[kind];
  J.pelvis=grp(g,0,2.12,0);J.spine=grp(J.pelvis);mesh(G2(set.t),set.tm,J.spine);
  if(hero){mesh(G2('collar'),M('collar',{color:0x5c0a10,roughness:.6,side:THREE.DoubleSide}),J.spine);mesh(G2('buttons'),gold,J.spine)}
  if(kind==='clown'||kind==='doll'){const f=mesh(G2('ruff'),M('ruff',{color:kind==='x'?0:0xdccfb4,roughness:.8,side:THREE.DoubleSide}),J.spine);f.position.y=1.42;if(kind==='clown')for(let i=0;i<3;i++){const b=mesh(G2('ball'),M('pom',{color:0x7c0d14,roughness:.95}),J.spine);b.position.set(0,.1+i*.36,[.70,.70,.55][i]);b.scale.setScalar(.095)}}
  if(kind==='doll')mesh(G2('skirt'),cl('dress'),J.pelvis);
  if(kind==='mech'){this.gears=[];for(const[x,y,s]of[[0,.85,.21],[.24,.62,.14],[-.2,.56,.12]]){const q=mesh(G2('gear'),gold,J.spine);q.position.set(x,y,.27);q.scale.setScalar(s);this.gears.push(q)}}
  // head
  J.neck=grp(J.spine,0,1.48,0);{const n=mesh(G2('ball'),set.joint,J.neck);n.scale.set(.13,.15,.13)}
  J.head=grp(J.neck,0,.06,0);const H=J.hs=grp(J.head,0,.66,0);const hs=hero?.70:.66;H.scale.setScalar(hs);
  const cloak=kind.startsWith('cloak'),hd=heads[HK+(lo?'_lo':'')];
  if(!cloak){const metal=kind==='mech';const hm=mat({color:hero?0xcf9a6a:kind==='doll'?0xeee4d4:kind==='clown'?0xd9cdb6:kind==='bird'?0x1b1820:0xa77c3a,wood:hero||kind==='clown'?1.35:0,face:metal?null:FT(kind),ao:1,morph:kind==='bird'?null:this.morph,roughness:{fitil:.40,doll:.14,clown:.5,mech:.3,bird:.35}[kind],metalness:metal?1:kind==='bird'?.3:0,dirt:metal?.8:.1});
   mesh(hd.head,hm,H);if(hd.jaw){J.jaw=grp(H,0,-.2,0);const j=mesh(hd.jaw,hm,J.jaw);j.position.y=.2;const tm=M('teeth',{color:0xe0cf9e,roughness:.25,dirt:.5});const a=mesh(G2('teeth'),tm,H);a.position.set(0,-.55,-.015);const b=mesh(G2('teeth'),tm,J.jaw);b.position.set(0,-.385,-.035);b.scale.set(.93,.9,.97);
    if(hero){const t=mesh(G2('ball'),gold,H);t.position.set(.067,-.55,.652);t.scale.set(.038,.054,.028)}
    const m=mesh(G2('ball'),M('throat',{color:0x1a0305,roughness:.9}),H);m.position.set(0,-.4,.18);m.scale.set(.36,.36,.3)}
   const em=M('eye'+kind,()=>{const t={fitil:eyeTex('#a30d0d','#ff8a2a'),doll:eyeTex('#1d3a4a','#6fa9b8'),clown:eyeTex('#5a4a10','#e0c040'),mech:eyeTex('#d02010','#ffb080'),bird:eyeTex('#b07010','#ffd070')}[kind];return{map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:hero?.10:kind==='mech'?.5:.06,roughness:.06,dirt:0}});
   J.eyes=[];J.lids=[];for(const s of[-1,1]){const bx=kind==='bird'?.33:.275,e=grp(H,s*bx,kind==='bird'?.13:.05,kind==='bird'?.58:.52);const q=mesh(once('ge',()=>new THREE.SphereGeometry(.183,28,20)),em,e);J.eyes.push(q);
    if(kind!=='bird'&&kind!=='mech'){const lg=once('gl',()=>new THREE.SphereGeometry(.200,28,12,0,T,0,Math.PI/2)),lm=M('lid'+kind,{color:hero?0x5a1512:kind==='doll'?0x3a2a34:0x7e0d14,roughness:.4,side:THREE.DoubleSide});const u=grp(e),d=grp(e);mesh(lg,lm,u);mesh(lg,lm,d).rotation.x=Math.PI;d.rotation.x=.42;J.lids.push(u)}}
   if(hero||kind==='doll')for(const s of[-1,1]){const b=mesh(G2('ball'),gold,H);b.position.set(s*.79,-.24,-.04);b.scale.setScalar(hero?.05:.07)}
  }else{ // hooded performer wearing a mask cut from the supplied concert photos
   const k=kind==='cloak'?0:1,m=mesh(masks[k].geo,masks[k].mat,H);m.scale.setScalar(1.12);m.position.set(0,-.02,.18);
   const hood=mesh(once('hood',()=>{const g=new THREE.SphereGeometry(1.08,36,24,0,T,0,2.5),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*.95,y*1.12+.1-Math.max(0,-z)*.1,z>.42?.42+(z-.42)*.06-Math.abs(y)*.05:z*1.05)}g.computeVertexNormals();return g}),M('hood'+k,{color:k?0x2e060b:0x100e13,roughness:.9,side:THREE.DoubleSide}),H);hood.position.z=-.12}
  if(hero||kind==='clown'){const n=hero?(lo?260:760):110,im=new THREE.InstancedMesh(G2('lock'),mat({color:0xffffff,roughness:.55,sway:this.sway,dirt:.1}),n);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;const c=new THREE.Color,up=new THREE.Vector3(0,1,0),q=new THREE.Quaternion,q2=new THREE.Quaternion;
   for(let i=0;i<n;){let a=r()*T,h=1-r()*1.35,d;if(hero)d=new THREE.Vector3(Math.cos(a)*Math.sqrt(Math.max(0,1-h*h)),h,Math.sin(a)*Math.sqrt(Math.max(0,1-h*h)));else{const s=i%2?1:-1;d=new THREE.Vector3(s,.25+(r()-.5)*.9,(r()-.5)*1.1-.15).normalize()}
    if(hero&&d.z>.18&&d.y<.70-.10*Math.abs(d.x))continue;if(hero&&d.z>-.1&&d.y<.0)continue;if(hero&&d.y<-.32)continue;
    const b=new THREE.Vector3(d.x*.60,.25+d.y*.655,-.12+d.z*.67),dir=d.clone().add(new THREE.Vector3((r()-.5)*1.1,(r()-.35)*.9,(r()-.5)*1.1)).normalize();q.setFromUnitVectors(up,dir);q2.setFromAxisAngle(up,r()*T);q.multiply(q2);const L=hero?.34+r()*.40:.3+r()*.3,w=hero?.85+r()*.6:.8;
    im.setMatrixAt(i,new THREE.Matrix4().compose(b,q,new THREE.Vector3(w,L,w)));const v=.5+r()*.8;c.setRGB(hero?.72*v:.16*v,hero?.022*v*(.6+r()):.012*v,hero?.014*v:.03*v);im.setColorAt(i,c);i++}
   H.add(im);if(hero){const cap=mesh(new THREE.SphereGeometry(1,28,16,0,T,0,1.75),M('cap',{color:0x3a0406,roughness:.9}),H);cap.scale.set(.735,.785,.79);cap.position.set(0,.28,-.17);cap.rotation.x=-.42}
   if(kind==='clown'){const h=mesh(once('cone',()=>tube([[0,.42,.42],[.05,.40,.40],[.6,.17,.17],[1.15,.02,.02]],28,0,1,4)),cl('dress'),H);h.position.set(.16,.93,-.12);h.rotation.z=-.22;const b=mesh(G2('ball'),gold,H);b.position.set(.42,2.03,-.12);b.scale.setScalar(.1)}}
  if(kind==='doll'){const hm=M('dhair',{color:0x120c10,roughness:.35});const c=mesh(new THREE.SphereGeometry(1,28,16,0,T,0,1.62),hm,H);c.scale.set(.80,.83,.86);c.position.set(0,.27,-.16);c.rotation.x=-.5;for(const s of[-1,1])for(let i=0;i<5;i++){const b=mesh(G2('ball'),hm,H);b.position.set(s*(.76-.02*i),.12-i*.2,-.12);b.scale.set(.15-.012*i,.12,.15-.012*i)}const b=mesh(G2('ball'),hm,H);b.position.set(0,1.18,-.3);b.scale.set(.33,.28,.33);const f=mesh(G2('gear'),M('bow',{color:0x7c0d14}),H);f.position.set(.4,.88,.22);f.scale.set(.16,.16,.3)}
  if(kind==='bird'){const h=mesh(once('hat',()=>tube([[.0,1.25,1.2],[.04,1.22,1.17],[.10,.72,.74],[.5,.66,.68],[.75,.72,.74],[.77,.02,.02]],40,0,1,4)),cl('robe'),H);h.position.set(0,.68,-.12);h.rotation.x=-.12}
  // limbs
  const sx=kind==='clown'?.62:.57,metal=kind==='mech';J.a={},J.l={};
  for(const[k,s]of[['L',-1],['R',1]]){const A={};A.sh=grp(J.spine,s*sx,1.2,0);{const b=mesh(G2('ball'),set.joint,A.sh);b.scale.setScalar(.135)}A.sh.rotation.order='ZXY';mesh(G2(metal?'rod':'up'),set.a,A.sh);if(hero){const e=mesh(G2('epau'),gold,J.spine);e.position.set(s*.52,1.35,0);e.rotation.z=-s*.28}
   A.el=grp(A.sh,0,-.68,0);{const b=mesh(G2('ball'),set.joint,A.el);b.scale.setScalar(.105);if(hero)for(const q of[-1,1]){const n=mesh(G2('ball'),gold,A.el);n.position.x=q*.1;n.scale.set(.022,.045,.045)}}mesh(G2(metal?'rod':'lo'),set.a,A.el);if(!metal)mesh(G2('cuff'),hero?M('collar'):gold,A.el);
   A.wr=grp(A.el,0,-.60,0);{const b=mesh(G2('ball'),set.joint,A.wr);b.scale.setScalar(.062)}const hsz=grp(A.wr);hsz.scale.set(s*1.28,1.28,1.28);
   if(hero&&!lo){mesh(G2('palm'),set.hand,hsz);A.f=[];for(let i=0;i<5;i++){const th=i===4,f=[];let p=grp(hsz,th?-.10:(i-1.5)*.057,th?-.10:-.27-(i===1||i===2?.012:0),th?.02:0);p.rotation.order='ZXY';p.rotation.z=th?-.75:(i-1.5)*.07;for(let q=0;q<(th?2:3);q++){const c=q?grp(f[q-1],0,-.092*(i===3?.85:1),0):p;const b=mesh(G2('ball'),dark,c);b.scale.setScalar(.029);mesh(G2('seg'),set.hand,c).scale.set(1,i===3?.85:1,1);f.push(c)}A.f.push(f)}
     // tattoo rings on fingers and hand
     const tk=M('ink',{color:0x1a0d0f,roughness:.5});for(const i of[0,2]){const t=mesh(once('ring',()=>new THREE.TorusGeometry(.0265,.0035,6,18)),tk,A.f[i][0]);t.rotation.x=Math.PI/2;t.position.y=-.045}
     for(const z of[1,-1]){const q=mesh(once('hst',()=>{const s=new THREE.Shape();for(let i=0;i<8;i++){const a=i*Math.PI/4+.2,q=i%2?.018:.055;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}return new THREE.ShapeGeometry(s)}),tk,hsz);q.position.set(0,-.15,z*.0445);if(z<0)q.rotation.y=Math.PI}
   }else mesh(G2('hand'),set.hand,hsz);
   J.a[k]=A;const L={};if(set.l){L.hp=grp(J.pelvis,s*.24,-.06,0);L.hp.rotation.order='ZXY';mesh(G2(metal?'rodL':'th'),set.l,L.hp);L.kn=grp(L.hp,0,-.94,0);{const b=mesh(G2('ball'),set.joint,L.kn);b.scale.setScalar(.135);if(hero)for(const q of[-1,1]){const n=mesh(G2('ball'),gold,L.kn);n.position.x=q*.13;n.scale.set(.024,.055,.055)}}mesh(G2(metal?'rodL':'sh'),set.l,L.kn);L.ft=grp(L.kn,0,-.93,0);mesh(G2('shoe'),set.shoe,L.ft);J.l[k]=L}}
  this.anchors=[[J.a.L.wr,[0,-.05,0]],[J.a.R.wr,[0,-.05,0]],[H,[-.6,.6,-.1]],[H,[.6,.6,-.1]],[J.spine,[-.5,1.3,-.1]],[J.spine,[.5,1.3,-.1]],[J.a.L.el,[0,0,-.1]],[J.a.R.el,[0,0,-.1]]];if(set.l&&kind!=='doll')this.anchors.push([J.l.L.kn,[0,.05,.13]],[J.l.R.kn,[0,.05,.13]]);
 }
 set(p,t=0){const J=this.J;this.g.position.set(p.x,p.y,p.z);this.g.rotation.set(p.rx,p.ry,p.rz,'YXZ');J.spine.rotation.set(...p.sp,'YXZ');J.neck.rotation.set(p.hd[0]*.3,p.hd[1]*.2,p.hd[2]*.3);J.head.rotation.set(p.hd[0]*.7,p.hd[1]*.8,p.hd[2]*.7,'YXZ');
  for(const[k,s]of[['L',-1],['R',1]]){const a=p['a'+k],A=J.a[k];A.sh.rotation.set(-a[1],s*a[2],s*a[0]);A.el.rotation.x=-a[3];const h=p['h'+k];A.wr.rotation.set(-h[0],s*h[1],s*h[2],'YXZ');
   if(A.f)A.f.forEach((f,i)=>{const c=clamp((Array.isArray(p['c'+k])?p['c'+k][i]:p['c'+k])),q=c*1.45;if(i===4){f[0].rotation.x=-.25-q*.5;f[0].rotation.z=-.75+c*.55;f[1].rotation.x=-q*.6}else{f[0].rotation.x=-q*.9;f[1].rotation.x=-q*1.05;f[2].rotation.x=-q*.7}});
   const l=p['l'+k],L=J.l[k];if(L){L.hp.rotation.set(-l[1],0,s*l[0]);L.kn.rotation.x=l[2];L.ft.rotation.x=l[3]??(clamp(p.y*.5,0,.5))}}
  if(J.jaw){J.jaw.rotation.x=p.jaw*.30;J.jaw.position.y=-.2-p.jaw*.04}this.morph.uSmile.value=p.smile;this.morph.uBrow.value=p.brow;
  J.eyes?.forEach(e=>e.rotation.set(-p.eye[1],p.eye[0],0));J.lids?.forEach(l=>l.rotation.x=lerp(-.42,1.02,p.lid));
  this.sway.uT.value=t;const w=this.last?(p.hd[1]+p.ry-this.last)*1.2:0;this.last=p.hd[1]+p.ry;this.sway.uSway.value.set(clamp(-w-p.hd[2]*.3,-.5,.5),0,.05);
  if(this.gears)this.gears.forEach((g,i)=>g.rotation.z=(i%2?-1:1)*t*(2+i*.8));this.p=p}
}
