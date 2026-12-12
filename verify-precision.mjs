import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {LEVELS,createWorld,disposeWorld} from './dist/world.js';
import {moveCitadelGuest} from './dist/citadel.js';
import {observerPosition,CENTER_YAW,PAN_LIMIT} from './dist/stages.js';
import {getSupplies,newSupplySeed} from './dist/supplies.js';
import {precisionSupplySites} from './dist/precision-layout.js';
import {freshMission,restoreMission,LOADOUTS,spendResource,remaining,collectSupply,resolveMission,missionResult} from './dist/mission.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
for(const level of [9,10,11]){
const config=LEVELS[level],total=config.count;assert.equal(total,[12,18,24][level-9]);assert.equal(config.maxZoom,10);assert.equal(config.floors,undefined);assert.deepEqual(LOADOUTS[level],{seconds:120,ammo:total,hints:0});
if(level===9)for(const other of LEVELS.slice(3,9)){assert(config.width*config.depth<other.width*other.depth);assert(config.count<other.count);}
if(level>9){assert(config.width*config.depth>LEVELS[level-1].width*LEVELS[level-1].depth);assert(total>LEVELS[level-1].count);}
for(let hitCount=0;hitCount<total;hitCount++){
 const r=freshMission(level,[],123,456);assert(!spendResource(level,r,'hint'));assert(!spendResource(level,r,'thermal'));assert.equal(remaining(level,r).radar,0);
 for(let n=0;n<hitCount;n++){assert(spendResource(level,r,'shot'));r.found.push(n);assert.equal(resolveMission(level,r,total),'active');}
 assert(spendResource(level,r,'shot'));assert.equal(resolveMission(level,r,total),'lost');assert.equal(r.reason,'ammo');assert(!spendResource(level,r,'shot'));assert.deepEqual(restoreMission(level,total,structuredClone(r)),r);
}
const perfect=freshMission(level,[],123,456);
for(let n=0;n<total;n++){assert(spendResource(level,perfect,'shot'));perfect.found.push(n);assert.equal(resolveMission(level,perfect,total),n===total-1?'won':'active');}
assert.equal(remaining(level,perfect).ammo,0);assert.equal(perfect.hints,0);
const cover=new Set(),seeds=[],counts=new Set();
for(let i=1;i<=1000;i++){
 const seed=Math.imul(i,2654435761)>>>0,list=getSupplies(level,seed);counts.add(list.length);assert(list.length>=2&&list.length<=5);assert(list.some(p=>p.kind==='radar'));assert(list.some(p=>p.kind==='thermal'));assert(list.every(p=>p.floor===0));assert.equal(new Set(list.map(p=>p.id)).size,list.length);
 const keys=list.map(p=>p.id+':'+p.kind);if(keys.some(k=>!cover.has(k))){seeds.push(seed);keys.forEach(k=>cover.add(k));}
}
assert.deepEqual([...counts].sort(),[2,3,4,5]);assert.equal(cover.size,precisionSupplySites(level).length*2);
let previous=0;for(let i=0;i<100;i++){const seed=newSupplySeed(previous,level);assert.notEqual(getSupplies(level,seed).length,getSupplies(level,previous).length);previous=seed;}
const loot=freshMission(level,[],123,456);for(const p of getSupplies(level,loot.supplySeed)){assert(collectSupply(level,loot,p.id));assert(!collectSupply(level,loot,p.id));assert(spendResource(level,loot,p.kind));}
assert.equal(loot.shots,0);assert.equal(loot.hints,0);assert.equal(missionResult(level,loot,total).hints,0);assert.equal(missionResult(level,loot,total).toolsUsed,loot.picked.length);assert.deepEqual(restoreMission(level,total,structuredClone(loot)),loot);
const origin=observerPosition(level),ray=new T.Raycaster(),visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;},failures=[];
for(const seed of seeds){
 const w=createWorld(level,seed,seed);assert.equal(w.targets.length,total);assert.equal(new Set(w.targets.map(a=>a.type)).size,12);assert.equal(w.group.userData.districts.length,total/3);assert.equal(w.floors,undefined);
 for(let shift=0;shift<6;shift++){
  for(const a of w.targets)moveCitadelGuest(a,(a.id%3+shift)%6);w.group.updateMatrixWorld(true);
  for(const a of w.targets){assert(a.parts.every(m=>(m.material===a.skin||m.userData.signalStar&&m.material.emissiveIntensity>0)));const direction=a.group.localToWorld(a.focus.clone()).sub(origin).normalize();assert(Math.abs(Math.atan2(direction.x,-direction.z)-CENTER_YAW)<=PAN_LIMIT);assert(Math.asin(direction.y)>=-1.15&&Math.asin(direction.y)<=.12);let body=0,clues=0;
   for(const m of [...a.clueMeshes,...a.parts.filter(m=>!m.userData.clue)]){const attr=m.geometry.attributes.position;for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/14))){const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,p.sub(origin).normalize());const hit=ray.intersectObject(w.group,true).find(h=>visible(h.object));if(hit?.object.userData.alien===a){body++;if(hit.object.userData.clue)clues++;}if(body>=8&&clues>=3)break;}if(body>=8&&clues>=3)break;}
   if(body<8||clues<3)failures.push({seed,id:a.id,slot:a.slot,body,clues});
  }
  for(const p of w.pickups){let hits=0;p.group.traverse(m=>{if(!m.isMesh||hits>=5)return;const attr=m.geometry.attributes.position;for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/12))){const v=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,v.sub(origin).normalize());if(ray.intersectObject(w.group,true).find(h=>visible(h.object))?.object.userData.pickup===p)hits++;if(hits>=5)break;}});if(hits<5)failures.push({seed,pickup:p.id,shift,hits});}
 }disposeWorld(w);
}
console.log(JSON.stringify(failures));assert.deepEqual(failures,[]);
console.log(`PASS: ${config.name}: ${total} possible first-miss losses; ${total}-hit perfect victory; no hints; 1,000 supply seeds span 2–5 boxes; all ${total*6} hide-slot combinations against ${seeds.length} inventories covering all ${cover.size} loot site/type pairs; exact save/resume.`);

}
