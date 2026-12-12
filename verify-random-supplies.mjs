import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {getSupplies,SUPPLIES,CITADEL_SUPPLY_SITES,newSupplySeed} from './dist/supplies.js';
import {freshMission,restoreMission,remaining,collectSupply,spendResource,missionResult} from './dist/mission.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {setWorldFloor,moveCitadelGuest} from './dist/citadel.js';
import {observerPosition,CENTER_YAW,PAN_LIMIT} from './dist/stages.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const counts=new Set(),signatures=new Set(),covered=new Set(),seeds=[];
for(let n=1;n<=1000;n++){
 const seed=Math.imul(n,2654435761)>>>0;
 const list=getSupplies(6,seed);counts.add(list.length);signatures.add(JSON.stringify(list));
 assert(list.length>=15&&list.length<=20);assert.equal(new Set(list.map(p=>p.id)).size,list.length);
 assert.deepEqual(list,getSupplies(6,seed));
 for(let floor=0;floor<2;floor++){
  const deck=list.filter(p=>p.floor===floor);assert(deck.length>=Math.floor(list.length/2)&&deck.length<=Math.ceil(list.length/2));
  assert.deepEqual(new Set(deck.map(p=>p.kind)),new Set(['radar','thermal']));
  assert.equal(deck.filter(p=>Number(p.id.split('-').at(-1))<3).length,1,'One approach box per deck');
 }
 const keys=list.map(p=>p.id+':'+p.kind);
 if(keys.some(key=>!covered.has(key))){seeds.push(seed);keys.forEach(key=>covered.add(key));}
}
assert.equal(counts.size,6);assert(signatures.size>950);assert.equal(covered.size,48,'Every site and tool type needs coverage');
let previous=0;
for(let i=0;i<100;i++){const next=newSupplySeed(previous);assert.notEqual(getSupplies(6,next).length,getSupplies(6,previous).length);previous=next;}
for(let i=0;i<6;i++)assert.deepEqual(getSupplies(i,1234),getSupplies(i,1234,7),'Earlier maps retain fixed supplies');
for(const seed of seeds){
 const run=freshMission(6,[],12345,seed),list=getSupplies(6,seed);
 assert.equal(remaining(6,run).radar,0);assert.equal(remaining(6,run).thermal,0);
 assert(!collectSupply(6,run,list.find(p=>p.floor===1).id));
 for(const p of list){run.floor=p.floor;assert(collectSupply(6,run,p.id));assert(!collectSupply(6,run,p.id));}
 for(const p of list)assert(spendResource(6,run,p.kind));
 assert.equal(run.hints,0);assert.equal(run.shots,0);assert.equal(missionResult(6,run,48).toolsUsed,list.length);
 run.found=[0,24];run.timeLeft=450;run.floor=1;
 assert.deepEqual(restoreMission(6,48,JSON.parse(JSON.stringify(run))),run,'Random locations, inventory and usage persist');
 assert(!spendResource(6,run,'radar'));assert(!spendResource(6,run,'thermal'));
 const absent=Array.from({length:12},(_,slot)=>`6-r-0-${slot}`).find(id=>!list.some(p=>p.id===id));
 run.floor=0;assert(!collectSupply(6,run,absent),'A box omitted from this seed cannot be collected');
}
const old={rulesVersion:3,layoutSeed:76543,found:[0,25],shots:4,hints:1,timeLeft:320,picked:['6-0','6-6'],items:{radar:1,thermal:0},floor:1};
const migrated=restoreMission(6,48,old);
assert.equal(migrated.supplySeed,0);assert.equal(migrated.layoutSeed,76543);assert.deepEqual(migrated.picked,old.picked);
assert.deepEqual(migrated.items,old.items);assert.equal(getSupplies(6,migrated.supplySeed,migrated.supplyVersion).length,10);
const ray=new T.Raycaster(),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;},failures=new Map();
function samples(object,origin,scene,accept,minimum){
 let hits=0;object.traverse(m=>{if(!m.isMesh||hits>=minimum)return;const attr=m.geometry.getAttribute('position');
  for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/14))){const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,p.sub(origin).normalize());const hit=ray.intersectObject(scene,true).find(h=>visible(h.object));if(hit&&accept(hit.object))hits++;if(hits>=minimum)break;}
 });return hits;
}
for(const seed of seeds){
 const w=createWorld(6,12345,seed);
 assert.deepEqual(w.pickups.map(p=>p.id),getSupplies(6,seed).map(p=>p.id));
 for(let shift=0;shift<6;shift++){
  for(const a of w.targets)moveCitadelGuest(a,(a.id%3+shift)%6);w.group.updateMatrixWorld(true);
  for(let floor=0;floor<2;floor++){
   setWorldFloor(w,floor);const origin=observerPosition(6,floor),scene=w.floors[floor].group;
   for(const p of w.pickups.filter(p=>p.floor===floor)){
    const aim=p.group.localToWorld(p.focus.clone()).sub(origin).normalize();assert(Math.abs(Math.atan2(aim.x,-aim.z)-CENTER_YAW)<=PAN_LIMIT);
    const hits=samples(p.group,origin,scene,o=>o.userData.pickup===p,5);
    if(hits<5)failures.set('p'+p.id+':'+p.kind,{seed,id:p.id,kind:p.kind,position:p.position,hits});
   }
   for(const a of w.targets.filter(a=>a.floor===floor)){
    let clues=0;for(const m of a.clueMeshes){clues+=samples(m,origin,scene,o=>o.userData.alien===a&&o.userData.clue,3-clues);if(clues>=3)break;}
    const body=samples(a.group,origin,scene,o=>o.userData.alien===a,8);
    if(clues<3||body<8)failures.set('a'+a.id+':'+a.slot,{seed,alien:a.id,slot:a.slot,clues,body});
   }
  }
 }
 disposeWorld(w);console.log('Checked supplies seed '+seed);
}
assert.deepEqual([...failures.values()],[],'All random supplies must be reachable and must not hide alien bodies or clues');
console.log(`PASS: 1,000 seeded inventories; 15–20 boxes; new-round quantity changes; both tools on each floor; migration, save/resume and independent hint stats; all ${covered.size} site/type pairs checked against six alien placements.`);
