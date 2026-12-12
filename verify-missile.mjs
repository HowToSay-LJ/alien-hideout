import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {getSupplies,hasMissileSupply} from './dist/supplies.js';
import {freshMission,restoreMission,collectSupply,spendResource,missileRemaining,remaining,missionResult,recordSwarmCapture,resolveMission,LOADOUTS} from './dist/mission.js';
import {freshPractice,refillPractice} from './dist/practice-state.js';
import {missileRect,chooseMissileTarget,createMissileAim,advanceMissileAim,addMissileAim,consumeMissileAim} from './dist/missile-state.js';
import {TargetingMissile} from './dist/missile.js';
import {STAGES} from './dist/stages.js';

assert.deepEqual(LOADOUTS.map(l=>[l.seconds,l.ammo]),[[240,16],[300,20],[360,24],[420,28],[540,36],[660,48],[600,60],[600,72],[600,102],[120,12],[120,18],[120,24],[1800,276]],'Original time and ammo must stay restored');
for(let level=0;level<13;level++)for(const seed of [0,1234,987654]){
 const boxes=getSupplies(level,seed),marked=boxes.filter(p=>hasMissileSupply(level,p.id,seed)),r=freshMission(level,[],1234,seed);
 assert.equal(missileRemaining(level,r),0);assert(!spendResource(level,r,'missile'));
 assert.deepEqual(marked.map(p=>p.id),boxes.filter(p=>hasMissileSupply(level,p.id,seed)).map(p=>p.id));
 if(level<6){assert.equal(marked.length,0);continue;}
 const counts=['radar','thermal','swarm','missile','drone'].map(kind=>boxes.filter(p=>p.primary===kind).length);assert(Math.max(...counts)-Math.min(...counts)<=1);if(!marked.length)continue;
 const p=marked[0];r.floor=p.floor;const ammo=remaining(level,r).ammo;assert(collectSupply(level,r,p.id));assert(!collectSupply(level,r,p.id));assert.equal(missileRemaining(level,r),1);
 assert(spendResource(level,r,'missile'));assert(!spendResource(level,r,'missile'));assert.equal(r.hints,0);assert.equal(r.shots,0);assert.equal(remaining(level,r).ammo,ammo);
 assert.equal(missionResult(level,r,99).missileUsed,1);assert.equal(missionResult(level,r,99).toolsUsed,1);
 const saved=restoreMission(level,STAGES[level].count,JSON.parse(JSON.stringify(r)));assert.equal(missileRemaining(level,saved),0);assert.equal(saved.missileUsed,1);
 const old=restoreMission(level,STAGES[level].count,{...r,missilePicked:undefined,missileUsed:undefined});assert.equal(missileRemaining(level,old),0,'Old saves do not gain uncollected new gear');
}
const precision=freshMission(9);recordSwarmCapture(9,precision,0);assert.equal(remaining(9,precision).ammo,11);spendResource(9,precision,'shot');assert.equal(resolveMission(9,precision,12),'lost','A missile capture must not grant spare mistakes');
const practice=freshPractice();assert.equal(missileRemaining(0,practice),10);for(let i=0;i<10;i++)assert(spendResource(0,practice,'missile'));assert(!spendResource(0,practice,'missile'));refillPractice(practice);assert.equal(missileRemaining(0,practice),10);
const rect=missileRect(1200,800),candidate={id:1,floor:0,x:rect.x,y:rect.y,z:0};
assert(rect.width<=104&&rect.height<=78,'The search box stays small');
assert.equal(chooseMissileTarget([{...candidate,found:true},{...candidate,id:2,floor:1},{...candidate,id:3,z:2},{...candidate,id:4,x:rect.x+100}],rect,0),null);
assert.equal(chooseMissileTarget([{...candidate,id:2,x:rect.x+10},candidate],rect,0).id,1,'Only the nearest single target is selected');
const aim=createMissileAim();for(let i=0;i<199;i++)assert.equal(advanceMissileAim(aim,.1,null),'searching');assert.equal(advanceMissileAim(aim,.1,null),'expired');assert.equal(aim.left,0);
const queue=createMissileAim();for(let i=0;i<4;i++)assert(addMissileAim(queue));assert.equal(queue.missiles,5);assert.equal(queue.left,100);advanceMissileAim(queue,7.5,null);assert(consumeMissileAim(queue));assert.equal(queue.missiles,4);assert.equal(queue.left,72.5,'Hit costs one missile and twenty seconds in addition to elapsed search time');

