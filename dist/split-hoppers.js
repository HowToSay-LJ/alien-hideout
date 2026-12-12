import {Vector3} from './vendor/three.module.js';

export const SPLIT_HOPPER={
  name:'分身跳跳星',price:48000,rounds:6,interval:240,duration:60,color:'#b15f82',glyph:'✣',
  note:'放下就开始全群共用的 60 秒倒计时。第一跳用 2 秒，抓到访客再分出 3 只。下一代每秒飞 8 米，每跳用 5 秒。往后每代速度减半，每跳多用 3 秒。够不着就接着跳，倒计时结束时一起消失。'
};

const hopSeconds=generation=>2+3*generation;
// Successful jumps can finish at 2, 7, 15, 26, 40 and 57 seconds.
const MAX_GENERATION=6;
export const MAX_HOPPERS=4**MAX_GENERATION;
const focus=a=>a.group.localToWorld(a.focus.clone());
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<5000);

function planHop(from,generation,start,available){
  const origin=new Vector3().fromArray(from);
  let index=-1,best=Infinity;
  for(let i=0;i<available.length;i++){
    const distance=origin.distanceToSquared(available[i].position);
    if(distance<best){best=distance;index=i;}
  }
  const target=index<0?null:available.splice(index,1)[0];
  return {from:[...from],to:target?target.position.toArray():[...from],targetId:target?.id??null,
    generation,start,end:start+hopSeconds(generation)};
}

// Rendering and captures must agree on where a jump can actually land.
export function hopperPosition(h,age,out){
  const dx=h.to[0]-h.from[0],dy=h.to[1]-h.from[1],dz=h.to[2]-h.from[2];
  const distance=Math.hypot(dx,dy,dz),duration=hopSeconds(h.generation);
  const speed=h.generation===0?Math.max(16,distance/duration):16/2**h.generation;
  const reach=Math.min(distance,speed*duration);
  const travel=Math.min(reach,Math.max(0,age-h.start)*speed);
  const t=distance?travel/distance:0,phase=reach?travel/reach:0;
  const height=Math.min(reach*.2,3/(1+h.generation));
  out.set(h.from[0]+dx*t,h.from[1]+dy*t+height*Math.sin(Math.PI*phase),h.from[2]+dz*t);
  return phase;
}

function candidates(f,targets,reserved){
  return targets.filter(a=>a.floor===f.floor&&!a.found&&!reserved.has(a.id)).map(a=>({id:a.id,position:focus(a)}));
}

export function launchHoppers(f,targets){
  f.hoppers=[planHop(f.point,0,0,candidates(f,targets,new Set()))];
}

export function restoreHoppers(f,count){
  if(!Array.isArray(f.hoppers)||!f.hoppers.length||f.hoppers.length>MAX_HOPPERS)return null;
  const hoppers=[];
  for(const h of f.hoppers){
    if(!h||!validPoint(h.from)||!validPoint(h.to)||!Number.isInteger(h.generation)||h.generation<0||h.generation>MAX_GENERATION||
       !Number.isFinite(h.start)||h.start<0||h.start>f.age||h.end!==h.start+hopSeconds(h.generation)||h.end<=f.age||
       !(h.targetId===null||(Number.isSafeInteger(h.targetId)&&h.targetId>=0&&h.targetId<count)))return null;
    hoppers.push({...h,from:[...h.from],to:[...h.to]});
  }
  return {hoppers};
}

export function advanceHoppers(f,targets,capture){
  while(true){
    const at=f.hoppers.reduce((time,h)=>Math.min(time,h.end),Infinity);
    if(at>f.age||at>=SPLIT_HOPPER.duration)return;
    const flying=[],landings=[];
    for(const h of f.hoppers){
      if(h.end!==at){flying.push(h);continue;}
      const target=h.targetId===null?null:targets.find(a=>a.id===h.targetId&&!a.found&&a.floor===f.floor);
      const landing=new Vector3();
      hopperPosition(h,at,landing);
      const hit=target && focus(target).distanceToSquared(landing)<=2**2;
      if(hit)capture(target,f,landing);
      landings.push({point:landing.toArray(),generation:h.generation+(hit?1:0),copies:hit?4:1});
    }
    const available=candidates(f,targets,new Set(flying.map(h=>h.targetId)));
    for(const {point,generation,copies} of landings){
      for(let i=0;i<copies;i++)flying.push(planHop(point,generation,at,available));
    }
    f.hoppers=flying;
  }
}
