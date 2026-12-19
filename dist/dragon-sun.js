import * as T from './vendor/three.module.js';
import {dragons} from './dragons.js';

const tau=Math.PI*2,up=new T.Vector3(0,1,0);
export function createSun(scene,center,run,world,camera,resolve,burst){
 const root=new T.Group(),sun=new T.Group();
 root.userData.walkDecoration=true;scene.add(root);root.add(sun);
 sun.position.copy(center);
 function mesh(parent,geo,color,opacity=1){
   const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
   parent.add(m);return m;
 }
 mesh(sun,new T.IcosahedronGeometry(.69,3),0xfff4af);
 for(const r of [.78,.93,1.12])mesh(sun,new T.SphereGeometry(r,24,16),0xffad32,.19);
 const orbit=dragons.map((d,i)=>{
   const ring=mesh(sun,new T.TorusGeometry(1.03+i*.085,.022,6,60),d.color,.87);
   const gem=mesh(ring,new T.OctahedronGeometry(.135),d.color);
   gem.position.x=1.03+i*.085;
   const ray=mesh(root,new T.CylinderGeometry(.055,.019,1,7),d.color);
   const tip=mesh(root,new T.OctahedronGeometry(.16),d.color);
   ray.visible=tip.visible=false;
   return {ring,ray,tip,d};
 });
 const volleySeconds=2;
 let time=0,next=volleySeconds,age=0,firing=false,floor=run.floor;
 const targets=()=>world.targets.filter(a=>a.floor===run.floor&&!a.found&&!a.phaseUntil&&a.group.visible)
   .map(a=>({a,point:a.group.localToWorld(a.focus.clone())})).sort((a,b)=>a.point.distanceToSquared(sun.position)-b.point.distanceToSquared(sun.position));
 function stop(){
   firing=false;
   for(const b of orbit){b.ray.visible=b.tip.visible=false;b.target=null;}
 }
 function step(dt,player){
   time+=dt;
   if(time+1e-8>=50)return false;
   if(floor!==run.floor){floor=run.floor;stop();}
   if(player){
     const forward=camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
     const destination=player.eye.clone().addScaledVector(forward,7);
     destination.y+=2.6+.24*Math.sin(time*2);
     sun.position.lerp(destination,1-Math.exp(-6*dt));
   }
   sun.scale.setScalar(Math.min(1,50-time)*(1+.05*Math.sin(time*5)));
   for(const {ring,d} of orbit){
     const a=d.index*tau/5;
     ring.rotation.set(a+time*.7,a*.5+time*.5,time*1.8+a);
   }
   if(time+1e-8>=next){
     next+=volleySeconds;age=0;firing=true;
   }
   if(!firing)return true;
   const live=targets();
   if(!live.length){stop();return true;}
   age+=dt;
   const progress=Math.min(1,age/.48);
   const hits=new Map();
   for(const b of orbit){
     const t=live.find(v=>v.a===b.target)??live[b.d.index%live.length];
     b.target=t.a;
     const from=b.ring.children[0].getWorldPosition(new T.Vector3());
     const delta=t.point.clone().sub(from);
     b.tip.position.copy(from).addScaledVector(delta,progress);
     b.ray.position.lerpVectors(from,b.tip.position,.5);
     b.ray.scale.y=delta.length()*progress;
     b.ray.quaternion.setFromUnitVectors(up,delta.normalize());
     b.tip.visible=b.ray.visible=true;
     if(progress===1){
       burst(t.point,b.d.color,7,.7);
       if(!hits.has(t.a))hits.set(t.a,{...t,damage:0});
       hits.get(t.a).damage+=50;
     }
   }
   if(progress===1){
     stop();
     resolve({kind:'dragon',eclipse:true,power:50},[...hits.values()]);
   }
   return true;
 }
 function dispose(){
   root.removeFromParent();
   root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
 }
 return {run,world,step,dispose,label:()=> '五行太阳 '+Math.ceil(50-time)+'秒'+(next<50?' · '+Math.max(0,Math.ceil(next-time))+'秒后齐射':'')};
}