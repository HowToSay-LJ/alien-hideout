import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.js';
import {getSupplies,newSupplySeed} from './dist/supplies.js';
import {STAGES} from './dist/stages.js';
import {advanceTime,collectSupply,freshMission,missionResult,remaining,restoreMission,spendResource,turretRemaining} from './dist/mission.js';
import {refillPractice,freshPractice} from './dist/practice-state.js';
import {TurretModels} from './dist/turrets.js';
import {destroyNukeTurrets} from './dist/nuke-state.js';
import {addTurret,launchTurretRound,advanceRounds,sampleRound,spendTurretShell,turretShells,TURRET_RADIUS} from './dist/turret-state.js';
import {bombTargets} from './dist/bomb-state.js';

const legacy=Array.from({length:13},(_,level)=>[0,127,91827].map(seed=>getSupplies(level,seed,8)));
assert.equal(createHash('sha256').update(JSON.stringify(legacy)).digest('hex'),'57bdcd8263db0d511b2423904968222ffd62f288fb009472ba93868be0ad0a84');
for (let level=0;level<13;level++) {
  const totals=[0,0,0,0],samples=level>=6?5000:20;
  for (let n=0;n<samples;n++) {
    const seed=Math.imul(n,2654435761)>>>0;
    const boxes=getSupplies(level,seed);
    const turrets=boxes.filter(p=>p.turret).length;
    if(level<6)assert.equal(turrets,0);
    else assert(turrets>=1&&turrets<=3);
    totals[turrets]++;
    if(level>=9&&level<=11)assert(boxes.length>=2&&boxes.length<=5);
  }
  if(level<6)continue;
  for(const [i,chance] of [0,.15,.75,.1].entries())assert(Math.abs(totals[i]/samples-chance)<.025);
  for(let n=0;n<30;n++){
    const next=newSupplySeed(n,level);
    assert.notEqual(getSupplies(level,next).length,getSupplies(level,n).length);
  }
}

