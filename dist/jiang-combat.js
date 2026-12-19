import * as T from './vendor/three.module.js';
import {skills,activeSkills} from './jiang-kit.js';
import {types} from './forge-state.js';
import {STEP_HEIGHT,PLAYER_HEIGHT,GRAVITY,JUMP_SPEED,WALK_SPEED,Walker} from './walking.js';

export function companionWalker(player,yaw,speed){
 const walker=new Walker(player.scene);
 walker.position.copy(beside(player,yaw));
 walker.walkScale=speed/WALK_SPEED;
 return walker;
}

const jumpRise=JUMP_SPEED**2/(2*GRAVITY)-.06;
function canHop(walker,yaw){
 const {scene,position:p}=walker;
 // Look ahead far enough to be rising before reaching the front of the obstacle.
 const lead=walker.walkScale*WALK_SPEED*JUMP_SPEED/GRAVITY;
 for(const d of [.45,lead*.7,lead]){
   const x=p.x+d*Math.sin(yaw),z=p.z-d*Math.cos(yaw);
   const h=scene.ground(x,z,p.y+jumpRise);
   if(h===null||h<=p.y+STEP_HEIGHT)continue;
   if(scene.clear(x,z,h)&&scene.ceiling(p.x,p.z,p.y+PLAYER_HEIGHT)>p.y+PLAYER_HEIGHT+(h-p.y))return true;
 }
 return false;
}

export function stepCompanion(walker,heading,dt,auto){
 const {scene,position:p}=walker;
 const moving=Number.isFinite(heading),distance=WALK_SPEED*walker.walkScale*dt;
 const {x,z}=p;
 if(walker.grounded&&moving){
   if(auto&&canHop(walker,heading))walker.jump();
   else{
     const next=scene.ground(x+distance*Math.sin(heading),z-distance*Math.cos(heading),p.y+STEP_HEIGHT);
     // Walk off a ledge under gravity, but never walk past the map boundary.
     if(next===null||next>=p.y-STEP_HEIGHT)return walkGround(scene,p,heading,distance,auto);
   }
 }
 if(!walker.grounded||moving)walker.step(dt,moving?1:0,0,heading??0);
 return Math.hypot(p.x-x,p.z-z);
}

const turns=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8];
// Sample ground continuously, including at low frame rates. Only auto pursuit steers around obstacles.
export function walkGround(area,pos,yaw,distance,steer=false){
 if(!Number.isFinite(yaw)||distance<=0)return 0;
 const steps=Math.ceil(distance/.15),length=distance/steps;
 let travelled=0;
 for(let i=0;i<steps;i++){
   let moved=false;
   for(const turn of steer?turns:[0]){
     const a=yaw+turn*Math.PI/8;
     const x=pos.x+length*Math.sin(a),z=pos.z-length*Math.cos(a);
     const h=area.ground(x,z,pos.y+STEP_HEIGHT);
     if(h==null||Math.abs(h-pos.y)>STEP_HEIGHT||!area.clear(x,z,h))continue;
     pos.set(x,h,z);travelled+=length;moved=true;break;
   }
   if(!moved)break;
 }
 return travelled;
}
export function beside(player,yaw){
 const area=player.scene,start=player.position;
 for(const offset of [1,-1,.4,-.4,0,2,-2,3]){
   const x=start.x+2.1*Math.sin(yaw+offset),z=start.z-2.1*Math.cos(yaw+offset);
   const h=area.ground(x,z,start.y+STEP_HEIGHT);
   if(h!==null&&Math.abs(start.y-h)<1.3&&area.clear(x,z,h))return new T.Vector3(x,h,z);
 }
 const h=area.ground(start.x,start.z,start.y+STEP_HEIGHT);
 return h===null?player.spawn.position.clone():start.clone().setY(h);
}
export function targetsNear(world,floor,origin){
 const out=[];
 for(const a of world.targets){
   if(a.found||a.floor!==floor||a.phaseUntil||!a.group.visible)continue;
   const point=a.group.localToWorld(a.focus.clone());
   out.push({a,point,d:point.distanceTo(origin)});
 }
 return out.sort((a,b)=>a.d-b.d);
}
export function planAttack(item,origin,choices,id,blind=false,aim=null){
 const s=id?skills[id]:null;
 if(s?.passive)return null;
 if(s?.duration)return {id,type:id,center:origin.clone(),hits:[],buff:true};
 if(id==='ruin'){
   const hits=choices.filter(t=>t.d<=s.radius).map(t=>({...t,damage:Math.round(item.power*s.power/100)}));
   return hits.length?{id,type:id,center:origin.clone(),radius:s.radius,hits}:null;
 }
 if(id&&!s||!choices.length)return null;
 const type=s?.type||'basic',range=s?item.range*s.reach:types.jiang.range;
 const radius=blind?Math.max(25,s.radius?2*s.radius:item.range*s.reach):s?.radius;
 const list=choices.filter(t=>(blind||!t.hidden)&&t.d<=(blind||type==='wave'?radius:range));
 if(!list.length&&!blind)return null;
 if(aim&&!blind&&type!=='wave'){
   const score=t=>t.point.clone().sub(origin).normalize().dot(aim);
   list.sort((a,b)=>score(b)-score(a));
 }
 const first=list[0],center=blind||type==='wave'?origin:first.point;
 let hits;
 if(blind||type==='wave')hits=list.slice(0,s.limit);
 else if(type==='blast')hits=choices.filter(t=>t.point.distanceTo(center)<=radius).sort((a,b)=>a.point.distanceTo(center)-b.point.distanceTo(center)).slice(0,s.limit);
 else if(type==='chain'){
   hits=[first];
   while(hits.length<s.limit){
     let next,dist=radius;
     for(const t of choices){
       if(hits.includes(t))continue;
       const d=t.point.distanceTo(hits.at(-1).point);
       if(d<=dist){dist=d;next=t;}
     }
     if(!next)break;hits.push(next);
   }
 }else if(type==='pierce'){
   const dir=first.point.clone().sub(origin).normalize();
   hits=list.filter(t=>{
     const along=t.point.clone().sub(origin).dot(dir);
     return along>=0&&t.d*t.d-along*along<=radius*radius;
   }).slice(0,s.limit);
 }else hits=list.slice(0,s?.limit??1);
 const damage=Math.round(item.power*(s?.power??100)/100);
 return {type,id,blind,center:center.clone(),radius,hits:hits.map(t=>({...t,damage}))};
}
export function chooseAttack(item,origin,choices,ready,search,random=Math.random,start=0){
 if(!choices.length)return null;
 const ids=activeSkills(item.points);
 for(const id of ['surge','copies']){
   if(ids.includes(id)&&ready(id))return planAttack(item,origin,choices,id);
 }
 const order=start?ids.slice(start).concat(ids.slice(0,start)):ids;
 for(const key of order){
   if(skills[key].duration||!ready(key))continue;
   const plan=planAttack(item,origin,choices,key);
   if(plan)return plan;
 }
 const normal=planAttack(item,origin,choices,null);
 if(normal)return normal;
 if(search&&!choices.some(t=>!t.hidden&&t.d<=item.range)){
   const key=order.find(k=>['blast','wave','swarm'].includes(skills[k].type)&&ready(k));
   if(key&&random()<.4)return planAttack(item,origin,choices,key,true);
 }
 return null;
}
