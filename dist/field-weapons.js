import {Line3,Vector3} from './vendor/three.module.js';
import {SPLIT_HOPPER,launchHoppers,advanceHoppers,restoreHoppers} from './split-hoppers.js';
import {MOBILE_FIELDS,launchFlight,restoreFlight,flyPatrol,flyShuttle,flyCruiser,flyClockSkiff} from './mobile-fields.js';

export const FIELD_WEAPONS = {
  relay: {name:'分身镜台枪',price:180,rounds:8,interval:240,duration:45,radius:28,color:'#78639f',glyph:'◫',note:'镜台停留 45 秒。在本层用普通枪开火时，每座镜台也向自身 28 米内最近的访客补射一次，每秒至多一次。'},
  dock: {name:'潮汐货仓枪',price:195,rounds:8,interval:240,duration:48,radius:52,period:6,color:'#387d78',glyph:'⚓',note:'货仓工作 48 秒，每 6 秒收取同层 52 米内最近的一个补给箱。你去别层时它也继续收货。'},
  sundial: {name:'日冕转盘枪',price:215,rounds:7,interval:240,duration:48,radius:38,period:12,speed:8,color:'#ad6434',glyph:'☼',note:'转盘以每秒 8 米向本层最近的访客滑行，38 米光臂每 12 秒扫一圈。最多巡行 48 秒，本层清空即收起。'},
  clockwell: {name:'缓时钟锚枪',price:240,rounds:6,interval:240,duration:46,color:'#716239',glyph:'◷',note:'钟锚运转 46 秒。你在它所在楼层时，关卡倒计时按半速流逝，重叠的钟锚维持半速。'},
  cushion: {name:'容错气泡枪',price:270,rounds:6,interval:240,duration:50,radius:45,color:'#537c9b',glyph:'◌',note:'气泡持续 50 秒。普通枪打在同层 45 米内的普通物件上会返还子弹，零失误关也能继续。'},
  spore: {name:'跳跳孢子枪',price:220,rounds:8,interval:240,duration:45,radius:30,period:5,color:'#a35657',glyph:'♧',note:'种下一朵跳跳菇。每 5 秒捕获同层 30 米内最近的访客，然后跳到它的藏身处继续找，持续 45 秒。'},
  chime: {name:'净频风铃枪',price:235,rounds:7,interval:240,duration:50,color:'#367f88',glyph:'♢',note:'部署时立即解除信号封锁。接下来 50 秒，风铃所在楼层的干扰访客无法封锁信号，跃迁访客也无法闪避。'},
  aurora: {name:'极光风琴枪',price:260,rounds:7,interval:240,duration:48,period:4,length:80,laneWidth:8,color:'#437f70',glyph:'▥',note:'沿发射方向铺开四条长 80 米、宽 8 米的琴键。每 4 秒奏响一条，捕获该条带内同层所有高度的访客，从左到右循环 48 秒。'},
  duet: {name:'双生音叉枪',price:280,rounds:7,interval:240,duration:48,radius:42,period:6,color:'#935686',glyph:'♫',note:'每 6 秒在同层 42 米内寻找两位同种拟态，一起捕获。只剩单个时，音叉会等下一拍，持续 48 秒。'},
  lens: {name:'星轨透镜枪',price:320,rounds:6,interval:240,duration:44,radius:2.5,color:'#5063a0',glyph:'◎',note:'透镜持续 44 秒。在它所在的楼层，用普通单发朝墙后开火，也能捕获瞄准线旁 2.5 米内、沿射线最靠前的访客。'},
  spool: {name:'织星线轴枪',price:18000,rounds:10,interval:240,duration:50,radius:4,limit:3,color:'#317f82',glyph:'✧',note:'带 10 发线轴弹。放一个用 1 发，按 V 可以接着放，同层数量不限。每个线轴会在原地停留 50 秒。普通枪打哪里，它们就一起向那里拉线。每开两枪才用 1 发线轴弹，普通弹保留。线轴弹用完后，按 V 开启连线，每枪用 2 发普通弹；再按 V 关闭，每枪用 1 发普通弹。本层最早放的线轴有一半机会免费向随机方向多拉一条线。每条线最多抓住沿线 4 米内的 3 个外星人。'},
  ...MOBILE_FIELDS,
  splithopper:SPLIT_HOPPER,
  cargoprism: {name:'补给折光塔',price:28000,rounds:10,interval:240,duration:54,radius:55,period:6,color:'#248780',glyph:'⬡',note:'把塔放在箱子多的地方。它每 6 秒收走 55 米内最近的一个箱子，再从箱子的位置射出一道光，抓走箱子旁 30 米内最近的访客。塔会留在原地 54 秒。'},
  echoloom: {name:'听声织网台',price:42000,rounds:9,interval:240,duration:54,radius:48,period:3,color:'#9565a7',glyph:'♬',note:'织网台不动。先听 3 秒，记住 48 米内最近访客的伪装。再过 3 秒，抓住这个范围内最多三个同种伪装的访客。它会这样一轮轮地听和抓，持续 54 秒。'},
};

