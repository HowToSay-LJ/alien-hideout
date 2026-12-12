import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {DroneSystem,nearbyDroneTarget,clearFlight,facesMapInterior} from './dist/drone.js';
import {DRONE_SPEED,DRONE_SECONDS,DRONE_RANGE,restoreDrone} from './dist/drone-state.js';
import {getSupplies,hasDroneSupply,hasMissileSupply,supplyStock} from './dist/supplies.js';
import {freshMission,restoreMission,collectSupply,spendResource,remaining,droneRemaining,missionResult,recordSwarmCapture,resolveMission} from './dist/mission.js';
import {freshPractice,refillPractice,refreshPracticeTargets} from './dist/practice-state.js';
import {STAGES} from './dist/stages.js';
assert.deepEqual([DRONE_SPEED,DRONE_SECONDS,DRONE_RANGE],[6,40,3]);
for(let level=0;level<13;level++)for(const seed of [0,731,9245]){
 const boxes=getSupplies(level,seed),marked=boxes.filter(p=>hasDroneSupply(level,p.id,seed)),r=freshMission(level,[],731,seed);
 assert.equal(droneRemaining(level,r),0);assert(!spendResource(level,r,'drone'));
 if(level<6){assert.equal(marked.length,0);continue;}
 const counts=['radar','thermal','swarm','missile','drone'].map(kind=>boxes.filter(p=>p.primary===kind).length);assert(Math.max(...counts)-Math.min(...counts)<=1);if(!marked.length)continue;
 const p=marked[0];r.floor=p.floor;assert(collectSupply(level,r,p.id));assert(!collectSupply(level,r,p.id));assert.equal(droneRemaining(level,r),1);
 assert.equal(supplyStock(level,r.picked,seed)[p.kind],1,'Original bonus remains');
 const ammo=remaining(level,r).ammo;assert(spendResource(level,r,'drone'));assert.equal(remaining(level,r).ammo,ammo);assert.equal(r.hints,0);assert(!spendResource(level,r,'drone'));
 r.drones=[{floor:p.floor,position:[1,2,3],heading:[1,0,0],left:17.25,turnLeft:1,active:true}];
 const restored=restoreMission(level,STAGES[level].count,structuredClone(r));assert.deepEqual(restored.drones,r.drones);assert.equal(restored.droneUsed,1);assert.equal(droneRemaining(level,restored),0);
 assert.equal(missionResult(level,r,99).droneUsed,1);assert.equal(missionResult(level,r,99).toolsUsed,1);
 assert.equal(restoreMission(level,STAGES[level].count,{...r,dronePicked:undefined,droneUsed:undefined}).drones.length,0,'No retroactive skill for old collected boxes');
}
assert.equal(restoreDrone({floor:0,position:[NaN,0,0]},1,1),null);
const precision=freshMission(9);recordSwarmCapture(9,precision,0);assert.equal(remaining(9,precision).ammo,11);spendResource(9,precision,'shot');assert.equal(resolveMission(9,precision,12),'lost');
const practice=freshPractice();for(let i=0;i<10;i++)assert(spendResource(0,practice,'drone'));assert(!spendResource(0,practice,'drone'));refillPractice(practice);assert.equal(droneRemaining(0,practice),10);practice.drones=[{active:true}];assert(spendResource(0,practice,'drone'),'Can deploy while others fly');refreshPracticeTargets(practice);assert.deepEqual(practice.drones,[]);

function world(){const group=new T.Group(),ground=new T.Mesh(new T.BoxGeometry(200,1,200),new T.MeshBasicMaterial());ground.position.y=-.5;group.add(ground);return{group,targets:[]};}
function alien(w,id,x,y,z,floor=0){const group=new T.Group();group.position.set(x,y,z);w.group.add(group);const a={id,floor,group,focus:new T.Vector3(),found:false};w.targets.push(a);return a;}
const open=world(),r=freshPractice();let captures=0;
const drone=new DroneSystem(open,r,(a)=>{a.found=true;captures++;});drone.launch(new T.Vector3(0,.78,0),new T.Vector3(0,1,0),0);
r.drones[0].heading=[1,0,0];r.drones[0].turnLeft=3;const start=new T.Vector3(...r.drones[0].position);drone.step(1);assert(Math.abs(new T.Vector3(...r.drones[0].position).distanceTo(start)-6)<.001,'Cruise covers six metres in one second');assert.equal(open.group.children.filter(g=>g.userData.drone).length,1);
const pos=new T.Vector3(...r.drones[0].position),outside=alien(open,0,pos.x+3.01,pos.y,pos.z),wrongFloor=alien(open,1,pos.x+1,pos.y,pos.z,1);assert.equal(nearbyDroneTarget(pos,open.targets,0),null);outside.found=true;
const first=alien(open,2,pos.x+2,pos.y,pos.z),second=alien(open,3,pos.x+4,pos.y,pos.z);drone.step(1);assert(first.found&&second.found);assert.equal(captures,2);assert(!wrongFloor.found);assert(drone.active,'Multi-kill does not consume the drone');
const saved=structuredClone(r.drones[0]);drone.dispose();r.drones=[restoreDrone(saved,1,1)];const continued=new DroneSystem(open,r,()=>{});continued.step(r.drones[0].left-.1);assert(continued.active);continued.step(.1);assert(!continued.active);assert.equal(r.drones.length,0);assert.equal(open.group.children.filter(g=>g.userData.drone).length,0);continued.dispose();

