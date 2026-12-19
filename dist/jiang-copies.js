import * as T from './vendor/three.module.js';
import {battlePower} from './jiang-kit.js';
import {companionWalker,stepCompanion,targetsNear} from './jiang-combat.js';
import {jiangView} from './jiang-view.js';

// Copies share the summon's upgrades. Their staff attacks are part of the paid spell.
export function createCopies(scene,resolve){
 const views=[];
 let squad=[],nextShot=0,nextSearch=0;
 function clear(){
   for(const view of views)view.hide();
   squad=[];nextSearch=0;
 }
 function spawn(a){
   squad=Array.from({length:5},(_,i)=>{
     const angle=a.yaw+Math.PI*2*i/5;
     const walker=companionWalker(a.walker,angle,a.speed);
     const view=views[i]??=jiangView(scene,true);
     return {walker,view,angle,distance:0,offset:new T.Vector3(Math.sin(angle)*2,0,-Math.cos(angle)*2)};
   });
 }
 function frame(s,a,dt,now){
   if(!(s.item.copiesUntil>now)||!s.item.points.skills.includes('copies')){
     if(squad.length)clear();
     return;
   }
   if(!squad.length)spawn(a);
   if(now>=nextSearch){
     const choices=targetsNear(s.world,s.floor,a.pos);
     const assigned=new Set();
     for(const c of squad){
       const pos=c.walker.position;
       let best=Infinity;
       c.target=null;
       for(const t of choices){
         const distance=t.point.distanceTo(pos);
         const score=distance+(assigned.has(t.a)?s.item.range:0);
         if(score<best){best=score;c.target=t;}
       }
       if(c.target)assigned.add(c.target.a);
     }
     nextSearch=now+200;
   }
   const shots=new Map(),ready=now>=nextShot;
   for(const c of squad){
     const pos=c.walker.position,t=c.target;
     const target=t&&!t.a.found&&!t.a.phaseUntil&&t.a.group.visible?t:null;
     const point=target?target.point:a.pos.clone().add(c.offset);
     const d=point.distanceTo(pos);
     if(d>.1)c.angle=Math.atan2(point.x-pos.x,pos.z-point.z);
     const moving=d>(target?3:.5);
     const distance=stepCompanion(c.walker,moving?c.angle:undefined,dt,true);
     c.distance+=distance;
     c.view.pose(pos,c.angle,c.distance,distance>0,dt,false,!c.walker.grounded);
     if(!ready||!target)continue;
     const from=pos.clone();from.y+=1.05;
     if(point.distanceTo(from)>s.item.range)continue;
     const hit=shots.get(target.a)??{a:target.a,point,damage:0};
     hit.damage+=battlePower(s.item,s.mission);
     shots.set(target.a,hit);
     c.view.pulse({type:'copy',hits:[hit],center:point},from);
   }
   if(shots.size){
     nextShot=now+1000/s.item.speed;
     nextSearch=0;
     resolve(s.item,[...shots.values()].map(h=>({...h,damage:Math.round(h.damage*100)/100})));
   }
 }
 return {frame,clear,hide(){for(const view of views)view.hide();}};
}
