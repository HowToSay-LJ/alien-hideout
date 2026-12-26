import * as T from './vendor/three.module.js';
import {chickenModel} from './chicken.js';
import {makeHiker} from './forest-world.js';
import {types,reachOf} from './forge-state.js';

const up=new T.Vector3(0,1,0);
const unblocked=o=>{
 for(let x=o;x;x=x.parent)if(!x.visible||x.userData.nukeDestroyed||x.userData.nukeEffect||x.userData.walkDecoration||x.userData.background||x.userData.drone||x.userData.swarm)return false;
 return true;
};
// Attack direction depends on the player's heading. Looking up or down
// and the offset of the third-person camera must not change the rear boundary.
export function visitorsInReach(world,walker,camera,floor,item){
 const eye=walker.eye,range=reachOf(item),pattern=types[item.kind].pattern;
 if(pattern==='throw'||pattern==='rain'||pattern==='mirror'||pattern==='summon')return [];
 const forward=camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
 const candidates=[],ray=new T.Raycaster();
 for(const a of world.targets){
   if(a.floor!==floor||a.found||a.phaseUntil||!unblocked(a.group))continue;
   const point=a.group.localToWorld(a.focus.clone());
   const aim=point.clone().sub(eye),distance=aim.length();
   if(distance>range+1e-7||distance<.001)continue;
   const along=aim.dot(forward);
   if(pattern==='thrust'){
     // A constant-width lane, not a widening cone.
     const side=aim.x*forward.z-aim.z*forward.x;
     if(along<=0||Math.abs(side)>.24)continue;
   }else if((pattern==='sweep'||pattern==='rush')&&along < -1e-7)continue;
   candidates.push({a,aim:aim.normalize(),point,distance});
 }
 const group=world.floors?.[floor]?.group||world.group;
 const hits=[];
 for(const c of candidates.sort((a,b)=>a.distance-b.distance)){
   ray.set(eye,c.aim);ray.far=c.distance+.001;
   // A nearer visitor never shields another from an area attack. Walls still do.
   const front=ray.intersectObject(group,true).find(({object:o})=>
     unblocked(o)&&!o.userData.pickup&&(!o.userData.alien||o.userData.alien===c.a));
   if(front&&front.object.userData.alien!==c.a)continue;
   hits.push(c);
   if(pattern==='thrust')break;
 }
 return hits;
}

// Reuse a short, fading ribbon. Its angle follows the heading at the start
// of the move so the player's camera can keep turning independently.
function makeTrail(scene){
 const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const arc=new T.Mesh(new T.RingGeometry(.958,1,96,1),material);
 const line=new T.Mesh(new T.PlaneGeometry(.095,1),material);
 const root=new T.Group();
 arc.rotation.x=line.rotation.x=-Math.PI/2;
 root.add(arc,line);scene.add(root);root.visible=false;
 let extent=0,segments=0;
 function begin(kind,range,yaw){
   const {color,pattern}=types[kind];
   extent=range;root.rotation.y=-yaw;material.color.set(color);
   line.visible=pattern==='thrust';arc.visible=!line.visible;
   segments=pattern==='rush'||pattern==='spin'||pattern==='magnet'?96:48;
 }
 function show(position,phase){
   root.visible=!!phase;
   if(!phase)return;
   root.position.copy(position);root.position.y+=.84+.15*phase;
   const progress=1-phase;
   material.opacity=Math.min(.78,phase*2);
   if(line.visible){
     const len=extent*Math.min(1,progress*2.5);
     line.scale.y=len;line.position.z=-len/2;
   }else{
     const end=Math.min(segments,Math.ceil(progress*1.35*segments));
     const start=Math.max(0,Math.floor((progress*1.35-.45)*segments));
     arc.geometry.setDrawRange(start*6,(end-start)*6);
     arc.scale.setScalar(extent);
   }
 }
 return {begin,show};
}