export function deployField(run, id, point, heading, targets=[]) {
  const field={id,floor:run.floor,point:point.toArray(),age:0,heading,lastEcho:-1};
  if(Object.hasOwn(MOBILE_FIELDS,id))launchFlight(field,targets);
  if(id==='echoloom')field.sampleType=null;
  if(id==='splithopper')launchHoppers(field,targets);
  (run.fields ??= []).push(field);
  if(id==='chime')run.jamLeft=0;
  return field;
}

export function restoreFields(saved, floors, count=Infinity) {
  if (!Array.isArray(saved)) return [];
  return saved.filter(f=>f && Object.hasOwn(FIELD_WEAPONS,f.id) && Number.isInteger(f.floor) && f.floor>=0 && f.floor<floors &&
    Array.isArray(f.point) && f.point.length===3 && f.point.every(n=>Number.isFinite(n) && Math.abs(n)<5000) &&
    Number.isFinite(f.age) && f.age>=0 && f.age<FIELD_WEAPONS[f.id].duration)
    .flatMap(f=>{
      const flight=f.id==='splithopper'?restoreHoppers(f,count):restoreFlight(f,count);
      const sample=f.id==='echoloom'?{sampleType:typeof f.sampleType==='string'?f.sampleType:null}:{};
      return flight===null?[]:[{id:f.id,floor:f.floor,point:[...f.point],age:f.age,...sample,heading:Number.isFinite(f.heading)?f.heading:0,
        lastEcho:Number.isFinite(f.lastEcho)?Math.min(f.age,Math.max(-1,f.lastEcho)):-1,...flight}];
    });
}

export function clockFieldLeft(run) {
  let left=0;
  for(const f of run.fields || []) if(f.id==='clockwell' && f.floor===run.floor) left=Math.max(left,FIELD_WEAPONS.clockwell.duration-f.age);
  return left;
}

export function refundsMiss(run, point) {
  return !!point && (run.fields || []).some(f=>f.id==='cushion' && f.floor===run.floor &&
    point.distanceToSquared(new Vector3().fromArray(f.point))<=FIELD_WEAPONS.cushion.radius**2);
}

const tau=2*Math.PI;
export function armAngle(f,age=f.age) { return f.heading+tau*age/FIELD_WEAPONS.sundial.period; }

function sweptByArm(f, from, to, pos) {
  const dx=pos.x-f.point[0], dz=pos.z-f.point[2], distance=Math.hypot(dx,dz);
  if(Math.abs(pos.y-f.point[1])>6 || distance>FIELD_WEAPONS.sundial.radius) return false;
  if(distance<=1) return true;
  const delta=((Math.atan2(dx,-dz)-armAngle(f,from))%tau+tau)%tau;
  const width=Math.asin(1/distance);
  return delta<=armAngle(f,to)-armAngle(f,from)+width || delta>=tau-width;
}

function nearest(items,field,location,available,center=new Vector3().fromArray(field.point),radius=FIELD_WEAPONS[field.id].radius) {
  let best=radius**2, selected=null;
  for(const item of items) {
    if(item.floor!==field.floor || !available(item)) continue;
    const distance=location(item).distanceToSquared(center);
    if(distance<=best){best=distance;selected=item;}
  }
  return selected;
}
const focus=a=>a.group.localToWorld(a.focus.clone());

