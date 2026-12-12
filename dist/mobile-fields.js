import {Line3,Vector3} from './vendor/three.module.js';

export const MOBILE_FIELDS={
  clockskiff:{name:'追时沙漏艇',price:68000,rounds:10,interval:240,duration:56,speed:18,color:'#996329',glyph:'⧖',
    note:'放飞后，它会去追本层最近的访客。每追满 10 米，艇里就存下 1 秒。追到才抓人，把存下的时间加回关卡，每次最多加 4 秒，最多补到开局时间。休息 3 秒再出发，每艘飞 56 秒。'},
  scoutwing:{name:'巡航探照翼',price:48000,rounds:12,interval:240,duration:54,speed:15,turnSeconds:5,period:2,radius:32,color:'#147a90',glyph:'⋙',
    note:'点地面放飞探照翼。它会在本层巡航 54 秒，每飞 5 秒就拐弯，换个方向找人。每 2 秒照出周围 32 米的访客。瞄准青色光圈开枪，隔墙也能抓到。'},
  towshuttle:{name:'折返牵引梭',price:76000,rounds:10,interval:250,duration:52,speed:24,chainRadius:28,color:'#925824',glyph:'⇄',
    note:'点地面定下返回点。牵引梭会飞去给最近的访客挂线。旁边 28 米内还有一位，就一起带回。飞回发射点才算抓到，随后再出发，持续 52 秒。放在藏点中间，来回更快。'},
  lightcruiser:{name:'织光巡洋舰',price:100000,rounds:10,interval:240,duration:56,speed:24,radius:8,crateRadius:10,color:'#6653a1',glyph:'⟡',
    note:'点地面放飞巡洋舰。再用普通枪点另一处地面或墙面，同层巡洋舰就向那里飞，指路免费。它沿途张开光网，抓住航线旁 8 米内的访客，收走 10 米内的补给箱。到站后盘旋待命，途中也能改道。每艘持续 56 秒。'}
};

const focus=a=>a.group.localToWorld(a.focus.clone());
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<5000);
const validId=(id,count)=>Number.isSafeInteger(id)&&id>=0&&id<count;

export function restoreFlight(f,count){
  if(!Object.hasOwn(MOBILE_FIELDS,f.id))return {};
  if(!validPoint(f.home))return null;
  if(f.id==='clockskiff'){
    const targetId=validId(f.targetId,count)?f.targetId:null;
    return {home:[...f.home],targetId,travelled:targetId!==null && Number.isFinite(f.travelled)?Math.max(0,Math.min(40,f.travelled)):0,
      readyAt:Number.isFinite(f.readyAt)?Math.max(0,Math.min(f.age+3,f.readyAt)):0};
  }
  if(f.id==='lightcruiser'){
    if(!validPoint(f.waypoint)||(f.orbitAt!==null&&!(Number.isFinite(f.orbitAt)&&f.orbitAt>=0&&f.orbitAt<=f.age)))return null;
    return {home:[...f.home],waypoint:[...f.waypoint],orbitAt:f.orbitAt};
  }
  const ids=list=>[...new Set((Array.isArray(list)?list:[]).filter(id=>validId(id,count)))];
  if(f.id==='scoutwing'){
    if(!validPoint(f.turn))return null;
    const flight={home:[...f.home],turn:[...f.turn],marked:ids(f.marked)};
    if(validPoint(f.legFrom)&&Number.isFinite(f.legAt)&&f.legAt>=0&&f.legAt<=f.age&&
       Math.floor(f.legAt/MOBILE_FIELDS.scoutwing.turnSeconds)===Math.floor(f.age/MOBILE_FIELDS.scoutwing.turnSeconds)){
      flight.legFrom=[...f.legFrom];flight.legAt=f.legAt;
    }
    return flight;
  }
  return {home:[...f.home],cargo:ids(f.cargo).slice(0,2),returning:f.returning===true,targetId:validId(f.targetId,count)?f.targetId:null};
}

function scan(wing,point,targets){
  wing.marked=targets.filter(a=>a.floor===wing.floor&&!a.found&&focus(a).distanceToSquared(point)<=MOBILE_FIELDS.scoutwing.radius**2).map(a=>a.id);
}

