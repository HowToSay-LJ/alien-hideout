import * as T from './vendor/three.module.js';
import {PULL_DISTANCE} from './gravity-state.js';

const CELL=8,STEP=1.5;
const directions=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,0],[0,-1,0]];
const v=new T.Vector3(),localA=new T.Vector3(),localB=new T.Vector3(),ray=new T.Ray(),cross=new T.Vector3();
const trace=new T.Raycaster(),hits=[];
function solid(object,root){
 for(let p=object;p&&p!==root.parent;p=p.parent){
  if((p!==root&&!p.visible)||p.userData.alien||p.userData.pickup||p.userData.walkDecoration||p.userData.background||p.userData.nukeDestroyed||p.userData.drone||p.userData.swarm)return false;
 }
 return object.isMesh&&!object.material?.map&&object.geometry.type!=='PlaneGeometry';
}
function intersects(entry,a,b,sight){
 const {mesh,inv,box}=entry;
 localA.copy(a).applyMatrix4(inv);localB.copy(b).applyMatrix4(inv);
 if((localA.x<box.min.x&&localB.x<box.min.x)||(localA.x>box.max.x&&localB.x>box.max.x)||
    (localA.y<box.min.y&&localB.y<box.min.y)||(localA.y>box.max.y&&localB.y>box.max.y)||
    (localA.z<box.min.z&&localB.z<box.min.z)||(localA.z>box.max.z&&localB.z>box.max.z))return false;
 const length=localA.distanceTo(localB);
 if(length<1e-8)return false;
 ray.set(localA,v.subVectors(localB,localA).normalize());
 if(!ray.intersectBox(box,cross))return false;
 if(mesh.geometry.type==='BoxGeometry'){
  if(box.containsPoint(localA)){
   // A camouflaged visitor may start partly embedded in its original prop.
   // Permit a short exit through the nearby face, never a trip through the solid.
   const exit=localA.distanceTo(cross)/length*a.distanceTo(b);
   if(sight)return box.containsPoint(localB)||exit>.06;
   // For a visitor authored inside cover, allow continuous motion towards
   // a nearby outside face even when it takes several steps to emerge.
   let depth=Infinity;
   for(const axis of ['x','y','z']){
    const gap=Math.min(localA[axis]-box.min[axis],box.max[axis]-localA[axis]);
    depth=Math.min(depth,gap*entry.scale[axis]);
   }
   return exit>depth*1.75+.3;
  }
  return localA.distanceTo(cross)<length-.00001;
 }
 trace.set(a,v.subVectors(b,a).normalize());trace.near=.008;trace.far=a.distanceTo(b)-.008;hits.length=0;
 mesh.raycast(trace,hits);return hits.length>0;
}
export class GravityGeometry{
 constructor(root,base=0){
  this.base=base;this.cells=new Map();this.stamp=0;
  root.updateWorldMatrix(true,true);
  root.traverse(mesh=>{
   if(!solid(mesh,root))return;
   const bounds=new T.Box3().setFromObject(mesh),size=bounds.getSize(new T.Vector3());
   if(bounds.max.y<=base+.12||Math.max(size.x,size.z)<.75||size.y<.12)return;
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   const inv=mesh.matrixWorld.clone().invert(),m=inv.elements;
   const scale=new T.Vector3(1/Math.hypot(m[0],m[4],m[8]),1/Math.hypot(m[1],m[5],m[9]),1/Math.hypot(m[2],m[6],m[10]));
   const entry={mesh,box:mesh.geometry.boundingBox,inv,scale,bounds,stamp:0};
   for(let x=Math.floor(bounds.min.x/CELL);x<=Math.floor(bounds.max.x/CELL);x++)
    for(let z=Math.floor(bounds.min.z/CELL);z<=Math.floor(bounds.max.z/CELL);z++){
     const key=x+','+z;if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(entry);
    }
  });
 }
 blocked(a,b,sight=false){
  const stamp=++this.stamp,dx=b.x-a.x,dz=b.z-a.z;
  let x=Math.floor(a.x/CELL),z=Math.floor(a.z/CELL);
  const endX=Math.floor(b.x/CELL),endZ=Math.floor(b.z/CELL),sx=Math.sign(dx),sz=Math.sign(dz);
  let tx=dx?((x+(sx>0?1:0))*CELL-a.x)/dx:Infinity,tz=dz?((z+(sz>0?1:0))*CELL-a.z)/dz:Infinity;
  const stepX=dx?CELL/Math.abs(dx):Infinity,stepZ=dz?CELL/Math.abs(dz):Infinity;
  const low=Math.min(a.y,b.y),high=Math.max(a.y,b.y);
  while(true){
   for(const e of this.cells.get(x+','+z)||[]){
    if(e.stamp===stamp)continue;e.stamp=stamp;
    if(e.bounds.max.y>=low&&e.bounds.min.y<=high&&intersects(e,a,b,sight))return true;
   }
   if(x===endX&&z===endZ)return false;
   if(z===endZ||(x!==endX&&tx<tz)){x+=sx;tx+=stepX;}
   else{z+=sz;tz+=stepZ;}
  }
 }
}

