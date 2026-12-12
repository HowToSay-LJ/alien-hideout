import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {moveCitadelGuest} from './dist/citadel.js';
import {observerPosition,surveyPoint} from './dist/stages.js';
import {SUPPLIES,CITADEL_SUPPLY_SITES} from './dist/supplies.js';
import {ultimateSupplySites} from './dist/ultimate-layouts.js';
import {precisionSupplySites} from './dist/precision-layout.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const ray=new T.Raycaster(),failures=[];let targetViews=0,supplyViews=0;
for(let level=2;level<12;level++){
 const world=createWorld(level,0,0),floors=world.floors||[{group:world.group,index:0,baseY:0}];
 const additions=floors.map(f=>f.group.children.find(o=>o.userData.settlement));
 for(let slot=0;slot<(level>=6?6:1);slot++){
  if(level>=6)for(const a of world.targets)moveCitadelGuest(a,slot);
  world.group.updateMatrixWorld(true);
  for(const a of world.targets){
   const origin=observerPosition(level,a.floor),addition=additions[a.floor];let blocked=0;
   for(const part of a.clueMeshes){const point=part.getWorldPosition(new T.Vector3()),distance=origin.distanceTo(point);ray.set(origin,point.sub(origin).normalize());ray.far=distance-.1;
    if(ray.intersectObject(addition,true).length)blocked++;
   }
   if(blocked)failures.push({level,floor:a.floor,target:a.id,slot,blocked});targetViews++;
  }
 }
 for(const f of floors){
  const sites=level>=9?precisionSupplySites(level):level>=7?ultimateSupplySites(level,f.index):level===6?CITADEL_SUPPLY_SITES[f.index]:[];
  const positions=SUPPLIES[level].filter(p=>p.floor===f.index).map(p=>p.survey?surveyPoint(p.position[0],p.position[2],.8):new T.Vector3(p.position[0],.8,p.position[2]));
  positions.push(...sites.map(([u,v])=>surveyPoint(u,v,.8)));
  for(const point of positions){point.y+=f.baseY;const origin=observerPosition(level,f.index),distance=origin.distanceTo(point);ray.set(origin,point.sub(origin).normalize());ray.far=distance-.2;if(ray.intersectObject(additions[f.index],true).length)failures.push({level,floor:f.index,supply:true});supplyViews++;}
 }
 disposeWorld(world);
}
console.log(JSON.stringify({targetViews,supplyViews,failures}));assert.deepEqual(failures,[],'New buildings must not cover target tells or supply sites, including all random slots');
