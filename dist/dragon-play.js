import * as T from './vendor/three.module.js';

import {createSun} from './dragon-sun.js';
import {dragons} from './dragons.js';
import {NUKE_RADIUS} from './nuke-state.js';
const V=T.Vector3,up=new V(0,1,0),tau=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));
const gold='#ffcb63',ivory='#fff2c9';
const shapes={
 scale:new T.IcosahedronGeometry(1,0),orb:new T.SphereGeometry(1,12,8),
 horn:new T.ConeGeometry(1,1,7),stem:new T.CylinderGeometry(.75,1,1,7),
 wave:new T.TorusGeometry(1,.055,8,88),blade:new T.OctahedronGeometry(1)
};
function group(parent,pos){
 const g=new T.Group();parent.add(g);if(pos)g.position.copy(pos);return g;
}
function sculpt(root){
 const materials=new Map();
 function part(parent,shape,color,pos,size,glow=.24){
   const key=color+'/'+glow;
   if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({
     color,emissive:color,emissiveIntensity:glow,metalness:.18,roughness:.47,flatShading:true,
     transparent:true,opacity:1,depthWrite:false
   }));
   const m=new T.Mesh(shapes[shape],materials.get(key));parent.add(m);
   m.position.set(...pos);m.scale.set(...size);return m;
 }
 function fade(alpha){
   for(const m of materials.values())m.opacity=alpha;
 }
 function dispose(){
   root.removeFromParent();
   for(const m of materials.values())m.dispose();
 }
 return {part,fade,dispose};
}
function serpent(root,part,color,eye,dir,right,slot){
 const head=group(root);
 part(head,'scale',color,[0,0,0],[.73,.64,.88]);
 part(head,'scale',color,[0,-.13,.68],[.5,.33,.65]);
 part(head,'scale',ivory,[0,-.39,.65],[.46,.15,.57]);
 part(head,'blade',gold,[0,.5,.45],[.15,.34,.19],.85);
 for(const sign of [-1,1]){
   part(head,'orb',ivory,[sign*.39,.14,.57],[.16,.13,.14],.9);
   part(head,'orb','#172035',[sign*.4,.14,.66],[.065,.1,.065]);
   part(head,'blade',gold,[sign*.43,.33,.42],[.36,.09,.3]).rotation.z=sign*.4;
   part(head,'horn',gold,[sign*.48,.77,-.31],[.15,1.25,.15]).rotation.set(-.49,0,-sign*.32);
   part(head,'horn',ivory,[sign*.75,.88,-.35],[.08,.63,.08]).rotation.z=-sign*.86;
   part(head,'horn',gold,[sign*.72,-.15,-.23],[.35,.98,.27]).rotation.set(-1.7,0,-sign*.55);
   part(head,'horn',ivory,[sign*.35,-.32,.96],[.065,.27,.07]).rotation.z=Math.PI;
   part(head,'horn',gold,[sign*.95,-.09,.97],[.045,1.35,.045]).rotation.z=-sign*1.34;
 }
 const spine=Array.from({length:22},(_,i)=>{
   const g=group(root),r=.49*(1-i/25);
   part(g,'orb',color,[0,0,0],[r,r,.36]);
   part(g,'scale',ivory,[0,-r*.68,0],[r*.78,r*.39,.27]);
   part(g,'horn',gold,[0,r,0],[r*.28,r*1.35,r*.35]).rotation.x=-.52;
   if(i===3||i===12)for(const sign of [-1,1]){
     part(g,'stem',color,[sign*.5,-.3,0],[.15,.87,.15]).rotation.z=sign*.76;
     part(g,'scale',gold,[sign*.78,-.67,.1],[.21,.13,.34]);
   }
   return g;
 });
 let merge=null,mount=null;
 function path(t){
   if(merge){
     const a=merge.angle+(t-merge.t)*2.8*merge.spin;
     if(merge.view){
       const angle=merge.angle+(t-merge.t)*1.15*merge.spin;
       return new V(Math.cos(angle),.54*Math.sin(angle),.78*Math.sin(angle)).multiplyScalar(merge.radius).applyQuaternion(merge.view).add(merge.center);
     }
     const p=merge.center.clone().addScaledVector(dir,.85*Math.sin(a)*merge.radius).addScaledVector(right,Math.cos(a)*merge.radius);
     p.y+=Math.sin(a)*merge.radius*.64;
     return p;
   }
   const a=t*.86+slot*2.4;
   const p=eye.clone().addScaledVector(dir,8+2.8*Math.cos(a)).addScaledVector(right,4.1*Math.sin(a));
   p.y+=1.55+.58*Math.sin(t*3+slot)+Math.min(0,t)*2+(slot%3)*.64;
   if(mount){
     const distance=(mount.time-t)/.064-5;
     const pos=mount.anchor.clone().addScaledVector(mount.front,-distance*.39);
     pos.addScaledVector(mount.side,Math.sin(distance*.41)*Math.sin(mount.time*3-distance*.26)*.46);
     pos.y+=Math.sin(distance*.4)*.14+(distance<0?-distance*.074:0);
     p.lerp(pos,mount.blend);
   }
   return p;
 }
 return (t,orbit=null,seat=null)=>{
   merge=orbit;mount=seat;
   head.position.copy(path(t));head.lookAt(path(t+.08));
   head.scale.setScalar(clamp(t*5));
   let prev=head;
   spine.forEach((g,i)=>{
     const u=t-(i+1)*.064;g.position.copy(path(u));
     g.lookAt(prev.position);g.scale.setScalar(clamp(u*4+1));prev=g;
   });
 };
}

