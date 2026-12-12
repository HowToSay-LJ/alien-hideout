import * as T from './vendor/three.module.js';
import {observerPosition} from './stages.js';
import {addJammers} from './jamming.js';
import {hasField} from './field-weapons.js';
import {NATURAL_HIDE_LAYOUTS} from './natural-hide-layouts.js';
export const PHASE_CHANCE=.35;
function markPhase(a){
 if(a.id%12!==5)return;
 applyPhase(a);
}
export function applyPhase(a){
 a.phase=true;a.speciesName='跃迁访客';a.clue='头顶悬着一个同色圆环；首次命中时有 35% 概率跃迁一次。';
 const ring=new T.Mesh(new T.TorusGeometry(.28,.04,4,12),a.skin);ring.position.set(0,a.height+.13,0);ring.rotation.x=Math.PI/2;ring.castShadow=true;ring.receiveShadow=true;a.group.add(ring);a.parts.push(ring);a.clueMeshes.push(ring);a.phaseRing=ring;ring.userData.alien=a;ring.userData.clue=true;
}
// The lunar map keeps its authored hiding places. Once a place is cleared,
// a phase visitor may reuse it rather than teleporting into exposed terrain.
function prepareLunarHiding(world){
 world.hideSpots=world.targets.map((a,i)=>{const parent=a.group.parent,d=new T.Group();d.name=a.hint;d.position.copy(a.group.position);parent.add(d);const slots=[new T.Vector3()],spot={key:`5:0:${i}:0`,floor:0,sourceFloor:0,level:5,district:d,slots,slot:0,parent,yaw:a.group.rotation.y,color:a.color.getHex()};a.hideSpot=spot;markPhase(a);return spot;});
 world.group.updateMatrixWorld(true);return world;
}

