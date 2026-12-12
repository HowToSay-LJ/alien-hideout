import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {setWorldFloor,moveCitadelGuest} from './dist/citadel.js';
import {observerPosition} from './dist/stages.js';
import {placeAtHide,tryPhaseDodge,restorePhaseMoves} from './dist/hiding.js';
import {freshMission,spendResource,remaining} from './dist/mission.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const ray=new T.Raycaster(),failures=[];let tested=0;
function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
function inspect(w,level,a){
 setWorldFloor(w,a.floor);const root=w.floors?.[a.floor]?.group||w.group,origin=observerPosition(level,a.floor);let shown=0,blocked=0,clues=0;
 for(const m of a.parts.filter(p=>!p.userData.signalStar&&p!==a.phaseRing)){
  const point=m.getWorldPosition(new T.Vector3()),distance=origin.distanceTo(point);ray.set(origin,point.sub(origin).normalize());ray.far=distance+.05;
  const hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&(!h.object.userData.alien||h.object.userData.alien===a));
  if(hit?.object.userData.alien===a){shown++;if(hit.object.userData.clue)clues++;}else if(hit&&!hit.object.userData.alien)blocked++;
 }
 // Nearby visitors may screen one another until the front visitor is found.
 // Check real mesh surfaces too: a hand can be visible around an edge while
 // its exact center is hidden by its own body.
 if(shown<3||clues<1){
  shown=0;clues=0;ray.far=Infinity;
  for(const m of [...a.clueMeshes,...a.parts.filter(p=>!p.userData.clue)]){
   const attr=m.geometry.attributes.position;
   for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/14))){
    const point=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,point.sub(origin).normalize());
    const hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&(!h.object.userData.alien||h.object.userData.alien===a));
    if(hit?.object.userData.alien===a){shown++;if(hit.object.userData.clue)clues++;}
   }
   if(shown>=8&&clues>=3)break;
  }
 }
 if(shown<3||clues<1||blocked<2)failures.push({level,id:a.id,floor:a.floor,slot:a.slot,shown,blocked,clues,name:a.landmark});tested++;
}
for(const level of (process.argv.length>2?process.argv.slice(2).map(Number):[6,7,8,12])){
 const w=createWorld(level,123,456);let pockets=0;w.group.traverse(o=>{if(o.userData.hidePocket)pockets++;});assert.equal(pockets,0,'No added display pockets in ultimate challenges or the finale');
 const relevant=w.targets.filter(a=>a.naturalHiding),original=relevant.map(a=>a.hideSpot);
 if(level!==12){
  for(let shift=0;shift<6;shift++){
   for(const a of relevant)moveCitadelGuest(a,(a.id%3+shift)%6);w.group.updateMatrixWorld(true);for(const a of relevant)inspect(w,level,a);
  }
  relevant.forEach((a,i)=>placeAtHide(a,original[i]));
 }else for(const a of relevant)inspect(w,level,a);
 const runner=freshMission(level,[],123,456),a=relevant.find(t=>t.phase),before=a.group.getWorldPosition(new T.Vector3());
 setWorldFloor(w,a.floor);const ammo=remaining(level,runner).ammo;assert(spendResource(level,runner,'shot'));assert(tryPhaseDodge(w,runner,a,()=>0),'Phase visitor still relocates');assert.equal(remaining(level,runner).ammo,ammo);assert(a.group.getWorldPosition(new T.Vector3()).distanceTo(before)>1);inspect(w,level,a);
 const copy=createWorld(level,123,456);restorePhaseMoves(copy,runner);const twin=copy.targets.find(t=>t.id===a.id);assert(twin.group.getWorldPosition(new T.Vector3()).distanceTo(a.group.getWorldPosition(new T.Vector3()))<1e-6);disposeWorld(copy);
 console.log(JSON.stringify({level:level+1,targets:w.targets.length,natural:relevant.length,pockets,failures:failures.filter(f=>f.level===level)}));disposeWorld(w);
}
assert.deepEqual(failures,[]);console.log('PASS: '+tested+' actual terrain hiding positions retain visible tells, partial occlusion, random slots and saved teleport moves, with no display props.');
