import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as T from './dist/vendor/three.module.js';
import {NUKE_RADIUS,nukeTargets,nukePickups,destroyNukeTerrain,addNukeScorch,restoreNukeTerrain,restoreNukeBlasts} from './dist/nuke-state.js';
import {NukeSystem} from './dist/nuke.js';
import {freshMission,restoreMission,collectSupply,nukeRemaining,bombRemaining,spendResource,remaining,recordSwarmCapture,missionResult} from './dist/mission.js';
import {getSupplies,availableSupplyKinds} from './dist/supplies.js';
import {freshPractice,refillPractice,refreshPracticeTargets,PRACTICE_SKILLS} from './dist/practice-state.js';
import {WalkScene,Walker} from './dist/walking.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {createLargePracticeWorld} from './dist/large-practice-world.js';
assert.equal(NUKE_RADIUS,40);assert.equal(PRACTICE_SKILLS.length,10);
function fixture(){
 const group=new T.Group(),floor=new T.Group(),upper=new T.Group();group.add(floor,upper);upper.position.y=40;
 function box(parent,x,y,z,w,h,d){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.position.set(x,y,z);parent.add(m);return m;}
 const ground=box(floor,0,-1,0,120,2,120),building=box(floor,0,3,0,8,6,8),far=box(floor,50,3,0,8,6,8),other=box(upper,0,3,0,8,6,8);box(upper,0,-1,0,120,2,120);
 const targets=[];for(const [id,x,y,z,f] of [[0,0,1,0,0],[1,40,70,0,0],[2,40.01,1,0,0],[3,0,1,0,1]]){const g=new T.Group();g.position.set(x,y,z);(f?upper:floor).add(g);g.userData.alien=true;targets.push({id,floor:f,group:g,focus:new T.Vector3(),found:false});}
 const pickups=[10,45].map((x,id)=>{const g=new T.Group();g.position.set(x,0,0);floor.add(g);g.userData.pickup=true;return{id,floor:0,group:g,focus:new T.Vector3(0,.7,0),picked:false};});group.updateMatrixWorld(true);
 return{world:{group,floors:[{group:floor,baseY:0},{group:upper,baseY:40}],targets,pickups},ground,building,far,other};
}
const f=fixture(),center=new T.Vector3();assert.deepEqual(nukeTargets(f.world,center,0).map(a=>a.id),[0,1],'Area clears roofs at any height, never another floor');assert.deepEqual(nukePickups(f.world,center,0).map(p=>p.id),[0]);f.world.pickups[0].destroyed=true;assert.equal(nukePickups(f.world,center,0).length,0);
let area=new WalkScene(f.world.floors[0].group);const player=new Walker(area);player.position.set(0,6,0);player.grounded=true;assert(!area.clear(0,0,0));
const destroyed=destroyNukeTerrain(f.world,center,0);assert(destroyed.includes(f.building));assert(!f.building.visible);assert(f.ground.visible&&f.far.visible&&f.other.visible);assert(f.world.targets[0].group.visible,'Captures are separately recorded, never hidden without progress');
area=new WalkScene(f.world.floors[0].group);assert(area.clear(0,0,0),'Destroyed walls no longer collide');player.scene=area;player.grounded=false;for(let i=0;i<180;i++)player.step(1/60,0,0,0,true);assert.equal(player.position.y,0,'An exploded rooftop cannot leave the player floating');
const marks=addNukeScorch(f.world,new T.Vector3(55,0,0),0);assert.equal(marks.length,1);marks[0].updateWorldMatrix(true,false);const verts=marks[0].geometry.attributes.position;for(let i=0;i<verts.count;i++){const p=new T.Vector3().fromBufferAttribute(verts,i).applyMatrix4(marks[0].matrixWorld);assert(p.x<=60.001&&p.x>=-60.001&&Math.abs(p.z)<=60.001);}
const reloaded=fixture();restoreNukeTerrain(reloaded.world,[{floor:0,point:[0,0,0]}]);assert(!reloaded.building.visible);assert(reloaded.other.visible);assert(fixture().building.visible,'A new run restores the scene');
assert.deepEqual(restoreNukeBlasts([{floor:0,point:[1,2,3]},{floor:99,point:[0,0,0]},{floor:0,point:[NaN,0,0]}],3,2),[{floor:0,point:[1,2,3]}]);
const scene=new T.Scene(),hits=[],sys=new NukeSystem(scene,(point,floor)=>hits.push({point:point.toArray(),floor}));sys.launch(new T.Vector3(1,2,3),0);sys.step(.6);assert.equal(hits.length,0);sys.step(.6);assert.deepEqual(hits,[{point:[1,2,3],floor:0}]);sys.step(10);assert.equal(hits.length,1);sys.animate(3);assert.equal(scene.children.length,0);sys.launch(center,0);sys.launch(center,0);sys.clear();sys.step(2);assert.equal(hits.length,1);assert.equal(scene.children.length,0);
for(let level=0;level<13;level++){
 const run=freshMission(level,[],127,127),boxes=getSupplies(level,127),nukes=boxes.filter(p=>p.nuke);assert.equal(availableSupplyKinds(level).includes('nuke'),level>=6);assert.equal(nukeRemaining(level,run),0);assert(!spendResource(level,run,'nuke'));if(level<6)assert.equal(nukes.length,0);
 if(!nukes.length)continue;const p=nukes[0];run.floor=p.floor;assert(collectSupply(level,run,p.id));assert.equal(nukeRemaining(level,run),1);assert(spendResource(level,run,'nuke'));assert(!spendResource(level,run,'nuke'));assert.equal(run.shots,0);assert.equal(run.hints,0);
 run.nukeBlasts=[{floor:run.floor,point:[0,0,0]}];const box=boxes.find(q=>q.id!==p.id);run.destroyedPickups=[box.id];run.floor=box.floor;const inventory=remaining(level,run);assert(!collectSupply(level,run,box.id),'Destroyed boxes grant no tools');assert.deepEqual(remaining(level,run),inventory);
 const saved=restoreMission(level,level===12?202:level===8?90:level===7?60:level===6?48:level===9?12:level===10?18:24,structuredClone(run));assert.deepEqual(saved.nukeBlasts,run.nukeBlasts);assert.deepEqual(saved.destroyedPickups,run.destroyedPickups);assert.equal(nukeRemaining(level,saved),0);assert.equal(bombRemaining(level,saved),0);assert(!collectSupply(level,saved,box.id));assert.equal(missionResult(level,saved,300).nukeUsed,1);
}
for(const [kind,cap] of [['small',10],['large',20]]){const r=freshPractice(1,kind);for(let i=0;i<cap;i++)assert(spendResource(0,r,'nuke'));assert(!spendResource(0,r,'nuke'));r.nukeBlasts=[{floor:0,point:[0,0,0]}];assert(refillPractice(r));assert.equal(r.practiceStock.nuke,cap);assert.equal(r.nukeBlasts.length,1,'Refill does not repair destroyed terrain');assert(refreshPracticeTargets(r));assert.equal(r.nukeBlasts.length,0);}
const precision=freshMission(9);for(const id of [0,1,2])recordSwarmCapture(9,precision,id);assert.equal(remaining(9,precision).ammo,9);
const baseline=Array.from({length:13},(_,level)=>[0,127,91827].map(seed=>({level,seed,boxes:getSupplies(level,seed,3)}))).flat();assert.equal(crypto.createHash('sha256').update(JSON.stringify(baseline)).digest('hex'),'585527db6520e1d5425770279e48c0609057b6e2c9af47df1208c3a34ce47d2a','Version 3 boxes remain unchanged');
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const large=createLargePracticeWorld(1),target=large.targets.find(a=>a.practiceRegion===3),point=target.group.localToWorld(target.focus.clone()),near=nukeTargets(large,point,0);assert(near.length>1);assert(destroyNukeTerrain(large,point,0).length>10);assert(addNukeScorch(large,point,0).length>0);assert(new Walker(new WalkScene(large.group)).grounded);disposeWorld(large);
for(const index of [6,12]){const w=createWorld(index,91,127),specs=getSupplies(index,127);for(const p of w.pickups)assert.equal(p.nuke,!!specs.find(q=>q.id===p.id).nuke);const floor=index===12?6:1,alien=w.targets.find(a=>a.floor===floor),p=alien.group.localToWorld(alien.focus.clone());assert(nukeTargets(w,p,floor).every(a=>a.floor===floor));assert(destroyNukeTerrain(w,p,floor).length>0);assert(addNukeScorch(w,p,floor).length>0);disposeWorld(w);}
console.log('PASS: 40m area/roof/floor boundaries, falling ordnance, repeated drops, terrain removal and collision rebuild, roof gravity, clipped scorch, terrain/save restoration, destroyed loot stays lost, map-7 balanced box unlock, ten practice skills, expiry cleanup and legacy v3 loot preserved.');
