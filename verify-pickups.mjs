import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld,LEVELS} from './dist/world.js';
import {observerPosition,STAGES,FLOOR_HEIGHT,mapFootprint,viewFov,LOOK_AT} from './dist/stages.js';
import {setWorldFloor} from './dist/citadel.js';
import {getSupplies} from './dist/supplies.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const ray=new T.Raycaster(),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};let failures=[];
for(let i=0;i<12;i++){
 const w=createWorld(i);w.group.updateMatrixWorld(true);assert.equal(w.pickups.length,getSupplies(i).length);
 for(const p of w.pickups){
  setWorldFloor(w,p.floor);const cam=observerPosition(i,p.floor);let hits=0;
  p.group.traverse(m=>{if(!m.isMesh)return;const attr=m.geometry.getAttribute('position');for(let j=0;j<attr.count;j+=Math.max(1,Math.floor(attr.count/12))){const v=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,j));ray.set(cam,v.sub(cam).normalize());const hit=ray.intersectObject(w.group,true).find(h=>visible(h.object));if(hit?.object.userData.pickup===p)hits++;}});
  if(hits<5)failures.push({map:i,id:p.id,floor:p.floor,hits,position:p.position});
 }
 if(i===6){
  assert.equal(w.floors.length,2);assert.equal(STAGES[6].maxZoom,10);assert(STAGES[6].width*STAGES[6].depth>STAGES[5].width*STAGES[5].depth);
  assert.equal(w.floors[1].group.position.y-w.floors[0].group.position.y,FLOOR_HEIGHT);
  for(let f=0;f<2;f++){
   setWorldFloor(w,f);assert(w.floors[f].group.visible);assert(!w.floors[1-f].group.visible);
   const targets=w.targets.filter(a=>a.floor===f);assert.equal(targets.length,24);assert.equal(new Set(targets.map(a=>a.type)).size,12);
   assert(w.pickups.filter(p=>p.floor===f).length>=5);assert(w.floors[f].group.userData.districts.length>=8);
   for(const [name,check]of Object.entries({left:p=>p.x<-35,right:p=>p.x>35,rear:p=>p.z>65,front:p=>p.z<-10})){
    const angle=Math.atan2(23,37);assert(targets.some(a=>{const p=a.group.position;return check({x:p.x*Math.cos(angle)-p.z*Math.sin(angle),z:-p.x*Math.sin(angle)-p.z*Math.cos(angle)});}),`Floor ${f} has no ${name} targets`);
   }
   const c=new T.PerspectiveCamera(viewFov(6,16/9),16/9,.1,350);c.position.copy(observerPosition(6,f));c.lookAt(LOOK_AT.clone().add(new T.Vector3(0,f*FLOOR_HEIGHT,0)));c.updateMatrixWorld();
   assert(targets.filter(a=>{const p=a.group.localToWorld(a.focus.clone()).project(c);return Math.abs(p.x)>1||Math.abs(p.y)>1;}).length>=8,'Each deck needs substantial offscreen search');
  }
 }
 console.log(`${w.config.name}: ${w.pickups.length} pickups checked`);disposeWorld(w);
}
assert.deepEqual(failures,[],'Every loot box must have an unobstructed clickable surface');
console.log('PASS: All pickups accessible; final map has two separate large 24-target decks, distinct districts, supplies and 10x zoom.');
