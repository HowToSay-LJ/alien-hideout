import * as T from './vendor/three.module.js';
import {chooseHits} from './wand.js';

export function wandPlay(scene,resolve,burst){
 const queue=[],effects=[];
 let labelTimer,latest;
 function flash(mesh){
   mesh.material.transparent=true;
   mesh.material.depthWrite=false;
   mesh.material.depthTest=false;
   mesh.renderOrder=15;
   scene.add(mesh);effects.push({mesh,time:.25});
 }
 function pulse({s,origin,dir,item,world,floor,series,index}){
   const targets=[];
   for(const a of world.targets){
     if(a.found||a.phaseUntil||a.floor!==floor||!a.group.visible)continue;
     const point=a.group.localToWorld(a.focus.clone()),v=point.clone().sub(origin);
     targets.push({a,point,distance:v.length(),dot:v.normalize().dot(dir),damage:s.power});
   }
   const {direct,hits}=series.points?{direct:[],hits:[]}:chooseHits(s,targets);
   let from=origin;
   const destinations=series.points??(direct.length?direct.map(t=>t.point):[origin.clone().addScaledVector(dir,s.range)]);
   if(s.radius){
     series.points=destinations;
     // Keep the original blast centers, but check current positions on every beat.
     hits.length=0;
     for(const t of targets)if(destinations.some(p=>p.distanceTo(t.point)<=s.radius))hits.push(t);
     if(s.hits>1&&latest===series){
       const label=document.getElementById('wandPulse');
       label.textContent='连续爆炸　'+(index+1)+' / '+s.hits;
       label.hidden=false;
       clearTimeout(labelTimer);
       labelTimer=setTimeout(()=>{label.hidden=true;},550);
     }
   }
   for(const [i,end] of destinations.entries()){
     const color=s.radius?(index%2?0xffda70:0xff7544):s.color;
     const start=i<s.count?origin:from;
     const vector=end.clone().sub(start);
     const ray=new T.Mesh(new T.CylinderGeometry(.045,.022,vector.length(),6),new T.MeshBasicMaterial({color}));
     ray.position.copy(start).lerp(end,.5);
     ray.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vector.normalize());
     flash(ray);
     from=end;
     burst(end,color,10,.45);
     if(s.radius){
       const ring=new T.Mesh(new T.RingGeometry(s.radius*.95,s.radius,64),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
       ring.rotation.x=-Math.PI/2;ring.position.copy(end);flash(ring);
       const core=new T.Mesh(new T.SphereGeometry(Math.min(2,s.radius*.18),16,10),new T.MeshBasicMaterial({color}));
       core.position.copy(end);flash(core);
       burst(end,0xffae55,20,1.2);
     }
   }
   if(hits.length&&series.mission.status==='active')resolve(item,hits);
 }
 function cast(item,s,mission,world,floor,eye,camera){
   const dir=camera.getWorldDirection(new T.Vector3());
   const origin=eye.clone().addScaledVector(dir,.55);
   origin.y-=.18;
   const series={mission};
   if(s.radius&&s.hits>1)latest=series;
   for(let i=0;i<s.hits;i++)queue.push({item,s,mission,world,floor,origin,dir,series,index:i,wait:i*(s.radius ? .34 : .19)});
 }
 function frame(dt,run,world){
   for(let i=effects.length-1;i>=0;i--){
     const e=effects[i],m=e.mesh;
     e.time-=dt;
     m.material.opacity=Math.max(0,e.time*4);
     if(m.geometry.type==='SphereGeometry')m.scale.setScalar(1.2-m.material.opacity);
     if(m.geometry.type==='RingGeometry')m.scale.setScalar(1-m.material.opacity);
     if(e.time<=0){
       scene.remove(m);m.geometry.dispose();m.material.dispose();effects.splice(i,1);
     }
   }
   for(let i=0;i<queue.length;){
     const action=queue[i];
     if(action.mission!==run||action.world!==world||action.floor!==run.floor||(run.status!=='active'&&!(action.series.points&&run.status==='won'))){queue.splice(i,1);continue;}
     action.wait-=dt;
     if(action.wait>0){i++;continue;}
     queue.splice(i,1);pulse(action);
   }
 }
 return {frame,cast};
}