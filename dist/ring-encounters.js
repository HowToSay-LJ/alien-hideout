import * as T from './vendor/three.module.js';
import {customObserver,createCustomWorld} from './custom-world.js';
import {box,round,part} from './gold-models.js';
import {finishRingCast,skillBudget} from './ring-powers.js';
import {ringRandom,ringRooms} from './ring-state.js';

const group=(parent,x,y,z)=>{
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
};
const gem=(g,x,y,z,c,size)=>part(g,new T.OctahedronGeometry(size),c,x,y,z,.48);
function ring(g,x,y,z,r,color,flat=false){
  const m=part(g,new T.TorusGeometry(r,.095,7,32),color,x,y,z,.6);
  if(flat)m.rotation.x=Math.PI/2;
  return m;
}
function star(g,x,y,z,c){
  const s=group(g,x,y,z);
  for(let i=0;i<2;i++){
    const m=gem(s,0,0,0,c,.8);m.scale.set(.45,1.35,.45);m.rotation.z=Math.PI*i/2;
  }
  return s;
}
function door(g,c){
  round(g,0x36535c,0,.12,0,2.55,2.8,.24,12);
  ring(g,0,.28,0,2.36,c,true);
  const house=group(g,0,0,0);house.rotation.y=.52;
  box(house,0x35536a,0,2.26,-.5,7.4,4.52,5.5);
  box(house,0x254153,0,.26,-.5,7.85,.52,5.95);
  for(const side of [-1,1]){
    const roof=box(house,c===0xffce61?0xd69339:0x397daa,side*2,5.55,-.5,4.91,.4,6.76);
    roof.rotation.z=-side*.54;
    const trim=box(house,c,side*2,5.52,2.94,4.91,.23,.18,.5);
    trim.rotation.z=-side*.54;
    box(house,c,side*2.78,2.19,2.3,.96,1.8,.21,.6);
    box(house,0x345164,side*2.78,2.19,2.48,.1,1.8,.13);
    box(house,0x345164,side*2.78,2.19,2.48,1.02,.12,.13);
  }
  const attic=part(house,new T.CylinderGeometry(2.9,2.9,5.45,3),0x35536a,0,4.34,-.5);
  attic.rotation.x=Math.PI/2;
  gem(house,0,6.98,-.5,c,.65);
  const arch=group(house,0,.24,2.61);
  for(const side of [-1,1]){
    box(arch,0x213e51,side*1.8,1.72,0,.47,3.5,.54);
    box(arch,c,side*1.76,1.72,.31,.095,3.5,.08,.48);
    gem(arch,side*1.8,3.51,0,c,.38);
  }
  box(arch,0x253455,0,1.65,0,3.1,3.32,.16);
  part(arch,new T.TorusGeometry(1.78,.25,8,24,Math.PI),c,0,3.36,0,.4);
  part(arch,new T.CircleGeometry(1.59,30),0x29385d,0,3.33,0);
  const indicator=ring(arch,0,2.35,.19,1.12,c);
  star(arch,0,2.35,.33,c);
  return indicator.material;
}

