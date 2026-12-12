import assert from 'node:assert/strict';
import {getSupplies} from './dist/supplies.js';
import {freshMission,restoreMission,remaining,advanceTime} from './dist/mission.js';
import {FINALE_COUNTS,FINALE_SELECTION,FINALE_OFFSETS,retainedFinaleId} from './dist/finale.js';
assert.deepEqual(FINALE_COUNTS,[5,6,7,8,11,14,29,36,54,7,11,14]);
assert.equal(new Set(FINALE_SELECTION.flatMap((ids,f)=>ids.map((_,i)=>FINALE_OFFSETS[f]+i))).size,202);
for(const seed of [0,18,202,411,913]){
 const boxes=getSupplies(12,seed,1),old={rulesVersion:4,layoutSeed:777,supplySeed:seed,found:[0,1,8,30],floor:8,shots:14,hints:5,timeLeft:1532.75,finaleTimeLimit:3000,items:{radar:0,thermal:0},picked:boxes.map(p=>p.id),ammoDiscarded:0,precisionStarted:false};
 let run=restoreMission(12,202,old);assert.deepEqual(run.found,old.found.map(retainedFinaleId).filter(n=>n!==null));assert.equal(run.timeLeft,919.65);assert.equal(run.shots,run.found.length+6);assert.equal(run.hints,3);assert.deepEqual(run.picked,old.picked);assert.equal(run.campaignVersion,2);
 for(let i=0;i<5;i++){advanceTime(run,7.5);const before=structuredClone(run);run=restoreMission(12,202,run);assert.deepEqual(run,before);}
}
for(let used=0;used<=5;used++){
 const old={rulesVersion:4,layoutSeed:123,supplySeed:456,found:Array.from({length:284},(_,i)=>i),floor:9,shots:304+used,hints:0,timeLeft:1500,finaleTimeLimit:3000,items:{radar:0,thermal:0},picked:[],ammoDiscarded:102,precisionStarted:true};
 const run=restoreMission(12,202,old);assert.equal(run.found.length,170);assert.equal(remaining(12,run).ammo,32+Math.round((5-used)*.6));assert.equal(run.floor,9);assert.equal(run.timeLeft,900);assert.deepEqual(restoreMission(12,202,structuredClone(run)),run);
}
const fresh=freshMission(12);assert.equal(fresh.timeLeft,1800);assert.deepEqual(restoreMission(12,202,fresh),fresh);
for(const timeLeft of [undefined,NaN,Infinity])assert.equal(restoreMission(12,202,{...fresh,timeLeft}).timeLeft,1800);
assert.doesNotThrow(()=>restoreMission(12,202,{rulesVersion:4,found:'bad'}));
console.log('PASS: All floors retain 60%, old target IDs map correctly, resources/timer scale once, final-stage reserve scales, repeated reload never refills.');