export function starThreadLines(run,point,random=Math.random){
  const w=FIELD_WEAPONS.spool;
  const spools=(run.fields||[]).filter(f=>f.id==='spool' && f.floor===run.floor && f.age<w.duration);
  const lines=[];
  for(const spool of spools){
    const start=new Vector3().fromArray(spool.point);
    lines.push({spool,start,end:point,copy:false});
  }
  const first=lines[0];
  if(first && random()<.5){
    const angle=random()*tau,y=random()*2-1,horizontal=Math.sqrt(1-y*y);
    const direction=new Vector3(horizontal*Math.cos(angle),y,horizontal*Math.sin(angle));
    const end=first.start.clone().addScaledVector(direction,Math.max(w.radius,first.start.distanceTo(point)));
    lines.push({spool:first.spool,start:first.start,end,copy:true});
  }
  return lines;
}

export function starThreadVictims(lines,targets,floor,skip){
  const w=FIELD_WEAPONS.spool,victims=new Set(),nearest=new Vector3();
  for(const {start,end} of lines){
    const line=new Line3(start,end),lengthSq=line.distanceSq(),candidates=[];
    for(const a of targets){
      if(a===skip || a.found || a.floor!==floor || victims.has(a))continue;
      const pos=focus(a),t=lengthSq>1e-8?line.closestPointToPointParameter(pos,true):0;
      if(line.at(t,nearest).distanceToSquared(pos)<=w.radius**2)candidates.push({a,t});
    }
    candidates.sort((a,b)=>a.t-b.t);
    for(const {a} of candidates.slice(0,w.limit))victims.add(a);
  }
  return [...victims];
}

export function hasField(run,id,floor=run.floor){
  return !!run.fields?.some(f=>f.id===id && f.floor===floor && f.age<FIELD_WEAPONS[id].duration);
}

export function lensTarget(run,targets,ray){
  if(!hasField(run,'lens'))return null;
  return visitorOnRay(targets,run.floor,ray,FIELD_WEAPONS.lens.radius);
}

export function visitorOnRay(targets,floor,ray,radius){
  let nearestDepth=Infinity,selected=null;
  for(const a of targets){
    if(a.found || a.floor!==floor)continue;
    const pos=focus(a),depth=pos.clone().sub(ray.origin).dot(ray.direction);
    if(depth>0 && depth<nearestDepth && ray.distanceSqToPoint(pos)<=radius**2){
      nearestDepth=depth;selected=a;
    }
  }
  return selected;
}

function soundDuet(f,targets,capture){
  const center=new Vector3().fromArray(f.point),voices=new Map();
  for(const a of targets){
    if(a.found || a.floor!==f.floor || focus(a).distanceToSquared(center)>FIELD_WEAPONS.duet.radius**2)continue;
    const partner=voices.get(a.type);
    if(partner){capture(partner,f);capture(a,f);return;}
    voices.set(a.type,a);
  }
}

// The four lanes are half-open so a visitor on a shared edge belongs to one key.
export function auroraLaneCenter(index){
  return (index%4-1.5)*FIELD_WEAPONS.aurora.laneWidth;
}
function playAuroraLane(f,index,targets,capture){
  const w=FIELD_WEAPONS.aurora;
  const sin=Math.sin(f.heading),cos=Math.cos(f.heading);
  for(const a of targets){
    if(a.found || a.floor!==f.floor)continue;
    const pos=focus(a),dx=pos.x-f.point[0],dz=pos.z-f.point[2];
    const along=dx*sin-dz*cos,side=dx*cos+dz*sin;
    if(along<0 || along>w.length || Math.abs(side)>2*w.laneWidth)continue;
    const lane=Math.min(3,Math.floor(side/w.laneWidth+2));
    if(lane===index%4)capture(a,f);
  }
}

