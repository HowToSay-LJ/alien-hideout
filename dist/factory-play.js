import {factorySite} from './factory-site.js';
import * as T from './vendor/three.module.js';
import {factoryOf,profile,loot,ammo,parts,color,countArmy,missing,processing,powerShortage} from './factory-state.js';
const V=T.Vector3;
export function factoryCombat(scene,resolve,save,toast){
 const site=factorySite(scene,toast,save);
 const root=new T.Group(),pose=new T.Object3D();
 root.userData.walkDecoration=true;root.visible=false;scene.add(root);
 function batch(g,m,n){
   const mesh=new T.InstancedMesh(g,m,n);mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);return mesh;
 }
 const box=new T.BoxGeometry(),armor=new T.MeshStandardMaterial({roughness:.45,metalness:.3}),dark=new T.MeshStandardMaterial({color:0x1d3042});
 let body=batch(new T.DodecahedronGeometry(.5),armor,768),head=batch(new T.SphereGeometry(.5,8,6),armor,768);
 let legs=batch(box,dark,1536),guns=batch(box,dark,1536),lights=batch(box,new T.MeshBasicMaterial(),768),wings=batch(box,armor,1536);
 const flare=new T.MeshBasicMaterial({toneMapped:false});
 let halo=batch(new T.TorusGeometry(.4,.048,5,20),flare,768);
 let marks=batch(box,new T.MeshBasicMaterial({color:0xffed98,toneMapped:false}),3840);
 let plates=batch(new T.OctahedronGeometry(.5),armor,1536);
 let crown=batch(new T.ConeGeometry(.1,.42,6),flare,2304);
 function ensureCapacity(n){
   if(n<=body.instanceMatrix.count)return;
   const size=2**Math.ceil(Math.log2(n));
   function resize(m,factor=1){
     root.remove(m);m.dispose();
     return batch(m.geometry,m.material,size*factor);
   }
   body=resize(body);head=resize(head);legs=resize(legs,2);guns=resize(guns,2);
   lights=resize(lights);wings=resize(wings,2);halo=resize(halo);marks=resize(marks,5);plates=resize(plates,2);crown=resize(crown,3);
 }
 const beams=batch(box,new T.MeshBasicMaterial({transparent:true,opacity:.85}),512);
 const palette=color.map(c=>new T.Color(c));
 palette[2].setHex(0xb352ff);palette[3].setHex(0xffba21);palette[4].setHex(0xff3349);
 const lines=[];
 let item,run,world,d,walker,floor,clock=0,units=[],blueprint=null,last='',bonus=new Set(),notice='',until=0;
 function bind(m,w,h,player,yaw){
   const next=factoryOf(m,h);
   if(d!==next||floor!==m.floor||w!==world){
     d=next;units=[];lines.length=0;floor=m.floor;notice='';last='';clock=0;
   }
   item=h;run=m;world=w;walker=player;
   site.bind(d,floor,walker,yaw);
   const key=d.tier*4096+d.mask;
   if(last!==key){blueprint=profile(d.tier,d.mask);last=key;}
   return d;
 }
 function arrived(m,h){
   if(run===m&&floor===m.floor&&item?.id===h.id)site.release();
 }
 function reward(m,h,a){
   const bag=factoryOf(m,h),msg=loot(bag,bonus.has(a));
   if(bag===d){notice=msg;until=clock+2.2;}
 }
 function add(mesh,p,y,scale,angle,tint,tilt=0){
   if(mesh.count>=mesh.instanceMatrix.count)return;
   pose.position.copy(p);pose.position.y+=y;pose.scale.fromArray(scale);pose.rotation.set(0,angle,tilt,'YXZ');
   pose.updateMatrix();if(tint)mesh.setColorAt(mesh.count,tint);mesh.setMatrixAt(mesh.count++,pose.matrix);
 }
 function draw(u,i,aim,moving){
   const p=u.pos,b=u.b,angle=u.face,tint=palette[b.tier],s=Math.sin(angle),c=Math.cos(angle);
   const lift=b.wing?1.6+.15*Math.cos(clock*4+i):0;
   const wave=moving?Math.sin(clock*13+i):0;
   const offset=(x,z)=>new V(p.x+c*x+s*z,p.y+lift,p.z-s*x+c*z);
   add(body,p,.57+lift,[.65,.62,.48],angle,tint);
   add(head,p,.99+lift,[.51,.51,.5],angle,tint);
   add(lights,offset(0,-.225),1,[.36,.09,.08],angle,palette[0]);
   if(b.tier>=2){
     if(b.tier>=3)for(const x of [-1,1]){
       add(plates,offset(x*.37,0),.83,[.49,.54,.48],angle,tint,-x*.48);
     }
     if(b.tier===4)for(const x of [-1,0,1]){
       add(crown,offset(x*.17,0),1.34,[1,x?.85:1.25,1],angle,tint,-x*.34);
     }
     const y=lift+(b.tier===4?1.73:1.37)+.045*Math.sin(clock*4+i);
     pose.position.copy(p);pose.position.y+=y;pose.scale.setScalar(1);
     pose.rotation.set(Math.PI/2,0,0);pose.updateMatrix();
     halo.setColorAt(halo.count,tint);halo.setMatrixAt(halo.count++,pose.matrix);
     const face=Math.atan2(walker.position.x-p.x,walker.position.z-p.z);
     for(let j=0;j<=b.tier;j++){
       const x=(j-b.tier/2)*.14;
       const v=p.clone();v.x+=x*Math.cos(face);v.z-=x*Math.sin(face);
       add(marks,v,y+.21,[.062,.29,.062],face);
     }
   }
   for(const sign of [-1,1]){
     add(legs,offset(sign*.14,wave*sign*.105),.21,[.17,.42,.2],angle);
     if(b.wing)add(wings,offset(sign*.47,.09),.77,[.67,.14,.37],angle,tint,sign*.45);
     if(sign===1||b.mask&1024)add(guns,offset(.25*sign,-.27),.64,[.14,.17,b.mask&128?1.23:.8],angle);
   }
 }
 function ray(p,q,tier){if(lines.length<512)lines.push({from:p.clone(),to:q.clone(),end:clock+.13,tier});}
 function visible(){
   return world.targets.filter(a=>a.floor===floor&&!a.found&&!a.phaseUntil&&a.group.visible).map(a=>{
     const point=a.group.localToWorld(a.focus.clone());return {a,point,dist:point.distanceTo(walker.eye)};
   }).sort((a,b)=>a.dist-b.dist);
 }
 function fire(h){
   const target=visible().find(t=>t.dist<=h.range);
   if(!target){toast('主炮射程内没有目标',900);return;}
   ray(walker.eye,target.point,1);resolve(h,[target]);
 }
 function frame(dt){
   root.visible=true;clock+=dt;
   site.frame(dt,clock,!d.paused&&!!d.magazines[d.tier]&&!missing(d,blueprint.cost).length&&!powerShortage(d,blueprint));
   ensureCapacity(countArmy(d));
   for(const mesh of root.children)mesh.count=0;
   const all=visible(),hits=new Map();
   let index=0;
   for(const [key,n] of Object.entries(d.groups)){
     const b=profile(+key>>12,+key&4095);
     const squad=units[key]??=[];
     for(let j=0;j<n;j++,index++){
       const arrived=j<(d.arrivals?.[key]??0);
       const u=squad[j]??={pos:arrived?walker.position.clone():site.built()?site.exit():walker.spawn.position.clone(),next:clock+(index%8)*.035,face:0,round:0,leaving:!arrived&&site.built()?.24:0};
       u.b=b;
       const t=all[(index+u.round)%all.length],p=u.pos,theta=index*2.39996,r=2+Math.sqrt(index)*.75;
       const goal=walker.position.clone();
       goal.x+=Math.sin(theta)*r;goal.z+=Math.cos(theta)*r;
       if(u.leaving>0){
         u.leaving-=dt;goal.copy(site.exit(2.8));
       }else if(t&&t.dist>b.range*.78)goal.lerp(t.point,Math.min(.95,1-b.range*.64/t.dist));
       if(u.groundAt===undefined||clock>u.groundAt){
         u.groundAt=clock+.28;u.y=walker.scene.ground(goal.x,goal.z,goal.y+2)??goal.y;
       }
       goal.y=u.y;
       const delta=goal.sub(p),moving=delta.lengthSq()>.04;
       p.add(delta.clampLength(0,dt*b.move));
       const look=t?.point??walker.eye;
       u.face=Math.atan2(p.x-look.x,p.z-look.z);
       draw(u,index,t,moving);
       if(!t||clock<u.next)continue;
       let shots=0;
       for(let k=0;k<all.length&&shots<b.targets;k++){
         const target=all[(index+u.round+k)%all.length];
         if(target.point.distanceToSquared(p)>b.range*b.range)continue;
         const prev=hits.get(target.a);
         if(prev?.damage>=150)continue;
         hits.set(target.a,{...target,damage:(prev?.damage||0)+b.damage});
         if(b.pack)bonus.add(target.a);
         ray(p.clone().add(new V(0,b.wing?2.24:.68,0)),target.point,b.tier);
         shots++;
       }
       if(shots){u.next=clock+1/b.speed;u.round++;}
     }
   }
   for(let i=lines.length-1;i>=0;i--){
     const l=lines[i];if(l.end<clock){lines.splice(i,1);continue;}
     pose.position.lerpVectors(l.from,l.to,.5);pose.lookAt(l.to);
     pose.scale.set(.045,.045,l.from.distanceTo(l.to));pose.updateMatrix();
     beams.setColorAt(beams.count,palette[l.tier]);beams.setMatrixAt(beams.count++,pose.matrix);
   }
   for(const mesh of root.children){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
   if(hits.size)resolve(item,[...hits.values()]);
   bonus.clear();
 }
 function hud(){
   const totals=[0,0,0,0,0];
   for(const [key,size] of Object.entries(d.groups))totals[Number(key)>>12]+=size;
   const steel=d.plants[0]?' · 钢水 '+d.stock[11]+'（累计 '+d.smelted+'）'+(d.autoSteel&&!d.stock[3]&&!d.jobs[0]?'缺钢':''):'';
   const badge=((d.novaStock[0]||d.novaTime[0]||d.stock[13])?' · G 光晶 '+(d.novaTime[0]?d.novaTime[0].toFixed(1)+'秒':d.novaStock[0]):'')+((d.novaStock[1]||d.novaTime[1]||d.stock[14])?' · Shift+G 星核 '+(d.novaTime[1]?d.novaTime[1].toFixed(1)+'秒':d.novaStock[1]):'')+steel+totals.map((n,i)=>i>=2&&(n||d.tier===i)?' · '+ammo[i][0].replace('弹','兵')+' '+n:'').join('');
   if(!site.built())return '星铸兵工厂 · '+site.hint()+' · '+countArmy(d)+' 随行兵'+badge+' · 左键主炮';
   const lack=missing(d,blueprint.cost);
   return '星铸兵工厂 · 随行 '+countArmy(d)+' 兵'+badge+' · '+ammo[d.tier][0]+' × '+d.magazines[d.tier]+' · '+(d.paused?'已暂停':processing(d,blueprint)?processing(d,blueprint):powerShortage(d,blueprint)?powerShortage(d,blueprint):lack.length?'缺 '+lack.map(i=>parts[i]).join('、'):(blueprint.seconds-d.progress).toFixed(1)+' 秒出兵')+' · '+site.hint()+' · 左键主炮 · 耐久 '+item.durability+(until>clock?' ｜ '+notice:'');
 }
 function leaveFloor(){
   root.visible=false;site.hide();lines.length=0;units=[];bonus.clear();floor=null;
   for(const mesh of root.children)mesh.count=0;
 }
 return {leaveFloor,bind,arrived,reward,frame,fire,hud,site,hide(){root.visible=false;site.hide();}};
}