function push(heap,item){
 let i=heap.length;heap.push(item);
 while(i){const p=(i-1)>>1;if(heap[p].score<=item.score)break;heap[i]=heap[p];i=p;}heap[i]=item;
}
function pop(heap){
 const first=heap[0],last=heap.pop();if(!heap.length)return first;
 let i=0;while(i*2+1<heap.length){
  let c=i*2+1;if(c+1<heap.length&&heap[c+1].score<heap[c].score)c++;
  if(heap[c].score>=last.score)break;heap[i]=heap[c];i=c;
 }
 heap[i]=last;return first;
}
function waypoints(node,end){
 const points=end?[end.toArray()]:[];
 while(node.parent){points.push(node.point.toArray());node=node.parent;}
 return points.reverse();
}

// Search in world metres. The goal is a distance from the selected point,
// so a trip around a wall never spends any of the 15 m of inward progress.
export function* planPull(area,start,anchor,eye,headroom=.25){
 const initial=start.distanceTo(anchor),radius=Math.max(0,initial-PULL_DISTANCE);
 if(initial<.02)return [];
 const top=new T.Vector3(),sample=new T.Vector3();
 const visible=p=>!area.blocked(p,eye,true)||!area.blocked(top.copy(p).addScaledVector(T.Object3D.DEFAULT_UP,headroom),eye,true);
 const legal=(a,b,wasVisible)=>{
  if(b.y<area.base+.04||area.blocked(a,b))return false;
  const steps=Math.max(1,Math.ceil(a.distanceTo(b)/.8));
  for(let i=1;i<=steps;i++){
   const exposed=visible(sample.lerpVectors(a,b,i/steps));
   if(wasVisible&&!exposed)return false;
   wasVisible=exposed;
  }
  return true;
 };
 const root={point:start,x:0,y:0,z:0,cost:0,score:0,parent:null,visible:visible(start)};
 const heap=[root],costs=new Map([['0,0,0',0]]);
 let best=root,bestDistance=initial,visited=0;
 while(heap.length&&visited<720){
  const n=pop(heap),p=n.point,dist=p.distanceTo(anchor),need=dist-radius;
  if(n.cost>costs.get([n.x,n.y,n.z].join(',')))continue;
  // Try the precise boundary first, including when the click is closer than 15 m.
  const end=p.clone().lerp(anchor,Math.min(1,Math.max(0,need)/Math.max(.001,dist)));
  if(visible(end)&&legal(p,end,n.visible))return waypoints(n,end);
  if(n.visible&&dist<bestDistance){best=n;bestDistance=dist;}
  for(const [dx,dy,dz] of directions){
   const x=n.x+dx,y=n.y+dy,z=n.z+dz,key=[x,y,z].join(',');
   const cost=n.cost+STEP*Math.hypot(dx,dy,dz);
   if(cost>= (costs.get(key)??Infinity)||cost>65)continue;
   const next=new T.Vector3(start.x+x*STEP,start.y+y*STEP,start.z+z*STEP);
   if(next.distanceTo(anchor)<radius)continue; // Never overshoot the pull allowance.
   if(!legal(p,next,n.visible))continue;
   const exposed=visible(next),remaining=next.distanceTo(anchor)-radius;
   costs.set(key,cost);
   // Prefer lateral routes around structures. Rising over a roof remains
   // possible when a visitor is boxed in or started on elevated scenery.
   push(heap,{x,y,z,point:next,cost,visible:exposed,parent:n,
    score:cost+1.45*remaining+Math.max(0,next.y-Math.max(start.y,end.y))*.55+(exposed?0:3)});
  }
  if(++visited%3===0)yield;
 }
 return waypoints(best);
}
