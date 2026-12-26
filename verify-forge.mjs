import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {upgradeForgeLife,types,axes,used,emptyPoints,performanceScore,beginTest,press,stats,addPoints,reachOf,createItem,currentItem,hitVisitor,restoreHits} from './dist/forge-state.js';
import {finishForge,equipItem,readForgeWallet,useSwing} from './dist/forge-store.js';
import {visitorsInReach,createExplorer} from './dist/forge-play.js';
import {WALLET,capture} from './dist/save-store.js';
import {newWallet,upgradeWallet} from './dist/armory-state.js';
import {freshMission,recordSwarmCapture} from './dist/mission.js';
import {restoreProgress} from './dist/progress.js';

assert.deepEqual(axes,['power','speed','life','range']);
for(const [kind,life,max] of [['dragon',3000,500],['wand',500,300],['jiang',1000,500]]){
 assert.equal(stats(kind,emptyPoints(kind)).life,life);
 assert.equal(performanceScore(4000,0,kind).points,max);
}
for(const kind of Object.keys(types).filter(k=>!['jiang','dragon','wand','bow'].includes(k))){
 const key=['rain','comet'].includes(kind)?'quantity':'durability';
 const points={...emptyPoints(kind),life:2};
 const oldMax=kind==='rain'?5:kind==='comet'?12:118;
 const item={kind,id:'old',life:oldMax,[key]:oldMax-2,points};
 const saved={forge:{items:[item],selected:item.id}};
 assert(upgradeForgeLife(saved));
 assert.equal(item.life,stats(kind,points).life);
 assert.equal(item[key],item.life-2);
 assert(!upgradeForgeLife(saved));
 assert.equal(currentItem(saved),item);
}
for(const kind of Object.keys(types).filter(k=>!['rain','jiang','dragon','wand','bow'].includes(k))){
 const s=beginTest(kind,2000);
 assert.equal(s.targets.length,10);
 assert.equal(new Set(s.targets).size,3);
 assert(press(s,s.targets[0]%3+1,2300).wrong);
 assert.equal(s.next,0);
 for(let i=0;i<9;i++)assert(press(s,s.targets[i],2400+350*i).ok);
 assert.equal(press(s,s.targets[9],6100).result.points,94);
 assert.equal(press(s,1,6200),null);
 const p=emptyPoints();
 assert.equal(addPoints(p,'life',101,100),100);
 const isPlant=['factory','capsule','magnet'].includes(kind);
 assert.equal(stats(kind,p).life,kind==='comet'?115:isPlant?1700:1050);
 assert.equal(addPoints(p,'range',1,100),0);
 assert.equal(used(p),100);
 assert.equal(stats(kind,emptyPoints()).life,kind==='comet'?15:isPlant?800:150);
 assert.equal(reachOf({kind}),types[kind].range);
 if(kind!=='mirror')assert.equal(stats(kind,{...emptyPoints(),range:100}).range,types[kind].range+(kind==='comet'?50:kind==='magnet'?0:isPlant?100:5));
}
assert.equal(performanceScore(4000,0).points,100);
assert.equal(performanceScore(4500,1).points,94);
assert.equal(performanceScore(4501,1).points,93);
assert.equal(performanceScore(999999,10).points,10);
assert.equal(performanceScore(500,30).points,10);
assert(types.spear.speed>types.sword.speed&&types.sword.speed>types.great.speed);
assert(types.spear.power<types.sword.power&&types.sword.power<types.great.power);
const draft={id:'test',kind:'sword',ms:4000,errors:0,points:{power:35,speed:25,life:0,range:40}};
assert.throws(()=>createItem({}, {...draft,points:emptyPoints()}));
const wallet={...newWallet(),coins:432100,saleQuarters:2,treeTest:[1,2,3],forgeMaterials:{wood:7,iron:12,steel:2}};
globalThis.localStorage={
 [WALLET]:JSON.stringify(wallet),
 getItem(k){return this[k]??null;},setItem(k,v){this[k]=v;}
};
Object.defineProperty(globalThis.navigator,'locks',{value:{request:async(k,fn)=>fn()}});
const item=await finishForge(draft);
assert.equal(item.range,4.8);
assert.equal(item.power,43.2);
assert.equal(item.speed,3.75);
await assert.rejects(()=>finishForge(draft));
const other=await finishForge({...draft,id:'spare',kind:'spear'});
assert.equal(await useSwing(item.id,()=>true),null);
assert(await equipItem(null));
assert.equal(currentItem(readForgeWallet()),null);
assert(await equipItem(item.id));
assert.equal(await useSwing(item.id,()=>false),null);
for(let i=item.life-1;i>=1;i--){
 const swing=await useSwing(item.id,()=>true);
 assert.equal(swing.durability,i);assert(!swing.broken);
}
const last=await useSwing(item.id,()=>true);
assert(last.broken);assert.equal(last.durability,0);
assert.equal(await useSwing(item.id,()=>true),null);
const w=readForgeWallet();
assert.equal(currentItem(w),null);
assert.deepEqual(w.forge.items,[other]);
assert.equal(w.coins,wallet.coins);assert.equal(w.saleQuarters,2);
assert.deepEqual(w.treeTest,[1,2,3]);
upgradeWallet(w);
assert.equal(w.forge.items.length,1);
assert(JSON.stringify(capture()).includes('spare'));
const run=freshMission(0);
assert.equal(hitVisitor(run,0,last.power),56.8);
const [saved]=restoreProgress([{count:8}],JSON.parse(JSON.stringify([run])));
assert.equal(hitVisitor(saved,0,last.power),13.6);
assert.equal(hitVisitor(saved,0,last.power),0);
assert(recordSwarmCapture(0,saved,0));
assert.deepEqual(restoreHits({0:34,1:99,2:100,3:-1,55:20},8,saved.found),{1:99});
const camera=new T.PerspectiveCamera(70,1,.08,200),scene=new T.Scene(),eye=new T.Vector3(0,1.6,0);
const walker={position:new T.Vector3(),eye,grounded:true,distance:0,scene:{near:()=>[]}};
const explorer=createExplorer(scene),axis=new T.Vector3(0,0,-1);
const frame=(third,kind,t)=>explorer.frame(camera,walker,axis,third,kind,t,0);
for(const kind of Object.keys(types)){
 explorer.swing(kind,1000,460);
 frame(true,kind,1.1);assert(scene.children[0].visible);assert(camera.position.z>3);
 frame(false,kind,1.2);assert.equal(scene.children[1].visible,!['comet','rain'].includes(kind));assert(camera.position.equals(eye));
}
const wall=new T.Mesh(new T.BoxGeometry(3,4,.2),new T.MeshBasicMaterial());
wall.position.set(0,1,.85);wall.updateMatrixWorld();
walker.scene.near=()=>[{object:wall}];
frame(true,'sword',3);assert(camera.position.equals(eye));assert(!scene.children[0].visible);
const group=new T.Group(),target=new T.Mesh(new T.SphereGeometry(.15),new T.MeshBasicMaterial());
const a={id:0,floor:0,group:target,focus:new T.Vector3()};
target.userData.alien=a;group.add(target);
const world={group,targets:[a]};
target.position.set(0,1.6,-4.5);group.updateMatrixWorld();
const check=(blade=item)=>visitorsInReach(world,walker,camera,0,blade)[0]??null;
assert.equal(check({kind:'sword'}),null);
assert.equal(check().a,a);
a.floor=1;assert.equal(check(),null);
a.floor=0;target.visible=false;assert.equal(check(),null);
target.visible=true;wall.position.z=-1.5;group.add(wall);group.updateMatrixWorld();
assert.equal(check(),null);
group.remove(wall);
target.position.z=1;group.updateMatrixWorld();assert.equal(check(),null);
target.position.z=-4.9;group.updateMatrixWorld();assert.equal(check(),null);
// Ring of visitors around the player, with two directly in front.
group.clear();world.targets=[];
function spawn(x,z,y=1.6){
 const mesh=new T.Mesh(target.geometry,target.material);
 mesh.position.set(x,y,z);
 const v={id:world.targets.length,floor:0,group:mesh,focus:new T.Vector3()};
 mesh.userData.alien=v;group.add(mesh);world.targets.push(v);
 return v;
}
spawn(0,-1);spawn(0,-2);spawn(-2,0);spawn(2,0);spawn(0,2);
spawn(-1,.05);spawn(1,-1);spawn(0,5.4);spawn(0,5.8);spawn(.35,-1.4);
group.updateMatrixWorld();
function ids(kind,range){
 return visitorsInReach(world,walker,camera,0,{kind,range}).map(v=>v.a.id).sort((a,b)=>a-b);
}
for(const pitch of [0,.95,-1.2]){
 camera.rotation.set(pitch,0,0,'YXZ');
 assert.deepEqual(ids('spear'),[0]);
 for(const kind of ['sword','great'])assert.deepEqual(ids(kind),[0,1,2,3,6,9]);
 assert.deepEqual(ids('orbit'),[0,1,2,3,4,5,6,7,9]);
 assert.deepEqual(ids('orbit',6),[0,1,2,3,4,5,6,7,8,9]);
}
camera.rotation.set(.6,-Math.PI/2,0,'YXZ');
assert.deepEqual(ids('spear'),[3]);
assert.deepEqual(ids('sword'),[0,1,3,4,6,9]);
camera.rotation.set(0,0,0);
world.targets[0].found=true;
assert.deepEqual(ids('spear'),[1]);
world.targets[1].phaseUntil=7;
assert.deepEqual(ids('spear'),[]);
world.targets[5].floor=1;
world.targets[3].group.visible=false;
assert.deepEqual(ids('orbit'),[2,4,6,7,9]);
wall.position.z=1;group.add(wall);group.updateMatrixWorld();
assert.deepEqual(ids('orbit'),[2,6,9]);
assert(types.orbit.range>types.spear.range&&types.orbit.speed<types.great.speed&&types.orbit.power<types.sword.power);
const nova=await finishForge({...draft,id:'nova',kind:'orbit',points:{...emptyPoints(),power:100}});
assert.equal(nova.durability,150);
for(let i=0;i<nova.life-1;i++)await useSwing(nova.id,()=>true);
const targets=visitorsInReach(world,walker,camera,0,nova);
const finalSwing=await useSwing(nova.id,()=>true);
assert(finalSwing.broken);assert.equal(currentItem(readForgeWallet()),null);
const multi=freshMission(0);
for(const {a} of targets)assert.equal(hitVisitor(multi,a.id,finalSwing.power),64);
assert.deepEqual(multi.meleeDamage,{2:36,6:36,9:36});
assert.equal(await useSwing(nova.id,()=>true),null);
console.log('Attack patterns OK: thrust, both sweeps, spin, rear boundary, cover, pitch, heading, range and final hit');
console.log('Forge OK: 10 prompts, score, all stats, inventory, wear, final swing, storage, reach, cover and cameras');
