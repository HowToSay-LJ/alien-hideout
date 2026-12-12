import * as T from './vendor/three.module.js';
import {CAMERA_POSITION,CENTER_YAW,observerPosition} from './stages.js';
import {FINALE_COUNTS,FINALE_OFFSETS,FINALE_SELECTION} from './finale.js';
import {SUPPLY_VERSION,getSupplies,hasSwarmSupply,hasMissileSupply,hasDroneSupply,hasBombSupply,hasNukeSupply,hasMachineSupply} from './supplies.js';

// Fold source decks into adjoining horizontal sectors around one fixed
// observer. This affine transform preserves every original viewing ray:
// depth increases, while width/height and front-facing silhouettes remain.
// Unlike moving landmarks independently, it preserves all hiding surfaces.
export function deckTransform(count,deck){
 const turn=count===2?[0,Math.PI][deck]:[0,-2.0943951023931953,2.0943951023931953][deck];
 const angle=Math.atan2(23,37),c=CAMERA_POSITION;
 const matrix=new T.Matrix4().makeTranslation(c.x,c.y,c.z)
  .multiply(new T.Matrix4().makeRotationY(turn))
  .multiply(new T.Matrix4().makeRotationY(angle))
  .multiply(new T.Matrix4().makeScale(1,1,count===2?1.2:2.8))
  .multiply(new T.Matrix4().makeRotationY(-angle))
  .multiply(new T.Matrix4().makeTranslation(-c.x,-c.y,-c.z));
 return {matrix,turn};
}
export function buildFinale(config,levels,createSource,layoutSeed,supplySeed,supplyVersion=SUPPLY_VERSION,customSupplies){
 const group=new T.Group(),targets=[],pickups=[],floors=[],hideSpots=[],specs=customSupplies??getSupplies(12,supplySeed,supplyVersion).map(p=>({...p,swarm:hasSwarmSupply(12,p.id,supplySeed,supplyVersion),missile:hasMissileSupply(12,p.id,supplySeed,supplyVersion),drone:hasDroneSupply(12,p.id,supplySeed,supplyVersion),bomb:hasBombSupply(12,p.id,supplySeed,supplyVersion),nuke:hasNukeSupply(12,p.id,supplySeed,supplyVersion),machine:hasMachineSupply(12,p.id,supplySeed,supplyVersion)}));
 for(let floor=0;floor<12;floor++){
  const sourceSpecs=specs.filter(p=>p.floor===floor).map(p=>({...p,floor:p.sourceFloor}));
  const source=createSource(floor,layoutSeed,supplySeed,sourceSpecs,{natural:true,supplyVersion}),root=new T.Group();
  for(const spot of source.hideSpots||[]){spot.floor=floor;hideSpots.push(spot);}
  root.name=levels[floor].name;root.visible=floor===0;group.add(root);
  const merged=!!source.floors,segments=source.floors||[];
  if(merged){
   for(const deck of segments){
    const {matrix}=deckTransform(segments.length,deck.index);
    deck.group.position.set(0,0,0);deck.group.rotation.set(0,0,0);deck.group.scale.set(1,1,1);
    deck.group.matrix.copy(matrix);deck.group.matrixAutoUpdate=false;deck.group.visible=true;root.add(deck.group);
   }
   // Keep the original sea, without projecting its oversized plane into
   // neighboring sectors. It belongs to the combined floor only once.
   for(const child of [...source.group.children])root.add(child);
  }else root.add(source.group);
  const selected=new Set(FINALE_SELECTION[floor]);let retained=0;
  for(const a of source.targets){if(!selected.has(a.id)){a.group.removeFromParent();new Set(a.parts.map(p=>p.geometry)).forEach(g=>g.dispose());new Set(a.parts.map(p=>p.material)).forEach(m=>m.dispose());continue;}a.sourceId=a.id;a.sourceFloor=a.floor;a.sourceLevel=floor;a.id=FINALE_OFFSETS[floor]+retained++;a.floor=floor;a.hint=a.hint.replace(/^\dF /,segments[a.sourceFloor]?.name+'：');targets.push(a);}
  for(const p of source.pickups){p.sourceFloor=p.floor;p.floor=floor;pickups.push(p);}
  floors.push({index:floor,name:levels[floor].name,baseY:0,group:root,config:levels[floor],merged,
   regions:segments.map(d=>({name:d.name,yaw:CENTER_YAW-deckTransform(segments.length,d.index).turn})),observer:observerPosition(floor),
   startYaw:merged?CENTER_YAW-deckTransform(segments.length,0).turn:null});
  if(retained!==FINALE_COUNTS[floor])throw new Error('Combined floor target count mismatch');
 }
 group.updateMatrixWorld(true);
 // Folded decks meet along shared edges. Trim only new cover from another
 // deck when it crosses a retained visitor's tells in the combined view.
 const ray=new T.Raycaster(),remove=new Set();
 for(const f of floors.filter(f=>f.merged)){
  const meshLists=new Map();
  for(const s of hideSpots.filter(s=>s.floor===f.index)){if(!meshLists.has(s.sourceFloor))meshLists.set(s.sourceFloor,[]);s.pocket?.traverse(m=>{if(m.isMesh)meshLists.get(s.sourceFloor).push(m);});}
  const origin=observerPosition(12,f.index);
  for(const a of targets.filter(a=>a.floor===f.index)){
   const neighbors=[...meshLists].filter(([deck])=>deck!==a.sourceFloor).flatMap(([,list])=>list);
   for(const m of a.clueMeshes){const point=m.getWorldPosition(new T.Vector3()),delta=point.sub(origin);ray.set(origin,delta.clone().normalize());ray.far=delta.length()-.01;for(const h of ray.intersectObjects(neighbors,false))remove.add(h.object);}
  }
 }
 for(const m of remove)m.removeFromParent();
 return{group,targets,pickups,floors,hideSpots,config,activeFloor:0};
}
