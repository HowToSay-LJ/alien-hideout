import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {GravityGeometry,planPull} from './dist/gravity-navigation.js';
import {GravityField} from './dist/gravity.js';
import {restoreGravityMoves} from './dist/gravity-state.js';
import {getSupplies} from './dist/supplies.js';
import {gravityRemaining,freshMission,restoreMission,collectSupply,spendResource,missionResult} from './dist/mission.js';
import {freshPractice,refillPractice,refreshPracticeTargets} from './dist/practice-state.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
function route(area,start,anchor,eye){
 const gen=planPull(area,start,anchor,eye);let result;
 do{result=gen.next();}while(!result.done);
 return result.value.map(p=>v(...p));
}
const group=new T.Group(),wall=new T.Mesh(new T.BoxGeometry(1,8,8),new T.MeshBasicMaterial());
wall.position.set(6,4,0);group.add(wall);
const area=new GravityGeometry(group),a=v(0,.6,0),anchor=v(30,.6,0),eye=v(15,20,24);
const path=route(area,a,anchor,eye);
assert(path.length>1);
let length=0,last=a;
for(const p of path){
 assert(!area.blocked(last,p),'No segment passes through the wall');
 for(let t=0;t<=1;t+=.1)assert(!area.blocked(last.clone().lerp(p,t).add(v(0,.25,0)),eye,true),'The wall cannot conceal the moving visitor');
 length+=last.distanceTo(p);last=p;
}
assert(length>15.1);assert(Math.abs(last.distanceTo(anchor)-15)<1e-6);
const shadow=new GravityGeometry(group),origin=v(0,1,-6),goal=v(16,1,-6),watch=v(1.5,2,12);
assert(!shadow.blocked(origin,goal),'The direct movement does not hit the obstacle');
assert(shadow.blocked(v(7,1,-6),watch,true),'The obstacle blocks the view along the direct path');
const visibleRoute=route(shadow,origin,goal,watch);
assert(visibleRoute.length>1);
// Some authored quarry visitors begin more than a metre inside an overlapping terrace.
const terrace=new T.Group(),stone=new T.Mesh(new T.BoxGeometry(18,6,17),new T.MeshBasicMaterial());
stone.position.set(83,3,-58);terrace.add(stone);
const embedded=v(91,4,-62),destination=v(0,.6,3),quarry=new GravityGeometry(terrace);
const exit=route(quarry,embedded,destination,v(154,118,204));
assert(exit.length>1);
assert(Math.abs(embedded.distanceTo(destination)-exit.at(-1).distanceTo(destination)-15)<1e-5);
const open=new GravityGeometry(new T.Group());
assert.deepEqual(route(open,a,v(3,.6,0),eye).at(-1).toArray(),[3,.6,0]);

function sampleWorld(){
 const group=new T.Group(),nested=new T.Group();group.add(nested);nested.rotation.y=.43;nested.scale.set(1.3,1,.8);
 const targets=[0,1,2,3].map((id)=>{
  const child=new T.Group();nested.add(child);child.position.set(id*25,0,0);
  return {id,group:child,focus:v(0,.5,0),floor:id===2?1:0,found:id===3};
 });group.updateMatrixWorld(true);return {group,targets};
}
const world=sampleWorld(),run=freshPractice(),field=new GravityField(world,run);
assert.equal(field.cast(v(80,0,0),eye,0),2);
field.step(.05,0);const before=world.targets[0].group.getWorldPosition(v());
field.step(.25,0);assert(Math.abs(world.targets[0].group.getWorldPosition(v()).distanceTo(before)-.5)<1e-6);
assert(field.cast(v(80,0,0),eye,0)===2);
const saved=restoreGravityMoves(JSON.parse(JSON.stringify(run.gravityMoves)),4,[],2);
const resumed=sampleWorld(),next=new GravityField(resumed,{gravityMoves:saved});
for(let i=0;i<160;i++)next.step(.25,0);
assert(Math.abs(resumed.targets[0].group.getWorldPosition(v()).distanceTo(v(30,0,0)))<1e-5);
assert.equal(resumed.targets[2].group.position.x,50);assert.equal(resumed.targets[3].group.position.x,75);
assert.equal(saved[0].casts.length,0);
refillPractice(run);assert.equal(run.gravityMoves[0].casts.length,0);assert.equal(run.practiceStock.gravity,10);
refreshPracticeTargets(run);assert.deepEqual(run.gravityMoves,{});
assert.equal(freshPractice(1,'large').practiceStock.gravity,20);
assert(getSupplies(4,0).every(p=>!p.gravity));
const game=freshMission(5),box=getSupplies(5,0).find(p=>p.gravity);assert(box);
assert(collectSupply(5,game,box.id));assert.equal(gravityRemaining(5,game),1);assert(spendResource(5,game,'gravity'));
assert.equal(game.shots,0);assert.equal(game.hints,0);assert.equal(missionResult(5,game,10).toolsUsed,1);
game.gravityMoves={0:{position:[1,2,3],path:[[4,5,6]],casts:[{point:[7,8,9],eye:[2,8,1]}]}};
assert.deepEqual(restoreMission(5,10,game).gravityMoves,game.gravityMoves);
const legacy={...game,supplyVersion:9};assert.deepEqual(restoreMission(5,10,legacy).gravityMoves,{});
console.log('PASS: slow 2 m/s pull, 15 m net progress after a detour, visibility around cover, nearby and distant visitors, floor isolation, stacked casts, transformed parents, saved movement, pickups and both practice modes.');
