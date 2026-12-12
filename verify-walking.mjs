import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {WalkScene,Walker,connectWalkDecks,addWalkAccess,EYE_HEIGHT} from './dist/walking.js';
import {createWorld,disposeWorld,LEVELS} from './dist/world.js';
import {setWorldFloor} from './dist/citadel.js';
import {freshMission,restoreMission} from './dist/mission.js';

const savedRun=freshMission(8,[],1234,5678);savedRun.walkViews={0:{position:[2,0,3],yaw:7,pitch:.2},2:{position:[4,64,5],yaw:-1,pitch:-.4},3:{position:[0,0,0],yaw:0,pitch:0}};
const restored=restoreMission(8,90,JSON.parse(JSON.stringify(savedRun)));
assert.deepEqual(restored.walkViews[0],savedRun.walkViews[0]);assert.deepEqual(restored.walkViews[2],savedRun.walkViews[2]);assert.equal(restored.walkViews[3],undefined,'Ignore floors outside the map');
restored.walkViews[0].position[0]=99;assert.equal(savedRun.walkViews[0].position[0],2,'Restored views must not share position arrays');
savedRun.walkViews[0].position[0]=NaN;assert.equal(restoreMission(8,90,savedRun).walkViews[0],undefined,'Reject invalid saved positions');
globalThis.document={createElement(){return{width:0,height:0,getContext(){return{fillRect(){},fillText(){}};}};}};
const root=new T.Group();function box(x,y,z,w,h,d){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.position.set(x,y,z);root.add(m);return m;}
box(0,-.5,0,30,1,30);box(0,1,-2,8,2,.15);box(3,.25,3,2,.5,2);
const scene=new WalkScene(root),walker=new Walker(scene);walker.position.set(0,0,0);
for(let i=0;i<120;i++)walker.step(1/60,1,0,0);
assert(walker.position.z>-1.65,'Thin wall must stop the body');assert(walker.position.z<-1,'Player should walk toward the wall');
walker.position.set(-8,0,0);let top=0;assert(walker.jump());assert.equal(walker.jump(),false,'No airborne double jump');
for(let i=0;i<120;i++){walker.step(1/60,0,0,0);top=Math.max(top,walker.position.y);}
assert(top>1&&top<1.5);assert.equal(walker.position.y,0);assert(walker.grounded);assert.equal(walker.eye.y,EYE_HEIGHT);
walker.position.set(-8,0,0);for(let i=0;i<500;i++)walker.step(1/60,1,0,0);assert(walker.position.z>=-15,'Cannot walk off the floor');
const straight=new Walker(scene),diagonal=new Walker(scene);straight.position.set(-8,0,8);diagonal.position.copy(straight.position);
for(let i=0;i<30;i++){straight.step(1/60,1,0,0);diagonal.step(1/60,1,1,0);}
assert(Math.abs(straight.position.distanceTo(new T.Vector3(-8,0,8))-diagonal.position.distanceTo(new T.Vector3(-8,0,8)))<.01,'Diagonal walking cannot be faster');
let floors=0;
for(let level=0;level<LEVELS.length;level++){
 const world=createWorld(level,1234,5678);
 for(let floor=0;floor<(world.floors?.length||1);floor++){
  setWorldFloor(world,floor);const group=world.floors?.[floor]?.group||world.group,baseY=world.floors?.[floor]?.baseY||0;
  addWalkAccess(group,level===12?floor:level,baseY);if(world.floors?.[floor]?.merged)connectWalkDecks(group,baseY);
  const area=new WalkScene(group,baseY),player=new Walker(area);assert(area.validPosition(player.position.toArray()),LEVELS[level].name+' safe spawn');
  const start=player.position.clone();for(let i=0;i<20;i++)player.step(1/60,1,0,player.spawn.yaw);
  assert(player.position.distanceTo(start)>.15,LEVELS[level].name+' spawn must have room to walk');
  player.jump();for(let i=0;i<120;i++)player.step(1/60,0,0,player.spawn.yaw);
  assert(player.grounded,LEVELS[level].name+' jump must land');assert(player.position.y>=baseY-.1);floors++;
  if(level<2){player.position.set(level===0?-1.7:10.8,0,level===0?8.8:10.1);for(let i=0;i<(level===0?110:117);i++)player.step(1/60,1,0,0);assert(player.position.y>6.5,LEVELS[level].name+' rooftop stairs must be climbable');}
 }
 console.log('PASS walking floors: '+LEVELS[level].name);disposeWorld(world);
}
console.log('PASS: '+floors+' floors have safe, movable spawns and landable jumps; walls, gravity, edges and diagonal speed verified.');
