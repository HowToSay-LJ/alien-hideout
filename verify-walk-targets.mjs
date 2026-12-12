import * as T from './dist/vendor/three.module.js';
import assert from 'node:assert/strict';
import {createWorld,disposeWorld,LEVELS} from './dist/world.js';
import {WalkScene,EYE_HEIGHT,addWalkAccess} from './dist/walking.js';
globalThis.document={createElement(){return{width:0,height:0,getContext(){return{fillRect(){},fillText(){}};}};}};
const ray=new T.Raycaster();let failures=[];
for(let index=0;index<6;index++){
 const world=createWorld(index);addWalkAccess(world.group,index);const area=new WalkScene(world.group);world.group.updateMatrixWorld(true);
 for(const a of world.targets){
  const center=a.group.getWorldPosition(new T.Vector3());if(center.y<2)continue;
  const points=a.clueMeshes.concat(a.parts).filter(m=>m.isMesh).slice(0,8).map(m=>m.getWorldPosition(new T.Vector3()));let found=null;
  if(index<2){const eye=index===0?new T.Vector3(-1.7,7.25+EYE_HEIGHT,-4.95):new T.Vector3(10.8,6.96+EYE_HEIGHT,-4.525);for(const p of points){ray.set(eye,p.clone().sub(eye).normalize());if(ray.intersectObject(world.group,true)[0]?.object.userData.alien===a){found=eye.toArray();break;}}}
  outer:for(const r of [3,6,10,16,24,32,44,60])for(let n=0;n<20;n++){
   if(found)break outer;
   const x=center.x+Math.sin(n*Math.PI/10)*r,z=center.z+Math.cos(n*Math.PI/10)*r,h=area.ground(x,z,1.8);
   if(h===null||!area.clear(x,z,h))continue;const eye=new T.Vector3(x,h+EYE_HEIGHT,z);
   for(const p of points){ray.set(eye,p.clone().sub(eye).normalize());const hit=ray.intersectObject(world.group,true).find(h=>{for(let q=h.object;q;q=q.parent)if(!q.visible)return false;return true;});if(hit?.object.userData.alien===a){found=eye.toArray();break outer;}}
  }
  if(!found)failures.push({level:index,name:LEVELS[index].name,id:a.id,position:center.toArray()});
 }
 disposeWorld(world);
}
console.log(JSON.stringify({hiddenFromGround:failures},null,2));
assert.equal(failures.length,0,'All elevated targets need a ground or climbable-stair sightline');
