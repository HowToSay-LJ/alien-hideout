import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as T from './dist/vendor/three.module.js';
import {BOMB_SECONDS,BOMB_RADIUS,addBombTime,consumeBombShot,bombTargets} from './dist/bomb-state.js';
import {BombEffects} from './dist/bomb.js';
import {freshPractice,refillPractice,refreshPracticeTargets,PRACTICE_SKILLS} from './dist/practice-state.js';
import {freshMission,restoreMission,remaining,collectSupply,spendResource,advanceTime,bombRemaining,recordBombCaptures,missionResult,resolveMission} from './dist/mission.js';
import {getSupplies,hasBombSupply,availableSupplyKinds} from './dist/supplies.js';
import {STAGES} from './dist/stages.js';
assert.equal(BOMB_SECONDS,3);assert.equal(BOMB_RADIUS,10);
for(const [kind,cap] of [['small',10],['large',20]]){
 const r=freshPractice(7,kind);assert.equal(PRACTICE_SKILLS.length,10);assert(Object.values(r.practiceStock).every(n=>n===cap));
 for(const skill of PRACTICE_SKILLS){for(let i=0;i<cap;i++)assert(spendResource(0,r,skill));assert(!spendResource(0,r,skill));}
 r.found=[1,2];r.bombLeft=20;assert(refillPractice(r));assert(Object.values(r.practiceStock).every(n=>n===cap));assert.deepEqual(r.found,[1,2]);assert.equal(r.bombLeft,0);
 spendResource(0,r,'bomb');addBombTime(r);assert(refreshPracticeTargets(r));assert.equal(r.bombLeft,0);assert.equal(r.practiceStock.bomb,cap-1);
}
const r=freshPractice(1,'large');for(let i=0;i<5;i++){assert(spendResource(0,r,'bomb'));addBombTime(r);}assert.equal(r.bombLeft,15);
advanceTime(r,1.25);assert(consumeBombShot(r));assert.equal(r.bombLeft,13.25);assert.equal(r.practiceStock.bomb,15);assert.equal(r.hints,0);assert.equal(missionResult(0,r,72).bombUsed,5);
r.bombLeft=.1;assert(consumeBombShot(r),'The last active shot still explodes');assert.equal(r.bombLeft,0);assert(!consumeBombShot(r));
addBombTime(r);advanceTime(r,3);assert(!consumeBombShot(r));assert.equal(r.bombLeft,0);addBombTime(r);r.status='won';advanceTime(r,100);assert.equal(r.bombLeft,3,'Ended runs do not advance');
// Radius is a 3D sphere in world units, including height and transformed floors.
const parent=new T.Group();parent.position.set(100,20,-30);const targets=[];
for(const [id,x,y,z,floor,found] of [[0,0,0,0,0,false],[1,10,0,0,0,false],[2,10.001,0,0,0,false],[3,0,10.001,0,0,false],[4,0,0,0,1,false],[5,0,0,0,0,true],[6,6,0,8,0,false]]){const group=new T.Group();group.position.set(x,y,z);parent.add(group);targets.push({id,group,focus:new T.Vector3(),floor,found});}
parent.updateMatrixWorld(true);assert.deepEqual(bombTargets(targets,new T.Vector3(100,20,-30),0).map(a=>a.id),[0,1,6]);
const scene=new T.Scene(),fx=new BombEffects(scene);fx.explode(new T.Vector3());fx.step(.25);assert.equal(fx.effects[0].sphere.scale.x,10);fx.step(1);assert.equal(scene.children.length,0);fx.explode(new T.Vector3());fx.clear();assert.equal(scene.children.length,0);
for(let level=0;level<13;level++)for(const seed of [0,127,91827]){
 const run=freshMission(level,[],127,seed),boxes=getSupplies(level,seed),bombs=boxes.filter(p=>p.bomb);assert.equal(bombRemaining(level,run),0);assert(!spendResource(level,run,'bomb'));
 assert.equal(availableSupplyKinds(level).includes('bomb'),level>=4);if(level<4)assert.equal(bombs.length,0);if(level===4)assert(bombs.length>=1);
 for(const p of bombs){assert(hasBombSupply(level,p.id,seed));run.floor=p.floor;assert(collectSupply(level,run,p.id));assert(!collectSupply(level,run,p.id));}
 assert.equal(run.shots,0);assert.equal(run.hints,0);assert.equal(bombRemaining(level,run),bombs.length);
 if(bombs.length){assert(spendResource(level,run,'bomb'));addBombTime(run);advanceTime(run,.65);const saved=restoreMission(level,STAGES[level].count,structuredClone(run));assert.equal(saved.bombLeft,2.35);assert.equal(bombRemaining(level,saved),bombs.length-1);assert.deepEqual(saved.bombPicked,run.bombPicked);}
}
for(const level of [9,10,11]){const run=freshMission(level),total=STAGES[level].count;assert(spendResource(level,run,'shot'));assert.equal(recordBombCaptures(level,run,[0,1,2,2]),3);assert.equal(remaining(level,run).ammo,total-3);assert.equal(recordBombCaptures(level,run,[0,1]),0);assert.equal(resolveMission(level,run,total),'active');assert(spendResource(level,run,'shot'));assert.equal(resolveMission(level,run,total),'lost','A later empty shot still fails a zero-error stage');}
const last=freshMission(9,Array.from({length:9},(_,i)=>i));last.shots=9;spendResource(9,last,'shot');recordBombCaptures(9,last,[9,10,11]);assert.equal(remaining(9,last).ammo,0);assert.equal(resolveMission(9,last,12),'won');
const baseline=Array.from({length:13},(_,level)=>[0,127,91827].map(seed=>({level,seed,boxes:getSupplies(level,seed,2)}))).flat();assert.equal(crypto.createHash('sha256').update(JSON.stringify(baseline)).digest('hex'),'fa70ec27a45265d6d2f0880090a54398d33596e0ea92d265f1cca0552a8e0e24','All sampled v2 contents stay byte-for-byte unchanged');
for(const version of [1,2]){const old=freshMission(6,[],22,127);old.supplyVersion=version;old.timeLeft--;for(const p of getSupplies(6,127,version)){old.floor=p.floor;collectSupply(6,old,p.id);}const saved=restoreMission(6,48,old);assert.equal(saved.supplyVersion,version);assert.equal(bombRemaining(6,saved),0);assert.deepEqual(remaining(6,saved),remaining(6,old));}
console.log('PASS: ten skills, large 20/small 10, refill/refresh, 3-second additive duration, wall-time + 0.5-second shot cost, expiry, radius/height/floor/deduplication, explosion cleanup, map-5 unlock/pickups, saved inventory/time, zero-error multikill accounting, unchanged legacy loot.');
