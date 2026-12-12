import {getSupplies} from './dist/supplies.js';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {setWorldFloor,moveCitadelGuest} from './dist/citadel.js';
import {observerPosition,CENTER_YAW,PAN_LIMIT} from './dist/stages.js';
import {districtSlots,newLayoutSeed} from './dist/challenge.js';
import {freshMission,restoreMission,LOADOUTS,remaining} from './dist/mission.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const seeds=[1,42,1234,4294967295],layouts=seeds.map(s=>Array.from({length:16},(_,d)=>districtSlots(s,d)));
assert.equal(new Set(layouts.map(JSON.stringify)).size,seeds.length);
for(const seed of seeds)for(let d=0;d<16;d++){const slots=districtSlots(seed,d);assert.equal(new Set(slots).size,3);assert.deepEqual(slots,districtSlots(seed,d));}
const fresh=freshMission(6);assert(fresh.layoutSeed>0);assert.notEqual(newLayoutSeed(fresh.layoutSeed),fresh.layoutSeed);
fresh.floor=1;fresh.found=[0,27];fresh.timeLeft=522;fresh.shots=3;fresh.picked=getSupplies(6,fresh.supplySeed).filter(p=>p.kind==='radar').slice(0,2).map(p=>p.id);fresh.items.radar=1;
assert.deepEqual(restoreMission(6,48,structuredClone(fresh)),fresh);
const old=restoreMission(6,48,{rulesVersion:2,found:[2,26],shots:4,hints:1,timeLeft:900,floor:1,picked:['6-0'],items:{radar:0,thermal:0}});
assert.equal(old.layoutSeed,0);assert.deepEqual(old.found,[2,26]);assert.equal(old.timeLeft,600);assert.equal(remaining(6,old).ammo,56);
assert.deepEqual(LOADOUTS[6],{seconds:600,ammo:60,hints:2,radar:6,thermal:4});
// Current AWP audio and creature voices are covered by verify-sniper.mjs.
const w=createWorld(6),ray=new T.Raycaster(),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;},failures=[];
// Rotate every specimen through all six authored positions. Every combination
// must leave a hittable body and an exposed physical clue on its actual floor.
for(let shift=0;shift<6;shift++){
 for(const a of w.targets)moveCitadelGuest(a,(a.id%3+shift)%6);
 w.group.updateMatrixWorld(true);
 for(let floor=0;floor<2;floor++){
  setWorldFloor(w,floor);const origin=observerPosition(6,floor),objects=w.floors[floor].group;
  for(const a of w.targets.filter(a=>a.floor===floor)){
   const aim=a.group.localToWorld(a.focus.clone()).sub(origin).normalize();
   assert(Math.abs(Math.atan2(aim.x,-aim.z)-CENTER_YAW)<=PAN_LIMIT,'Every slot must be reachable by the fixed camera');
   assert(Math.asin(aim.y)>=-1.15&&Math.asin(aim.y)<=.12);
   let body=0,clues=0;
   for(const m of [...a.clueMeshes,...a.parts.filter(m=>!m.userData.clue)]){
    const attr=m.geometry.getAttribute('position');
    for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/14))){
     const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,p.sub(origin).normalize());
     const hit=ray.intersectObject(objects,true).find(h=>visible(h.object));
     if(hit?.object.userData.alien===a){body++;if(hit.object.userData.clue)clues++;}
     if(body>=8&&clues>=3)break;
    }
    if(body>=8&&clues>=3)break;
   }
   if(body<8||clues<3)failures.push({id:a.id,district:a.landmark,slot:a.slot,body,clues});
  }
  for(const p of w.pickups.filter(p=>p.floor===floor)){
   let hits=0;p.group.traverse(m=>{if(!m.isMesh||hits>=5)return;const attr=m.geometry.getAttribute('position');for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/12))){const v=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,v.sub(origin).normalize());if(ray.intersectObject(objects,true).find(h=>visible(h.object))?.object.userData.pickup===p)hits++;if(hits>=5)break;}});
   if(hits<5)failures.push({pickup:p.id,shift,hits});
  }
 }
 console.log('Checked placement rotation '+shift);
}
disposeWorld(w);console.log(JSON.stringify(failures));assert.deepEqual(failures,[],'Every random slot must remain hittable, with exposed clues and accessible supplies');
console.log('PASS: Seeded random layouts, saved/resumed layout, tighter mission and all 288 alien-slot combinations.');
