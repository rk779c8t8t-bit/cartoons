// Character sheet and rig test shots.
import * as THREE from 'three';
import {pose,mix,P0} from './puppet.js';
import {light} from './film.js';
export const SHEETS={
 hero(ctx,i){const {hero,cam,sets}=ctx;sets.show([]);sets.crowd([]);ctx.scene.background=new THREE.Color(0x0b080a);hero.g.visible=true;
  const V=[[0,'FRONT'],[.8,'3/4'],[1.57,'SIDE'],[3.14,'BACK'],[0,'FACE'],[.55,'GRIN'],[0,'ASLEEP'],[0,'HAND']][i];
  let p=pose({ry:V[0],aL:[.42,.05,.2,.25],aR:[.42,.05,.2,.25],smile:i===5?1:.15,jaw:i===5?.35:0,lid:i===6?1:.12,brow:i===5?.8:0});
  if(i===7)p=pose({aR:[2.35,.25,0,1.0],aL:[.4,0,0,.3],cR:[.05,.1,.75,.9,.1],hR:[0,0,-.2],smile:.6,hd:[0,.4,.1],eye:[.3,.1]});
  hero.set(p,0);light(ctx,{key:[-5,9,9,3.4,0xffe2c0],aim:[0,3,0],fill:[4,3,10,.7,0xffd0b0],rimL:[-7,6,-6,4,0xff2412],rimR:[7,7,-6,3.5,0xcfdcff],env:.55});
  cam.fov=i<4?24:22;cam.up.set(0,1,0);if(i<4){cam.position.set(0,3.1,15);cam.lookAt(0,2.65,0)}else if(i===7){cam.position.set(1.0,4.4,5.8);cam.lookAt(1.0,4.35,0)}else{cam.position.set(0,4.45,6.2);cam.lookAt(0,4.38,0)}cam.updateProjectionMatrix();
  return{label:V[1],grain:.02,vig:.4,vhs:0,foc:[8,0]}},
 cast(ctx,i){const {cam,sets,hero}=ctx;sets.show([]);hero.g.visible=false;ctx.scene.background=new THREE.Color(0x0b080a);
  const k=['doll','clown','mech','bird','cloak','cloak2'][i];sets.crowd([[k,pose({ry:.25,aL:[.5,.1,0,.4],aR:[.9,.2,0,.9],smile:.6,jaw:.2})]]);
  light(ctx,{key:[-5,9,9,3.4,0xffe2c0],aim:[0,3,0],fill:[4,3,10,.7,0xffd0b0],rimL:[-7,6,-6,4,0xff2412],rimR:[7,7,-6,3.5,0xcfdcff],env:.55});
  cam.fov=24;cam.up.set(0,1,0);cam.position.set(0,3.2,16);cam.lookAt(0,2.9,0);cam.updateProjectionMatrix();return{grain:.02,vig:.4,vhs:0}}
};
