import * as T from './vendor/three.module.js';
import {makeHiker} from './forest-world.js';
import {visitorHealth} from './forge-state.js';

// A crew belongs to one mirror sword in one ordinary mission, across floors.
export function crewSize(run,item){
 return run.mirrorCrews?.[item.id]??0;
}
export function splitMirrors(run,item,captures){
 if(item.broken){
   delete run.mirrorCrews?.[item.id];
   delete run.mirrorSwings?.[item.id];
   return 0;
 }
 const added=captures*item.copies;
 if(added)(run.mirrorCrews??={})[item.id]=crewSize(run,item)+added;
 return added;
}
export function planMirrors(item,targets,run,origin){
 const choices=[];
 for(const a of targets){
   if(a.floor!==run.floor||a.found||a.phaseUntil||!a.group.visible)continue;
   const point=a.group.localToWorld(a.focus.clone());
   const hp=visitorHealth(run,a.id);
   if(hp>0)choices.push({a,point,hp,distance:point.distanceToSquared(origin),damage:0,attacks:0});
 }
 choices.sort((a,b)=>a.distance-b.distance||a.a.id-b.a.id);
 const limit=1+crewSize(run,item);
 // The owner goes first. Only copies assigned an attack advance their own counter.
 const swings=run.mirrorSwings?.[item.id]?.slice()??[];
 let count=0,wear=0;
 // Share targets only after everyone has a target. Resolve each visitor once.
 while(count<limit&&wear<item.durability){
   const before=count;
   for(const hit of choices){
     if(hit.damage>=hit.hp)continue;
     hit.damage=++hit.attacks*item.power;
     if(count===0)wear++;
     else{
       const slot=count-1;
       swings[slot]=((swings[slot]??0)+1)%10;
       if(swings[slot]===0)wear++;
     }
     if(++count===limit||wear===item.durability)break;
   }
   if(before===count)break;
 }
 return {count,wear,hits:choices.filter(h=>h.attacks),commit(){
   if(count>1)(run.mirrorSwings??={})[item.id]=swings;
 }};
}

// Animate one copy of the actual explorer rig, then instance its posed parts.
export function mirrorView(scene,sword){
 const root=new T.Group(),hero=makeHiker(),pose=new T.Object3D(),dest=new T.Vector3(),matrix=new T.Matrix4();
 sword.position.set(.07,-.6,-.04);hero.hand.add(sword);
 const parts=[],allies=[],jobs=[];
 root.visible=false;scene.add(root);
 hero.body.traverse(source=>{
   if(!source.isMesh)return;
   const color=source.material.color.clone().lerp(new T.Color(0x53fafa),.31);
   const material=new T.MeshStandardMaterial({color,flatShading:true,emissive:0x0d686e,emissiveIntensity:.49,transparent:true,opacity:.78});
   const mesh=new T.InstancedMesh(source.geometry,material,1000);
   mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   parts.push({source,mesh});root.add(mesh);
 });
 const trail=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),
   new T.LineBasicMaterial({color:0x93ffee,transparent:true,depthWrite:false}));
 trail.frustumCulled=false;root.add(trail);
 let age=1;
 function idle(){jobs.length=0;age=1;trail.visible=false;}
 function clear(){root.visible=false;allies.length=0;idle();}
 function pulse(hits,eye){
   jobs.length=0;age=0;
   const end=hits[0].point,line=trail.geometry.attributes.position;
   line.setXYZ(0,eye.x,eye.y-.25,eye.z);line.setXYZ(1,end.x,end.y,end.z);line.needsUpdate=true;
   for(const h of hits){
     const n=h.attacks-(h===hits[0]?1:0);
     for(let i=0;i<n;i++)jobs.push({point:h.point,slot:i,total:n});
   }
 }
 function frame(dt,time,eye,crew){
   age+=dt;
   // Limit rendered instances only. All copies participate in attack planning.
   const count=Math.min(crew,1000);
   trail.visible=age<.32;trail.material.opacity=Math.max(0,1-age/.32);
   root.visible=count>0||trail.visible;
   if(!root.visible)return;
   const slash=Math.sin(Math.PI*Math.min(1,age/.43));
   hero.pose(time,{distance:time*3,grounded:true,speed:age<.32?1:.17});
   hero.hand.rotation.x=1.05+.28*slash;hero.hand.rotation.y=1.5*slash;
   sword.rotation.set(-1.82-1.1*slash,0,-.35+.33*slash);
   hero.body.updateMatrixWorld(true);
   for(let i=0;i<count;i++){
     const job=jobs[i],focus=job?.point||eye;
     const n=job?.total||Math.max(1,count-jobs.length),slot=job?.slot??(i-jobs.length);
     const angle=n<=8?slot*Math.PI*2/n+time*.45:slot*2.39996+time*.22;
     const radius=(job?1.05:2.55)+(n<=8?0:.45*Math.sqrt(slot));
     dest.set(radius*Math.sin(angle),job?-.86:-1.56,radius*Math.cos(angle)).add(focus);
     const pos=allies[i]??=eye.clone().add(new T.Vector3(0,-1.45,0));
     pos.lerp(dest,1-Math.exp(-dt*14));
     pose.position.copy(pos);pose.rotation.y=Math.atan2(pos.x-focus.x,pos.z-focus.z);
     pose.scale.setScalar(n>22?.64:.88);pose.updateMatrix();
     for(const {source,mesh} of parts)mesh.setMatrixAt(i,matrix.multiplyMatrices(pose.matrix,source.matrixWorld));
   }
   allies.length=count;
   for(const {mesh} of parts){mesh.count=count;mesh.instanceMatrix.needsUpdate=true;}
 }
 return {clear,pulse,frame,idle};
}
