import assert from 'node:assert/strict';
import {FINALE_COUNTS,FINALE_OFFSETS,FINALE_TOTAL,enterFinaleFloor,finaleMissesLeft} from './dist/finale.js';
import {freshMission,restoreMission,remaining,spendResource,resolveMission} from './dist/mission.js';
const earlier=Array.from({length:170},(_,i)=>i);
function shoot(r,id){assert(spendResource(12,r,'shot'));if(id!==undefined)r.found.push(id);resolveMission(12,r,FINALE_TOTAL);}
const reload=r=>restoreMission(12,FINALE_TOTAL,structuredClone(r));
for(const earlyMisses of [0,20,74]){
 let r=freshMission(12,earlier,17,18);r.floor=8;r.shots=170+earlyMisses;
 assert(enterFinaleFloor(r,11,276));assert.equal(remaining(12,r).ammo,35);assert.equal(finaleMissesLeft(r,35),3);assert.equal(remaining(12,r).hints,0);
 const fail=structuredClone(r);
 for(let n=1;n<=3;n++){shoot(fail);assert.equal(fail.status,'active');assert.equal(finaleMissesLeft(fail,remaining(12,fail).ammo),3-n);assert.deepEqual(reload(fail),fail);}
 shoot(fail);assert.equal(fail.status,'lost');assert.equal(reload(fail).status,'lost');
 for(const floor of [11,9,10]){
  assert(enterFinaleFloor(r,floor,276));shoot(r);assert.equal(r.status,'active');
  for(let i=0;i<FINALE_COUNTS[floor];i++){shoot(r,FINALE_OFFSETS[floor]+i);r=reload(r);}
  if(floor!==10){const before=remaining(12,r).ammo;assert(enterFinaleFloor(r,0,276));assert(enterFinaleFloor(r,floor,276));assert.equal(remaining(12,r).ammo,before);}
 }
 assert.equal(r.status,'won');assert.equal(remaining(12,r).ammo,0);assert.equal(r.shots,205+earlyMisses);assert.deepEqual(reload(r),r);
}
for(const i of [9,10,11]){const r=freshMission(i);spendResource(i,r,'shot');assert.equal(resolveMission(i,r,[12,18,24][i-9]),'lost');}
console.log('PASS: Three shared misses, fourth loss, exact last bullet victory, reload/travel never refills and original zero-error maps unchanged.');
