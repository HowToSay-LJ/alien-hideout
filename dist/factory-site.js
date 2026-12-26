import * as T from './vendor/three.module.js';
import {shops as furnaces,placeFurnace,facilities as shops,color,freeSite} from './factory-state.js';
const V=T.Vector3,up=new V(0,1,0);
export function factorySite(scene,toast,save,custom=null){
 const root=new T.Group(),building=new T.Group(),pad=new T.Group();
 scene.add(root);root.add(building,pad);root.visible=false;root.userData.walkDecoration=true;
 const steel=0x486179,ink=0x172737,yellow=0xffac34,light=0x64ffe0;
 function part(group,g,c,x,y,z,lit=false){
   const m=new T.Mesh(g,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.47,metalness:.25}));
   m.position.set(x,y,z);group.add(m);return m;
 }
 let shutter,lintel,beacon,updateBuilding;
 if(custom)updateBuilding=custom.build(building,part);
 else{
 const box=(c,x,y,z,w,h,d,lit)=>part(building,new T.BoxGeometry(w,h,d),c,x,y,z,lit);
 box(ink,0,.1,0,3.4,.2,2.85);
 box(steel,0,1.35,-.32,3,2.5,2.1);
 box(ink,0,2.57,0,3.38,.24,2.84);
 box(yellow,0,2.38,1.24,3.24,.26,.28);
 box(ink,0,1.17,.79,1.77,2.1,.2);
 shutter=box(steel,0,1.17,.94,1.6,2,.1);
 lintel=box(light,0,2.14,1.29,1.58,.08,.12,true);
 for(const s of [-1,1]){
   box(yellow,s*1.2,1.24,1.05,.62,2.2,.56);
   box(ink,s*1.2,1.43,1.35,.43,.59,.05);
   for(let i=0;i<3;i++)box(light,s*1.2,1.27+i*.14,1.39,.3,.052,.04,true);
   box(ink,s*1.49,1.32,-.18,.14,1.26,1.73);
   for(let j=0;j<4;j++)box(light,s*1.57,1.43,-.8+j*.4,.045,.56,.22,true);
   const height=s===1?.74:1.18;
   part(building,new T.CylinderGeometry(.22,.34,height,12),steel,s*1,2.67+height/2,-.58);
   part(building,new T.CylinderGeometry(.29,.29,.16,12),yellow,s*1,2.67+height,-.58);
 }
 for(let i=0;i<5;i++)box(i%2?yellow:ink,0,.18,1.18+i*.18,1.62,.09,.18);
 beacon=part(building,new T.OctahedronGeometry(.32),light,0,3.72,0,true);
 beacon.material.depthTest=false;beacon.renderOrder=12;
 }
 const border=part(pad,new T.RingGeometry(2.17,2.25,48),light,0,.08,0,true);border.rotation.x=-Math.PI/2;
 for(const x of [-1.6,1.6])for(const z of [-1.3,1.3])part(pad,new T.BoxGeometry(.12,.78,.12),light,x,.39,z,true);
 const outline=part(pad,new T.BoxGeometry(3.2,2.55,2.6),light,0,1.3,0,true);
 outline.material.transparent=true;outline.material.opacity=.19;outline.material.depthWrite=false;
 const kiln=new T.Group(),ghost=new T.Group();scene.add(kiln,ghost);
 for(const g of [kiln,ghost]){g.visible=false;g.userData.walkDecoration=true;}
 const machines=[],accents=[0xffad36,0x52ffe1,0xc28dff,0xff6288],cores=[],heads=[];
 let fire,glow;
 if(!custom){
 const metal=(r,t,y,c)=>part(kiln,new T.CylinderGeometry(r,r+.06,t,12),c,0,y,0);
 metal(.96,.22,.11,ink);metal(.78,1.38,.91,steel);
 for(const y of [.32,1.37,1.6])metal(.84,.105,y,ink);
 metal(.68,.19,1.72,yellow);
 part(kiln,new T.CylinderGeometry(.28,.42,.92,10),ink,0,2.15,0);
 glow=part(kiln,new T.CylinderGeometry(.85,.85,.18,12),0xff6827,0,.69,0,true);
 fire=part(kiln,new T.OctahedronGeometry(.3),0xffad36,0,2.8,0,true);
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   part(kiln,new T.BoxGeometry(.13,1.25,.13),ink,.83*Math.cos(a),.86,.83*Math.sin(a));
 }
 const shell=part(ghost,new T.CylinderGeometry(.65,1,2.6,12),light,0,1.3,0,true);
 shell.material.transparent=true;shell.material.opacity=.48;shell.material.depthWrite=false;
 part(ghost,new T.RingGeometry(1,1.14,32),light,0,.08,0,true).rotation.x=-Math.PI/2;
 machines.push(kiln);cores.push(fire);
 for(let i=1;i<furnaces.length;i++){
   if(i>=4)accents[i]=Number.parseInt(color[i+1].slice(1),16);
   const unit=new T.Group(),c=accents[i];unit.visible=false;unit.userData.walkDecoration=true;
   scene.add(unit);machines.push(unit);
   const cylinder=(r,y,h,col,lit=false)=>part(unit,new T.CylinderGeometry(r,r,h,12),col,0,y,0,lit);
   cylinder(1,.13,.26,ink);cylinder(.88,.42,.32,steel);cylinder(.91,.56,.07,c,true);
   if(i===1){
     cylinder(.76,1.05,.9,ink);
     for(const y of [.76,1.05,1.34])cylinder(.8,y,.1,c,true);
     part(unit,new T.CylinderGeometry(.98,.64,.47,12),steel,0,1.71,0);
     cylinder(.84,1.95,.05,c,true);
   }else if(i===2){
     for(const side of [-1,1])part(unit,new T.BoxGeometry(.28,1.9,.92),steel,side*.78,1.38,0);
     part(unit,new T.BoxGeometry(1.95,.35,1.22),yellow,0,2.36,0);
     cylinder(.41,1.98,.42,ink);cylinder(.6,1.73,.13,c,true);
   }else{
     for(let j=0;j<3;j++){
       const edge=part(unit,new T.TorusGeometry(.84,.066,6,24),j===1?c:steel,0,1.48,0,j===1);
       edge.rotation.set(.42,j*Math.PI/3,0);
     }
     cylinder(.24,2.42,.18,ink);
   }
   cores.push(part(unit,new T.OctahedronGeometry(i===1?.21:.38),c,0,([0,2.23,1.12,1.5][i]??1.5),0,true));
 }
 color.forEach((c,t)=>{
   const unit=new T.Group();
   unit.visible=false;unit.userData.walkDecoration=true;scene.add(unit);machines.push(unit);
   const block=(w,h,l,x,y,z,tint,lit=false)=>part(unit,new T.BoxGeometry(w,h,l),tint,x,y,z,lit);
   block(1.8,.24,1.45,0,.12,0,ink);
   block(1.54,.56,1.25,0,.52,0,steel);
   block(1.3,.09,1.28,0,.8,0,c,true);
   for(const x of [-.7,.7])block(.17,1.58,.78,x,1.53,0,ink);
   block(1.8,.42,1.34,0,2.22,0,steel);
   heads.push(block(1.14,.32,1,0,1.63,0,c,true));
   for(let j=0;j<=t;j++)block(Math.min(.13,.9/(t+1)),.21,.05,(j-t/2)*Math.min(.24,1.5/(t+1)),2.22,.68,c,true);
 });
 }
 function hidePlants(){for(const m of machines)m.visible=false;}
 let placing=false,ok=false,kind=0;
 function planKiln(i=0){
   if(!built()||!shops[i]||d.plants[i])return;
   kind=i;
   placing=true;toast(shops[kind][0]+'室外选址 · 远离厂房和门口 · F 确认 · B 取消');
 }
 function aimKiln(){
   const p=ghost.position.copy(w.position).add(new V(Math.sin(yaw)*3.4,0,-Math.cos(yaw)*3.4));
   if(w.buildPoint)p.copy(w.buildPoint);
   const h=w.scene.ground(p.x,p.z,p.y+.45);
   ok=w.grounded&&h!==null&&Math.abs(h-p.y)<.5;
   if(h!==null)p.y=h;
   if(!freeSite(d,p.toArray()))ok=false;
   const local=p.clone().sub(root.position).applyAxisAngle(up,-root.rotation.y);
   if(Math.abs(local.x)<2.8&&local.z>-2.6&&local.z<3.35)ok=false;
   for(let i=0;i<=8&&ok;i++){
     const x=p.x+(i?Math.cos(i*Math.PI/4)*.94:0),z=p.z+(i?Math.sin(i*Math.PI/4)*.94:0),g=w.scene.ground(x,z,h+.35);
     ok=g!==null&&Math.abs(g-h)<.26&&w.scene.clear(x,z,g,2.7);
   }
   for(const m of ghost.children)m.material.color.setHex(ok?light:0xff5042);
 }
 function cancel(){plan=false;placing=false;ghost.visible=false;}
 let d,floor,w,plan=false,valid=false,yaw=0,door=0,old=null;
 const spot=(x,z)=>new V(x,0,z).applyAxisAngle(up,root.rotation.y).add(root.position);
 const built=()=>!!d?.sites?.[floor];
 function bind(data,level,walker,angle){
   yaw=angle;w=walker;
   if(d===data&&floor===level)return;
   cancel();hidePlants();d=data;floor=level;plan=false;door=0;old=null;root.visible=false;
   if(built()){
     const p=d.sites[floor];root.position.fromArray(p);root.rotation.y=p[3];
   }
 }
 function preview(){
   root.rotation.y=-yaw;
   root.position.copy(w.position).add(new V(Math.sin(yaw)*4.25,0,-Math.cos(yaw)*4.25));
   const h=w.scene.ground(root.position.x,root.position.z,w.position.y+.45);
   if(h!==null)root.position.y=h;
   if(old&&old.distanceToSquared(root.position)<.00001&&old.angle===yaw)return;
   old=root.position.clone();old.angle=yaw;
   valid=h!==null&&Math.abs(h-w.position.y)<.5;
   for(const x of [-1.46,-.73,0,.73,1.46])for(const z of [-1.15,0,1.15,1.94]){
     if(!valid)break;
     const p=spot(x,z),g=w.scene.ground(p.x,p.z,h+.35);
     valid=g!==null&&Math.abs(g-h)<.28&&w.scene.clear(p.x,p.z,g,z>1.5?1.8:(custom?.height??2.68));
   }
   for(const m of pad.children)m.material.color.setHex(valid?light:0xff5042);
 }
 function distance(){return w.position.distanceTo(spot(0,1.8));}
 function interact(){
   if(placing){
     aimKiln();
     if(!ok){toast('请在厂房外另找空地，避开出兵口');return false;}
     if(!placeFurnace(d,ghost.position.toArray(),kind)){toast('建造材料不足，未扣料');return false;}
     cancel();save();toast(shops[kind][0]+'已就位'+(kind>=furnaces.length?' · 自动按需压弹':kind?' · 到设备页充能':' · 自动炼钢'));return false;
   }
   if(!built()){
     if(!plan){plan=true;old=null;preview();toast('移动或转向调整厂址，绿色时再按 F 建造 · B 取消');return false;}
     preview();
     if(!w.grounded||!valid){toast('请站在平地上，找一块空地');return false;}
     (d.sites??={})[floor]=[...root.position.toArray(),root.rotation.y];
     plan=false;save();toast(custom?.message??'工厂落成！靠近厂门按 F，点击「配置」');return false;
   }
   if(distance()>3.6){toast('请靠近厂门，距离 '+Math.ceil(distance())+' 米');return false;}
   return true;
 }
 function frame(dt,time,working){
   ghost.visible=placing;
   if(placing)aimKiln();
   for(let i=0;i<machines.length;i++){
     const machine=machines[i],pos=d.plants[i];
     machine.visible=pos?.[0]===floor;
     if(!machine.visible)continue;
     machine.position.fromArray(pos,1);
     if(i>=furnaces.length){
       const t=i-furnaces.length;
       heads[t].position.y=d.pressJobs[t]?1.32+.31*Math.cos(d.pressJobs[t]*4*Math.PI):1.63;
       continue;
     }
     const active=d.jobs[i]>0;
     if(!i){
       fire.visible=active;fire.scale.y=1.25+.45*Math.sin(time*11);
       glow.material.color.setHex(active?0xffac21:0xa43c1c);
     }else{
       cores[i].rotation.y=time*(active?6:1);
       cores[i].scale.setScalar(active?1+.14*Math.sin(time*9):.74);
       cores[i].material.color.setHex(active||d.energy[i]?accents[i]:0x535f77);
     }
   }
   if(plan)preview();
   root.visible=plan||built();pad.visible=plan;building.visible=built();
   if(!built())return;
   if(updateBuilding){updateBuilding(dt,time,working,door>0);door=Math.max(0,door-dt);return;}
   door=Math.max(0,door-dt);
   const open=door>0||distance()<1.65;
   shutter.scale.y+=((open?.06:1)-shutter.scale.y)*Math.min(1,dt*12);
   shutter.position.y=2.17-shutter.scale.y;
   lintel.material.color.setHex(working?light:yellow);
   beacon.position.y=3.95+Math.sin(time*3)*.18;beacon.rotation.y=time;
 }
 function hint(){
   if(placing)return shops[kind][0]+(ok?' · F 确认建造 · B 取消':' · 请选择厂外空地 · B 取消');
   if(!built())return plan?(valid&&w.grounded?'F 确认建厂 · B 取消':'红色区域不可建造 · 移动选址 · B 取消'):(custom?.hint??'F 选址建厂 · 建成后出兵');
   if(distance()<=3.6)return 'F 进入工厂';
   const p=spot(0,1.8).sub(w.position).applyAxisAngle(up,yaw);
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(8+Math.round(Math.atan2(p.x,-p.z)*4/Math.PI))%8];
   return '厂门 '+arrow+' '+Math.ceil(distance())+' 米';
 }
 return {bind,interact,frame,built,hint,exit:(z=1.52)=>spot(0,z),release(){door=.88;},planKiln,cancel,hide(){root.visible=false;hidePlants();cancel();}};
}