// Exercise the production drag/timer/projectile path with a small DOM stand-in.
globalThis.innerWidth=1200;globalThis.innerHeight=800;
const handlers={},labels={b:{},small:{}},timer={},frame={style:{},classList:{toggle(){}},setAttribute(){},querySelector:s=>labels[s],addEventListener:(n,f)=>handlers[n]=f,setPointerCapture(){}},overlay={hidden:true,querySelector:()=>timer},scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.5,.1,100);
camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld();
let hitCount=0,lastEnd;
const missile=new TargetingMissile(scene,overlay,frame,a=>{a.found=true;hitCount++;},reason=>lastEnd=reason);
const alien=id=>({id,floor:0,found:false,focus:new T.Vector3(),group:new T.Group()}),a=alien(1),b=alien(2);b.group.position.x=.1;
missile.start();assert(!overlay.hidden);assert.equal(timer.textContent,20);
const event={pointerId:1,button:0,clientX:600,clientY:400,preventDefault(){},stopPropagation(){}};
handlers.pointerdown(event);handlers.pointermove({...event,clientX:300,clientY:250});handlers.pointerup(event);assert.equal(missile.state.x,.25);assert.equal(missile.state.y,.3125);
missile.step(10,camera,0,[a,b]);assert.equal(timer.textContent,10);assert(missile.active);missile.step(10,camera,0,[a,b]);assert.equal(lastEnd,'expired');assert.equal(hitCount,0);assert(!missile.active);assert(overlay.hidden);
missile.start();for(let i=0;i<30;i++)missile.step(.05,camera,0,[a,b]);assert.equal(hitCount,1);assert(a.found&&!b.found);assert(!missile.active);assert.equal(scene.children.length,0,'Projectile geometry leaves the scene after impact');
missile.start();missile.step(.1,camera,1,[b]);missile.step(.4,camera,1,[b]);assert(missile.state,'Other floors cannot be targeted');missile.cancel();assert(!missile.active);

// Five loaded charges keep the same frame through multiple independent hits.
a.found=false;b.found=false;const initialHits=hitCount;lastEnd=null;missile.start();for(let i=0;i<4;i++)assert(missile.add());const sameFrame=missile.state;
assert.equal(timer.textContent,100);assert.equal(labels.b.textContent,'5 枚');missile.step(1.2,camera,0,[a]);
assert.equal(hitCount,initialHits+1);assert.equal(missile.state,sameFrame);assert(!overlay.hidden);assert.equal(missile.state.missiles,4);assert(Math.abs(missile.state.left-78.8)<1e-6);assert.equal(lastEnd,null,'A hit must not close the shared targeting session');
missile.step(1.2,camera,0,[b]);assert.equal(hitCount,initialHits+2);assert.equal(missile.state.missiles,3);assert(Math.abs(missile.state.left-57.6)<1e-6);
missile.step(57.6,camera,0,[]);assert.equal(lastEnd,'expired');assert(!missile.active);assert(overlay.hidden);assert.equal(scene.children.length,0);

// Appending and dragging during flight neither restart the shot nor jump the frame.
a.found=false;missile.start();missile.add();missile.step(.4,camera,0,[a]);assert(missile.flight);const flight=missile.flight,flightState=missile.state;missile.move(300,250);assert(missile.add());
assert.equal(missile.flight,flight);assert.equal(missile.state,flightState);assert.equal(missile.state.x,.25);assert.equal(missile.state.y,.3125);assert.equal(missile.state.missiles,3);assert(Math.abs(missile.state.left-59.6)<1e-6);
missile.step(.8,camera,0,[a]);assert(a.found);assert.equal(missile.state.missiles,2);assert(Math.abs(missile.state.left-38.8)<1e-6);assert(!overlay.hidden);missile.cancel();assert.equal(scene.children.length,0);

// At zero, even an airborne projectile disappears before it can hit.
a.found=false;const beforeExpiry=hitCount;missile.start();missile.add();missile.step(.4,camera,0,[a]);assert(missile.flight);missile.state.left=.1;missile.step(.5,camera,0,[a]);assert.equal(hitCount,beforeExpiry);assert(!a.found);assert(!missile.active);assert.equal(scene.children.length,0);

// A visitor captured by another skill does not take a second missile charge.
missile.start();missile.add();missile.step(.4,camera,0,[a]);a.found=true;missile.step(.8,camera,0,[]);assert.equal(missile.state.missiles,2);assert(Math.abs(missile.state.left-38.8)<1e-6);missile.cancel();
const bag=freshPractice();missile.start();assert(spendResource(0,bag,'missile'));for(let i=0;i<4;i++){assert(spendResource(0,bag,'missile'));missile.add();}assert.equal(missileRemaining(0,bag),5);missile.step(100,camera,0,[]);assert.equal(missileRemaining(0,bag),5,'Expiry clears only loaded missiles, not the remaining bag');assert.equal(bag.missileUsed,5);assert.equal(bag.hints,0);assert.equal(bag.shots,0);
console.log('PASS: balanced pickups, inventory/save accounting, unchanged budgets, zero-error rules, practice stock, draggable shared frame, 5 missiles/100 seconds, repeat hits costing 1 missile + 20 seconds, append and drag during flight, expiry removes loaded/airborne missiles only, no duplicate capture, floor filtering and cleanup.');
