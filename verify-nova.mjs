import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import * as f from './dist/factory-state.js';
import {novaTargets,novaFX} from './dist/nova-fx.js';
import {NukeSystem} from './dist/nuke.js';
const item={kind:'factory',id:'factory-demo',facDemo:true},run={floor:0};
let d=f.factoryOf(run,item);
d.sites[0]=[0,0,0,0];d.paused=true;
const place=i=>f.placeFurnace(d,[i*3,0,0],i);
assert(!place(9));assert(place(0));assert(f.buildConverter(d));
for(let i=1;i<=3;i++){assert(place(i));assert(f.charge(d,i));}
assert(!place(9));assert(!place(10));assert(!f.makeNova(d,0));
d.queue[2]=2;d.queue[3]=1;
f.advanceFactories(run,item,4);
d.stock[7]=0;d.energy.fill(0);assert.equal(d.stock[13],2);assert.equal(d.stock[14],1);assert(f.makeNova(d,0));assert.equal(d.stock[13],0);assert(!f.makeNova(d,0));assert(f.makeNova(d,1));
assert.equal(d.stock[14],0);assert.deepEqual(d.energy,[0,0,0,0]);
run.floor=1;f.advanceFactories(run,item,4);
run.factories=f.restoreFactories(JSON.parse(JSON.stringify(run.factories)));
d=f.factoryOf(run,item);
assert.deepEqual(d.novaStock,[1,0]);assert.deepEqual(d.novaTime,[0,3]);
f.advanceFactories(run,item,3);
assert.deepEqual(d.novaStock,[1,1]);
import {destroyNukeTerrain,restoreNukeTerrain} from './dist/nuke-state.js';
import {freshMission,restoreMission} from './dist/mission.js';
for(const [i,n] of f.novas.entries()){
 const makeFloor=()=>{
   const group=new T.Group();
   for(const x of [50,70,90]){
     const wall=new T.Mesh(new T.BoxGeometry(1,4,1));wall.position.set(x,2,0);group.add(wall);
   }
   return {group};
 };
 const map={floors:[makeFloor(),makeFloor()]};
 assert.equal(destroyNukeTerrain(map,new T.Vector3(),0,n.radius).length,i+1);
 assert(map.floors[1].group.children.every(m=>m.visible));
 const save=freshMission(0);save.novaBlasts=[[],[]];save.novaBlasts[i].push({floor:0,point:[0,0,0]});
 const restored=restoreMission(0,8,JSON.parse(JSON.stringify(save)));
 const reloaded=makeFloor();
 restoreNukeTerrain(reloaded,restored.novaBlasts[i],n.radius);
 assert.deepEqual(reloaded.group.children.map(o=>o.visible),i?[false,false,true]:[false,true,true]);
}
const scene=new T.Scene(),system=new NukeSystem(scene,()=>{}),center=new T.Vector3();
const world={targets:[40,60,85,86,1].map((x,i)=>({floor:i===4?1:0,group:new T.Group(),focus:new T.Vector3(x,0,0)}))};
for(let i=0;i<2;i++){
 const r=f.novas[i].radius;
 assert.equal(novaTargets(world,0,center,r).length,2+i);
 system.effects.push(novaFX(scene,center,r,!!i));
}
system.animate(.5);assert.equal(scene.children.length,2);
system.animate(3.5);assert.equal(scene.children.length,0);
console.log('PASS: both factory chains, energy, floor transfer, saved timers, radii and effects');