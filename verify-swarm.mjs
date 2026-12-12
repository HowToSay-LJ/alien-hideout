import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {WalkScene,Walker} from './dist/walking.js';
import {createSwarmParticles,stepPhoton,SwarmSystem} from './dist/swarm.js';
import {freshMission,restoreMission,spendResource,collectSupply,swarmRemaining,missionResult,resolveMission,remaining,recordSwarmCapture} from './dist/mission.js';
import {enterFinaleFloor,FINALE_OFFSETS,FINALE_TOTAL} from './dist/finale.js';
import {getSupplies,hasSwarmSupply,swarmSupplyLimit} from './dist/supplies.js';
import {STAGES} from './dist/stages.js';
function box(root,x,y,z,w,h,d){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());mesh.position.set(x,y,z);root.add(mesh);return mesh;}
function fixture(roof=false){const root=new T.Group();box(root,0,-.5,0,60,1,60);if(roof){box(root,3,2,0,1,4,8);box(root,3,4.15,0,2.4,.3,8.8);}return {root,area:new WalkScene(root)};}
const flat=fixture(),dots=createSwarmParticles(new T.Vector3(),new T.Vector3(0,1,0),0);
assert.equal(dots.length,20);assert.equal(new Set(dots.map(p=>p.heading.join(','))).size,20);
for(let tick=0;tick<200;tick++)for(const p of dots)stepPhoton(p,flat.area,.05);
for(const p of dots){assert(Math.abs(Math.hypot(p.position[0],p.position[2])-20)<.03,'Each light travels two metres per second');assert(Math.abs(p.position[1]-.14)<.001);}
const building=fixture(true),photon=createSwarmParticles(new T.Vector3(),new T.Vector3(0,1,0),0)[0];let highest=0,wallContact=false,rooftop=false,maxStep=0;
for(let tick=0;tick<1800;tick++){const start=new T.Vector3(...photon.position);stepPhoton(photon,building.area,.05);const p=new T.Vector3(...photon.position);highest=Math.max(highest,p.y);maxStep=Math.max(maxStep,start.distanceTo(p));wallContact ||= photon.mode==='climb';rooftop ||= p.x>2.5&&p.x<3.5&&p.y>4.3;}
assert(wallContact&&highest>4.3&&rooftop,'Lights must climb around the eave and cross the roof');assert(maxStep<.107,'No teleporting across obstacles');assert(photon.position[0]>4.2&&photon.position[1]<.2,'Lights descend after crossing a building');
const walker=new Walker(building.area);walker.position.set(2.15,0,0);walker.jump();let climbed=false;
for(let i=0;i<180;i++){walker.step(1/60,0,0,Math.PI/2,true);climbed ||= walker.climbing;}
assert(climbed&&walker.grounded&&walker.position.y>=4.3-.01,'Hold jump to climb and mantle over a roof lip');assert(walker.position.x>1.8,'Mantle must finish on the roof');
walker.position.set(2.15,0,0);walker.reset();walker.position.set(2.15,0,0);for(let i=0;i<60;i++)walker.step(1/60,0,0,Math.PI/2,true);const releaseY=walker.position.y;for(let i=0;i<60;i++)walker.step(1/60,0,0,Math.PI/2,false);assert(walker.position.y<releaseY&&walker.grounded,'Releasing jump drops and lands');
for(let level=0;level<13;level++)for(const seed of [0,1234,98765]){
 const r=freshMission(level,[],1234,seed),supplies=getSupplies(level,r.supplySeed),marked=supplies.filter(p=>hasSwarmSupply(level,p.id,r.supplySeed));
 assert.equal(swarmRemaining(level,r),0);assert.equal(spendResource(level,r,'swarm'),false);
 if(level<3){assert.equal(marked.length,0);for(const p of supplies)collectSupply(level,r,p.id);assert.equal(swarmRemaining(level,r),0);assert.equal(spendResource(level,r,'swarm'),false);r.swarmUsed=1;r.swarmParticles=createSwarmParticles(new T.Vector3(),new T.Vector3(0,1,0),0);const migrated=restoreMission(level,STAGES[level].count,r);assert.equal(migrated.swarmParticles.length,0,'Old active swarms are removed from maps 1–3');assert.deepEqual(migrated.picked,r.picked);continue;}
 assert(marked.length<=Math.min(swarmSupplyLimit(level),supplies.length));if(!marked.length)continue;
 const p=marked[0];r.floor=p.floor;assert(collectSupply(level,r,p.id));assert.equal(swarmRemaining(level,r),1);r.jamLeft=60;const ammo=remaining(level,r).ammo;assert(spendResource(level,r,'swarm'));assert.equal(spendResource(level,r,'swarm'),false);assert.equal(remaining(level,r).ammo,ammo);assert.equal(r.hints,0);assert.equal(missionResult(level,r,99).toolsUsed,1);
 r.swarmParticles=createSwarmParticles(new T.Vector3(1,2,3),new T.Vector3(0,1,0),r.floor);const restored=restoreMission(level,STAGES[level].count,JSON.parse(JSON.stringify(r)));assert.deepEqual(restored.swarmParticles,r.swarmParticles);assert.equal(swarmRemaining(level,restored),0);
}
const run=freshMission(0),targetRoot=new T.Group(),body=box(targetRoot,1,.25,0,.2,.4,.2),a={group:targetRoot,floor:0,found:false,id:0};body.userData.alien=a;flat.root.add(targetRoot);
run.swarmParticles=createSwarmParticles(new T.Vector3(),new T.Vector3(0,1,0),0);run.swarmUsed=1;let captures=0;
const swarm=new SwarmSystem({group:flat.root,targets:[a]},run,t=>{assert.equal(t,a);t.found=true;run.found.push(t.id);captures++;});swarm.step(4);assert.equal(captures,1,'An alien is captured only once');assert.equal(run.shots,0);assert.equal(run.hints,0);assert.equal(resolveMission(0,run,1),'won');swarm.dispose();
const invalid=restoreMission(0,8,{...run,swarmParticles:[{floor:99,position:[0,0,0],heading:[1,0,0],normal:[0,1,0],mode:'ground'}]});assert.equal(invalid.swarmParticles.length,0);
for(const level of [9,10,11]){const r=freshMission(level),total=STAGES[level].count;recordSwarmCapture(level,r,0);assert.equal(remaining(level,r).ammo,total-1);assert.equal(r.shots,0);assert.equal(recordSwarmCapture(level,r,0),false);const saved=restoreMission(level,total,JSON.parse(JSON.stringify(r)));assert.equal(remaining(level,saved).ammo,total-1);spendResource(level,saved,'shot');assert.equal(resolveMission(level,saved,total),'lost','Swarm cannot grant extra misses in zero-error maps');}
const finale=freshMission(12);finale.found=Array.from({length:FINALE_OFFSETS[9]},(_,i)=>i);finale.shots=finale.found.length;enterFinaleFloor(finale,9,276);recordSwarmCapture(12,finale,FINALE_OFFSETS[9]);assert.equal(remaining(12,finale).ammo,34);assert.equal(finale.shots,FINALE_OFFSETS[9]);for(let i=0;i<3;i++){spendResource(12,finale,'shot');assert.equal(resolveMission(12,finale,FINALE_TOTAL),'active');}spendResource(12,finale,'shot');assert.equal(resolveMission(12,finale,FINALE_TOTAL),'lost','Finale keeps three shared miss opportunities after swarm captures');
for(let level=0;level<13;level++){
 const counts=new Set();for(let n=0;n<250;n++){const seed=Math.imul(n,15485863)>>>0,boxes=getSupplies(level,seed),marked=boxes.filter(p=>hasSwarmSupply(level,p.id,seed));counts.add(marked.length);assert(marked.length<=Math.min(swarmSupplyLimit(level),boxes.length),'Map-wide supply cap');assert.deepEqual(boxes.filter(p=>hasSwarmSupply(level,p.id,seed)).map(p=>p.id),marked.map(p=>p.id),'Reloads keep the same purple boxes');}
 if(level>=6){assert(counts.size>1,'Random runs can contain fewer purple boxes');assert(Math.max(...counts)<=swarmSupplyLimit(level),'Balanced boxes respect existing upper bounds');}
 console.log('Swarm supplies',level+1,[...counts].sort((a,b)=>a-b));
}
console.log('PASS: 20 radial lights at 2 m/s, wall/eave/roof/descent, map 4 unlock, 5/7/5 map-wide caps, unrestricted finale, pickup accounting, save migration and zero-error rules.');