export function makeRelic(kind){
 if(kind==='chicken')return chickenModel();
 const root=new T.Group(),a=types[kind],isLong=kind==='spear',heavy=kind==='great';
 function part(geo,color,y,glow=0){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,flatShading:true,emissive:color,emissiveIntensity:glow,roughness:.38,metalness:.32}));
   m.position.y=y;root.add(m);return m;
 }
 if(kind==='capsule'){
   part(new T.CylinderGeometry(.056,.078,.38,10),0x402a63,-.08);
   part(new T.BoxGeometry(.36,.29,.56),0xff558d,.2);
   part(new T.SphereGeometry(.215,14,10),0x77e4fa,.43,.18);
   for(const x of [-1,1]){
     const ear=part(new T.SphereGeometry(.046,8,6),0xff92bf,.62);
     ear.position.x=x*.086;ear.scale.y=3;ear.rotation.z=-x*.24;
     part(new T.SphereGeometry(.03,8,6),0x352547,.47).position.set(x*.075,.47,.2);
   }
   const muzzle=part(new T.CylinderGeometry(.15,.16,.31,12),0x6d49bc,.2);
   muzzle.rotation.x=Math.PI/2;muzzle.position.z=-.36;
   const rim=part(new T.TorusGeometry(.15,.045,6,14),0xffd85e,.2,.38);
   rim.position.z=-.53;
   return root;
 }
 if(kind==='factory'){
   part(new T.BoxGeometry(.4,.42,.69),0x243956,.21);
   part(new T.BoxGeometry(.45,.18,.58),0xe69630,.28);
   part(new T.CylinderGeometry(.055,.072,.44,8),0x20344a,-.08);
   const tube=part(new T.CylinderGeometry(.135,.19,.67,8),0x536f81,.23);
   tube.rotation.x=Math.PI/2;tube.position.z=-.46;
   const core=part(new T.CylinderGeometry(.103,.103,.05,8),0x68ffce,.23,1);
   core.rotation.x=Math.PI/2;core.position.z=-.8;
   for(let i=-1;i<=1;i++)part(new T.BoxGeometry(.29,.07,.055),0x6bffda,.44,.7).position.z=.15*i;
   return root;
 }
 if(kind==='magnet'){
   part(new T.CylinderGeometry(.048,.058,1.34,10),0x273958,.44);
   for(const y of [-.2,.19,.64])part(new T.CylinderGeometry(.078,.078,.075,10),0xffa32c,y,.3);
   part(new T.BoxGeometry(.92,.46,.41),0x223758,1.02);
   for(const s of [-1,1]){
     part(new T.BoxGeometry(.16,.53,.48),0x91bbce,1.02).position.x=s*.45;
     part(new T.BoxGeometry(.06,.48,.43),0xffaf37,1.02,.5).position.x=s*.29;
     const core=part(new T.OctahedronGeometry(.19),0x44ffff,1.02,1);core.position.z=s*.22;
   }
   return root;
 }
 if(kind==='bow'){
   const rod=(ax,ay,bx,by,r,c)=>{
     const m=part(new T.CylinderGeometry(r,r,Math.hypot(bx-ax,by-ay),6),c,(ay+by)/2,.65);
     m.position.x=(ax+bx)/2;m.rotation.z=-Math.atan2(bx-ax,by-ay);
   };
   for(const s of [-1,1]){
     rod(0,0,-.12,s*.43,.045,0xffc55e);
     rod(-.12,s*.43,-.46,s*.82,.038,0x69f7ff);
     rod(-.46,s*.82,-.65,0,.008,0xaefbff);
     const crystal=part(new T.OctahedronGeometry(.115),0xa795ff,s*.39,.7);
     crystal.position.x=-.1;crystal.scale.y=1.9;crystal.rotation.z=s*.55;
   }
   rod(-.7,0,.42,0,.015,0x8dfaff);
   const tip=part(new T.ConeGeometry(.076,.23,5),0xffde7d,0,.85);
   tip.rotation.z=-Math.PI/2;tip.position.x=.46;
   part(new T.OctahedronGeometry(.11),0x82ffff,0,1);
   root.rotation.y=Math.PI/2;return root;
 }
 if(kind==='dragon'){
   part(new T.CylinderGeometry(.05,.032,1.07,10),0x18413b,.35);
   for(const h of [-.14,.1,.75,.84])part(new T.CylinderGeometry(.074,.074,.04,10),0xffc85b,h,.4);
   part(new T.OctahedronGeometry(.15),0x58ffce,1.06,.8).scale.y=1.45;
   for(const [i,c] of [0xffd349,0x74ff84,0x52dfff,0xff6538,0xe59a50].entries()){
     const gem=part(new T.IcosahedronGeometry(.059),c,.86+Math.abs(i-2)*.075,.85);
     gem.position.x=.11*(i-2);
   }
   for(const sign of [-1,1]){
     const horn=part(new T.ConeGeometry(.055,.38,7),0xffbf56,1.17,.36);
     horn.position.x=.19*sign;horn.rotation.z=sign*.42;
   }
   return root;
 }
 if(kind==='wand'){
   part(new T.CylinderGeometry(.043,.028,.98,8),0x53287c,.33);
   for(const y of [-.12,.06,.74])part(new T.CylinderGeometry(.06,.06,.055,8),0xffcf69,y,.45);
   for(const side of [-1,1]){
     const ring=part(new T.TorusGeometry(.21,.018,8,36),side>0?0x55eeff:0xffbf68,.99,.8);
     ring.rotation.x=side*.88;
   }
   part(new T.OctahedronGeometry(.115),0xba72ff,.99,1.2).scale.y=1.75;
   return root;
 }
 if(kind==='jiang'){
   part(new T.CylinderGeometry(.038,.054,.86,8),0x342443,.31);
   for(const h of [-.11,.64,.74])part(new T.CylinderGeometry(.068,.068,.065,10),0xffbd51,h,.22);
   const hoop=part(new T.TorusGeometry(.185,.027,6,20),0xffbc51,.945,.45);
   hoop.rotation.y=.25;
   part(new T.OctahedronGeometry(.13),0x50ffe7,.945,.86).scale.y=1.45;
   return root;
 }
 if(kind==='rush'){
   for(const s of [-1,1]){
     const edge=part(new T.OctahedronGeometry(1),0x4dffa7,.57,.82);
     edge.scale.set(.055,.48,.04);edge.position.x=.24*s;edge.rotation.z=-s*.48;
     const spark=part(new T.OctahedronGeometry(1),0xf6ffa4,1.12,.9);
     spark.scale.set(.028,.19,.02);spark.position.x=.21*s;spark.rotation.z=-s*.28;
   }
 }
 if(kind==='mirror'){
   for(const sign of [-1,1]){
     const shard=part(new T.OctahedronGeometry(1),a.color,.86,.67);
     shard.scale.set(.062,.49,.047);shard.position.x=.24*sign;shard.rotation.z=-.16*sign;
     const wing=part(new T.OctahedronGeometry(1),0xffdb89,.32,.38);
     wing.scale.set(.07,.23,.055);wing.position.x=.23*sign;wing.rotation.z=-.86*sign;
   }
 }
 const neck=isLong?.96:.23,wide=heavy?.38:kind==='orbit'?.23:.18;
 if(kind==='rain'){
   const halo=part(new T.TorusGeometry(.235,.034,6,18),0xffdf76,.45,.7);
   halo.rotation.z=Math.PI/4;
   for(const side of [-1,1]){
     const tip=part(new T.OctahedronGeometry(1),0xff9757,.57,.45);
     tip.position.x=side*.26;tip.scale.set(.067,.32,.054);tip.rotation.z=-side*.35;
   }
 }
 if(kind==='comet'){
   for(const side of [-1,1]){
     const fin=part(new T.OctahedronGeometry(1),0x7cedff,.43,.65);
     fin.position.x=.22*side;fin.scale.set(.078,.36,.054);fin.rotation.z=-.52*side;
   }
   root.scale.setScalar(.78);
 }
 if(kind==='orbit'){
   for(const angle of [0,Math.PI]){
     const moon=part(new T.TorusGeometry(.46,.057,5,18,Math.PI*.77),a.color,.87,.58);
     moon.rotation.z=angle+.1;
     const gem=part(new T.OctahedronGeometry(.097),0xffdb81,.87,.4);
     gem.position.x=Math.cos(angle+.1)*.46;
   }
 }
 part(new T.CylinderGeometry(.036,.043,isLong?1.84:.57,7),0x653f59,isLong?.08:-.02);
 part(new T.OctahedronGeometry(.087),0xffcf6a,isLong?-.86:-.34,.32);
 const center=part(new T.OctahedronGeometry(.125),0xffbd5c,neck,.2);
 center.scale.x=heavy?2:1.3;
 if(!isLong)part(new T.BoxGeometry(heavy?.74:.58,.074,.105),0xffd38e,neck,.22);
 const crystal=part(new T.OctahedronGeometry(1),a.color,neck+(isLong?.36:.61),.42);
 crystal.scale.set(wide,isLong?.49:.77,.076);
 const inner=part(new T.OctahedronGeometry(1),0xffffff,neck+(isLong?.31:.46),.4);
 inner.scale.set(wide*.32,isLong?.29:.48,.085);
 return root;
}
// A flying relic is independent of the item slot. The last copy can
// still reach its target after the stack has disappeared from the bag.
export function throwAim(walker,camera,hit){
 const start=walker.eye.clone();
 const forward=camera.getWorldDirection(new T.Vector3());
 // Cover under the crosshair must not bend a throw toward the wall.
 const sight=hit?.object?.userData.alien?hit.point.clone().sub(start):null;
 if(sight&&sight.dot(forward)>.3&&sight.x*forward.x+sight.z*forward.z>0){
   return {start,direction:sight.normalize()};
 }
 return {start,direction:forward};
}