export function launchFlight(f,targets){
  const start=new Vector3().fromArray(f.point);
  start.y+=2;
  f.home=start.toArray();f.point=start.toArray();
  if(f.id==='clockskiff'){f.targetId=null;f.travelled=0;f.readyAt=0;return;}
  if(f.id==='lightcruiser'){f.waypoint=start.toArray();f.orbitAt=0;return;}
  if(f.id==='towshuttle'){f.cargo=[];f.returning=false;f.targetId=null;return;}
  planPatrolLeg(f,0,targets);
  scan(f,start,targets);
}

export function directCruisers(run,point){
  let count=0;
  for(const f of run.fields||[]){
    if(f.id!=='lightcruiser'||f.floor!==run.floor||f.age>=MOBILE_FIELDS.lightcruiser.duration)continue;
    f.waypoint=[point.x,point.y+2,point.z];f.orbitAt=null;count++;
  }
  return count;
}

export function flyCruiser(f,previous,targets,pickups,capture,collect){
  const w=MOBILE_FIELDS.lightcruiser,destination=new Vector3().fromArray(f.waypoint);
  if(f.orbitAt===null){
    const start=new Vector3().fromArray(f.point),distance=start.distanceTo(destination);
    const travel=Math.min(distance,(f.age-previous)*w.speed);
    if(travel>0){
      const end=start.clone().lerp(destination,travel/distance);
      end.toArray(f.point);
      const path=new Line3(start,end),nearest=new Vector3();
      const nearPath=(pos,radius)=>path.closestPointToPoint(pos,true,nearest).distanceToSquared(pos)<=radius*radius;
      for(const a of targets){
        if(a.floor===f.floor&&!a.found&&nearPath(focus(a),w.radius))capture(a,f);
      }
      for(const box of pickups){
        if(box.floor===f.floor&&!box.picked&&!box.destroyed&&nearPath(box.group.getWorldPosition(new Vector3()),w.crateRadius))collect(box,f);
      }
    }
    if(travel<distance)return;
    f.orbitAt=Math.min(f.age,previous+distance/w.speed);
  }
  const elapsed=f.age-f.orbitAt,angle=f.heading+elapsed*1.4,radius=Math.min(4,elapsed*4);
  f.point=[destination.x+radius*Math.cos(angle),destination.y,destination.z+radius*Math.sin(angle)];
}

export function flyClockSkiff(f,previous,targets,capture){
  const w=MOBILE_FIELDS.clockskiff,position=new Vector3().fromArray(f.point);
  let time=Math.max(previous,f.readyAt),bonus=0;
  while(time<f.age){
    let target=f.targetId===null?null:targets.find(a=>a.id===f.targetId && !a.found && a.floor===f.floor);
    if(!target){
      let nearest=Infinity;
      for(const a of targets){
        if(a.found || a.floor!==f.floor)continue;
        const distance=position.distanceToSquared(focus(a));
        if(distance<nearest){target=a;nearest=distance;}
      }
      if(!target){f.age=w.duration;break;}
      f.targetId=target.id;f.travelled=0;
    }
    const end=focus(target),distance=position.distanceTo(end),travel=Math.min(distance,(f.age-time)*w.speed);
    if(distance>0)position.lerp(end,travel/distance);
    position.toArray(f.point);
    f.travelled=Math.min(40,f.travelled+travel);
    if(travel<distance)break;
    capture(target,f);
    bonus+=Math.min(4,Math.floor((f.travelled+1e-8)/10));
    f.readyAt=time+travel/w.speed+3;
    f.targetId=null;f.travelled=0;time=f.readyAt;
  }
  return bonus;
}

function nextTurn(age){
  const interval=MOBILE_FIELDS.scoutwing.turnSeconds;
  return (Math.floor(age/interval)+1)*interval;
}

