import {Vector3} from './vendor/three.module.js';

export const LESSONS=[
  {name:'校准',parts:['lens','compass','beacon','chime','relay']},
  {name:'铺轨',parts:['twin','comet','tide','skylift','salvage','dock','cushion','clockwell']},
  {name:'共鸣',parts:['nebula','chorus','atlas','spore','duet','aurora','sundial','hourglass']},
];

export function activeLesson(run,gun){
  const lesson=run?.starLesson;
  return gun?.id==='academy' && lesson?.token===(gun.loadoutToken??gun.token) && lesson.floor===run.floor ? lesson : null;
}

export function restoreLesson(s,floors){
  const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
  if(!s || typeof s.token!=='string' || !Number.isInteger(s.floor) || s.floor<0 || s.floor>=floors ||
     !point(s.from) || typeof s.firstType!=='string')return null;
  if(s.to && (!point(s.to)||typeof s.secondType!=='string'||!Number.isInteger(s.charge)||s.charge<0||s.charge>5))return null;
  if(s.phase!=null && (!Number.isFinite(s.phase)||s.phase<0||s.phase>=12))return null;
  return s;
}

export const soundingLane=lesson=>Math.floor((lesson.phase??0)/3);

// The first target's imprint relays a single matching signal to the training optic.
export function reflectedSignal(lesson,targets){
  if(!lesson || lesson.to)return null;
  const center=new Vector3().fromArray(lesson.from);
  let nearest=null,best=32*32;
  for(const a of targets){
    if(a.found||a.floor!==lesson.floor||a.type!==lesson.firstType)continue;
    const pos=a.group.localToWorld(a.focus.clone()),distance=pos.distanceToSquared(center);
    if(distance<=best){nearest=pos;best=distance;}
  }
  return nearest;
}

// Project the two manual hits into a strip on the map. Heights do not break the rail.
function rail(from,to){
  const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz);
  return point=>{
    const x=point.x-from.x,z=point.z-from.z;
    const along=length?(x*dx+z*dz)/length:0;
    const side=length?(z*dx-x*dz)/length:x;
    const t=Math.min(1,Math.max(0,length?along/length:0));
    return {distance:Math.hypot(x-t*dx,z-t*dz),side};
  };
}

// Only a successful manual hit advances the lesson. The previous two hits define the finale.
export function advanceLesson(run,gun,target,point,targets,pickups,{collect,floorOpen,trace}){
  const lesson=activeLesson(run,gun),extra=[];
  if(!lesson){
    run.starLesson={token:gun.loadoutToken??gun.token,floor:run.floor,from:point.toArray(),firstType:target.type};
    run.jamLeft=0;
    return {extra,message:'已校准拟态并解除干扰 · 下一枪决定收箱轨道'};
  }
  const from=new Vector3().fromArray(lesson.from);
  if(!lesson.to){
    const project=rail(from,point);
    const crates=pickups.filter(p=>p.floor===run.floor&&!p.picked&&!p.destroyed)
      .map(p=>({p,pos:p.group.getWorldPosition(new Vector3())}))
      .map(e=>({...e,d:project(e.pos).distance})).filter(e=>e.d<=24).sort((a,b)=>a.d-b.d);
    let charge=0;
    for(const {p,pos} of crates){
      if(collect(p)){trace([pos,point]);if(++charge===5)break;}
    }
    Object.assign(lesson,{to:point.toArray(),secondType:target.type,charge,phase:0});
    trace([from,point]);
    return {extra,message:'轨道收取 '+charge+' 箱 · 下一次命中可引导最多 '+(2+charge*2)+' 位同类共鸣'};
  }
  const to=new Vector3().fromArray(lesson.to),project=rail(from,to);
  const width=24,limit=2+2*lesson.charge,candidates=[];
  for(const a of targets){
    if(a===target||a.found||!floorOpen(a.floor)||(a.type!==lesson.firstType&&a.type!==lesson.secondType))continue;
    const pos=a.group.localToWorld(a.focus.clone()),{distance,side}=project(pos);
    if(distance<=width)candidates.push({a,pos,lane:Math.min(3,Math.max(0,Math.floor((side+width)/12)))});
  }
  // Four bands take turns. Each echo jumps from the previous one, including across open decks.
  let last=point;
  for(let beat=0;beat<limit&&candidates.length;beat++){
    let best=-1,bestRank=Infinity;
    for(const [i,e] of candidates.entries()){
      const d=Math.hypot(e.pos.x-last.x,e.pos.z-last.z);
      if(d>65)continue;
      const lane=(soundingLane(lesson)+beat)%4;
      const rank=((e.lane-lane+4)%4)*66+d;
      if(rank<bestRank){best=i;bestRank=rank;}
    }
    if(best<0)break;
    const [next]=candidates.splice(best,1);
    extra.push(next.a);
    if(next.a.floor===run.floor)trace([last,next.pos]);
    last=next.pos;
  }
  delete run.starLesson;
  return {extra,seconds:Math.min(12,2*(1+extra.length)),message:'共鸣接力 '+extra.length+' 位 · 下一枪重新校准'};
}
