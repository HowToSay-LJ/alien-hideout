import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {FINALE_COUNTS,FINALE_OFFSETS,FINALE_TOTAL,canEnterFinaleFloor,enterFinaleFloor,floorCleared} from './dist/finale.js';
import {LOADOUTS,freshMission,restoreMission,remaining,spendResource,resolveMission,collectSupply,advanceTime} from './dist/mission.js';
import {getSupplies,newSupplySeed} from './dist/supplies.js';
import {LEVELS,createWorld,disposeWorld} from './dist/world.js';
import {observerPosition} from './dist/stages.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
assert.equal(LEVELS.length,13);assert.equal(FINALE_TOTAL,202);assert.equal(LOADOUTS[12].ammo,276);assert.equal(LOADOUTS[12].seconds,1800);assert.equal(LOADOUTS[12].hints,14);
const sizes=new Set();for(let n=1;n<=1000;n++){const seed=Math.imul(n,15485863)>>>0;
 const specs=getSupplies(12,seed);sizes.add(specs.length);assert(specs.length>=20&&specs.length<=30);assert.equal(new Set(specs.map(p=>p.id)).size,specs.length);
 for(let f=0;f<12;f++)assert(specs.some(p=>p.floor===f));assert(specs.some(p=>p.kind==='radar'));assert(specs.some(p=>p.kind==='thermal'));
 assert.deepEqual(getSupplies(12,seed),specs);assert.notEqual(getSupplies(12,newSupplySeed(seed,12)).length,specs.length);
}assert.equal(sizes.size,11);
const r=freshMission(12,[],101,202);assert.deepEqual(remaining(12,r),{ammo:276,hints:14,radar:0,thermal:0});assert(!enterFinaleFloor(r,9,276));
const boxes=getSupplies(12,r.supplySeed);assert(!collectSupply(12,r,boxes.find(p=>p.floor===11).id));
for(let floor=0;floor<12;floor++){
 assert(enterFinaleFloor(r,floor,276));for(let f=0;f<12;f++)assert.equal(canEnterFinaleFloor(r,f),f<9||floor>=9);
 for(const p of boxes.filter(p=>p.floor===floor)){assert(collectSupply(12,r,p.id));assert(!collectSupply(12,r,p.id));assert(spendResource(12,r,p.kind));}
 assert.equal(r.hints,0,'Search tools must not count as hints');
 if(floor===0)for(let i=0;i<20;i++){spendResource(12,r,'shot');assert.equal(resolveMission(12,r,202),'active');}
 if(floor===9){assert.equal(remaining(12,r).ammo,35);assert.equal(remaining(12,r).hints,0);assert.equal(r.shots,190);assert.equal(r.ammoDiscarded,54);assert(!spendResource(12,r,'hint'));
  const miss=structuredClone(r);for(let n=0;n<3;n++){spendResource(12,miss,'shot');assert.equal(resolveMission(12,miss,202),'active');}spendResource(12,miss,'shot');assert.equal(resolveMission(12,miss,202),'lost');
  assert(enterFinaleFloor(r,0,276));assert.equal(remaining(12,r).hints,0);assert(enterFinaleFloor(r,9,276));assert.equal(remaining(12,r).ammo,35);
 }
 for(let i=0;i<FINALE_COUNTS[floor];i++){assert(spendResource(12,r,'shot'));r.found.push(FINALE_OFFSETS[floor]+i);resolveMission(12,r,202);if(floor<11||i<FINALE_COUNTS[floor]-1)assert.equal(r.status,'active');}
 advanceTime(r,45.75);assert(floorCleared(r,floor));assert.deepEqual(restoreMission(12,202,structuredClone(r)),r,'All campaign state must survive reload');
}
assert.equal(r.status,'won');assert.equal(remaining(12,r).ammo,3);assert.equal(r.shots,222);assert.equal(r.hints,0);
const timed=freshMission(12);advanceTime(timed,1801);assert.equal(resolveMission(12,timed,202),'lost');assert.equal(timed.reason,'time');
console.log('PASS: 12-floor gating, 276 rounds, 30 minutes, 20–30 boxes, independent tool accounting, 10F three-miss reserve, reload and campaign victory.');
if(process.argv.includes('--rules-only'))process.exit(0);

const ray=new T.Raycaster(),visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
function sampleHit(w,f,item,key,minimum,clueMinimum=0){
 const cam=observerPosition(12,f);let hits=0,clues=0;
 const meshes=item.parts||[];if(!item.parts)item.group.traverse(m=>{if(m.isMesh)meshes.push(m);});
 for(const m of meshes){const attr=m.geometry.attributes.position;for(let j=0;j<attr.count;j+=Math.max(1,Math.floor(attr.count/14))){
  const point=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,j));ray.set(cam,point.sub(cam).normalize());
  const hit=ray.intersectObject(w.floors[f].group,true).find(h=>visible(h.object));
  if(hit?.object.userData[key]===item){hits++;if(hit.object.userData.clue)clues++;}
  if(hits>=minimum&&clues>=clueMinimum)return true;
 }}return {hits,clues};
}
const failures=[];
for(const seed of [0,913,123,53,64,145]){
 const before=performance.now(),w=createWorld(12,seed,seed);assert.equal(w.floors.length,12);assert.equal(w.targets.length,202);assert.equal(new Set(w.targets.map(a=>a.id)).size,202);w.group.updateMatrixWorld(true);
 for(let f=0;f<12;f++){
  w.floors.forEach((floor,i)=>floor.group.visible=i===f);const list=w.targets.filter(a=>a.floor===f);assert.equal(list.length,FINALE_COUNTS[f]);
  if(f>=6&&f<=8){assert(w.floors[f].merged);assert.equal(new Set(list.map(a=>a.sourceFloor)).size,f===8?3:2);}
  for(const a of list){assert(a.parts.every(p=>(p.material===a.skin||p.userData.signalStar&&p.material.emissiveIntensity>0)));const ok=sampleHit(w,f,a,'alien',8,3);if(ok!==true)failures.push({seed,f,id:a.id,type:a.type,...ok});}
  for(const p of w.pickups.filter(p=>p.floor===f)){const ok=sampleHit(w,f,p,'pickup',5);if(ok!==true)failures.push({seed,f,box:p.id,...ok});}
 }
 console.log(JSON.stringify({seed,targets:w.targets.length,boxes:w.pickups.length,buildAndSightlineSeconds:Math.round((performance.now()-before)/100)/10,failures}));disposeWorld(w);
}
assert.deepEqual(failures,[],'All retained aliens, physical tells and loot boxes must be reachable after deck merging');
