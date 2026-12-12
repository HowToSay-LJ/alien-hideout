import * as T from './vendor/three.module.js';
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
 if(pattern==='throw'||pattern==='rain'||pattern==='mirror')return [];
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
   }else if(pattern==='sweep'&&along < -1e-7)continue;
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
   segments=pattern==='spin'?96:48;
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
 const root=new T.Group(),a=types[kind],isLong=kind==='spear',heavy=kind==='great';
 function part(geo,color,y,glow=0){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,flatShading:true,emissive:color,emissiveIntensity:glow,roughness:.38,metalness:.32}));
   m.position.y=y;root.add(m);return m;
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
 const actor=makeHiker(),ray=new T.Raycaster(),right=new T.Vector3();
 const inHand=new T.Group(),near=new T.Group(),models={};
 for(const kind in types){
   const model=makeRelic(kind),second=model.clone();
   models[kind]=[model,second];inHand.add(model);near.add(second);
 }
 actor.hand.add(inHand);inHand.position.set(.07,-.6,-.04);
 scene.add(actor.body,near);actor.body.visible=near.visible=false;
 const trail=makeTrail(scene);
 let traveled=0,animEnd=0,animDuration=0,lastKind='';
 function swing(kind,now,delay,range=types[kind].range,yaw=0){
   lastKind=kind;animDuration=Math.min(kind==='orbit'?.68:.53,delay*.92/1000);animEnd=now*.001+animDuration;
   trail.begin(kind,range,yaw);
 }
 function frame(camera,walker,direction,third,kind,now,yaw){
   actor.body.visible=false;near.visible=false;
   if(!walker){trail.show(null,0);animEnd=0;return;}
   const eye=walker.eye;camera.position.copy(eye);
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
   trail.show(walker.position,lastKind==='comet'||lastKind==='rain'?0:phase);
   actor.hand.rotation.y=0;
   const selected=phase?lastKind:kind;
   const wave=Math.sin(Math.PI*phase);
   inHand.visible=!!selected;
   if(!selected)return;
   for(const id in models)for(const m of models[id])m.visible=id===selected;
   const long=selected==='spear',spin=selected==='orbit';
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