function targetsOf(world,floor,eye,dir){
 const result=[];
 for(const a of world.targets){
   if(a.floor!==floor||a.found||a.phaseUntil||!a.group.visible)continue;
   const point=a.group.localToWorld(a.focus.clone()),v=point.clone().sub(eye);
   result.push({a,point,dist:v.length(),aim:v.normalize().dot(dir)});
 }
 return result.sort((a,b)=>b.aim-a.aim||a.dist-b.dist);
}

export function dragonPlay(scene,resolve,burst,launch){
 let fusion=null;
 function available(n=0){
   return dragons.map(d=>active.filter(a=>a.index===d.index&&!a.merging)[n]);
 }
 function missingTen(){
   if(fusion)return '正在合体';
   const need=dragons.map(d=>[d.name,2-active.filter(a=>a.index===d.index&&!a.merging).length]).filter(([,n])=>n>0);
   return need.length?'五行太阳还缺 '+need.map(([name,n])=>name+'×'+n).join('、'):'';
 }
 function target(world,floor,eye,dir){
   const live=targetsOf(world,floor,eye,dir);
   let count=0,point=eye.clone().addScaledVector(dir,18);
   for(const v of live){
     const n=live.reduce((sum,t)=>sum+Number((v.point.x-t.point.x)**2+(v.point.z-t.point.z)**2<=NUKE_RADIUS**2),0);
     if(n>count){point=v.point;count=n;}
   }
   return {point,count};
 }
 function fuse(run,world,eye,camera,solar=false){
   if(fusion)return '五龙正在合体';
   if(solar&&missingTen())return missingTen();
   const chosen=solar?[...available(),...available(1)]:available();
   if(!chosen.every(Boolean))return '五龙合一还缺 '+dragons.filter(d=>!chosen[d.index]).map(d=>d.name).join('、');
   if(chosen.includes(rider)||chosen.includes(choice))dismount();
   const dir=camera.getWorldDirection(new V()).setY(0).normalize();
   const center=eye.clone().addScaledVector(dir,11);center.y+=2.2;
   const {point,count}=solar?{point:center,count:0}:target(world,run.floor,eye,dir);
   const sigil=group(scene,center);sigil.userData.walkDecoration=true;
   const fx=sculpt(sigil);
   const rings=dragons.map((d,i)=>{
     const m=fx.part(sigil,'wave',d.color,[0,0,0],[1,1,.4],1);
     m.rotation.y=i*tau/5;
     return m;
   });
   const core=fx.part(sigil,'orb',ivory,[0,0,0],[.1,.1,.1],1.6);
   const duration=solar?30:2.3;
   let motes;
   if(solar){
     const geometry=new T.BufferGeometry(),colors=[];
     for(let i=0;i<150;i++)colors.push(...new T.Color(dragons[i%5].color).toArray());
     geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(colors.length),3));
     geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     motes=new T.Points(geometry,new T.PointsMaterial({size:.095,vertexColors:true,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending}));
     motes.frustumCulled=false;sigil.add(motes);
   }
   const marker=group(scene,point);marker.userData.walkDecoration=true;
   marker.visible=!solar;
   const beacon=sculpt(marker);
   const halo=beacon.part(marker,'wave',gold,[0,0,0],[NUKE_RADIUS,NUKE_RADIUS,.32],1);
   halo.rotation.x=Math.PI/2;halo.material.depthTest=false;halo.renderOrder=11;
   const pin=beacon.part(marker,'horn','#ff7043',[0,2.7,0],[.68,1.6,.68],1.2);
   pin.rotation.z=Math.PI;pin.material.depthTest=false;pin.renderOrder=12;
   const pose=(t,dt)=>{
     const u=clamp(t/duration);
     if(solar){
       const closing=clamp((t-26)/4),phase=t*.88+closing*closing*6;
       const forward=camera.getWorldDirection(new V());
       const high=new V(0,1,0).applyQuaternion(camera.quaternion);
       const offset=14*Math.tan(camera.fov*Math.PI/360)/camera.zoom;
       const destination=camera.position.clone().addScaledVector(forward,14).addScaledVector(high,offset*.57);
       center.lerp(destination,1-Math.exp(-9*dt));
       sigil.position.copy(center);
       sigil.quaternion.copy(camera.quaternion);
       const pulse=1+.06*Math.sin(t*4+closing*6);
       core.scale.setScalar((.1+.52*u+.36*closing)*pulse);
       rings.forEach((m,i)=>{
         const size=(1.3+i*.29)*(1-.55*closing)+.08*Math.cos(phase+i);
         m.rotation.set(.85*Math.cos(phase+i),.88*Math.sin(phase+i),phase+i*tau/5);
         m.scale.set(size,size,.32+.3*closing);
       });
       const pos=motes.geometry.attributes.position;
       for(let i=0;i<pos.count;i++){
         const f=(i*.618+t*.48+closing*closing)%1;
         const spin=i%2?1:-1;
         const angle=i*tau/5+spin*(phase+f*2.8);
         const r=(1-f)*(spin>0?3.6:2.3)*(1-.85*closing);
         pos.setXYZ(i,r*Math.cos(angle),r*.54*Math.sin(angle),r*.78*Math.sin(angle));
       }
       pos.needsUpdate=true;
       return;
     }
     core.scale.setScalar(.12+u*u*1.2);
     rings.forEach((m,i)=>{
       const size=3.9*(1-u)+.8;
       m.rotation.set(t*3+i,t*2+i*tau/5,t);
       m.scale.set(size,size,.42);
     });
     pin.position.y=2.8+.35*Math.sin(t*8);
   };
   fusion={chosen,center,run,world,solar,camera,duration,floor:run.floor,age:0,point,count,pose,clear(){fx.dispose();beacon.dispose();motes?.geometry.dispose();motes?.material.dispose();}};
   chosen.forEach(a=>{a.merging=true;a.begin();});
   return solar?'十龙归一 · 凝聚 30 秒　魔力 −30':'五龙合一 · 正在凝聚原子弹';
 }
 function finishFusion(drop){
   const {chosen,center,floor,point,solar,run,world,camera}=fusion;
   fusion.clear();
   for(const a of chosen){
     a.dispose();active.splice(active.indexOf(a),1);
   }
   fusion=null;
   if(!drop)return;
   burst(center,gold,45,2);
   if(solar)suns.push(createSun(scene,center,run,world,camera,resolve,burst));
   else launch(point,floor,center);
 }
 const active=[],suns=[];
 let rider=null,choice=null;
 const candidates=()=>active.filter(a=>!a.merging);
 function dismount(){
   if(rider)rider.release();
   rider=null;choice=null;
 }
 function rideKey(code){
   const list=candidates();
   if(code==='KeyY'){
     if(rider){
       const seat=rider.seat();
       if(seat.landing)return '正在降落，请稍候';
       if(seat.age<5){dismount();return '已取消上龙';}
       seat.landing=true;return '正在降落，落稳后自动下龙';
     }
     if(!list.length)return '场上没有可以骑乘的龙';
     if(!choice){choice=list[0];return '按 [ ] 选龙，再按 Y 骑乘，X 取消';}
     if(!list.includes(choice)){choice=null;return '这条龙已离场';}
     if(choice.left()<=5){return '这条龙剩余时间不足 5 秒，请换一条';}
     rider=choice;choice=null;
     rider.board();
     return '正在骑上'+rider.name;
   }
   if(code==='KeyX'&&choice){choice=null;return '已取消选龙';}
   if(choice&&list.length&&['BracketLeft','BracketRight'].includes(code)){
     choice=list[(list.indexOf(choice)+(code==='BracketLeft'?-1:1)+list.length)%list.length];
     return choice.name+' · '+choice.info();
   }
   return null;
 }
 function mounted(){return rider?.seat()??null;}
 function rideCast(){return rider?.manual()??'';}
 let serial=0;
 const status=document.getElementById('dragonStatus');
 function cast(item,d,mission,world,floor,position,camera){
   const root=group(scene);root.userData.walkDecoration=true;
   const body=sculpt(root),eye=position.clone(),dir=camera.getWorldDirection(new V()).setY(0).normalize(),right=dir.clone().cross(up);
   const slot=serial++,fly=serpent(root,body.part,d.color,eye,dir,right,slot);
   let elapsed=0,next=3.5,attack=null,mana=100,saddle=null,ready=0;
   const spells=[];
   function clearAttacks(){
     attack?.dispose();attack=null;
     for(const s of spells)s.dispose();
     spells.length=0;
   }
   function manual(){
     if(!saddle||saddle.age<5)return '上龙中';
     if(saddle.landing)return '正在安全降落';
     if(elapsed<ready)return '';
     if(mana<10)return '龙的魔力不足 10，每秒恢复 3 点';
     const victims=targetsOf(world,floor,saddle.anchor,saddle.front).filter(t=>t.dist<=d.range);
     if(!victims.length)return '技能范围内没有目标';
     spells.push(skill(item,d,world,floor,saddle.anchor,victims[0].a));
     mana-=10;ready=elapsed+.65;next=elapsed+10;
     return d.name+' · '+d.skill+'　龙魔力 −10';
   }
   function step(dt,player){
     elapsed+=dt;
     const expired=elapsed+1e-8>=50;
     if(expired&&!saddle)return false;
     if(expired)saddle.landing=true;
     if(floor!==mission.floor){
       clearAttacks();floor=mission.floor;
     }
     if(player)eye.lerp(player.eye,1-Math.exp(-7*dt));
     const heading=camera.getWorldDirection(new V()).setY(0).normalize();
     dir.lerp(heading,1-Math.exp(-5*dt)).normalize();right.crossVectors(dir,up);
     mana=Math.min(100,mana+3*dt);
     if(saddle&&player){
       if(saddle.landing){
         const landed=player.landDragon(dt);
         saddle.settle=landed?Math.min(1,saddle.settle+dt/1.15):0;
         if(saddle.settle>=1){
           dismount();
           return !expired;
         }
       }
       saddle.age=Math.min(5,saddle.age+dt);
       if(saddle.age>4.999999)saddle.age=5;
       const u=clamp(saddle.age/2.2),rise=clamp((saddle.age-3.5)/1.5);
       saddle.time=elapsed;
       saddle.blend=u*u*(3-2*u);
       saddle.front.copy(heading);saddle.side.crossVectors(heading,up);
       saddle.anchor.copy(player.position);
       const lower=clamp(saddle.settle/.68);
       saddle.anchor.y+=.67+(rise*rise*(3-2*rise)*1.25+.065*Math.sin(4*elapsed))*(1-lower*lower*(3-2*lower));
     }
     fly(elapsed,null,saddle);
     body.fade(saddle?(expired?clamp((1-saddle.settle)*4):1):clamp((50-elapsed)/.7));
     for(let i=spells.length-1;i>=0;i--){
       if(mission.status!=='active'||!spells[i].step(dt)){spells[i].dispose();spells.splice(i,1);}
     }
     if(!saddle&&elapsed>=next&&elapsed<48.48&&!attack&&mana>=10){
       const targets=targetsOf(world,floor,eye,dir).filter(t=>t.dist<=d.range).sort((a,b)=>a.dist-b.dist);
       if(targets.length){
         attack=skill(item,d,world,floor,eye,targets[slot%targets.length].a);
         mana-=10;next=elapsed+10;
       }
     }
     if(attack&&!attack.step(dt)){attack.dispose();attack=null;}
     return true;
   }
   active.push({step,index:d.index,name:d.name+' #'+(slot+1),left:()=>50-elapsed,
     info:()=>d.skill+' · 魔力 '+Math.floor(mana+1e-7)+'/100 · 剩 '+Math.ceil(50-elapsed-1e-8)+' 秒',
     board(){saddle={age:0,landing:false,settle:0,time:elapsed,anchor:eye.clone(),front:dir.clone(),side:right.clone(),blend:0};},
     release(){saddle=null;next=Math.max(next,elapsed+2);},
     seat:()=>saddle,manual,
     begin(){clearAttacks();body.fade(1);},
     rotate(age,center,second,solar,duration){
       if(solar){
         const closing=clamp((age-26)/4),spin=second?-1:1;
         const radius=(second?2.3:3.6)*(1-closing*closing);
         const angle=d.index*tau/5+spin*(age*.88+closing*closing*6);
         const t=age+2;
         fly(t,{center,t,radius,spin,angle,view:camera.quaternion});
         body.fade(clamp((duration-age)*1.5));
         return;
       }
       const u=clamp(age/duration);
       const spin=second?-1:1,radius=(second?2.6:4.1)*(1-u*u);
       const t=age+2;
       fly(t,{center,t,radius,spin,angle:d.index*tau/5+spin*tau*(u+1.35*u*u)});
       body.fade(clamp((1-u)*6));
     },
     dispose(){clearAttacks();body.dispose();},world,mission,label:()=>d.name+' '+Math.ceil(50-elapsed-1e-8)+'秒'});
 }
 function skill(item,d,world,floor,position,preferred){
   const eye=position.clone(),dir=new V(0,0,1);
   const right=dir.clone().cross(up),k=d.index;
   const root=group(scene);root.userData.walkDecoration=true;
   const {part,fade,dispose}=sculpt(root);
   const current=()=>targetsOf(world,floor,eye,dir);
   const near=current().filter(t=>t.dist<=d.range).sort((a,b)=>Number(b.a===preferred)-Number(a.a===preferred)||a.dist-b.dist);
   const locks=[];
   function track(i){
     const target=near[i%near.length],point=target.point.clone();
     locks.push({id:target.a,point});return point;
   }
   const focus=track(0);
   const aim=()=>{
     dir.copy(focus).sub(eye).setY(0);
     if(dir.lengthSq()<.001)dir.set(0,0,1);
     dir.normalize();right.crossVectors(dir,up);
   };
   aim();
   const ground=eye.y-1.45;
   const impact=[],animate=[];
   const radial=(p,r,a)=>p.clone().add(new V(r*Math.cos(a),0,r*Math.sin(a)));
   const pointAt=i=>track(i);
   function launch(start,end,shape,color,size,delay){
     const m=part(root,shape,color,start.toArray(),size,.95);
     m.quaternion.setFromUnitVectors(up,end.clone().sub(start).normalize());
     animate.push(t=>{
       const a=clamp((t-delay)/(1.52-delay));
       m.visible=t>=delay&&t<1.55;m.position.lerpVectors(start,end,a*a);
       m.quaternion.setFromUnitVectors(up,end.clone().sub(start).normalize());
     });
   }
   if(k===0){
     for(let i=0;i<12;i++){
       const end=pointAt(i,12),start=radial(end,3,tau*i/12);start.y+=9;
       impact.push(end);
       launch(start,end,'blade',gold,[.16,2.2,.16],.62+.03*i);
       launch(start,end,'blade',ivory,[.08,2.4,.08],.62+.03*i);
     }
   }else if(k===1){
     for(let i=0;i<7;i++){
       const base=radial(focus,i?5:0,tau*i/6);base.y=focus.y-1;
       const tree=group(root,base);
       part(tree,'stem','#8a4a35',[0,1.55,0],[.26,3.1,.26]);
       for(let j=0;j<3;j++)part(tree,'scale',j===2?'#77ec60':'#27ac67',[j-1,3.6+(j===2 ? .7 : 0),0],[1.6,1.55,1.7]);
       animate.push(t=>tree.scale.setScalar(clamp((t-.28-i*.04)*3)));
       const victims=near.filter(v=>v.point.distanceTo(focus)<=24);
       for(let j=0;j<8;j++){
         const p=radial(base,1.68,j*tau/8);p.y+=3.6+.55*Math.sin(j*3);
         const end=track(near.indexOf(victims[(i*8+j)%victims.length]));impact.push(end);
         const fruit=part(root,'blade',j%2?'#ff5942':'#ffce49',p.toArray(),[.18,.25,.18],.82);
         fruit.quaternion.setFromUnitVectors(up,end.clone().sub(p).normalize());
         animate.push(t=>{
           const u=clamp((t-1.05)/.47);
           fruit.visible=t>.78&&t<1.55;
           fruit.quaternion.setFromUnitVectors(up,end.clone().sub(p).normalize());
           fruit.position.lerpVectors(p,end,u*u);fruit.scale.y=.25+u*.74;
         });
       }
     }
     impact.push(focus);
   }else if(k===2){
     for(let i=0;i<4;i++){
       const m=part(root,'wave',i%2?'#9affff':'#268af4',[eye.x,ground+.48,eye.z],[1,1,1],.7);
       m.rotation.x=Math.PI/2;
       animate.push(t=>{
         const radius=65*clamp((t-.45-i*.09)/1.07);
         m.position.lerpVectors(eye,focus,clamp((t-.45)/1.07)*.45);
         m.visible=radius>0;m.scale.set(radius,radius,21);m.position.y=ground+1+Math.sin(t*12+i)*.42;
       });
     }
   }else if(k===3){
     for(let i=0;i<5;i++){
       const end=pointAt(i,5),start=end.clone().add(new V(5,18,-4));impact.push(end);
       launch(start,end,'scale','#ff4514',[1.65,1.65,1.65],.42+i*.095);
       launch(start,end,'horn','#ffb52e',[1.12,7,1.12],.42+i*.095);
       const flame=part(root,'orb','#ff7518',end.toArray(),[1,1,1],.9);
       animate.push(t=>{flame.position.copy(end);flame.scale.setScalar(5*clamp((t-1.5)*4));});
     }
   }else{
     for(let i=0;i<18;i++)for(let j=-2;j<=2;j++){
       const pos=eye.clone().addScaledVector(dir,4.65*i+3).addScaledVector(right,j*6);
       const h=3+(i+j+2)%4;
       const m=part(root,'horn',j%2?'#bd7948':'#fdb35a',pos.toArray(),[2.3,h,2.3]);
       m.rotation.z=.18*Math.sin(i+j);
       animate.push(t=>{m.position.copy(eye).addScaledVector(dir,4.65*i+3).addScaledVector(right,j*6);m.scale.y=h*clamp((t-.45-i*.048)*5);m.position.y=ground+m.scale.y*.4;});
     }
   }
   let t=0,done=false;
   function step(dt){
     t+=dt;
     if(!done){
       const live=current(),byActor=new Map(live.map(t=>[t.a,t]));
       for(const lock of locks){
         let victim=byActor.get(lock.id);
         if(!victim){
           let best=Infinity;
           for(const v of live){
             const dist=v.point.distanceToSquared(lock.point);
             if(v.dist<=d.range&&dist<best){best=dist;victim=v;}
           }
         }
         if(victim){lock.id=victim.a;lock.point.copy(victim.point);}
       }
       aim();
     }
     for(const f of animate)f(t);fade(clamp((2.4-t)/.62));
     if(t>=1.52&&!done){
       done=true;
       const hits=current().filter(v=>{
         if(k===0)return locks.some(lock=>lock.id===v.a);
         if(k===1)return locks.some(lock=>lock.id===v.a)||v.point.distanceTo(focus)<=24;
         if(k===2)return v.point.distanceTo(eye.clone().lerp(focus,.45))<=65;
         if(k===3)return impact.some(p=>p.distanceTo(v.point)<=12);
         const rel=v.point.clone().sub(eye),along=rel.dot(dir);
         return along>=0&&along<=85&&Math.abs(rel.dot(right))<=15;
       });
       for(const p of impact)burst(p,d.color,k===1?3:18,k===1?.6:2.2);
       if(hits.length)resolve(item,hits);
     }
     return t<2.4;
   }
   return {step,dispose};
 }
 function frame(dt,run,world,playing,player){
   if(!active.length&&!suns.length&&status.hidden)return;
   if(!player&&rider)dismount();
   for(let i=suns.length-1;i>=0;i--){
     const sun=suns[i];
     if(sun.run===run&&sun.world===world&&run.status==='active'&&(!playing||sun.step(dt,player)))continue;
     sun.dispose();suns.splice(i,1);
   }
   if(fusion){
     if(fusion.run!==run||fusion.world!==world||(!fusion.solar&&fusion.floor!==run.floor)||run.status!=='active')finishFusion(false);
     else if(playing){
       fusion.age+=dt;
       fusion.pose(fusion.age,dt);
       fusion.chosen.forEach((a,i)=>a.rotate(fusion.age,fusion.center,i>=5,fusion.solar,fusion.duration));
       if(fusion.age+1e-8>=fusion.duration)finishFusion(true);
     }
   }
   for(let i=active.length-1;i>=0;i--){
     const a=active[i];
     if(a.merging)continue;
     if(a.world===world&&a.mission===run&&run.status==='active'&&(!playing||a.step(dt,player)))continue;
     if(rider===a||choice===a)dismount();
     a.dispose();active.splice(i,1);
   }
   status.hidden=!playing||(!active.length&&!suns.length);
   const all=available(),missing=dragons.filter(d=>!all[d.index]).map(d=>d.name[0]);
   const second=available(1).filter(Boolean).length;
   const hint=fusion?(fusion.solar?'五行太阳 · 凝聚中 ':'五龙合一 · 原子弹 ')+(Math.ceil((fusion.duration-fusion.age)*10)/10).toFixed(1)+' 秒　':
     !active.length?'':missing.length?'五行 '+(5-missing.length)+'/5 · 缺 '+missing.join('、')+'　':
     second===5?'Shift+G 五行太阳 · 30 魔力 · 凝聚 30 秒　G 原子弹　':'G 原子弹 · 第二套 '+second+'/5　';
   const label=rider?.seat().landing?rider.name+(rider.seat().settle>0?' · 已着陆，正在下龙':' · 正在载你缓降'):
     rider?(rider.seat().age<5?'上龙中 '+(5-rider.seat().age).toFixed(1)+' 秒 · ':rider.left()<=5?'即将自动降落 · ':'骑乘 · ')+rider.name+'　'+rider.info()+'　空格升 · X 降 · K 施法 · Y 下龙':
     choice?'[ ] 选龙　'+choice.name+'　'+choice.info()+'　Y 骑乘 · X 取消':
     suns.map(s=>s.label()+'　').join('')+hint+active.filter(a=>!a.merging).map(a=>a.label()).join('　')+(active.some(a=>!a.merging)?'　Y 选龙':'');
   if(status.textContent!==label){
     status.textContent=label;
     status.style.boxShadow=fusion||!missing.length?'0 0 0 1px #ffdd79,0 0 16px #ffbf4866':'none';
   }
 }
 return {cast,frame,fuse,missingTen,rideKey,mounted,rideCast,dismount};
}