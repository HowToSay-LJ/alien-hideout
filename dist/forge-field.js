import * as T from './vendor/three.module.js';
import {STEP_HEIGHT} from './walking.js';
import {collectMaterials} from './forge-store.js';
import {lootRules} from './game-settings.js';
import {materials,drops,rollPrism} from './forge-materials.js';

// Grow connected paths on solid ground. Reserve one of the locations for the rare drop.
export function walkingSpots(player,yaw,count,random=Math.random){
 const area=player.scene,points=[],path=[player.spawn.position];
 const origin=player.grounded?player.position:player.spawn.position;
 if(player.grounded)path.push(player.position);
 for(let i=0;i<180&&points.length<count;i++){
   const start=i<5?origin:path[Math.floor(random()*path.length)];
   const angle=i<5?yaw+(random()-.5)*2.4:random()*Math.PI*2;
   let {x,y,z}=start;
   const end=4+random()*17,dx=Math.sin(angle)*.32,dz=-Math.cos(angle)*.32;
   let last;
   for(let d=.32;d<=end;d+=.32){
     x+=dx;z+=dz;
     const h=area.ground(x,z,y+STEP_HEIGHT);
     if(h===null||Math.abs(h-y)>STEP_HEIGHT||!area.clear(x,z,h))break;
     y=h;last=new T.Vector3(x,y,z);
     if(d>1.2&&last.distanceTo(player.position)>2.4&&points.every(p=>p.distanceTo(last)>(i<65?3.8:1.6))){
       points.push(last);path.push(last);
       if(points.length===count)break;
     }
   }
   if(last)path.push(last);
 }
 return points;
}