function planPatrolLeg(f,age,targets){
  const start=new Vector3().fromArray(f.point);
  const incoming=f.legFrom?start.clone().sub(new Vector3().fromArray(f.legFrom)):new Vector3();
  incoming.y=0;incoming.normalize();
  // Exclude both straight ahead and straight back when choosing the next hiding place.
  const maxAlignment=Math.cos(Math.PI/5);
  let offset=null,farthest=0;
  for(const a of targets){
    if(a.found||a.floor!==f.floor)continue;
    const delta=focus(a).sub(start);delta.y+=2;
    const horizontal=Math.hypot(delta.x,delta.z);
    if(horizontal<1 || Math.abs(incoming.dot(delta))>maxAlignment*horizontal)continue;
    if(horizontal>farthest){farthest=horizontal;offset=delta;}
  }
  if(!offset){
    if(incoming.lengthSq()){
      // Even a single remaining visitor, or a row of collinear visitors, gets a sideways search pass.
      offset=new Vector3(-incoming.z,0,incoming.x);
      const towardHome=new Vector3().fromArray(f.home).sub(start);
      offset.multiplyScalar(offset.dot(towardHome)<0?-8:8);
    }else offset=new Vector3(Math.sin(f.heading),0,-Math.cos(f.heading)).multiplyScalar(8);
  }
  offset.clampLength(0,(nextTurn(age)-age)*MOBILE_FIELDS.scoutwing.speed);
  f.legFrom=start.toArray();f.legAt=age;f.turn=start.add(offset).toArray();
}

function patrolPoint(f,age){
  const fraction=(age-f.legAt)/(nextTurn(f.legAt)-f.legAt);
  return new Vector3().fromArray(f.legFrom).lerp(new Vector3().fromArray(f.turn),fraction);
}

export function flyPatrol(f,previous,targets){
  // Old saves only stored the endpoints of a shuttle route. Start the new leg at the saved position.
  if(!f.legFrom)planPatrolLeg(f,previous,targets);
  const {period,turnSeconds}=MOBILE_FIELDS.scoutwing;
  let scanAt=(Math.floor(previous/period)+1)*period,turnAt=nextTurn(previous);
  for(let at=Math.min(scanAt,turnAt);at<=f.age;at=Math.min(scanAt,turnAt)){
    const position=patrolPoint(f,at);
    if(at===scanAt){scan(f,position,targets);scanAt+=period;}
    if(at===turnAt){position.toArray(f.point);planPatrolLeg(f,at,targets);turnAt+=turnSeconds;}
  }
  patrolPoint(f,f.age).toArray(f.point);
}

function chooseTowTarget(f,position,targets,fields){
  const reserved=new Set(f.cargo);
  for(const peer of fields){
    if(peer===f||peer.id!=='towshuttle'||peer.floor!==f.floor)continue;
    for(const id of peer.cargo)reserved.add(id);
    if(peer.targetId!=null)reserved.add(peer.targetId);
  }
  let best=null,maxDistance=f.cargo.length?MOBILE_FIELDS.towshuttle.chainRadius**2:Infinity;
  for(const a of targets){
    if(a.found||a.floor!==f.floor||reserved.has(a.id))continue;
    const d=position.distanceToSquared(focus(a));
    if(d<=maxDistance){best=a;maxDistance=d;}
  }
  return best;
}

export function flyShuttle(f,seconds,targets,fields,capture){
  const position=new Vector3().fromArray(f.point),home=new Vector3().fromArray(f.home);
  let travel=seconds*MOBILE_FIELDS.towshuttle.speed;
  while(travel>0){
    let target=null;
    if(!f.returning){
      target=f.targetId==null?null:targets.find(a=>a.id===f.targetId&&!a.found&&a.floor===f.floor);
      target??=chooseTowTarget(f,position,targets,fields);
      f.targetId=target?.id??null;
      if(!target){
        if(!f.cargo.length&&position.distanceToSquared(home)<1e-8){
          if(!targets.some(a=>a.floor===f.floor&&!a.found))f.age=MOBILE_FIELDS.towshuttle.duration;
          break;
        }
        f.returning=true;
      }
    }
    const destination=f.returning?home:focus(target),distance=position.distanceTo(destination);
    if(distance>travel){position.lerp(destination,travel/distance);break;}
    position.copy(destination);position.toArray(f.point);travel-=distance;
    if(f.returning){
      for(const id of f.cargo){
        const a=targets.find(a=>a.id===id&&!a.found&&a.floor===f.floor);
        if(a)capture(a,f);
      }
      f.cargo=[];f.returning=false;
    }else{
      f.cargo.push(target.id);f.targetId=null;f.returning=f.cargo.length===2;
    }
  }
  position.toArray(f.point);
}
