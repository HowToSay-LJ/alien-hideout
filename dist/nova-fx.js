import * as T from './vendor/three.module.js';
const tau=2*Math.PI;
export function novaTargets(world,floor,point,r){
 return world.targets.filter(a=>{
   if(a.found||a.floor!==floor)return false;
   const p=a.group.localToWorld(a.focus.clone());
   return Math.hypot(p.x-point.x,p.z-point.z)<=r;
 });
}
// A crystal rosette or a spinning four-arm star field. All distances are game units.
export function novaFX(scene,point,r,galaxy){
 const group=new T.Group();group.position.copy(point);scene.add(group);
 group.userData.nukeEffect=true;
 const palette=galaxy?[0xffc474,0xff65d5,0xa680ff,0x6ecfff]:[0xeeffff,0x4ffffa,0x319bff,0xb3fff1];
 const mat=(color,alpha=1)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity:alpha,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide});
 const add=(geo,material)=>{const obj=new T.Mesh(geo,material);group.add(obj);return obj;};
 const beam=add(new T.CylinderGeometry(.32,1.1,100,16),mat(palette[1]));
 beam.position.y=44;
 const core=add(galaxy?new T.SphereGeometry(1,32,16):new T.OctahedronGeometry(1),galaxy?new T.MeshBasicMaterial({color:0x14072e,transparent:true}):mat(0xefffff));
 const rings=[];
 for(let j=0;j<6;j++){
   const ring=add(new T.TorusGeometry(1,j<3?.009:.032,6,128),mat(palette[j%4]));
   ring.rotation.x=Math.PI/2+(j<3?0:(j-4)*.61);rings.push(ring);
 }
 const pose=new T.Object3D(),color=new T.Color(),n=galaxy?1700:390;
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),mat(0xffffff),n);
 dust.frustumCulled=false;group.add(dust);
 const seeds=Array.from({length:n},(_,i)=>{
   dust.setColorAt(i,color.set(palette[i%4]));
   return [Math.sqrt(Math.random()),Math.random()-.5,Math.random(),Math.random()];
 });
 const petals=[];
 if(!galaxy)for(let j=0;j<12;j++){
   const shard=add(new T.OctahedronGeometry(1),mat(palette[j%4]));
   shard.rotation.set(0,j*tau/12,j%2?.66:1.12,'YXZ');petals.push(shard);
 }
 function frame(t){
   const rise=1-Math.pow(1-Math.min(1,t/1.28),3),fade=Math.min(1,Math.max(0,(3.6-t)/1.6));
   const pulse=Math.sin(Math.min(1,t/3.6)*Math.PI);
   beam.material.opacity=Math.max(0,.82-t*.85);beam.scale.x=beam.scale.z=.6+rise*2;
   core.position.y=2+pulse*7;core.rotation.y=t*2;core.material.opacity=fade;
   core.scale.setScalar(.3+pulse*(galaxy?5:3));if(!galaxy)core.scale.y*=2.4;
   for(let j=0;j<6;j++){
     const o=rings[j],wave=j<3;
     o.position.y=wave?1.2+j:core.position.y;
     o.rotation.y=wave?0:t*(j-3.7);
     o.material.opacity=fade*(wave?.58:.93);
     o.scale.setScalar(wave?Math.max(.001,1-Math.pow(1-Math.max(0,Math.min(1,(t-j*.21)/1.5)),2))*r:core.scale.x*(j-1)*.57);
   }
   petals.forEach((s,j)=>{
     const v=j*tau/12,l=rise*(j%2?8:15);
     s.position.set(-Math.cos(v)*l,6*rise+2,-Math.sin(v)*l);
     s.scale.set(1.5*rise,l,1.5*rise);s.material.opacity=fade*.68;
   });
   dust.material.opacity=fade;
   for(let i=0;i<n;i++){
     const [u,w,z,q]=seeds[i];
     const angle=galaxy?(i%4)*tau/4+u*5+t*(2.6-u*1.8)+w*.54:i*tau/6+w*.26;
     const dist=(.06+u*.94)*r*rise;
     const y=galaxy?core.position.y+dist*.19*Math.sin(angle+t)+w*6:1+Math.sin(Math.min(1,t/(1.65+q*2))*Math.PI)*(4+z*24);
     pose.position.set(Math.cos(angle)*dist,y,Math.sin(angle)*dist);
     pose.rotation.set(t*q,angle,t+u*4);
     const size=galaxy?.045+q*q*.29:.12+.45*q;
     pose.scale.set(size,size*(galaxy?1:4),size);pose.updateMatrix();dust.setMatrixAt(i,pose.matrix);
   }
   dust.instanceMatrix.needsUpdate=true;
   return t<3.6;
 }
 frame(0);
 return {group,age:0,frame};
}