const level=6;
let threeSeed=0;
while(getSupplies(level,threeSeed).filter(p=>p.turret).length!==3)threeSeed++;
const threeBoxRun=freshMission(level,[],55,threeSeed);
for(const p of getSupplies(level,threeSeed).filter(p=>p.turret)){
  threeBoxRun.floor=p.floor;
  assert(collectSupply(level,threeBoxRun,p.id));assert(!collectSupply(level,threeBoxRun,p.id));
}
assert.equal(turretRemaining(level,threeBoxRun),6);
deploy(threeBoxRun,[0,0,0]);deploy(threeBoxRun,[5,0,0]);
assert(!spendResource(level,threeBoxRun,'turret'));
assert.equal(turretRemaining(level,restoreMission(level,STAGES[level].count,structuredClone(threeBoxRun))),4);
let seed=0;
while(!getSupplies(level,seed).some(p=>p.turret))seed++;
const box=getSupplies(level,seed).find(p=>p.turret);
const run=freshMission(level,[],55,seed);
const firstFloor=box.floor;
run.floor=firstFloor;
assert.equal(turretRemaining(level,run),0);
run.destroyedPickups.push(box.id);
assert(!collectSupply(level,run,box.id));
run.destroyedPickups=[];
assert(collectSupply(level,run,box.id));
assert(!collectSupply(level,run,box.id));
assert.equal(turretRemaining(level,run),2);
function deploy(r,point) {
  assert(spendResource(level,r,'turret'));
  const turret=addTurret(r,point);
  assert(turret);
  return turret;
}
const first=deploy(run,[0,0,0]);
advanceTime(run,9.99);
assert(!spendTurretShell(run,first));
advanceTime(run,.01);
assert.equal(turretShells(first),1);
const ammoBefore=remaining(level,run).ammo;
run.floor=1-firstFloor;
const second=deploy(run,[1,32,4]);
assert(!spendResource(level,run,'turret'));
assert(!spendTurretShell(run,first));
assert(!spendTurretShell(run,second));
advanceTime(run,20);
assert.equal(turretShells(second),2);
assert.equal(turretShells(first),3);
assert(spendTurretShell(run,second));
assert.equal(remaining(level,run).ammo,ammoBefore);
assert.equal(missionResult(level,run,STAGES[level].count).turretUsed,2);
assert.equal(run.hints,0);
const restored=restoreMission(level,STAGES[level].count,JSON.parse(JSON.stringify(run)));
assert.deepEqual(restored.turrets,run.turrets);
assert.equal(turretRemaining(level,restored),0);
advanceTime(restored,170);
assert.deepEqual(restored.turrets.map(t=>t.id),[second.id]);
advanceTime(restored,10);
assert.deepEqual(restored.turrets,[]);
const practice=freshPractice(33,'large');
deploy(practice,[0,0,0]);deploy(practice,[4,0,0]);
assert(!spendResource(level,practice,'turret'));
assert.equal(practice.practiceStock.turret,18);
refillPractice(practice);
assert.equal(practice.turrets.length,0);assert.equal(practice.practiceStock.turret,20);
function target(x,floor=0,found=false){
 const group=new T.Group();group.position.x=x;return {group,focus:new T.Vector3(),floor,found};
}
const targets=[target(0),target(30),target(30.001),target(1,1),target(1,0,true)];
assert.deepEqual(bombTargets(targets,new T.Vector3(),0,TURRET_RADIUS),targets.slice(0,2));
const roundsRun=freshMission(level,[],55,seed);
roundsRun.floor=firstFloor;collectSupply(level,roundsRun,box.id);
const gun=deploy(roundsRun,[0,0,0]);
advanceTime(roundsRun,180);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.1,500);
camera.position.set(0,12,45);
const models=new TurretModels(scene);
models.sync(roundsRun.turrets,firstFloor);
const end=new T.Vector3(32,6,10),muzzle=models.muzzlePosition(gun,end);
const round=launchTurretRound(roundsRun,gun,muzzle.toArray(),end.toArray());
assert(round);assert(round.duration>=1.2&&round.duration<=2.8);assert.equal(turretShells(gun),17);
assert.deepEqual(sampleRound(round,0,new T.Vector3()).toArray(),muzzle.toArray());
assert(sampleRound(round,1,new T.Vector3()).distanceTo(end)<1e-9);
let impacts=0;
advanceRounds(roundsRun,round.duration/2,()=>impacts++);
assert.equal(impacts,0);models.drawRounds(roundsRun.turretRounds,firstFloor,camera);
const mesh=models.rounds.get(round);assert(mesh.shell.position.y>Math.max(muzzle.y,end.y));assert(mesh.tail.some(p=>p.visible));
models.drawRounds(roundsRun.turretRounds,1-firstFloor,camera);assert(!mesh.root.visible);
const saved=restoreMission(level,STAGES[level].count,JSON.parse(JSON.stringify(roundsRun)));
assert.deepEqual(saved.turretRounds,roundsRun.turretRounds);
const another=launchTurretRound(saved,saved.turrets[0],muzzle.toArray(),end.toArray());assert(another);
saved.floor=1-firstFloor;advanceTime(saved,20);assert.equal(saved.turrets.length,0);
const impact=r=>{assert.equal(r.floor,firstFloor);assert.deepEqual(r.end,end.toArray());impacts++;};
advanceRounds(saved,round.duration*.49,impact);assert.equal(impacts,0);
advanceRounds(saved,round.duration*.02,impact);assert.equal(impacts,1);
advanceRounds(saved,round.duration,impact);advanceRounds(saved,5,impact);assert.equal(impacts,2);
models.drawRounds(saved.turretRounds,firstFloor,camera);assert.equal(models.rounds.size,0);models.clear();
// At impact the emplacement's floor and ground position determine the loss.
const blastRun=freshMission(level,[],55,seed);
blastRun.floor=firstFloor;collectSupply(level,blastRun,box.id);
const near=deploy(blastRun,[10,0,12]),edge=deploy(blastRun,[34,0,44]);
advanceTime(blastRun,40);
const origin=new T.Vector3(10,60,12);
const inFlight=launchTurretRound(blastRun,near,near.point,[57,0,12]);
assert.equal(turretShells(near),3);
const savedBeforeBlast=structuredClone(blastRun);
assert.equal(destroyNukeTurrets(blastRun,origin,firstFloor),2,'Both bases, including one exactly 40m away, are destroyed');
assert.equal(destroyNukeTurrets(blastRun,origin,firstFloor),0);
assert(!spendTurretShell(blastRun,near));assert(!spendTurretShell(blastRun,edge));
const afterBlast=restoreMission(level,STAGES[level].count,structuredClone(blastRun));
assert.deepEqual(afterBlast.turrets,[]);assert.equal(turretRemaining(level,afterBlast),0);
assert.deepEqual(afterBlast.turretRounds,[inFlight],'A round already in flight is independent of its turret');
const outside=savedBeforeBlast.turrets[1];
outside.point[2]+=.01;
savedBeforeBlast.turrets[0].floor=1-firstFloor;
assert.equal(destroyNukeTurrets(savedBeforeBlast,origin,firstFloor),0,'Beyond the blast and on another floor both survive');
assert.deepEqual(savedBeforeBlast.turrets.map(t=>t.id),[near.id,edge.id]);
console.log('PASS nuke damage to deployed turrets, floor and radius boundaries, retained inventory, airborne shells and save/resume.');
console.log('PASS shells visibly climb, descend to the chosen point, and impact once after flight, including simultaneous shots, floor changes, turret expiry and save/resume.');
console.log('PASS 35,000 eligible layouts with 15/75/10 weights, v8 compatibility, shared 1–3 box allowance, six charges, two simultaneous deployments, 30m boundary and training refill.');