// Standalone precision maps retain their authored cover. Ultimate maps and
// their finale counterparts use only the existing landscape below.
export function prepareHiding(world,level,k,{natural=false}={}){
 if(level<5)return world;
 if(level===5)return prepareLunarHiding(world);
 if(natural&&NATURAL_HIDE_LAYOUTS[level]?.length===[...new Set(world.targets.map(a=>a.district))].length)return prepareNaturalHiding(world,level);
 const {box,rock,cylinder}=k,spots=[];
 world.group.updateMatrixWorld(true);
 const districts=[...new Set(world.targets.map(a=>a.district))];
 for(const [di,d]of districts.entries()){
  const guests=world.targets.filter(a=>a.district===d),sample=guests[0],floor=sample.floor,observer=observerPosition(level,floor);
  d.userData.hideColors=sample.slots.map((_,i)=>guests[i%guests.length].color.getHex());
  for(const [slot,local]of sample.slots.entries()){
   const point=d.localToWorld(local.clone()),toward=observer.clone().sub(point),slope=toward.y/Math.hypot(toward.x,toward.z);toward.y=0;toward.normalize();
   const yaw=Math.atan2(toward.x,toward.z),color=d.userData.hideColors[slot],pocket=new T.Group();sample.group.parent.add(pocket);pocket.position.copy(sample.group.parent.worldToLocal(point.clone()));pocket.rotation.y=yaw;pocket.userData.hidePocket=true;
   // Tall backing and flanking equipment camouflage the silhouette. The low
   // foreground edge hides legs/torso while keeping the upper tells hittable.
   if((di+slot)%3===0){
    box(pocket,0,.52,-.62,1.8,1.04,.5,color);box(pocket,-.82,.36,.1,.42,.72,.9,color);box(pocket,.84,.25,.2,.38,.5,.7,color);
    for(const x of [-.5,0,.5])box(pocket,x,.58,-.35,.055,.85,.06,color);
   }else if((di+slot)%3===1){
    rock(pocket,-.52,-.52,.85,color);rock(pocket,.6,-.6,.74,color);rock(pocket,-.65,.25,.48,color);rock(pocket,.9,.08,.22,color);
   }else{
    for(const x of [-.65,.65]){cylinder(pocket,x,.45,-.45,.32,.4,.9,color,7);cylinder(pocket,x,.92,-.45,.43,.43,.08,color,7);}box(pocket,0,.72,-.62,1.5,.18,.45,color);
   }
   const h=.23+.46*Math.max(0,slope);box(pocket,-.3,h/2,.46,.32,h,.2,color);
   // A shallow pad ties each pocket into the surrounding work area.
   box(pocket,0,-.045,-.15,2.1,.07,1.8,color);
   const spot={key:`${level}:${floor}:${di}:${slot}`,floor,sourceFloor:floor,level,district:d,slots:sample.slots,slot,parent:sample.group.parent,yaw,color,pocket};spots.push(spot);
  }
  for(const a of guests){const spot=spots.find(s=>s.district===d&&s.slot===a.slot);a.hideSpot=spot;setCamouflage(a,spot.color);
   markPhase(a);
  }
 }
 world.hideSpots=spots;world.group.updateMatrixWorld(true);
 // A nearby empty pocket must not bury another slot's small physical tells.
 // Reserve several narrow viewing rays through each slot, keeping its own
 // backing and partial cover while trimming only overlapping neighbors.
 const owners=new Map(),meshes=[],remove=new Set(),ray=new T.Raycaster();
 for(const s of spots)s.pocket.traverse(m=>{if(m.isMesh){owners.set(m,s);meshes.push(m);}});
 for(const s of spots){const origin=observerPosition(level,s.sourceFloor);
  for(const local of [[.36,.24,.18],[.28,.42,.18],[0,.65,.12],[-.13,.09,.18]]){
   const point=s.pocket.localToWorld(new T.Vector3(...local)),delta=point.sub(origin);ray.set(origin,delta.clone().normalize());ray.far=delta.length()-.025;
   for(const hit of ray.intersectObjects(meshes,false))if(owners.get(hit.object)!==s)remove.add(hit.object);
  }
 }
 for(const m of remove)m.removeFromParent();
 return addJammers(world,level);
}
function setCamouflage(a,color){a.color.set(color);a.skin.color.set(color);}
export function placeAtHide(a,spot){
 spot.district.updateWorldMatrix(true,false);const point=spot.district.localToWorld(spot.slots[spot.slot].clone());spot.parent.add(a.group);a.group.position.copy(spot.parent.worldToLocal(point));a.group.rotation.y=spot.yaw;a.originY=a.group.position.y;
 a.district=spot.district;a.slots=spot.slots;a.slot=spot.slot;a.hideSpot=spot;a.hint=spot.district.name+'：检查设备接缝、石块边缘和露出的手指。';setCamouflage(a,spot.color);a.group.updateWorldMatrix(true,true);
}
export function restorePhaseMoves(world,run){
 for(const a of world.targets){const saved=run.phaseMoves?.[a.id];if(!a.phase||!saved)continue;const spot=world.hideSpots?.find(s=>s.key===saved.spot&&s.floor===a.floor);if(spot){placeAtHide(a,spot);a.phaseDodged=true;}}
}
export function accessibleHide(world,a,spot){
 const origin=world.floors?.[a.floor]?.observer??world.observer??observerPosition(world.config.finale?12:spot.level,a.floor),root=world.floors?.[a.floor]?.group||world.group,ray=new T.Raycaster();let hits=0;
 if(spot.natural){
  let covered=0,total=0;
  for(const m of a.parts.filter(p=>p!==a.phaseRing&&!p.userData.signalStar)){
   const point=m.getWorldPosition(new T.Vector3()),delta=point.sub(origin);ray.set(origin,delta.clone().normalize());ray.far=delta.length()-.015;total++;
   const hit=ray.intersectObject(root,true).find(h=>{for(let q=h.object;q;q=q.parent)if(!q.visible)return false;return !h.object.userData.alien;});
   if(hit)covered++;
  }
  // A different species can fit a slot differently: reject bare, exposed
  // destinations as well as fully buried ones before accepting a teleport.
  if(covered<2||covered/total<.15||covered/total>.85)return false;
  ray.far=Infinity;
 }
 for(const m of a.clueMeshes){const attr=m.geometry.attributes.position;
  for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/8))){const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,p.sub(origin).normalize());const hit=ray.intersectObject(root,true).find(h=>{for(let q=h.object;q&&q!==root.parent;q=q.parent)if(!q.visible)return false;return true;});if(hit?.object.userData.alien===a&&++hits>=3)return true;}
 }return false;
}
export function tryPhaseDodge(world,run,a,random=Math.random,{refundShot=true}={}){
 if(!a.phase||a.phaseDodged||hasField(run,'chime',a.floor)||random()>=PHASE_CHANCE)return false;
 const occupied=new Set(world.targets.filter(t=>t!==a&&!t.found).map(t=>t.hideSpot?.key));
 const options=(world.hideSpots||[]).filter(s=>s.floor===a.floor&&s.key!==a.hideSpot?.key&&!occupied.has(s.key));if(!options.length)return false;
 const different=options.filter(s=>s.district!==a.district),pool=different.length?different:options;
 const start=Math.min(pool.length-1,Math.floor(random()*pool.length)),old=a.hideSpot,oldPosition=a.group.getWorldPosition(new T.Vector3());let spot;
 for(let i=0;i<pool.length;i++){const candidate=pool[(start+i)%pool.length];placeAtHide(a,candidate);
  const point=a.group.getWorldPosition(new T.Vector3());
  if(candidate.natural&&world.targets.some(t=>t!==a&&!t.found&&t.floor===a.floor&&t.group.getWorldPosition(new T.Vector3()).distanceTo(point)<.9))continue;
  if(accessibleHide(world,a,candidate)){spot=candidate;break;}}
 if(!spot){placeAtHide(a,old);a.group.position.copy(a.group.parent.worldToLocal(oldPosition));a.originY=a.group.position.y;a.group.updateWorldMatrix(false,true);return false;}a.phaseDodged=true;
 run.phaseMoves??={};run.phaseMoves[a.id]={spot:spot.key,dodged:true};if(refundShot){run.phaseDodges=(run.phaseDodges||0)+1;run.shots=Math.max(0,run.shots-1);}return true;
}

// Stable, surveyed positions use scenery that was already part of each map.
// This path adds no meshes, pads, fences, rocks or target-specific scenery.
function prepareNaturalHiding(world,level){
 const spots=[],districts=[...new Set(world.targets.map(a=>a.district))];
 for(const [di,d]of districts.entries()){
  const guests=world.targets.filter(a=>a.district===d),sample=guests[0],rows=NATURAL_HIDE_LAYOUTS[level][di];
  const slots=rows.map(p=>new T.Vector3(...p.slice(0,3)));d.userData.hideSlots=slots;d.userData.hideColors=rows.map(p=>p[3]);
  for(const [slot,p]of slots.entries()){
   const point=d.localToWorld(p.clone()),observer=observerPosition(level,sample.floor);
   spots.push({key:level+':'+sample.floor+':'+di+':'+slot,floor:sample.floor,sourceFloor:sample.floor,level,district:d,slots,slot,parent:sample.group.parent,yaw:Math.atan2(observer.x-point.x,observer.z-point.z),color:rows[slot][3],natural:true});
  }
  for(const a of guests){const spot=spots.find(s=>s.district===d&&s.slot===a.slot);placeAtHide(a,spot);a.naturalHiding=true;markPhase(a);}
 }
 world.hideSpots=spots;world.group.updateMatrixWorld(true);return addJammers(world,level);
}
