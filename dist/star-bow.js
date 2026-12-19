import * as T from './vendor/three.module.js';
import {visitorHealth,bowCount} from './forge-state.js';

export function bowTargets(world,run,item,eye){
 const candidates=[];
 for(const a of world.targets){
   if(a.floor!==run.floor||a.found||a.phaseUntil||!a.group.visible)continue;
   const point=a.group.localToWorld(a.focus.clone()),distance=point.distanceTo(eye);
   if(distance<=item.range)candidates.push({a,point,distance,hp:visitorHealth(run,a.id)});
 }
 return candidates.sort((a,b)=>a.hp-b.hp||a.distance-b.distance||a.a.id-b.a.id).slice(0,bowCount(item));
}

// Arrows converge in a single volley. One target can receive at most one arrow.
export function starBow(scene,resolve){
 const headGeo=new T.OctahedronGeometry(.11);
 const heads=new T.InstancedMesh(headGeo,new T.MeshBasicMaterial({toneMapped:false}),18);
 const segments=8,colors=[],pos=new T.BufferAttribute(new Float32Array(18*segments*6),3);
 for(let i=0;i<18;i++){
   const tint=new T.Color(['#69faff','#ffda78','#b399ff'][i%3]);
   heads.setColorAt(i,tint);
   for(let j=0;j<segments;j++)for(let k=0;k<2;k++)colors.push(...tint.clone().multiplyScalar(1-(j+k)*.114).toArray());
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',pos);
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const trails=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 for(const m of [heads,trails]){
   m.visible=false;m.frustumCulled=false;m.userData.walkDecoration=true;scene.add(m);
 }
 const arrow=new T.Object3D(),up=new T.Vector3(0,1,0);
 let flight;
 function clear(){flight=null;heads.visible=trails.visible=false;}
 function fire(item,targets,run,world,eye,camera){
   const start=eye.clone().addScaledVector(camera.getWorldDirection(new T.Vector3()),.9);
   start.y-=.18;
   const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);
   const shots=targets.map(({a,point},i)=>{
     const angle=(i+1)/(targets.length+1)*Math.PI;
     const arc=right.clone().multiplyScalar(Math.cos(angle)*3.7).addScaledVector(up,.8+Math.sin(angle)*2.6);
     return {a,point,arc};
   });
   flight={item,shots,run,world,start,floor:run.floor,age:0,duration:.86/item.speed};
 }
 function frame(dt,run,world,playing){
   if(!flight)return;
   const f=flight;
   if(f.run!==run||f.world!==world||run.floor!==f.floor||run.status!=='active'){clear();return;}
   if(!playing)return;
   f.age+=dt;
   const t=Math.min(1,f.age/f.duration),live=f.shots.filter(h=>!h.a.found&&!h.a.phaseUntil&&h.a.group.visible);
   if(!live.length){clear();return;}
   let n=0;
   for(const [i,h] of live.entries()){
     h.point.copy(h.a.group.localToWorld(h.a.focus.clone()));
     const at=u=>f.start.clone().lerp(h.point,u).addScaledVector(h.arc,4*u*(1-u));
     let prev=at(t);
     arrow.position.copy(prev);
     arrow.quaternion.setFromUnitVectors(up,at(t+.01).sub(prev).normalize());
     arrow.scale.set(1,3.2,1);arrow.updateMatrix();heads.setMatrixAt(i,arrow.matrix);
     for(let j=1;j<=segments;j++){
       const tail=at(Math.max(0,t-j*.055));
       pos.setXYZ(n++,prev.x,prev.y,prev.z);pos.setXYZ(n++,tail.x,tail.y,tail.z);prev=tail;
     }
   }
   pos.needsUpdate=true;geo.setDrawRange(0,n);heads.count=live.length;heads.instanceMatrix.needsUpdate=true;
   heads.visible=trails.visible=true;
   if(t===1){clear();resolve(f.item,live);}
 }
 return {fire,frame,clear,busy:()=>!!flight};
}