function moveSundial(f,previous,targets,capture){
  const w=FIELD_WEAPONS.sundial,center=new Vector3().fromArray(f.point);
  const local=targets.filter(a=>a.floor===f.floor && !a.found).map(a=>({a,pos:focus(a)}));
  // Subdivide delayed frames so the center and the sweeping arm travel together.
  for(let t=previous;t<f.age;){
    let next=null,best=Infinity;
    for(const entry of local)if(!entry.a.found){
      const d=center.distanceToSquared(entry.pos);
      if(d<best){best=d;next=entry;}
    }
    if(!next){f.age=w.duration;return;}
    const end=Math.min(f.age,t+.1),distance=Math.sqrt(best);
    if(distance>0)center.lerp(next.pos,Math.min(1,w.speed*(end-t)/distance));
    center.toArray(f.point);
    for(const {a,pos} of local)if(!a.found && sweptByArm(f,t,end,pos))capture(a,f);
    t=end;
  }
  if(local.every(e=>e.a.found))f.age=w.duration;
}

export function fireMirrors(run, targets, capture) {
  let shots=0;
  for(const f of run.fields || []) {
    if(f.id!=='relay' || f.floor!==run.floor || f.age-f.lastEcho<1) continue;
    const target=nearest(targets,f,focus,a=>!a.found);
    if(target){f.lastEcho=f.age;capture(target,f);shots++;}
  }
  return shots;
}

export function advanceFields(run, seconds, targets, pickups, capture, collect, gainTime) {
  if(!run.fields?.length || !(seconds>0) || !Number.isFinite(seconds)) return;
  for(const f of run.fields){
    const w=FIELD_WEAPONS[f.id],previous=f.age;
    f.age=Math.min(previous+seconds,w.duration);
    if(f.id==='splithopper'){
      advanceHoppers(f,targets,capture);
    }else if(f.id==='scoutwing'){
      if(targets.some(a=>a.floor===f.floor&&!a.found))flyPatrol(f,previous,targets);
      else f.age=w.duration;
    }else if(f.id==='clockskiff'){
      const bonus=flyClockSkiff(f,previous,targets,capture);
      if(bonus)gainTime?.(bonus);
    }else if(f.id==='lightcruiser'){
      flyCruiser(f,previous,targets,pickups,capture,collect);
    }else if(f.id==='towshuttle'){
      flyShuttle(f,f.age-previous,targets,run.fields,capture);
    }else if(f.id==='sundial'){
      moveSundial(f,previous,targets,capture);
    }else if(w.period){
      for(let beat=Math.floor(previous/w.period);beat<Math.floor(f.age/w.period);beat++){
        switch(f.id){
          case 'dock':
          case 'cargoprism': {
            const chest=nearest(pickups,f,p=>p.group.getWorldPosition(new Vector3()),p=>!p.picked&&!p.destroyed);
            if(chest && collect(chest,f) && f.id==='cargoprism'){
              const source=chest.group.getWorldPosition(new Vector3());
              const target=nearest(targets,f,focus,a=>!a.found,source,30);
              if(target)capture(target,f,source);
            }
            break;
          }
          case 'echoloom': {
            if(beat%2===0){
              f.sampleType=nearest(targets,f,focus,a=>!a.found)?.type??null;
            }else if(f.sampleType!==null){
              const center=new Vector3().fromArray(f.point);
              const matches=targets.filter(a=>a.floor===f.floor && !a.found && a.type===f.sampleType)
                .map(a=>({a,d:focus(a).distanceToSquared(center)})).filter(e=>e.d<=w.radius**2);
              matches.sort((a,b)=>a.d-b.d).slice(0,3).forEach(({a})=>capture(a,f));
              f.sampleType=null;
            }
            break;
          }
          case 'spore': {
            const next=nearest(targets,f,focus,a=>!a.found);
            if(next){
              const landing=focus(next);
              capture(next,f);
              landing.toArray(f.point);
            }
            break;
          }
          case 'duet': soundDuet(f,targets,capture);break;
          case 'aurora': playAuroraLane(f,beat,targets,capture);break;
        }
      }
    }
  }
  if(run.fields.some(f=>f.age>=FIELD_WEAPONS[f.id].duration))run.fields=run.fields.filter(f=>f.age<FIELD_WEAPONS[f.id].duration);
}
