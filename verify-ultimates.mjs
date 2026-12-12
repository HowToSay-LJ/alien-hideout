import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {LEVELS,createWorld,disposeWorld} from './dist/world.js';
import {setWorldFloor,moveCitadelGuest} from './dist/citadel.js';
import {observerPosition,CENTER_YAW,PAN_LIMIT} from './dist/stages.js';
import {getSupplies,newSupplySeed} from './dist/supplies.js';
import {ultimateSupplySites} from './dist/ultimate-layouts.js';
import {LOADOUTS,freshMission,restoreMission,remaining,collectSupply,spendResource,resolveMission} from './dist/mission.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const ray=new T.Raycaster(),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
const failures=[];
function checkSlots(w,level){
 for(let shift=0;shift<6;shift++){
  for(const a of w.targets)moveCitadelGuest(a,(a.id%3+shift)%6);w.group.updateMatrixWorld(true);
  for(const a of w.targets){setWorldFloor(w,a.floor);const origin=observerPosition(level,a.floor),objects=w.floors[a.floor].group;let body=0,clues=0;
   const dir=a.group.localToWorld(a.focus.clone()).sub(origin).normalize();assert(Math.abs(Math.atan2(dir.x,-dir.z)-CENTER_YAW)<=PAN_LIMIT);assert(Math.asin(dir.y)>=-1.15&&Math.asin(dir.y)<=.12);
   for(const m of [...a.clueMeshes,...a.parts.filter(m=>!m.userData.clue)]){const attr=m.geometry.attributes.position;for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/14))){const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,p.sub(origin).normalize());const hit=ray.intersectObject(objects,true).find(h=>visible(h.object));if(hit?.object.userData.alien===a){body++;if(hit.object.userData.clue)clues++;}if(body>=8&&clues>=3)break;}if(body>=8&&clues>=3)break;}
   if(body<8||clues<3)failures.push({level,id:a.id,floor:a.floor,district:a.landmark,slot:a.slot,body,clues});
  }
 }
}

for(const level of [7,8]){
 const config=LEVELS[level];assert.equal(LOADOUTS[level].seconds,600);assert.equal(LOADOUTS[level].hints,2);assert.equal(LOADOUTS[level].ammo,config.count+12);assert.equal(config.floors,level===7?2:3);assert.equal(config.maxZoom,10);
 let previous=0;for(let i=0;i<100;i++){const seed=newSupplySeed(previous,level);assert.notEqual(getSupplies(level,seed).length,getSupplies(level,previous).length);previous=seed;}
 const covered=new Set(),seeds=[];
 for(let s=1;s<=1000;s++){
  const seed=(Math.imul(s,2654435761)>>>0)||1,supplies=getSupplies(level,seed);assert.equal(new Set(supplies.map(p=>p.id)).size,supplies.length);
  assert(supplies.length>=15&&supplies.length<=20);
  for(let floor=0;floor<config.floors;floor++){const on=supplies.filter(p=>p.floor===floor);assert(on.length>=Math.floor(supplies.length/config.floors)&&on.length<=Math.ceil(supplies.length/config.floors));assert(on.some(p=>p.kind==='radar'));assert(on.some(p=>p.kind==='thermal'));}
  const keys=supplies.map(p=>p.id+':'+p.kind);if(keys.some(k=>!covered.has(k))){seeds.push(seed);keys.forEach(k=>covered.add(k));}
 }
 assert.equal(covered.size,config.floors*ultimateSupplySites(level,0).length*2);
 const r=freshMission(level,[],123,previous);r.floor=config.floors-1;r.timeLeft=513.25;
 const loot=getSupplies(level,r.supplySeed).find(p=>p.floor===r.floor&&p.kind==='thermal');assert(collectSupply(level,r,loot.id));assert(spendResource(level,r,'thermal'));assert.equal(r.hints,0);assert.equal(r.shots,0);assert.deepEqual(restoreMission(level,config.count,structuredClone(r)),r);
 const cross=freshMission(level,Array.from({length:30},(_,i)=>i));cross.shots=LOADOUTS[level].ammo-(config.count-30)+1;assert.equal(resolveMission(level,cross,config.count),'lost');
 const w=createWorld(level,123,0);w.group.updateMatrixWorld(true);
 for(let f=0;f<config.floors;f++){const ts=w.targets.filter(a=>a.floor===f);assert.equal(ts.length,30);assert.equal(new Set(ts.map(a=>a.type)).size,12);assert.equal(w.floors[f].group.userData.districts.length,10);}
 checkSlots(w,level);
 disposeWorld(w);
 // Greedy seeds cover every possible box location AND both tool types.
 for(const seed of seeds){const world=createWorld(level,seed,seed);world.group.updateMatrixWorld(true);checkSlots(world,level);
  for(const p of world.pickups){setWorldFloor(world,p.floor);const origin=observerPosition(level,p.floor),objects=world.floors[p.floor].group;let hits=0;
   p.group.traverse(m=>{if(!m.isMesh||hits>=5)return;const attr=m.geometry.attributes.position;for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/12))){const v=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,v.sub(origin).normalize());if(ray.intersectObject(objects,true).find(h=>visible(h.object))?.object.userData.pickup===p)hits++;if(hits>=5)break;}});
   if(hits<5)failures.push({level,pickup:p.id,kind:p.kind,hits});
  }disposeWorld(world);
 }
 console.log(`${config.name}: ${config.count*6} alien slots; ${covered.size} supply-site/type pairs; saved floor ${r.floor+1}; ${seeds.length} layouts checked`);
}
console.log(JSON.stringify(failures));assert.deepEqual(failures,[]);
console.log('PASS: Growing ultimate maps; shared budgets; all 900 alien-slot combinations; all 130 supply variants; three-floor resume and cross-floor loss.');