const blocked=world(),wall=new T.Mesh(new T.BoxGeometry(.4,3,8),new T.MeshBasicMaterial());wall.position.set(1.7,1.5,0);blocked.group.add(wall);const target=alien(blocked,0,2.8,1.1,0),rr=freshPractice();let behindWall=0;const avoid=new DroneSystem(blocked,rr,a=>{a.found=true;behindWall++;});avoid.launch(new T.Vector3(0,.78,0),new T.Vector3(0,1,0),0);
assert(!clearFlight(avoid.flights[0].area(0),new T.Vector3(0,1.1,0),new T.Vector3(1,0,0),3),'Solid walls block direct flight');
avoid.step(.3);assert.equal(behindWall,0,'No remote kill through a wall');assert(rr.drones[0].position[0]<1.5);
let highest=0;for(let i=0;i<80;i++){const before=new T.Vector3(...rr.drones[0].position);avoid.step(.025);const after=new T.Vector3(...rr.drones[0].position);highest=Math.max(highest,after.y);assert(after.distanceTo(before)<=6*.025+1e-6,'Avoidance also respects six metres per second');assert(!(after.x>1.5&&after.x<1.9&&after.y<3),'Drone does not fly through the wall');}
assert(highest>2,'Drone rises along an obstacle');avoid.dispose();
const squadWorld=world(),squadRun=freshPractice(),squad=new DroneSystem(squadWorld,squadRun,()=>{});
squad.launch(new T.Vector3(99.7,.78,0),new T.Vector3(0,1,0),0);squadRun.drones[0].heading=[1,0,0];squadRun.drones[0].turnLeft=3;
squad.step(.5);assert(squadRun.drones[0].position[0]<99.7,'At an edge the drone chooses a new direction');
squad.launch(new T.Vector3(0,.78,0),new T.Vector3(0,1,0),0);assert.equal(squad.activeCount,2);assert.equal(squadWorld.group.children.filter(g=>g.userData.drone).length,2);
squad.step(39.5);assert.equal(squad.activeCount,1,'Each launch has its own 40-second timer');assert(Math.abs(squadRun.drones[0].left-.5)<1e-6);squad.step(.5);assert.equal(squad.activeCount,0);squad.dispose();
const climbWorld=world(),highWall=new T.Mesh(new T.BoxGeometry(3,8,10),new T.MeshBasicMaterial());highWall.position.set(3,4,0);climbWorld.group.add(highWall);
const climbRun=freshPractice(),climber=new DroneSystem(climbWorld,climbRun,()=>{});climber.launch(new T.Vector3(0,.78,0),new T.Vector3(0,1,0),0);climbRun.drones[0].heading=[1,0,0];climbRun.drones[0].turnLeft=3;
let top=0,onRoof=false;for(let i=0;i<180;i++){climber.step(.025);const [x,y,z]=climbRun.drones[0].position;top=Math.max(top,y);if(x>1.6&&x<4.5&&Math.abs(z)<5&&y>8)onRoof=true;assert(!(x>1.5&&x<4.5&&Math.abs(z)<5&&y<8),'Climbing must stay outside solid walls');}
assert(top>8.2&&onRoof,'Climb a tall wall and cross onto its rooftop');climber.dispose();
const timedRun=freshPractice(),timed=new DroneSystem(world(),timedRun,()=>{});timed.launch(new T.Vector3(0,.78,0),new T.Vector3(0,1,0),0);timedRun.drones[0].heading=[1,0,0];timedRun.drones[0].turnLeft=5;
timed.step(4.975);assert.deepEqual(timedRun.drones[0].heading,[1,0,0]);timed.step(.025);assert.notDeepEqual(timedRun.drones[0].heading,[1,0,0]);assert.equal(timedRun.drones[0].turnLeft,5);timed.dispose();
for(const [x,z,heading]of [[99.75,0,[1,0,0]],[-99.75,0,[-1,0,0]],[0,99.75,[0,0,1]],[0,-99.75,[0,0,-1]],[99.75,99.75,[1,0,1]],[-99.75,-99.75,[-1,0,-1]]])for(let attempt=0;attempt<20;attempt++){
 const run=freshPractice(),system=new DroneSystem(world(),run,()=>{});system.launch(new T.Vector3(x,.78,z),new T.Vector3(0,1,0),0);run.drones[0].heading=new T.Vector3(...heading).normalize().toArray();system.step(.025);
 assert(facesMapInterior(new T.Vector3(x,1.1,z),new T.Vector3(...run.drones[0].heading),system.flights[0].area(0).bounds),'Every edge and corner turn must point inward');assert.equal(run.drones[0].turnLeft,5);system.dispose();
}
console.log('PASS: 6 m/s patrol and pursuit, 3 m detection, exact 40-second lifetime, multiple drones, repeated captures, floor/range filtering, solid-wall avoidance, saved flight state, pickups and bonuses, unchanged ammo/hints, zero-error accounting, 10 practice charges/refill/refresh.');
