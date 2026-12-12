import fs from 'node:fs';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {setWorldFloor} from './dist/citadel.js';
import {observerPosition} from './dist/stages.js';
import {NATURAL_HIDE_LAYOUTS} from './dist/natural-hide-layouts.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
const layouts=structuredClone(NATURAL_HIDE_LAYOUTS),ray=new T.Raycaster();let checked=0,changed=0;
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
for(const level of [6,7,8,9,10,11]){
 const w=createWorld(level,123,456,undefined,{natural:true}),districts=[...new Set(w.targets.map(a=>a.district))];
 for(const [di,d]of districts.entries()){
  const guests=w.targets.filter(a=>a.district===d),floor=guests[0].floor,root=w.floors?.[floor]?.group||w.group,origin=observerPosition(level,floor),baseY=w.floors?.[floor]?.baseY||0;
  setWorldFloor(w,floor);const meshes=[];root.traverse(m=>{if(m.isMesh&&!m.userData.alien&&!m.userData.pickup&&!m.material.map){for(let p=m;p;p=p.parent)if(p.userData.background||p.userData.pickup)return;meshes.push(m);}});
  function valid(local){
   const point=d.localToWorld(local.clone());
   for(const a of guests){
    a.group.position.copy(a.group.parent.worldToLocal(point.clone()));a.group.rotation.y=Math.atan2(origin.x-point.x,origin.z-point.z);a.group.updateWorldMatrix(true,true);
    let covered=0,total=0,body=0,clues=0;
    for(const m of a.parts.filter(p=>p!==a.phaseRing&&!p.userData.signalStar)){
     const end=m.getWorldPosition(new T.Vector3()),delta=end.sub(origin);ray.set(origin,delta.clone().normalize());ray.far=delta.length()-.015;total++;
     if(ray.intersectObjects(meshes,false).length)covered++;
    }
    if(covered<2||covered/total<.15||covered/total>.8)return false;
    ray.far=Infinity;
    for(const m of [...a.clueMeshes,...a.parts.filter(p=>!p.userData.clue)].filter(p=>p!==a.phaseRing&&!p.userData.signalStar)){
     const attr=m.geometry.attributes.position;
     for(let n=0;n<attr.count;n+=Math.max(1,Math.floor(attr.count/14))){
      const end=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n));ray.set(origin,end.sub(origin).normalize());
      const hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&(!h.object.userData.alien||h.object.userData.alien===a));
      if(hit?.object.userData.alien===a){body++;if(hit.object.userData.clue)clues++;}
      if(body>=8&&clues>=3)break;
     }
     if(body>=8&&clues>=3)break;
    }
    if(body<8||clues<3)return false;
   }
   return true;
  }
  for(let slot=0;slot<6;slot++){
   checked++;const row=layouts[level][di][slot],initial=new T.Vector3(...row.slice(0,3));if(valid(initial))continue;
   let replacement;
   search:for(const radius of [.12,.24,.4,.6,.9,1.3,1.8,2.5,3.5,5])for(let i=0;i<32;i++){
    const local=initial.clone().add(new T.Vector3(Math.cos(i*Math.PI/16)*radius,0,Math.sin(i*Math.PI/16)*radius));
    if(layouts[level][di].some((p,s)=>s!==slot&&Math.hypot(local.x-p[0],local.z-p[2])<.9))continue;
    const point=d.localToWorld(local.clone());ray.set(point.clone().setY(baseY+8),new T.Vector3(0,-1,0));ray.far=8.3;
    const ground=ray.intersectObjects(meshes,false).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.65);if(!ground||ground.point.y>baseY+6)continue;
    point.y=ground.point.y+.025;
    const torso=point.clone().add(new T.Vector3(0,.32,0));if(meshes.some(m=>{if(['BufferGeometry','ShapeGeometry'].includes(m.geometry.type))return false;m.geometry.computeBoundingBox();return m.geometry.boundingBox.clone().expandByScalar(-.02).containsPoint(m.worldToLocal(torso.clone()));}))continue;
    let supported=true;for(const [dx,dz]of [[-.18,0],[.18,0],[0,.18],[0,-.18]]){ray.set(point.clone().add(new T.Vector3(dx,.18,dz)),new T.Vector3(0,-1,0));ray.far=.38;if(!ray.intersectObjects(meshes,false).length){supported=false;break;}}if(!supported)continue;
    local.copy(d.worldToLocal(point));if(valid(local)){replacement=local;break search;}
   }
   if(!replacement)throw Error('No repair at '+level+'/'+di+'/'+slot);
   layouts[level][di][slot]=[...replacement.toArray().map(n=>+n.toFixed(4)),row[3]];changed++;
   console.log(JSON.stringify({level,di,slot,name:d.name,from:row.slice(0,3),to:layouts[level][di][slot].slice(0,3)}));
  }
 }
 disposeWorld(w);
}
fs.writeFileSync('dist/natural-hide-layouts.js','// Existing terrain only: [local x, ground y, local z, camouflage color].\nexport const NATURAL_HIDE_LAYOUTS={\n'+Object.entries(layouts).map(([key,rows])=>' '+JSON.stringify(key)+':[\n'+rows.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n ]').join(',\n')+'\n};\n');
console.log('Checked '+checked+' terrain slots; refined '+changed+'.');
