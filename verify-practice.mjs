import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {WalkScene,Walker} from './dist/walking.js';
import {freshPractice,refillPractice,refreshPracticeTargets} from './dist/practice-state.js';
import {remaining,advanceTime,spendResource,resolveMission,swarmRemaining,missionResult} from './dist/mission.js';
import {createPracticeWorld,PRACTICE_CONFIG} from './dist/practice-world.js';
import {LEVELS,disposeWorld} from './dist/world.js';
const root=new T.Group();function box(x,y,z,w,h,d,rotation=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.position.set(x,y,z);m.rotation.y=rotation;root.add(m);return m;}
box(0,-.5,0,60,1,60);box(0,2,0,4,4,4,Math.PI/4);const area=new WalkScene(root);
const emptyCorner=new T.Vector3(3.2,2,2.4);assert.equal(area.wall(emptyCorner),null,'Empty corners of a rotated wall cannot support climbing');
const falling=new Walker(area);falling.position.copy(emptyCorner);falling.grounded=false;for(let i=0;i<120;i++)falling.step(1/60,0,0,0,true);assert.equal(falling.position.y,0,'Holding climb in empty air still falls to the ground');assert(falling.grounded&&!falling.climbing);
const edge=new Walker(area);edge.position.set(0,4,0);for(let i=0;i<120;i++)edge.step(1/60,1,0,0,true);assert(edge.position.z<-5);assert.equal(edge.position.y,0,'Walking away from a rooftop with Space held must fall');
const resumed=new Walker(area,{position:[8,3,0]});assert(!resumed.grounded);assert(!resumed.jump(),'Reloading in midair cannot grant an extra jump');for(let i=0;i<120;i++)resumed.step(1/60,0,0,0);assert.equal(resumed.position.y,0);
const r=freshPractice();assert.equal(LEVELS.length,13);assert(!LEVELS.some(l=>l.practice));
assert.deepEqual(remaining(0,r),{ammo:Infinity,hints:0,radar:10,thermal:10});assert.equal(swarmRemaining(0,r),10);
for(let i=0;i<10000;i++)assert(spendResource(0,r,'shot'));advanceTime(r,1000000);assert.equal(r.timeLeft,Infinity);assert.equal(resolveMission(0,r,16),'active');assert.equal(remaining(0,r).ammo,Infinity);
for(const kind of ['radar','thermal','swarm','missile','drone','bomb','nuke','machine','turret','gravity']){for(let i=0;i<10;i++)assert(spendResource(0,r,kind));assert.equal(spendResource(0,r,kind),false);}
r.found=[1,2];r.walkViews={0:{position:[4,5,6],yaw:.7,pitch:-.2}};r.swarmParticles=[{active:true}];assert(refillPractice(r));assert.deepEqual(r.practiceStock,{radar:10,thermal:10,swarm:10,missile:10,drone:10,bomb:10,nuke:10,machine:10,turret:10,gravity:10});assert.deepEqual(r.found,[1,2]);assert.equal(r.swarmParticles.length,0);spendResource(0,r,'thermal');const seed=r.layoutSeed;assert(refreshPracticeTargets(r));assert.equal(r.layoutSeed,seed+1);assert.deepEqual(r.found,[]);assert.equal(r.practiceStock.thermal,9);assert.deepEqual(r.walkViews[0].position,[4,5,6]);assert.equal(r.status,'active');
r.found=Array.from({length:16},(_,i)=>i);assert.equal(resolveMission(0,r,16),'won');assert.equal(missionResult(0,r,16).secondsUsed,1000000);assert(refreshPracticeTargets(r));assert.equal(r.status,'active');
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const first=createPracticeWorld(1),second=createPracticeWorld(2),replay=createPracticeWorld(1);assert.equal(first.targets.length,PRACTICE_CONFIG.count);assert.equal(first.pickups.length,0);assert.notDeepEqual(first.targets.map(a=>a.group.position.toArray()),second.targets.map(a=>a.group.position.toArray()));assert.deepEqual(first.targets.map(a=>a.group.position.toArray()),replay.targets.map(a=>a.group.position.toArray()));
assert(first.targets.some(a=>a.group.position.y>=5),'Practice includes rooftop targets');const player=new Walker(new WalkScene(first.group));assert(player.grounded);const start=player.position.clone();for(let i=0;i<30;i++)player.step(1/60,1,0,0);assert(player.position.distanceTo(start)>1,'Practice entry must be walkable');for(const w of [first,second,replay])disposeWorld(w);
console.log('PASS: real wall contact, release/roof-edge falls, airborne resume, independent practice, unlimited time/ammo, 10×10 charges, refill, visitor refresh, retained player position and seeded target layout.');
