import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {addMachineTime,consumeMachineShot,machineHit,MachineTrigger} from './dist/machine-state.js';
import {addBombTime,consumeBombShot} from './dist/bomb-state.js';
import {freshMission,restoreMission,remaining,collectSupply,spendResource,advanceTime,machineRemaining,recordMachineCapture,missionResult,resolveMission} from './dist/mission.js';
import {freshPractice,refillPractice,refreshPracticeTargets,PRACTICE_SKILLS} from './dist/practice-state.js';
import {getSupplies,availableSupplyKinds} from './dist/supplies.js';
import {STAGES} from './dist/stages.js';
import {FINALE_TOTAL,FINALE_OFFSETS,enterFinaleFloor,finaleMissesLeft} from './dist/finale.js';
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
// 10 ms firing cadence is independent of animation rate and cannot be
// bypassed by releasing and pressing rapidly. Expiry never fires a paid shot.
for(const frame of [1/144,1/60,1/20,.25,1]){
 const r=freshPractice(),trigger=new MachineTrigger();addMachineTime(r);let fired=[];
 const fire=()=>{assert(consumeMachineShot(r));fired.push(r.elapsed);};
 trigger.press(r,fire);let t=0;while(t<.999){const dt=Math.min(frame,.999-t);trigger.step(r,dt,d=>advanceTime(r,d),fire);t+=dt;}
 assert.equal(fired.length,100);fired.forEach((at,i)=>close(at,i*.01));close(r.machineLeft,5-.999-1);assert.equal(r.shots,0);
 trigger.release();trigger.step(r,.001,d=>advanceTime(r,d),fire);trigger.press(r,fire);trigger.release();trigger.press(r,fire);assert.equal(fired.length,101);
 trigger.step(r,20,d=>advanceTime(r,d),fire);assert.equal(r.machineLeft,0);assert.equal(r.shots,0);assert(!trigger.held);const count=fired.length;
 trigger.step(r,5,d=>advanceTime(r,d),fire);assert.equal(fired.length,count);assert.equal(r.shots,0);assert(!consumeMachineShot(r));
}
for(const [kind,cap] of [['small',10],['large',20]]){
 const r=freshPractice(1,kind);assert.equal(PRACTICE_SKILLS.length,10);assert.equal(machineRemaining(0,r),cap);
 assert(spendResource(0,r,'machine'));addMachineTime(r);assert(spendResource(0,r,'machine'));addMachineTime(r);close(r.machineLeft,10);
 advanceTime(r,.6);consumeMachineShot(r);close(r.machineLeft,9.39);assert.equal(r.shots,0);assert.equal(r.hints,0);assert.equal(missionResult(0,r,16).machineUsed,2);assert.equal(missionResult(0,r,16).shots,1);
 assert.equal(machineHit(r,0),1);assert.equal(machineHit(r,1),1);assert.equal(machineHit(r,0),2);assert(recordMachineCapture(0,r,0));assert.equal(machineHit(r,0),0);assert.equal(r.machineHits[1],1);
 assert(refillPractice(r));assert.equal(machineRemaining(0,r),cap);assert.equal(r.machineLeft,0);assert.equal(r.machineHits[1],1);assert.deepEqual(r.found,[0]);
 assert(refreshPracticeTargets(r));assert.deepEqual(r.machineHits,{});assert.deepEqual(r.found,[]);
}
for(let level=0;level<13;level++)for(const seed of [0,127,91827]){
 const r=freshMission(level,[],127,seed),boxes=getSupplies(level,seed).filter(p=>p.machine);
 assert.equal(availableSupplyKinds(level).includes('machine'),level>=4);if(level<4)assert.equal(boxes.length,0);if(level===4)assert.equal(boxes.length,1);
 assert(!spendResource(level,r,'machine'));
 for(const box of boxes){r.floor=box.floor;assert(collectSupply(level,r,box.id));assert(!collectSupply(level,r,box.id));}
 assert.equal(machineRemaining(level,r),boxes.length);const before=remaining(level,r).ammo;
 for(let i=0;i<boxes.length;i++){assert(spendResource(level,r,'machine'));addMachineTime(r);}assert(!spendResource(level,r,'machine'));
 if(boxes.length){consumeMachineShot(r);assert.equal(machineHit(r,0),1);advanceTime(r,.2);r.floor=0;const saved=restoreMission(level,STAGES[level].count,structuredClone(r));assert.equal(saved.machineHits[0],1);close(saved.machineLeft,r.machineLeft);assert.equal(saved.machineShots,1);assert.equal(machineHit(saved,0),2);recordMachineCapture(level,saved,0);assert.equal(remaining(level,saved).ammo,before);assert.equal(saved.hints,0);}
}
// Free hits/misses leave ammunition untouched. A later ordinary miss still
// loses a zero-error stage, even after a machine-gun capture.
for(const level of [9,10,11]){
 const r=freshMission(level);addMachineTime(r);const ammo=remaining(level,r).ammo;
 for(let i=0;i<5;i++)consumeMachineShot(r);assert.equal(remaining(level,r).ammo,ammo);assert.equal(resolveMission(level,r,STAGES[level].count),'active');
 machineHit(r,0);machineHit(r,0);recordMachineCapture(level,r,0);assert.equal(remaining(level,r).ammo,ammo);assert.equal(resolveMission(level,r,STAGES[level].count),'active');
 spendResource(level,r,'shot');assert.equal(resolveMission(level,r,STAGES[level].count),'lost');
}
const finale=freshMission(12,Array.from({length:FINALE_OFFSETS[9]},(_,i)=>i));enterFinaleFloor(finale,9,276);const ammo=remaining(12,finale).ammo;
 recordMachineCapture(12,finale,FINALE_OFFSETS[9]);assert.equal(remaining(12,finale).ammo,ammo);assert.equal(finaleMissesLeft(finale,ammo),3);
 const resumed=restoreMission(12,FINALE_TOTAL,structuredClone(finale));assert.equal(resumed.machinePrecisionCaptures,1);
 for(let i=0;i<3;i++){spendResource(12,resumed,'shot');assert.equal(resolveMission(12,resumed,FINALE_TOTAL),'active');}spendResource(12,resumed,'shot');assert.equal(resolveMission(12,resumed,FINALE_TOTAL),'lost');
// Explosive rounds retain both time costs and the two-hit requirement.
const combo=freshPractice();addMachineTime(combo);addBombTime(combo);for(let i=0;i<2;i++){consumeMachineShot(combo);assert(consumeBombShot(combo));assert.equal(machineHit(combo,1),i+1);}close(combo.machineLeft,4.98);close(combo.bombLeft,2);assert.equal(combo.shots,0);
// Existing saved layouts are not rerolled by the new eighth supply type.
const old=Array.from({length:13},(_,level)=>[0,127,91827].map(seed=>({level,seed,boxes:getSupplies(level,seed,5)}))).flat();
assert.equal(crypto.createHash('sha256').update(JSON.stringify(old)).digest('hex'),'baac873084be26bf982e7f720a31a98d9f8d53ed972d33c0d490adf90342d753');
for(let level=0;level<13;level++){const r=freshMission(level,[],127,127);r.supplyVersion=5;r.timeLeft--;const saved=restoreMission(level,STAGES[level].count,r);assert.equal(saved.supplyVersion,5);assert(!getSupplies(level,127,5).some(p=>p.machine));}
console.log('PASS: 100 Hz hold cadence, release/expiry, stacked 5 s / 0.01 s costs, free ammo, two-hit persistence, precision allowance, bomb combo, map-5 unlock, both practice stocks, legacy saves.');
