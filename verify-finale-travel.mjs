import assert from 'node:assert/strict';
import {FINALE_COUNTS,FINALE_OFFSETS,unlockedFloor,canEnterFinaleFloor,adjacentFinaleFloor,enterFinaleFloor,finaleMissesLeft} from './dist/finale.js';
import {freshMission,restoreMission,remaining,collectSupply,spendResource,resolveMission,advanceTime} from './dist/mission.js';
import {getSupplies} from './dist/supplies.js';
const reload=r=>restoreMission(12,202,structuredClone(r));
let r=freshMission(12,[],912,411);
assert.equal(unlockedFloor(r),8);assert.equal(adjacentFinaleFloor(r,-1),8);
for(let f=8;f>=0;f--){assert(canEnterFinaleFloor(r,f));assert(enterFinaleFloor(r,f,276));assert.deepEqual(reload(r),r);assert.equal(remaining(12,r).ammo,276);assert.equal(r.precisionStarted,false);}
for(const f of [-1,1.5,9,10,11,12,NaN])assert(!canEnterFinaleFloor(r,f));
for(const f of [9,10,11]){const before=structuredClone(r);assert(!enterFinaleFloor(r,f,276));assert.deepEqual(r,before);}
// Visit an uncleared far floor, collect a tool, return to floor one and use
// it. The shared inventory and collected box survive both travel and reload.
const box=getSupplies(12,r.supplySeed).find(p=>p.floor===8);assert(enterFinaleFloor(r,8,276));assert.equal(adjacentFinaleFloor(r,1),0);assert(collectSupply(12,r,box.id));advanceTime(r,12.5);r=reload(r);assert.equal(r.floor,8);assert.equal(r.found.length,0);
assert(enterFinaleFloor(r,0,276));assert(spendResource(12,r,box.kind));assert.equal(remaining(12,r)[box.kind],0);assert.equal(r.hints,0);assert.equal(r.shots,0);assert.equal(r.timeLeft,1787.5);
assert(enterFinaleFloor(r,8,276));assert(!collectSupply(12,r,box.id));assert.deepEqual(reload(r),r);
// Any single missing visitor on any of the nine floors keeps all three
// final floors locked. It is the actual set of targets, not visit order.
const allEarly=Array.from({length:170},(_,i)=>i);
for(let f=0;f<9;f++){const incomplete={...r,found:allEarly.filter(id=>id!==FINALE_OFFSETS[f])};assert.equal(unlockedFloor(incomplete),8);for(const late of [9,10,11])assert(!canEnterFinaleFloor(incomplete,late));}
r.found=allEarly;r.shots=170;
assert.equal(unlockedFloor(r),11);for(let f=0;f<12;f++)assert(canEnterFinaleFloor(r,f));
// Enter floor 12 first. All three final floors share one 35-round pool,
// even when visited and completed out of order.
assert(enterFinaleFloor(r,11,276));assert.equal(adjacentFinaleFloor(r,1),0);assert.equal(remaining(12,r).ammo,35);assert.equal(remaining(12,r).hints,0);
for(const f of [11,9,10]){
 assert(enterFinaleFloor(r,f,276));assert(spendResource(12,r,'shot'));assert.equal(resolveMission(12,r,202),'active');
 for(let n=0;n<FINALE_COUNTS[f];n++){assert(spendResource(12,r,'shot'));r.found.push(FINALE_OFFSETS[f]+n);resolveMission(12,r,202);}
 r=reload(r);if(f!==10){assert.equal(r.status,'active');const before=remaining(12,r);assert(enterFinaleFloor(r,0,276));assert(enterFinaleFloor(r,f,276));assert.deepEqual(remaining(12,r),before);}
}
assert.equal(r.status,'won');assert.equal(r.found.length,202);assert.equal(remaining(12,r).ammo,0);assert.equal(finaleMissesLeft(r,0),0);
console.log('PASS: Floors 1–9 freely accessible, keyboard wraps unlocked floors, cross-floor tools persist without duplication, every early floor gates 10–12, any final floor can be entered first, shared three-miss pool and out-of-order victory.');