// The interior has its own map, scenery, lighting palette, camera, collision group and targets.
// Its deck is reachable only by a portal; it is never an ordinary floor selection.
function interior(world,s,decks,visitors){
  const f=s.floors,green=s.kind===7,crown=s.kind===10;
  const rng=ringRandom(s.layout^0x77333);
  const size=green?40:crown?38:32,side=size/2;
  const accent=green?0x79f8c1:crown?0xffc76c:0xb9a6ff;
  const config={width:size,depth:size,floors:1,objects:[],limits:{},special:true,name:ringRooms[s.kind]};
  const raw=createCustomWorld(config);
  const room=raw.group.children[0],baseY=80*f;
  world.group.add(room);room.position.y=baseY;
  const base=room.children[0];base.material=base.material.clone();base.userData.ownedMaterial=true;
  base.material.color.setHex(green?0x72b698:crown?0x655470:0x516891);
  const wall=green?0x275d60:crown?0x392d54:0x2f446f;
  for(const sideX of [false,true]){
    const edge=group(room,0,0,0);edge.rotation.y=sideX?Math.PI/2:0;
    box(edge,wall,0,2,-side+.5,size,4,1);
    box(edge,accent,0,4.13,-side+.5,size,.22,1.12,.26);
    for(let j=-3;j<=3;j++){
      const x=j*size/8;
      box(edge,0x1e3754,x,2.05,-side+1.06,size/10,3.35,.19);
      if(green){
        box(edge,0x91d3da,x,2.07,-side+1.17,size/10-.28,3.06,.11,.24);
        box(edge,wall,x,2,-side+1.3,.14,3,.13);
      }else{
        for(let i=0;i<7;i++)gem(edge,x+rng()*2-1,.84+rng()*2.5,-side+1.35,accent,.085+rng()*.1);
      }
    }
  }
  for(const r of [4,4.4,side*.72])ring(room,0,.06,0,r,accent,true);
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
    const x=j*5,z=k*5;
    if(!j&&!k)continue;
    if((j+k)%2===0){
      round(room,wall,x,.49,z,1.35,1.1,.98,green?8:4);
      round(room,accent,x,1,z,1.36,1.36,.12,green?8:4,.25);
      if(green){
        for(let n=0;n<6;n++){
          const angle=n*Math.PI/3;
          const leaf=part(room,new T.IcosahedronGeometry(.8),n%2?0x2c795f:0x93c86c,x+Math.sin(angle)*.85,1.63,z+Math.cos(angle)*.85);
          leaf.scale.set(.53,1.38,.53);leaf.rotation.z=-Math.sin(angle)*.6;
        }
        part(room,new T.DodecahedronGeometry(.65),rng()>.5?0xffae98:0xffdf8a,x,2.4,z,.12);
      }else if(crown)gem(room,x,1.58,z,0xb099e8,.51).scale.y=1.65;
      else{
        const color=[0x6dc6e3,0xffb272,0x8deac3,0xd685b1][Math.floor(rng()*4)];
        part(room,new T.IcosahedronGeometry(.91,1),color,x,2.28,z);
        ring(room,x,2.28,z,1.3,0xf3dea1).rotation.x=1.23;
      }
    }else{
      box(room,wall,x,.08,z,2.28,.14,2.28);
      box(room,accent,x,.17,z,1.77,.05,1.77,.1);
    }
  }
  round(room,wall,0,.38,0,2.8,3,.76,12);
  ring(room,0,.83,0,2.71,accent,true);
  if(crown)star(room,0,2.6,0,0xffd46e).scale.setScalar(1.6);
  else if(green){
    for(let i=0;i<5;i++)gem(room,Math.cos(i*1.257)*1.5,2.14,Math.sin(i*1.257)*1.5,0xc1eb81,.86).scale.y=1.75;
  }else{
    part(room,new T.IcosahedronGeometry(1.82,1),0x97acff,0,3,0);
    ring(room,0,3,0,2.95,accent).rotation.x=1.15;
  }
  const slots=[[-7,9],[3,8],[10,-6],[-7,-6],[8,3],[-8,3]];
  visitors.forEach(a=>{
    const [x,z]=slots.splice(Math.floor(rng()*slots.length),1)[0];
    room.add(a.group);a.group.position.set(x,0,z);a.floor=f;a.originY=0;
    a.hint=green?'看花盆和花丛旁边。':crown?'观察星核台之间的地面。':'在行星模型之间仔细观察。';
  });
  const info={index:f,baseY,group:room,observer:customObserver(config,f),name:config.name,
    sky:green?0xc0edf1:crown?0x29233f:0x223352,task:green?'在花丛和花盆之间找温室访客':crown?'点亮散落的星星，再找星核守卫':'在行星模型之间找伪装访客'};
  world.ringRoom=info;world.floors=[...decks,info];return info;
}
export function installEncounters(world,map,decks){
  const s=map.ring,k=s.kind;
  if(k===1)return;
  const skill=s.need.skill;
  const here=decks.at(-1).group,spots=map.spots;
  const visitors=s.blocked?[]:world.targets.slice(-s.guarded);
  const tasks=[],gates=[],actions=[],pulse=[],jumps=[];
  const attach=(g,action)=>{
    g.traverse(m=>{if(!m.isMesh)return;if(s.blocked)m.userData.ringBarrier=true;else m.userData.ringAction=action;});
    if(!s.blocked)actions.push(action);
  };
  const action=(g,text,floor=s.floors-1,y=1)=>({group:g,focus:new T.Vector3(0,y,0),hint:text,clue:'',floor});
  function reveal(g,i,text,options={}){
    const a=visitors[i],act={...action(g,text,options.floor,options.y),target:a,...options};
    attach(g,act);
    if(a){
      a.group.visible=false;tasks.push(act);a.ringAction=act;
      if(skill)act.hint='对准'+skill.site+'按 F 使用'+s.need.name+'。'+skill.effect+'。';
      a.hint='访客已经现身，看看周围。';
    }
    return act;
  }
  if(ringRooms[k]){
    if(s.blocked&&k===7)return;
    const count=k===7?spots.length:1;
    for(let i=0;i<count;i++){
      const p=spots[i],g=group(here,p.x,0,p.z);
      const color=k===7?0x5fdffd:0xffce61;
      const lamp=door(g,s.blocked?0x738492:color);
      const act={...action(g,count>1?'点击蓝顶小屋开门，全部开启后进入'+ringRooms[k]:'点击星光小屋进入'+ringRooms[k],p.floor,2.45),gate:i,lamp};
      attach(g,act);gates.push(act);
    }
    if(s.blocked)return;
    const room=interior(world,s,decks,visitors);
    if(k===10)visitors.forEach((a,i)=>{
      const [x,z]=[[12,9],[-11,-2],[3,-11]][i],g=group(room.group,x,0,z);
      round(g,0x473358,0,.52,0,.7,.98,1.04,7);
      star(g,0,2,0,0xffcd5a);
      reveal(g,i,'点亮星星，让一位守卫现身',{floor:s.floors,y:2,vanish:true});
    });
  }else for(const [i,p] of spots.entries()){
    const g=group(here,p.x,0,p.z);
    if(k===2){
      const color=s.need.color;
      round(g,0x37555d,0,.05,0,2.22,2.4,.12,12);
      round(g,color,0,.13,0,2,2.13,.09,12,.42);
      for(const radius of [2.27,1.48,1.05])ring(g,0,.24,0,radius,color,true);
      if(s.blocked)gem(g,0,1.84,0,color,.53);
      reveal(g,i,'对准蓝色隐形台按 F 使用'+s.need.name,{y:.25});
    }else if(k===4){
      const ice=part(g,new T.OctahedronGeometry(1.48),0x77d6ff,0,1.82,0,.23);
      ice.scale.y=1.43;Object.assign(ice.material,{transparent:true,opacity:.72});
      for(let j=0;j<6;j++)gem(g,Math.cos(j)*1.26,.73,Math.sin(j)*1.26,0xa0eaff,.63).scale.y=1.6;
      reveal(g,i,'点击冰晶，用'+s.need.name+'融冰',{vanish:true});
    }else if(k===5){
      const root=world.roots.get(p.host);
      const act=reveal(root,i,'用铃唤出附身访客',{hop:true});
      root.traverse(m=>{
        if(!m.isMesh||!m.material.emissive)return;
        const old=m.material;
        m.material=old.clone();m.userData.ownedMaterial=true;m.material.emissive.setHex(0x89f854);
        pulse.push({act,mesh:m,original:old});
      });
    }else if(k===6){
      for(let j=0;j<9;j++){
        const footprint=round(g,0x365354,Math.sin(j*.8)*.66,.07,6.5-j*.64,.145,.155,.1,8);
        footprint.scale.z=1.7;
      }
      const shadow=round(g,0x1e243b,0,.08,0,1.36,1.42,.15,14);
      shadow.scale.x=1.3;
      for(const side of [-1,1])round(g,0xffda72,side*.46,.17,.18,.14,.14,.05,8,.8);
      reveal(g,i,'顺着脚印点亮黑影',{vanish:true,y:.2});
    }else if(k===8){
      round(g,0x276575,0,.06,0,2.47,2.6,.12,20);
      round(g,0x37a9bc,0,.13,0,2.14,2.17,.07,20,.13);
      ring(g,0,.18,0,2.22,0x79fbef,true);
      for(let j=0;j<=i;j++)gem(g,(j-i/2)*1.32,1.24,-1.33,0xc3fff7,.54).scale.y=1.45;
      reveal(g,i,'先点一颗水晶的池子，再按数量从少到多点',{order:i,y:.22});
    }else if(k===9){
      const different=(s.layout+i)%3;
      for(let j=0;j<3;j++){
        const frame=group(g,(j-1)*2.72,0,-.62);
        frame.rotation.y=.38;
        box(frame,0x493b61,0,1.66,0,2.35,3.32,.3);
        box(frame,0xb4ade4,0,1.7,.18,2.05,3.05,.11,.22);
        const unique=j===different;
        if(unique===!!(i%2))ring(frame,0,1.8,.37,.68,0xfef9ca);
        else star(frame,0,1.8,.37,0xfef9ca);
        const text='点三面镜子里花纹不同的那面';
        if(unique)reveal(frame,i,text,{y:1.68,vanish:true});
        else attach(frame,{...action(frame,text),mistake:true});
      }
    }
  }
  const opened=(run,t)=>t.target?.found||(skill?run.ringCasts?.[t.target?.id]===s.need.id:run.ringReveals?.includes(t.target?.id));
  const gatesLeft=run=>gates.filter(a=>!run.ringDoors?.includes(a.gate));
  const released=(run,a)=>!!run.ringDoors?.includes(a.gate);
  function sync(run){
    for(const t of tasks){
      const visible=opened(run,t);
      t.target.group.visible=!!visible&&!t.target.found;
      if(t.vanish)t.group.visible=!visible;
    }
    for(const a of gates)if(released(run,a)){
      a.lamp.color.setHex(0x7df860);a.lamp.emissive.setHex(0x7df860);
    }
    for(const p of pulse)if(opened(run,p.act))p.mesh.material.copy(p.original);
  }
  function message(t,run,armed=false){
    if(!t)return '';
    if(t.gate!==undefined){
      const left=gatesLeft(run).length;
      if(!left)return '点击进入'+world.ringRoom.name;
      if(released(run,t))return '这扇门已打开，还差 '+left+' 扇';
      return t.hint+(gates.length>1?' · 还差 '+left+' 扇':'');
    }
    if(t.target&&opened(run,t))return t.target.found?'这里的访客已经找到':'已现身，在附近找访客';
    if(skill)return armed?'点击这里使用'+s.need.name+' · 每次一位':'按 F 使用'+s.need.name+' · '+skill.name;
    return t.hint;
  }
  function interact(t,run,castId=null){
    if(s.blocked||run.status!=='active')return {text:'当前无法使用。'};
    if(skill){
      if(castId!==s.need.id){
        if(t?.target&&opened(run,t))return {text:message(t,run),done:true};
        return {text:'需要主动使用'+s.need.name+'。对准这里按 F 或用「点选」释放。'};
      }
      const {left,hidden}=skillBudget(s,run);
      if(!left||!hidden)return {text:hidden?'技能次数已用完。':'特殊访客已全部现身。'};
      // No target, the wrong floor, or a previously used spot is still a cast.
      const miss=text=>finishRingCast(s,run,{text});
      if(!t||!actions.includes(t)||run.floor!==t.floor)return miss(s.need.name+'空放了，没有命中藏点。');
      if(t.target&&opened(run,t))return miss('这里的访客已经现身，这次空放了。');
      if(t.mistake)return miss('镜子选错了，找花纹不同的那面。');
      if(t.order!==undefined&&tasks.some(q=>q.order<t.order&&!opened(run,q)))return miss('顺序错了，先找水晶更少的池子。');
    }else if(!actions.includes(t))return {text:'当前无法使用。'};
    if(t.gate!==undefined){
      if(!released(run,t))(run.ringDoors??=[]).push(t.gate);
      sync(run);
      const left=gatesLeft(run).length;
      return left?{text:'已经点亮的门会变绿，还要打开 '+left+' 扇门'}:{room:world.ringRoom.index};
    }
    if(opened(run,t))return {text:message(t,run)};
    if(skill)(run.ringCasts??={})[t.target.id]=s.need.id;
    else (run.ringReveals??=[]).push(t.target.id);
    sync(run);
    if(t.hop){
      const a=t.target,base=a.group.position.clone();
      jumps.push({a,base,start:t.group.position.clone(),elapsed:0});
    }
    const result={revealed:t.target,text:(skill?skill.success:k===10?'星星已点亮，守卫现身了！':'访客现身了！')+' 找到它就能收集。'};
    return skill?finishRingCast(s,run,result):result;
  }
  function hint(a,run){
    if(world.ringRoom&&a.floor===world.ringRoom.index&&run.floor!==a.floor)return gatesLeft(run)[0]??gates[0];
    if(a.ringAction&&!opened(run,a.ringAction)){
      if(k===8)return tasks.find(t=>!opened(run,t));
      return a.ringAction;
    }
    return a;
  }
  function frame(run,dt,time){
    for(const p of pulse)if(!opened(run,p.act))p.mesh.material.emissiveIntensity=.58+Math.sin(time*4)*.26;
    for(let j=jumps.length-1;j>=0;j--){
      const b=jumps[j],v=Math.min(1,(b.elapsed+=dt)/.62);
      if(!b.a.found){
        b.a.group.position.lerpVectors(b.start,b.base,v);
        b.a.group.position.y+=Math.sin(v*Math.PI)*3.6;
      }
      if(b.a.found||v>=1)jumps.splice(j,1);
    }
  }
  world.encounters={actions,tasks,gates,interact,sync,frame,hint,message,gatesLeft};
}
