import * as T from './vendor/three.module.js';
export const NUKE_RADIUS=40,NUKE_DROP_SECONDS=1.2;
export function withinNuke(point,center){return (point.x-center.x)**2+(point.z-center.z)**2<=NUKE_RADIUS**2+1e-8;}
export function destroyNukeTurrets(run,center,floor){
 const before=run.turrets.length;
 run.turrets=run.turrets.filter(t=>{
  const [x,,z]=t.point;
  return t.floor!==floor||!withinNuke({x,z},center);
 });
 return before-run.turrets.length;
}
export function nukeTargets(world,center,floor){return world.targets.filter(a=>!a.found&&a.floor===floor&&withinNuke(a.group.localToWorld(a.focus.clone()),center));}
export function nukePickups(world,center,floor){return world.pickups.filter(p=>!p.picked&&!p.destroyed&&p.floor===floor&&withinNuke(p.group.localToWorld(p.focus.clone()),center));}
export function restoreNukeBlasts(value,used,floors){return Array.isArray(value)?value.slice(0,used).filter(b=>b&&Number.isInteger(b.floor)&&b.floor>=0&&b.floor<floors&&Array.isArray(b.point)&&b.point.length===3&&b.point.every(n=>Number.isFinite(n)&&Math.abs(n)<5000)).map(b=>({floor:b.floor,point:[...b.point]})):[];}
function protectedObject(object){for(let p=object;p;p=p.parent)if(p.userData.alien||p.userData.pickup||p.userData.background||p.userData.swarm||p.userData.drone||p.userData.nukeEffect)return true;return false;}
// Keep the load-bearing ground, including the decks below the other floors.
// The full height of this floor's blast area is cleared, including rooftop visitors.
export function destroyNukeTerrain(world,center,floor,radius=NUKE_RADIUS){
 const group=world.floors?.[floor]?.group||world.group,baseY=world.floors?.[floor]?.baseY||0,removed=[];
 group.updateWorldMatrix(true,true);
 group.traverse(o=>{if(!o.isMesh||o.userData.nukeDestroyed||protectedObject(o))return;const box=new T.Box3().setFromObject(o),dx=Math.max(box.min.x-center.x,0,center.x-box.max.x),dz=Math.max(box.min.z-center.z,0,center.z-box.max.z);if(box.max.y<=baseY+.55||Math.hypot(dx,dz)>radius)return;o.userData.nukeDestroyed=true;o.visible=false;removed.push(o);});
 return removed;
}
// Clip a round scorch mark to each real ground deck; it cannot float beyond
// the map boundary or cover a neighboring segment of the combined finale.
export function addNukeScorch(world,center,floor,radius=NUKE_RADIUS){
 const group=world.floors?.[floor]?.group||world.group,baseY=world.floors?.[floor]?.baseY||0,grounds=[];
 group.updateWorldMatrix(true,true);
 group.traverse(o=>{if(!o.isMesh||protectedObject(o)||o.geometry.type!=='BoxGeometry')return;const box=new T.Box3().setFromObject(o),size=box.getSize(new T.Vector3());if(size.x>10&&size.z>10&&size.y>=.7&&Math.abs(box.max.y-baseY)<.06&&box.distanceToPoint(new T.Vector3(center.x,baseY,center.z))<=radius)grounds.push(o);});
 const result=[];
 for(const ground of grounds){
  ground.geometry.computeBoundingBox();const b=ground.geometry.boundingBox,inverse=ground.matrixWorld.clone().invert();
  let polygon=Array.from({length:64},(_,i)=>new T.Vector3(center.x+Math.cos(i*Math.PI/32)*radius,baseY+.06,center.z+Math.sin(i*Math.PI/32)*radius).applyMatrix4(inverse));
  for(const [axis,edge,sign] of [['x',b.min.x,1],['x',b.max.x,-1],['z',b.min.z,1],['z',b.max.z,-1]]){
   const clipped=[];for(let i=0;i<polygon.length;i++){const a=polygon[i],next=polygon[(i+1)%polygon.length],inside=(a[axis]-edge)*sign>=0,nextInside=(next[axis]-edge)*sign>=0;if(inside)clipped.push(a);if(inside!==nextInside)clipped.push(a.clone().lerp(next,(edge-a[axis])/(next[axis]-a[axis])));}polygon=clipped;
  }
  if(polygon.length<3)continue;
  const points=polygon.map(p=>group.worldToLocal(p.applyMatrix4(ground.matrixWorld))),vertices=[];
  for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]])vertices.push(...p.toArray());
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
  const mark=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x564a3c,transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));mark.userData={nukeEffect:true,walkDecoration:true,ownedMaterial:true};group.add(mark);result.push(mark);
 }return result;
}
export function restoreNukeTerrain(world,blasts,radius=NUKE_RADIUS){for(const b of blasts||[]){const p=new T.Vector3(...b.point);destroyNukeTerrain(world,p,b.floor,radius);addNukeScorch(world,p,b.floor,radius);}}