export function createComets(scene){
 const model=makeRelic('comet'),pool=[],active=new Set();
 model.scale.setScalar(.52);
 const streak=new T.Mesh(new T.ConeGeometry(.07,1.7,6),new T.MeshBasicMaterial({
   color:0x68dfff,transparent:true,opacity:.55,depthWrite:false,depthTest:false
 }));
 streak.renderOrder=3;streak.rotation.x=Math.PI;streak.position.y=-1.15;model.add(streak);
 const ray=new T.Raycaster(),next=new T.Vector3(),delta=new T.Vector3();
 function cast(item,aim,mission,floor){
   const mesh=pool.pop()||model.clone();
   mesh.position.copy(aim.start);mesh.quaternion.setFromUnitVectors(up,aim.direction);
   scene.add(mesh);
   active.add({item,mesh,...aim,mission,floor,age:0,duration:.76+reachOf(item)*.007});
 }
 function remove(f){
   active.delete(f);f.mesh.removeFromParent();pool.push(f.mesh);
 }
 function clear(){for(const f of active)remove(f);}
 function step(dt,world,mission,done){
   if(!active.size)return;
   const group=world.floors?.[mission.floor]?.group||world.group;
   for(const f of active){
     if(mission!==f.mission||mission.floor!==f.floor||mission.status!=='active'){remove(f);continue;}
     const {mesh,item,start,direction}=f;
     f.age+=dt;
     const t=Math.min(1,f.age/f.duration);
     next.copy(start).addScaledVector(direction,reachOf(item)*t);
     next.y-=1.15*t*t;
     delta.subVectors(next,mesh.position);
     ray.far=delta.length();
     if(ray.far<=0)continue;
     ray.set(mesh.position,delta.normalize());
     // Only active visitors stop the flying relic. Walls and supply crates
     // do not block the path, even when a visitor is in the same segment.
     const hit=ray.intersectObject(group,true).find(({object:o})=>{
       const a=o.userData.alien;
       return a&&a.floor===f.floor&&!a.found&&!a.phaseUntil&&unblocked(o);
     });
     if(hit||t===1){
       const a=hit?.object.userData.alien,point=hit?.point??next.clone();
       remove(f);
       done(item,a&&a.floor===f.floor?[{a,point}]:[],point);
     }else{
       mesh.position.copy(next);mesh.quaternion.setFromUnitVectors(up,delta);
       mesh.rotateY(t*10);
     }
   }
 }
 return {cast,step,clear};
}
export function createExplorer(scene){
 const mount=chickenModel();mount.visible=false;
 const plane=new T.Group(),wings=[],jets=[],fans=[];
 mount.add(plane);
 function part(parent,geometry,color,x,y,z,w,h,d,glow=false){
   const material=glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.42});
   const m=new T.Mesh(geometry,material);
   m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 const oval=new T.SphereGeometry(1,16,10),box=new T.BoxGeometry();
 for(const sign of [-1,1]){
   const wing=new T.Group();plane.add(wing);wing.position.set(.22*sign,.08,0);wings.push(wing);
   for(let i=0;i<4;i++){
     const feather=part(wing,oval,i%2?0xffac18:0xffdf40,sign*(.46-i*.055),.01,-.13+i*.115,.62-i*.055,.07,.115);
     feather.rotation.y=-sign*(.14+i*.05);
   }
   part(wing,oval,0xef4026,sign*1,.035,.025,.18,.07,.13);
   part(wing,oval,0x28476b,sign*.63,-.06,-.04,.14,.15,.34);
   const fan=new T.Group();wing.add(fan);fan.position.set(sign*.63,-.06,-.39);fans.push(fan);
   part(fan,box,0xe8fcff,0,0,0,.055,.6,.024);
   part(fan,oval,0xff5020,0,0,-.02,.075,.08,.065);
   jets.push(part(wing,oval,0x5defff,sign*.63,-.06,.33,.09,.09,.2,true));
   part(plane,oval,0xf14722,sign*.2,.14,.47,.29,.05,.12).rotation.z=sign*.35;
 }
 part(plane,oval,0xff9c12,0,.26,.49,.05,.23,.11);
 const exhaust=part(plane,oval,0xff6720,0,.02,.67,.16,.15,.38,true);
 const actor=makeHiker(),ray=new T.Raycaster(),right=new T.Vector3();
 const inHand=new T.Group(),near=new T.Group(),models={};
 for(const kind in types){
   const model=makeRelic(kind),second=model.clone();
   models[kind]=[model,second];inHand.add(model);near.add(second);
 }
 actor.hand.add(inHand);inHand.position.set(.07,-.6,-.04);
 scene.add(actor.body,near,mount);actor.body.visible=near.visible=false;
 const trail=makeTrail(scene);
 let traveled=0,animEnd=0,animDuration=0,lastKind='';
 function swing(kind,now,delay,range=types[kind].range,yaw=0){
   lastKind=kind;animDuration=Math.min(kind==='orbit'?.68:.53,delay*.92/1000);animEnd=now*.001+animDuration;
   trail.begin(kind,range,yaw);
 }
 function frame(camera,walker,direction,third,kind,now,yaw,seat=null,bird=null){
   mount.visible=false;
   if((bird?.ride||bird?.plane)&&walker){
     plane.visible=!!bird.plane;
     mount.visible=true;mount.position.copy(walker.position);
     mount.position.y+=.58+Math.sin(now*12)*.044;
     mount.rotation.set(walker.grounded?0:-.21,-yaw,Math.sin(now*10)*.07);
     mount.scale.set(1.34+bird.charge*.1,1.32+bird.charge*.036,1.85+bird.charge*.095);
     if(bird.plane){
       const flap=bird.landing?.08:bird.boost?.21:.36;
       mount.scale.set(2.25,1.65,2.38);
       mount.position.y+=.16;
       mount.rotation.set(bird.boost?-.12:.04,-yaw,bird.bank);
       wings.forEach((wing,i)=>{
         wing.rotation.z=(i?1:-1)*(.1+flap*Math.sin(now*(bird.boost?24:13)));
         fans[i].rotation.z=now*(bird.boost?60:34);
         jets[i].scale.z=(bird.boost?.46:.17)+Math.sin(now*31)*.04;
       });
       exhaust.visible=bird.boost;exhaust.scale.z=.46+.09*Math.cos(now*30);
     }
     seat={age:5,settle:0,time:now,anchor:mount.position.clone().add(new T.Vector3(0,bird.plane?.64:.49,0)),side:new T.Vector3(Math.cos(yaw),0,Math.sin(yaw))};
   }
   actor.body.visible=false;near.visible=false;
   if(!walker){trail.show(null,0);animEnd=0;return;}
   const eye=walker.eye;camera.position.copy(eye);
   actor.ride(0);
   if(seat?.mech){
     actor.body.visible=seat.boarding&&seat.f<.92;
     actor.body.position.copy(seat.origin);actor.body.rotation.y=seat.y+Math.PI;
     actor.pose(seat.time,{distance:seat.f*3,grounded:true,speed:1});
     actor.ride(seat.f);inHand.visible=false;trail.show(null,0);
     const focus=seat.base.clone().addScaledVector(up,seat.boarding?1.92:2.75);
     const offset=seat.boarding?new T.Vector3(-4.6,1.5,-6.1).applyAxisAngle(up,seat.y):direction.clone().multiplyScalar(-8.3).addScaledVector(up,2.2);
     const distance=offset.length();offset.normalize();
     ray.set(focus,offset);ray.far=distance+.2;
     const block=ray.intersectObjects(walker.scene.near(focus.x,focus.z,10).map(o=>o.object),false).find(h=>unblocked(h.object));
     camera.position.copy(focus).addScaledVector(offset,block?Math.max(.2,block.distance-.22):distance);
     camera.lookAt(seat.boarding?focus:focus.addScaledVector(direction,1.8));return;
   }
   if(seat){
     const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
     const off=smooth((seat.settle-.5)/.5);
     const jump=smooth((seat.age-1.9)/1.65),sit=smooth((seat.age-2.75)/.8)*(1-off);
     const origin=walker.position.clone().lerp(seat.anchor,jump);
     origin.y+=Math.sin(jump*Math.PI)*1.36-.45*jump;
     origin.addScaledVector(seat.side,-Math.sin(jump*Math.PI)*.72);
     origin.lerp(walker.position,off);
     origin.addScaledVector(seat.side,-.45*Math.sin(off*Math.PI));
     actor.body.visible=true;actor.body.position.copy(origin);actor.body.rotation.y=-yaw;
     actor.pose(seat.time,{distance:0,grounded:true,speed:0});actor.ride(sit);
     actor.hand.rotation.y=0;inHand.visible=false;trail.show(null,0);
     const focus=origin.clone().addScaledVector(up,.96);
     const offset=direction.clone().multiplyScalar(-6.3).addScaledVector(up,1.44).addScaledVector(seat.side,1.8*(1-sit)+.62);
     const length=offset.length();offset.normalize();
     ray.set(focus,offset);ray.far=length+.2;
     const obstruction=ray.intersectObjects(walker.scene.near(focus.x,focus.z,8).map(o=>o.object),false).find(h=>unblocked(h.object));
     camera.position.copy(focus).addScaledVector(offset,obstruction?Math.max(.25,obstruction.distance-.22):length);
     camera.lookAt(focus.clone().addScaledVector(direction,1.1));
     return;
   }
   if(third){
     right.crossVectors(direction,up).normalize();
     const offset=direction.clone().multiplyScalar(-4.15).addScaledVector(right,kind==='spear'||kind==='comet'?0:.67);
     offset.y+=.76;
     const length=offset.length();offset.normalize();
     ray.set(eye,offset);ray.far=length+.28;
     const objects=walker.scene.near(eye.x,eye.z,5.5).map(o=>o.object);
     const block=ray.intersectObjects(objects,false).find(h=>unblocked(h.object));
     const back=block?Math.max(0,Math.min(length,block.distance-.24)):length;
     if(back>1.12){
       camera.position.addScaledVector(offset,back);
       actor.body.visible=true;actor.body.position.copy(walker.position);actor.body.rotation.y=-yaw;
       actor.pose(now,{distance:walker.distance,grounded:walker.grounded,speed:Math.min(1,Math.abs(walker.distance-traveled)*13)});
     }
   }
   traveled=walker.distance;
   const phase=now<animEnd?(animEnd-now)/animDuration:0;
   trail.show(walker.position,lastKind==='capsule'||lastKind==='factory'||lastKind==='bow'||lastKind==='dragon'||lastKind==='wand'||lastKind==='comet'||lastKind==='rain'?0:phase);
   actor.hand.rotation.y=0;
   const selected=phase?lastKind:kind;
   const wave=Math.sin(Math.PI*phase);
   inHand.visible=!!selected;
   if(!selected)return;
   for(const id in models)for(const m of models[id])m.visible=id===selected;
   if(selected==='factory'||selected==='capsule'){
     if(actor.body.visible){
       actor.hand.rotation.x=1.27;inHand.rotation.set(-1.27,0,0);inHand.position.set(.07,-.65,0);
     }else{
       near.visible=true;near.quaternion.copy(camera.quaternion);
       near.position.set(.26,-.26,-.6+.05*wave).applyQuaternion(camera.quaternion).add(eye);
       near.scale.setScalar(.46);near.rotateY(.13);
     }
     return;
   }
   if(selected==='chicken'){
     const size=.46+(bird?.charge||0)*.105;
     for(const m of models.chicken)m.scale.setScalar(size);
     if(actor.body.visible){
       actor.hand.rotation.x=1.23;
       inHand.rotation.set(-1.23,0,.28);inHand.position.set(.1,-.66,0);
     }else{
       near.visible=true;near.quaternion.copy(camera.quaternion);
       near.position.set(.24,-.19,-.65).applyQuaternion(camera.quaternion).add(eye);
       near.scale.setScalar(.52);near.rotateY(2.73);near.rotateZ(.26);
     }
     return;
   }
   if(selected==='bow'){
     if(actor.body.visible){
       actor.hand.rotation.x=1.4+wave*.15;
       inHand.position.set(.04,-.61,0);inHand.rotation.set(-actor.hand.rotation.x,0,-.17);
     }else{
       near.visible=true;near.quaternion.copy(camera.quaternion);
       near.position.set(.26,-.12,-.64+.045*wave).applyQuaternion(camera.quaternion).add(eye);
       near.scale.setScalar(.34);near.rotateZ(-.26);
     }
     return;
   }
   const long=selected==='spear',spin=selected==='orbit'||selected==='magnet';
   if((selected==='comet'||selected==='rain')&&phase){
     inHand.visible=false;
     actor.hand.rotation.x=(selected==='rain'?3:1.65)*phase;
     return;
   }
   const turn=Math.min(1,(1-phase)*1.35);
   const slash=long?0:Math.sin((turn-.5)*Math.PI)*Math.min(1,wave*2.8);
   if(actor.body.visible){
     if(spin&&phase)actor.body.rotation.y+=turn*Math.PI*2;
     actor.hand.rotation.order='YXZ';
     actor.hand.rotation.x=1.1+wave*.32;
     actor.hand.rotation.y=spin?-1.38*wave:1.38*slash;
     inHand.rotation.set(long?-2.67-wave*.32:-1.82-wave*1.1,0,-.35+wave*.33);
     inHand.position.y=long?-.6-wave*.48:-.6;
   }else{
     near.visible=true;
     near.quaternion.copy(camera.quaternion);
     near.position.set(long?.29:.31-.34*wave-.21*slash,-.31+wave*.1,-.54-(long?.36*wave:0)).applyQuaternion(camera.quaternion).add(eye);
     near.scale.setScalar(long?.31:.43);
     near.rotateZ(long?-.22:-.34+wave*.62+slash*1.12);near.rotateX(long?-1.31:-.61-wave*.55);
   }
 }
 return {frame,swing};
}
