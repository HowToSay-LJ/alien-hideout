import fs from 'node:fs';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {observerPosition} from './dist/stages.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const layouts=fs.existsSync('../natural-hide-checkpoint.json')?JSON.parse(fs.readFileSync('../natural-hide-checkpoint.json','utf8')):{},report=[],ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const excluded=o=>{for(let p=o;p;p=p.parent)if(p.userData.alien||p.userData.pickup||p.userData.background)return true;return false;};
for(const level of [6,7,8,9,10,11]){
 const world=createWorld(level,0,0,undefined,{natural:true,raw:true});world.group.updateMatrixWorld(true);layouts[level]??=[];
 const districts=[...new Set(world.targets.map(a=>a.district))];
 const floors=(world.floors||[{index:0,group:world.group,baseY:0}]).map(f=>{const meshes=[];f.group.traverse(m=>{if(m.isMesh&&!excluded(m)&&!m.material.map)meshes.push(m);});return {...f,meshes,boxes:meshes.map(m=>new T.Box3().setFromObject(m))};});
 for(const [di,d]of districts.entries()){
  if(layouts[level][di])continue;
  const guests=world.targets.filter(a=>a.district===d),floor=floors[guests[0].floor],observer=observerPosition(level,floor.index),localObserver=d.worldToLocal(observer.clone()),inverse=d.matrixWorld.clone().invert();
  const anchors=[];d.traverse(m=>{if(!m.isMesh||excluded(m)||m.material.map)return;m.geometry.computeBoundingBox();const b=m.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(m.matrixWorld)),s=b.getSize(new T.Vector3());if(s.y>.6&&s.x*s.z>.06&&Math.max(s.x,s.z)<40&&b.min.y<1.4)anchors.push({m,b});});
  const seen=new Set(),candidates=[];
  function test(x,z,anchor){
   const key=x.toFixed(2)+','+z.toFixed(2);if(seen.has(key))return;seen.add(key);
   const point=d.localToWorld(new T.Vector3(x,0,z));
   ray.set(point.clone().setY(floor.baseY+8),down);ray.far=8.3;
   const ground=ray.intersectObjects(floor.meshes,false).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.65);if(!ground)return;
   point.y=ground.point.y+.025;if(point.y>floor.baseY+6)return;
   // Keep the feet on existing ground and the body outside solid objects.
   const torso=point.clone().add(new T.Vector3(0,.32,0));if(floor.meshes.some(m=>{if(m.geometry.type==='BufferGeometry'||m.geometry.type==='ShapeGeometry')return false;m.geometry.computeBoundingBox();return m.geometry.boundingBox.clone().expandByScalar(-.02).containsPoint(m.worldToLocal(torso.clone()));}))return;
   for(const [dx,dz]of [[-.18,0],[.18,0],[0,.18],[0,-.18]]){ray.set(point.clone().add(new T.Vector3(dx,.18,dz)),down);ray.far=.38;if(!ray.intersectObjects(floor.meshes,false).length)return;}
   const yaw=Math.atan2(observer.x-point.x,observer.z-point.z);let lowest=1,highest=0;
   for(const a of guests){
    a.group.position.copy(a.group.parent.worldToLocal(point.clone()));a.group.rotation.y=yaw;a.group.updateWorldMatrix(true,true);
    let shown=0,clues=0,total=0;
    for(const part of a.parts){
     const end=part.getWorldPosition(new T.Vector3()),delta=end.clone().sub(observer);ray.set(observer,delta.clone().normalize());ray.far=delta.length()-.015;total++;
     if(!ray.intersectObjects(floor.meshes,false).length){shown++;if(part.userData.clue)clues++;}
    }
    const ratio=shown/total;lowest=Math.min(lowest,ratio);highest=Math.max(highest,ratio);
    if(clues<3||ratio<.22||ratio>.85)return;
   }
   const local=d.worldToLocal(point.clone()),color=anchor.m.material.color.getHex();
   candidates.push({p:[...local.toArray().map(n=>+n.toFixed(4)),color],quality:Math.abs((lowest+highest)/2-.52),lowest,highest});
  }
  function survey(anchor){
   const {b}=anchor;
   if(anchor.m.geometry.type==='BufferGeometry')for(let x=b.min.x;x<=b.max.x;x+=.6)for(let z=b.min.z;z<=b.max.z;z+=.6)test(x,z,anchor);
   for(const gap of [.04,.12,.22,.38,.56,.76,1,1.3])for(const f of Array.from({length:21},(_,i)=>i/20)){
    const x=T.MathUtils.lerp(b.min.x,b.max.x,f),z=T.MathUtils.lerp(b.min.z,b.max.z,f);
    test(x,b.min.z-gap,anchor);test(x,b.max.z+gap,anchor);test(b.min.x-gap,z,anchor);test(b.max.x+gap,z,anchor);
   }
  }
  for(const anchor of anchors)survey(anchor);
  if(candidates.length<400)for(const m of floor.meshes){if(anchors.some(a=>a.m===m))continue;m.geometry.computeBoundingBox();const b=m.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(m.matrixWorld)),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(size.y>.6&&size.x*size.z>.06&&Math.max(size.x,size.z)<25&&Math.abs(center.x)<25&&Math.abs(center.z)<25&&b.min.y<1.4)survey({m,b});}
  candidates.sort((a,b)=>a.quality-b.quality);
  const chosen=[];
  for(const spacing of [3,2,1.4,.9]){
   for(const c of candidates){if(chosen.includes(c)||chosen.some(q=>Math.hypot(c.p[0]-q.p[0],c.p[2]-q.p[2])<spacing))continue;chosen.push(c);if(chosen.length===6)break;}
   if(chosen.length===6)break;
  }
  console.log(JSON.stringify({level,di,name:d.name,candidates:candidates.length,chosen:chosen.length,visibility:chosen.map(c=>[+c.lowest.toFixed(2),+c.highest.toFixed(2)])}));
  if(chosen.length!==6)throw Error('Not enough natural slots at '+level+'/'+di+' '+d.name);
  layouts[level][di]=chosen.map(c=>c.p);fs.writeFileSync('../natural-hide-checkpoint.json',JSON.stringify(layouts));report.push({level,di,name:d.name,positions:chosen});
 }
 disposeWorld(world);
 fs.writeFileSync('dist/natural-hide-layouts.js','// Surveyed against existing terrain: [local x, ground y, local z, camouflage color].\nexport const NATURAL_HIDE_LAYOUTS='+JSON.stringify(layouts)+';\n');
}
fs.writeFileSync('../natural-hiding-report.json',JSON.stringify(report,null,2));
