import * as T from './vendor/three.module.js';
import {school} from './jiang-kit.js';

export function jiangView(scene,copy=false){
 const root=new T.Group(),man=new T.Group(),chest=new T.Group(),legs=[],arms=[];
 scene.add(root);root.add(man);man.add(chest);root.visible=false;
 const ink=copy?0x193452:0x28213d,coat=copy?0x248591:0x543873,gold=copy?0x62fff4:0xffbd48,red=copy?0x59e5ff:0xef4e33,cream=0xfff6dc;
 function part(parent,geo,color,x,y,z,glow=.08){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,flatShading:true,roughness:.65}));
   m.position.set(x,y,z);parent.add(m);m.castShadow=true;return m;
 }
 const ball=(obj,x,y,z,r,c)=>part(obj,new T.IcosahedronGeometry(r,1),c,x,y,z);
 const cylinder=(obj,x,y,z,a,b,h,c)=>part(obj,new T.CylinderGeometry(a,b,h,14),c,x,y,z);
 const arc=(obj,x,y,z,r,t,c,start=0,sweep=Math.PI*2)=>part(obj,new T.TorusGeometry(r,t,6,24,sweep),c,x,y,z);
 cylinder(chest,0,.78,0,.19,.29,.52,coat);
 cylinder(chest,0,.57,0,.285,.295,.045,gold);
 ball(chest,0,1.28,0,.333,0xffbd50);
 cylinder(chest,0,1.51,0,.434,.43,.047,ink);
 cylinder(chest,0,1.695,0,.31,.245,.36,ink);
 cylinder(chest,0,1.56,0,.268,.266,.075,red);
 cylinder(chest,0,1.88,0,.316,.316,.028,gold);
 part(chest,new T.OctahedronGeometry(.071),0x5affea,0,1.6,.265,.6);
 arc(chest,.125,1.308,.316,.099,.013,gold);
 arc(chest,0,1.224,.327,.08,.013,ink,0,Math.PI).rotation.z=Math.PI;
 for(const d of [-1,1]){
   arc(chest,.125*d,1.289,.311,.047,.012,ink,0,Math.PI);
   const hip=new T.Group(),arm=new T.Group();
   hip.position.set(d*.119,.56,0);man.add(hip);legs.push(hip);
   cylinder(hip,0,-.217,0,.086,.074,.44,ink);
   ball(hip,0,-.465,.044,.099,ink).scale.set(1.05,1,1.65);
   cylinder(hip,0,-.375,0,.079,.082,.034,gold);
   arm.position.set(d*.188,.967,0);chest.add(arm);arms.push(arm);arm.rotation.z=d*.34;
   cylinder(arm,0,-.16,0,.084,.067,.36,coat);
   ball(arm,0,-.36,.04,.091,cream);
   part(chest,new T.ConeGeometry(.093,.147,4),red,d*.081,1,.201).rotation.z=d*Math.PI/2;
 }
 ball(chest,0,1,.238,.043,gold);
 for(let i=0;i<3;i++)ball(chest,0,.87-i*.09,.246,.022,gold);
 const wand=new T.Group();arms[0].add(wand);wand.position.set(0,-.36,.04);wand.rotation.z=.28;
 cylinder(wand,0,-.115,.03,.025,.026,.842,gold);
 const tip=part(wand,new T.OctahedronGeometry(.113),0x5afce2,0,.345,.03,.85);
 const foot=new T.Mesh(new T.RingGeometry(.46,.49,32),new T.MeshBasicMaterial({color:gold,side:T.DoubleSide,transparent:true,opacity:.7}));
 foot.rotation.x=-Math.PI/2;foot.position.y=.026;man.add(foot);
 const lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({transparent:true,depthWrite:false}));
 lines.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(18*6),3));lines.frustumCulled=false;
 const ring=new T.Mesh(new T.RingGeometry(.94,1,52),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));
 ring.rotation.x=-Math.PI/2;root.add(lines,ring);
 let age=1,size=0,surge=false;
 function pulse(plan,origin){
   age=0;
   const color=({copies:'#64ffee',surge:'#9f89ff',ruin:'#ff6335',copy:'#6affef'})[plan.type]||school[plan.type]?.[1]||'#ffdf82';
   lines.material.color.set(color);ring.material.color.set(color);
   if(lines.geometry.attributes.position.count<plan.hits.length*2){
     lines.geometry.dispose();
     lines.geometry=new T.BufferGeometry();
     lines.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(plan.hits.length*6),3));
   }
   const pos=lines.geometry.attributes.position;
   let from=origin;
   plan.hits.forEach((h,i)=>{
     pos.setXYZ(i*2,from.x,from.y,from.z);pos.setXYZ(i*2+1,h.point.x,h.point.y,h.point.z);
     if(plan.type==='chain')from=h.point;
     if(plan.type==='blast')from=plan.center;
   });
   lines.geometry.setDrawRange(0,plan.hits.length*2);pos.needsUpdate=true;
   size=plan.buff?3:plan.blind||['wave','blast','ruin'].includes(plan.type)?plan.radius:0;
   ring.position.copy(plan.center);ring.position.y-=plan.blind||plan.type==='wave'||plan.type==='ruin'||plan.buff?1:0;
 }
 function pose(position,yaw,distance,moving,dt,manual,airborne=false,charged=false){
   root.visible=true;age+=dt;man.position.copy(position);man.rotation.y=Math.PI-yaw;
   foot.visible=!airborne;
   foot.material.color.set(charged?0xbd86ff:manual?0x68ffce:gold);
   if(charged!==surge){
     surge=charged;tip.material.emissive.set(charged?0xbe83ff:0x5afce2);
     tip.material.emissiveIntensity=charged?2:.85;
   }
   const phase=distance*Math.PI*1.3,slash=Math.sin(Math.min(1,age/.35)*Math.PI);
   chest.position.y=moving&&!airborne?.04*Math.abs(Math.sin(phase)):0;
   for(let i=0;i<2;i++){
     const step=moving?Math.sin(phase+i*Math.PI):0;
     legs[i].rotation.x=airborne?(i===0?-.8:.52):.60*step;
     arms[i].rotation.x=(airborne?(i===0?.65:-.85):-.56*step)-(i===0?1.38*slash:0);
   }
   tip.rotation.y+=dt*4;
   lines.visible=age<.27;lines.material.opacity=Math.max(0,1-age/.27);
   ring.visible=!!size&&age<.6;ring.scale.setScalar(size*Math.min(1,age/.55));ring.material.opacity=Math.max(0,1-age/.6);
 }
 return {pulse,pose,hide(){root.visible=false;age=1;}};
}