// Project onto visible map surfaces so a fixed camera can always click the loot.
export function observerSpots(camera,group,count,random=Math.random){
 group.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(),points=[],used=[];
 for(let i=0;i<360&&points.length<count;i++){
   const v=new T.Vector2((random()-.5)*1.25+.065,(random()-.5)*1.08-.04);
   if(i>=70)v.multiplyScalar(i<200?.62:.44);
   if(used.some(u=>Math.hypot((u.x-v.x)*camera.aspect,u.y-v.y)<(i<70?.165:i<200?.104:.067)))continue;
   ray.setFromCamera(v,camera);
   const hit=ray.intersectObject(group,true).find(h=>{
     for(let o=h.object;o;o=o.parent)if(!o.visible||o.userData.background)return false;
     return true;
   });
   if(!hit?.face||hit.object.userData.alien||hit.object.userData.pickup)continue;
   if(i<55&&hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y<.45)continue;
   used.push(v);points.push(hit.point);
 }
 return points;
}
export function model(key){
 const node=new T.Group(),color=materials[key].color;
 const shape=(geometry,x,y,angle,tint)=>{
   const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:.28,flatShading:true}));
   mesh.position.set(x,y,0);mesh.rotation.z=angle;node.add(mesh);return mesh;
 };
 if(key==='wood'){
   for(let i=0;i<3;i++){
     const log=shape(new T.CylinderGeometry(.15,.16,.89,7),0,i===2?.42:.16,Math.PI/2,i===2?0xf4ad65:0xb96837);
     log.position.z=(i===2?0:i===1?.16:-.16);
   }
 }else{
   for(const [x,h,tilt] of [[-.27,.58,.43],[.26,.68,-.47],[0,1,.06]]){
     const gem=shape(new T.OctahedronGeometry(.26),x,h*.4,tilt,color);
     gem.scale.y=h*(key==='iron'?1.15:2.1);
   }
 }
 const ring=new T.Mesh(new T.RingGeometry(.58,.64,24),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.055;node.add(ring);
 return node;
}
export function createMaterialField(scene,camera,toast,burst){
 const templates=Object.fromEntries(Object.keys(materials).map(k=>[k,model(k)]));
 const field=new T.Group(),floors=new Map(),p=new T.Vector3();
 scene.add(field);
 const status=document.createElement('div');status.id='materialStatus';
 document.querySelector('.mission-card').append(status);
 let current,rate,rareFloor;
 function enter(level,index){
   clear();
   rate=lootRules().rates[level];
   rareFloor=rollPrism(level)?index:null;
 }
 function clear(){
   for(const floor of floors.values())for(const s of floor)s.label.remove();
   floors.clear();field.clear();current=null;status.hidden=true;
 }
 function spawn(index,group,walker,yaw){
   if(current)for(const s of current){s.node.visible=false;s.label.hidden=true;}
   status.hidden=false;
   if(!floors.has(index)){
     const keys=drops(),n=keys.length+Number(index===rareFloor);
     const positions=walker?walkingSpots(walker,yaw,n):observerSpots(camera,group,n);
     if(index===rareFloor)keys.splice(Math.floor(Math.random()*positions.length),0,'prism');
     const spots=positions.map((position,i)=>{
       const key=keys[i],node=templates[key].clone(),label=document.createElement('div');
       node.position.copy(position);node.visible=false;
       node.scale.setScalar(walker?1:Math.max(.65,camera.position.distanceTo(position)*.007));
       label.className='materialFind '+key;label.style.setProperty('--ore',materials[key].color);
       label.hidden=true;document.body.append(label);field.add(node);
       return {key,node,position,label,pending:false,retry:0};
     });
     floors.set(index,spots);
   }
   current=floors.get(index);
 }
 async function take(s){
   if(s.pending||s.taken||performance.now()<s.retry)return;
   s.pending=true;
   try{
     const amount=await collectMaterials(s.key,()=>!s.taken&&field===s.node.parent);
     if(!amount||field!==s.node.parent)return;
     s.taken=true;s.node.visible=false;s.label.hidden=true;
     burst(s.position,materials[s.key].color,12,.6);
     toast('已拾取 '+materials[s.key].name+' ×'+amount+'　·　已收入锻造工坊',2100);
   }catch{
     s.retry=performance.now()+2500;toast('材料保存失败，稍后可重新拾取。');
   }finally{s.pending=false;}
 }
 function frame(active,index,group,walker,yaw,pointer){
   if(!active){
     if(field.visible&&current)for(const s of current)s.label.hidden=true;
     field.visible=false;return;
   }
   if(!current||current!==floors.get(index))spawn(index,group,walker,yaw);
   field.visible=true;
   const rare=floors.get(rareFloor)?.find(s=>s.key==='prism');
   const msg=rareFloor===null?'◇ 本局未刷新镜心晶 · 概率 '+rate+'%':
     rare?.taken?'◆ 镜心晶已拾取':index!==rareFloor?'◆ 镜心晶在进入时的楼层':
     !rare?'◇ 本层没有可放置镜心晶的位置':
     walker?'◆ 本层有镜心晶 · 走到 '+lootRules().radius+' 米内自动拾取':'◆ 本层有镜心晶 · 点紫色标签拾取';
   status.classList.toggle('prismReady',!!rare&&!rare.taken&&index===rareFloor);
   if(status.textContent!==msg)status.textContent=msg;
   for(const s of current){
     const {label,node,position,key}=s,prism=key==='prism';
     node.visible=!s.taken;
     if(!node.visible){label.hidden=true;continue;}
     const distance=walker?.position.distanceTo(position);
     if(walker&&distance<lootRules().radius){take(s);label.hidden=true;continue;}
     p.copy(position);p.y+=node.scale.x*.5;p.project(camera);
     const behind=p.z>1||p.z< -1;
     let x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;
     if(behind){x=p.x>0?0:innerWidth;y=innerHeight/2;}
     const off=behind||Math.abs(p.x)>.96||Math.abs(p.y)>.92;
     label.hidden=!prism&&(off||distance>17);
     if(label.hidden)continue;
     s.x=x;s.y=y;
     const show=prism||(walker?distance<4.5:Math.hypot(pointer.x-x,pointer.y-y)<24);
     const arrow=off?(x<44?'◀ ':x>innerWidth-44?'▶ ':y<90?'▲ ':'▼ '):'';
     const note=show?arrow+materials[key].name+(walker?' '+Math.ceil(distance)+'米':prism?' · 点击拾取':''):'';
     if(label.textContent!==note)label.textContent=note;
     const pad=prism?79:44;
     label.style.left=T.MathUtils.clamp(x,pad,innerWidth-pad)+'px';
     label.style.top=T.MathUtils.clamp(y-(walker?21:0),90,innerHeight-64)+'px';
   }
 }
 function click(x,y,index){
   if(!field.visible||!current||current!==floors.get(index))return false;
   const spot=current.find(s=>{
     if(s.key!=='prism'||s.label.hidden||s.taken)return false;
     const r=s.label.getBoundingClientRect();
     return x>=r.left-4&&x<=r.right+4&&y>=r.top-4&&y<=r.bottom+4;
   })??current.find(s=>!s.label.hidden&&Math.hypot(x-s.x,y-s.y)<(lootRules().radius>2?25:lootRules().radius===1?12:15));
   if(!spot)return false;
   take(spot);return true;
 }
 return {enter,frame,clear,click};
}

