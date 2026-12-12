import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {moveCitadelGuest,setWorldFloor} from './dist/citadel.js';
import {observerPosition} from './dist/stages.js';
import {freshMission,restoreMission,spendResource,remaining,resolveMission,missionResult} from './dist/mission.js';
import {tryPhaseDodge,restorePhaseMoves,placeAtHide,accessibleHide} from './dist/hiding.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const ray=new T.Raycaster(),failures=[];
function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
function hitSamples(w,level,a){
 setWorldFloor(w,a.floor);const origin=observerPosition(level,a.floor),root=w.floors?.[a.floor]?.group||w.group;let body=0,clues=0;
 for(const m of [...a.clueMeshes,...a.parts.filter(m=>!m.userData.clue)]){const attr=m.geometry.attributes.position;
  for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/14))){const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,p.sub(origin).normalize());const hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&(!h.object.userData.alien||h.object.userData.alien===a));if(hit?.object.userData.alien===a){body++;if(hit.object.userData.clue)clues++;}if(body>=8&&clues>=3)return;}
 }failures.push({level,id:a.id,slot:a.slot,spot:a.hideSpot?.key,body,clues});
}
for(let level=0;level<5;level++){const w=createWorld(level);assert(w.targets.every(a=>!a.phase));disposeWorld(w);}
for(const level of [5,6,7,8,9,10,11,12]){
 const w=createWorld(level,123,456);w.group.updateMatrixWorld(true);
 assert(w.targets.some(a=>a.phase));if(level!==5&&level!==12)assert(w.hideSpots.every(s=>s.natural?!s.pocket:s.pocket.children.length>=2));
 for(const a of w.targets.filter(a=>a.phase)){assert(a.phaseRing.position.y>a.height);assert.equal(a.phaseRing.material,a.skin);assert.equal(a.phaseRing.geometry.parameters.arc,Math.PI*2);}
 if(level>=6&&level<12)for(let shift=0;shift<6;shift++){
  for(const a of w.targets)moveCitadelGuest(a,(a.id%3+shift)%6);w.group.updateMatrixWorld(true);
  for(const a of w.targets){assert(a.parts.every(m=>(m.material===a.skin||m.userData.signalStar&&m.material.emissiveIntensity>0)));hitSamples(w,level,a);}
 }
 // Test dodging at exact-ammo limit, including remapped IDs/affine decks.
 for(const a of w.targets)if(a.hideSpot)placeAtHide(a,a.hideSpot);
 const run=freshMission(level,[],123,456),a=w.targets.find(a=>a.phase),before=a.group.getWorldPosition(new T.Vector3()),floor=a.floor;
 if(level===5){const t=w.targets.find(t=>!t.phase);t.found=true;t.group.visible=false;run.found.push(t.id);}
 run.shots=remaining(level,run).ammo-(w.targets.length-run.found.length);const ammo=remaining(level,run).ammo;
 setWorldFloor(w,a.floor);assert(spendResource(level,run,'shot'));assert(tryPhaseDodge(w,run,a,()=>0));assert.equal(remaining(level,run).ammo,ammo);assert.equal(resolveMission(level,run,w.targets.length),'active');assert.equal(a.floor,floor);assert(before.distanceTo(a.group.getWorldPosition(new T.Vector3()))>1);assert(!w.targets.some(t=>t!==a&&!t.found&&t.hideSpot?.key===a.hideSpot.key));assert.equal(run.phaseDodges,1);
 assert.equal(tryPhaseDodge(w,run,a,()=>0),false);assert.equal(missionResult(level,run,w.targets.length).shots,run.shots+1);
 const restored=restoreMission(level,w.targets.length,structuredClone(run)),copy=createWorld(level,123,456);for(const t of copy.targets)if(restored.found.includes(t.id)){t.found=true;t.group.visible=false;}restorePhaseMoves(copy,restored);const twin=copy.targets.find(t=>t.id===a.id);
 assert(twin.phaseDodged);assert(twin.group.getWorldPosition(new T.Vector3()).distanceTo(a.group.getWorldPosition(new T.Vector3()))<1e-6);assert.equal(remaining(level,restored).ammo,ammo);hitSamples(copy,level,twin);disposeWorld(copy);
 // Every relocation destination must keep the new alien's tells shootable.
 const occupied=new Set(w.targets.filter(t=>t!==a).map(t=>t.hideSpot?.key));
 for(const spot of w.hideSpots.filter(s=>s.floor===floor&&!occupied.has(s.key))){placeAtHide(a,spot);if(!spot.natural||accessibleHide(w,a,spot))hitSamples(w,level,a);}
 assert(spendResource(level,run,'shot'));run.found.push(a.id);assert.equal(resolveMission(level,run,w.targets.length),'active');
 const b=w.targets.find(t=>t.phase&&!t.phaseDodged);if(b)assert.equal(tryPhaseDodge(w,run,b,()=>.99),false);
 console.log(JSON.stringify({level:level+1,spots:w.hideSpots.length,phase:w.targets.filter(a=>a.phase).length,failures:failures.filter(x=>x.level===level)}));disposeWorld(w);
}
assert.deepEqual(failures,[],'Camouflage must preserve hittable body and physical clues at every slot and relocation destination');
console.log('PASS: concealed spawn slots, one dodge maximum, exact-ammo refund, same-floor relocation, save/reload and merged decks.');
