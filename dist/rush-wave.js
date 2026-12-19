import * as T from './vendor/three.module.js';
import {rushReach,rate} from './rush.js';
export function rushTargets(world,run,eye,item,state){
 const reach=rushReach(state,item),near=[],far=[];
 const slots=Math.min(6,1+Math.floor(Math.log2(Math.max(1,rate(state,item)/5))/2));
 for(const a of world.targets){
   if(a.floor!==run.floor||a.found||a.phaseUntil||!a.group.visible)continue;
   const point=a.group.localToWorld(a.focus.clone()),d=point.distanceTo(eye);
   if(d>reach)continue;
   (d<=item.range?near:far).push({a,point,d});
 }
 far.sort((a,b)=>a.d-b.d);
 return {near,far:far.slice(0,slots)};
}
export function rushWave(scene){
 const root=new T.Group();root.userData.walkDecoration=true;scene.add(root);
 const ribbons=Array.from({length:6},(_,i)=>{
   const g=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(17*6),3),idx=[];
   for(let j=0;j<32;j+=2)idx.push(j,j+1,j+2,j+1,j+3,j+2);
   g.setIndex(idx);g.setAttribute('position',points);
   const m=new T.Mesh(g,new T.MeshBasicMaterial({color:i%2?0xafffea:0x41ff9b,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
   m.visible=false;m.frustumCulled=false;root.add(m);return m;
 });
 let age=1;
 function show(eye,targets){
   age=0;
   ribbons.forEach((m,i)=>{
     const t=targets[i];m.visible=!!t;if(!t)return;
     const attr=m.geometry.attributes.position;
     const right=t.point.clone().sub(eye).cross(new T.Vector3(0,1,0)).normalize();
     for(let j=0;j<=16;j++){
       const f=j/16,k=Math.sin(f*Math.PI),p=eye.clone().lerp(t.point,f);
       p.addScaledVector(right,k*(i%2?1:-1)*Math.min(3,t.d*.12));
       p.y+=k*.8-.32*(1-f);
       attr.setXYZ(j*2,p.x,p.y,p.z);
       attr.setXYZ(j*2+1,p.x+right.x*k*.12,p.y+k*.24,p.z+right.z*k*.12);
     }
     attr.needsUpdate=true;m.material.opacity=.96;
   });
 }
 function frame(dt){
   if(age>=.14)return;
   age+=dt;
   for(const m of ribbons){m.material.opacity=Math.max(0,1-age/.14);if(age>=.14)m.visible=false;}
 }
 return {show,frame};
}