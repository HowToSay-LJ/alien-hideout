import {mechRenderer} from './mech.js';
import * as T from './vendor/three.module.js';
const V=T.Vector3,prices=[2,5,10,20,50,200],names=['飞刀','蜘蛛','炮台','战机','坦克','机甲'];
const periods=[1.1,1,.24,1.4,1.9,1.2],power=[22,150,27,77,145,165],radius=[0,4,0,4,6,5];
const cyan=0x69faff,amber=0xffaa30,dark=0x162c48,metal=0x6686a6;
function model(k){
 const pos=[],colors=[];
 function box(x,y,z,w,h,d,color,angle=0){
   const g=new T.BoxGeometry(w,h,d);g.rotateZ(angle);g.translate(x,y,z);
   const a=g.attributes.position,c=new T.Color(color);
   for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));colors.push(c.r,c.g,c.b);}
   g.dispose();
 }
 if(k===0){box(0,0,0,.12,.08,.87,cyan);box(0,0,.3,.38,.1,.12,amber);}
 if(k===1){
   box(0,.33,0,.56,.37,.8,0xa32f45);box(0,.38,-.4,.37,.1,.07,amber);
   for(const s of [-1,1])for(let i=-1;i<=1;i++)box(s*.39,.23,i*.32,.12,.64,.1,metal,s*.82);
 }
 if(k===2||k===4){
   const tank=k===4;
   box(0,.32,0,1,.6,1,dark);box(0,.78,0,.85,.45,.89,tank?amber:metal);
   box(0,.78,-.8,.2,.2,1.2,dark);box(0,.78,-1.4,.26,.26,.19,cyan);
   for(const s of [-1,1])box(s*.58,.23,0,.35,.44,tank?1.98:.93,tank?metal:amber);
 }
 if(k===3){
   box(0,0,0,.48,.4,2.25,metal);box(0,.19,-.4,.35,.25,.65,cyan);
   for(const s of [-1,1]){
     box(.8*s,0,.18,1.23,.13,.76,amber,s*.09);
     box(.42*s,.19,.81,.16,.64,.46,dark,s*.3);box(.42*s,0,1.11,.21,.22,.3,cyan);
   }
 }
 if(k===5){
   box(0,2.25,0,1.35,1.5,1.18,dark);box(0,3.28,0,.87,.64,.81,metal);
   box(0,3.32,-.43,.72,.14,.08,cyan);box(0,2.53,-.66,.82,.6,.26,0x0b546c);
   for(const s of [-1,1]){
     box(.48*s,.79,0,.58,1.55,.7,metal,s*.1);box(.55*s,.22,-.13,.71,.42,1,dark);
     box(1.17*s,2.91,0,1,.72,1.03,amber,-s*.24);box(1.24*s,2.12,-.48,.5,.5,2.19,metal);
     box(1.24*s,2.12,-1.6,.32,.32,.1,cyan);box(s*.76,3.38,.42,.52,.5,.91,dark);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
export function magnetArmy(scene,camera,resolve,toast,save,burst){
 const root=new T.Group(),pose=new T.Object3D();root.userData.walkDecoration=true;scene.add(root);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.24,emissive:0x122337});
 function instances(g,m,n){
   const mesh=new T.InstancedMesh(g,m,n);mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);return mesh;
 }
 const units=names.map((_,k)=>instances(model(k),mat,512));
 const mech=mechRenderer(instances,mat);
 const beams=instances(new T.BoxGeometry(),new T.MeshBasicMaterial({color:cyan}),512);
 const shards=instances(new T.OctahedronGeometry(.18),new T.MeshBasicMaterial({color:amber}),240);
 const ring=new T.Mesh(new T.RingGeometry(7.7,8,64),new T.MeshBasicMaterial({color:amber,side:T.DoubleSide,transparent:true,opacity:.85}));
 ring.rotation.x=-Math.PI/2;root.add(ring);
 let run,item,world,walker,floor,data,clock=0,pilot=false,focus=null,storm=0,rally=0,pulse=0;
 let crew=[],traces=[],loot=[],boarding=null,heading=0;
 const up=new V(0,1,0);
 function transfer(){
   if(boarding)return;
   if(!walker)return;
   if(!walker.grounded){toast('先落地再上下机甲');return;}
   const ground=walker.position.clone(),area=walker.scene;
   for(let i=0;i<12;i++){
     const y=heading+i*Math.PI/6;
     const delta=new V(-.48,0,-2.32).applyAxisAngle(up,y);
     const dest=ground.clone().addScaledVector(delta,pilot?1:-1);
     const h=area.ground(dest.x,dest.z,ground.y+.38);
     if(h===null||Math.abs(h-ground.y)>.35)continue;
     dest.y=h;
     let valid=true;
     for(let n=1;n<=6;n++){
       const p=ground.clone().lerp(dest,n/6);
       if(!area.clear(p.x,p.z,p.y,n===6&&pilot?1.8:3.8)){valid=false;break;}
     }
     if(!valid)continue;
     const pool=crew[5]??=[];
     if(!pilot){
       let best=0;
       for(let j=1;j<pool.length;j++)if(pool[j]&&(!pool[best]||pool[j].p.distanceToSquared(dest)<pool[best].p.distanceToSquared(dest)))best=j;
       if(best)[pool[0],pool[best]]=[pool[best],pool[0]];
     }
     const unit=pool[0]??={p:dest.clone(),next:clock,turn:0};
     boarding={out:pilot,y,base:pilot?ground:dest,foot:pilot?dest:ground,age:0,waiting:!pilot&&unit.p.distanceTo(dest)>.12};
     if(pilot)unit.p.copy(ground);
     toast(pilot?'驾驶舱开启 · 正在下机':boarding.waiting?'机甲正在靠近':'驾驶舱开启 · 正在登机',1300);
     return;
   }
   toast('舱门旁没有落脚位置，移到开阔地再按 Y');
 }
 function seat(){
   if(!pilot&&!boarding)return null;
   const b=boarding;
   if(b?.waiting)return null;
   const s=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
   const t=b?(b.out?2.4-b.age:b.age):2.4;
   const f=s((t-.55)/1.18),y=b?b.y:heading,base=b?b.base:walker.position;
   const point=new V(0,1.69,-.33).applyAxisAngle(up,y).add(base);
   const origin=b?b.foot.clone().lerp(point,f):point;
   origin.y+=Math.sin(f*Math.PI)*.48;
   return {mech:true,origin,base,y,f,boarding:!!b,time:clock};
 }
 function bind(m,w,h,player){
   if(m!==run||h.id!==item?.id||floor!==m.floor||world!==w){
     run=m;world=w;floor=m.floor;pilot=false;boarding=null;focus=null;storm=rally=pulse=0;crew=[];traces=[];loot=[];
     data=(run.magnetArmies??={})[h.id]??={scrap:h.trialSupply||0,counts:[0,0,0,0,0,0],pick:h.trialSupply?5:0,auto:false,wind:0,order:0};
   }
   item=h;walker=player;
 }
 function build(auto=false){
   const k=data.pick,n=Math.min(auto?Math.floor(data.scrap/prices[k]):1,512-data.counts[k]);
   if(n<1||data.scrap<prices[k]){
     if(!auto)toast(data.counts[k]>=512?'该兵种已满 512 台':'还差 '+(prices[k]-data.scrap)+' 片金属');return;
   }
   data.scrap-=prices[k]*n;data.counts[k]+=n;
   if(k===2)for(let i=0;i<n;i++){
     const p=walker.position.clone(),a=(data.counts[k]-i)*2.4;
     p.x+=Math.sin(a)*1.8;p.z+=Math.cos(a)*1.8;p.y=walker.scene.ground(p.x,p.z,p.y+1)??p.y;
     (data.turrets??=[]).push([floor,...p.toArray()]);
   }
   if(!auto)toast(names[k]+'组装完成');
 }
 function collect(h,points){
   if(!data||h.id!==item.id)return;
   data.scrap+=h.copies*points.length;
   for(const p of points.slice(0,12))for(let j=0;j<4;j++)loot.push({p:p.clone(),t:clock+j*.04});
   if(data.auto)build(true);
 }
 function key(code){
   const k=data.pick;
   if(code==='BracketLeft'||code==='BracketRight'){
     data.pick=(k+(code==='BracketLeft'?5:1))%6;data.auto=false;
   }else if(code==='KeyK')build();
   else if(code==='KeyB'){data.auto=!data.auto;if(data.auto)build(true);toast(data.auto?'自动制造'+names[k]:'自动制造暂停');}
   else if(code==='KeyG'){
     let sum=0,used=Array(6).fill(0);
     for(let i=k-1;i>=0&&sum<prices[k];i--){used[i]=Math.min(data.counts[i],Math.ceil((prices[k]-sum)/prices[i]));sum+=used[i]*prices[i];}
     if(sum<prices[k]||data.counts[k]>=512){toast(k?'低阶机械价值需达到 '+prices[k]+' 片，且目标兵种未满':'先用 ] 选择合体目标');return;}
     used.forEach((n,i)=>data.counts[i]-=n);
     if(data.turrets)data.turrets.length=Math.min(data.turrets.length,data.counts[2]);
     data.scrap+=sum;build();
   }else if(code==='KeyY'){
     if(!data.counts[5]){toast('先选择机甲，按 K 花 200 片组装');return;}
     transfer();
   }else if(code==='KeyF'){
     if(data.wind>0||!data.scrap){toast(data.wind>0?'风暴冷却中':'至少留 1 片金属发动风暴');return;}
     storm=6;data.wind=16;toast('万磁风暴 · 碎片环绕 6 秒');
   }else if(code==='KeyT'){
     if(data.order>0||!data.counts.some(Boolean)){toast(data.order>0?'集火冷却中':'先按 K 组装机械');return;}
     focus=aim();rally=8;data.order=18;toast('钢铁洪流 · 全军集火 8 秒');
   }
   save();
 }
 function targets(){
   return world.targets.filter(a=>a.floor===floor&&!a.found&&!a.phaseUntil&&a.group.visible).map(a=>({a,point:a.group.localToWorld(a.focus.clone())}));
 }
 function aim(){
   const dir=camera.getWorldDirection(new V()),ray=new T.Ray(camera.position,dir);
   let best=Infinity,lock;
   for(const t of targets()){
     const dist=t.point.distanceTo(camera.position);
     if(dist>100||dir.dot(t.point.clone().sub(camera.position))<=0)continue;
     const offset=ray.distanceToPoint(t.point)/Math.max(1,dist);
     if(offset<best&&offset<.48){best=offset;lock=t.point;}
   }
   return lock??ray.at(25,new V());
 }
 function beam(p,q){if(traces.length<512)traces.push({p:p.clone(),q:q.clone(),end:clock+.12});}
 function shoot(h){
   const p=aim();for(const s of [-1,1])beam(new V(s*1.24,2.12,-1.65).applyAxisAngle(up,heading).add(walker.position),p);burst(p,amber,22,2.5);
   resolve(h,targets().filter(t=>t.point.distanceTo(p)<6).map(t=>({...t,damage:h.power*2})),p);
 }
 function hud(){
   const k=data.pick;
   return (pilot?'机甲主炮':'天兵锤')+' · '+data.scrap+' 片 · [ ] '+names[k]+' ×'+data.counts[k]+'（'+prices[k]+'片） · K 造兵 · B 自动'+(data.auto?'开':'关')+' · G 合体 · Y '+(pilot?'下机':'驾驶')+' · F 风暴'+(Math.ceil(data.wind)||'')+' · T 集火'+(Math.ceil(data.order)||'')+' · 耐久 '+item.durability;
 }
 function hide(){root.visible=false;pilot=false;boarding=null;}
 function frame(dt,yaw){
   root.visible=true;clock+=dt;heading=-yaw;mech.begin();
   if(boarding){
     const b=boarding,u=crew[5][0];
     if(b.waiting){
       u.p.add(b.base.clone().sub(u.p).clampLength(0,dt*12));
       if(u.p.distanceTo(b.base)<.05)b.waiting=false;
     }else if((b.age+=dt)>=2.4){
       walker.position.copy(b.out?b.foot:b.base);
       u.p.copy(b.base);pilot=!b.out;boarding=null;
       toast(pilot?'已进入驾驶舱 · 左键双炮 · Y 下机':'已安全下机',1500);
     }
   }
   data.wind=Math.max(0,data.wind-dt);data.order=Math.max(0,data.order-dt);
   storm=Math.max(0,storm-dt);rally=Math.max(0,rally-dt);pulse-=dt;
   const all=targets(),eye=walker.eye,hits=new Map(),center=rally?focus:eye;
   const list=all.filter(t=>t.point.distanceTo(center)<(rally?16:60)).sort((a,b)=>a.point.distanceToSquared(center)-b.point.distanceToSquared(center));
   function hurt(t,d){
     const old=hits.get(t.a)?.damage||0;
     hits.set(t.a,{...t,damage:old+Math.round(d)});
   }
   ring.visible=rally>0;
   if(rally){ring.position.copy(focus);ring.position.y=(walker.scene.ground(focus.x,focus.z,focus.y+.5)??focus.y)+.1;}
   function put(mesh,p,y=0,z=0){
     if(mesh.count>=mesh.instanceMatrix.count)return;
     pose.position.copy(p);pose.rotation.set(0,y,z);pose.scale.setScalar(1);pose.updateMatrix();mesh.setMatrixAt(mesh.count++,pose.matrix);
   }
   shards.count=beams.count=0;
   loot=loot.filter(l=>clock-l.t<.55);
   for(const l of loot){
     const f=Math.max(0,(clock-l.t)/.55),p=l.p.clone().lerp(eye,f);p.y+=Math.sin(f*Math.PI)*1.6;put(shards,p,clock*6);
   }
   if(storm){
     for(let i=0;i<Math.min(96,data.scrap);i++){
       const a=clock*5+i*2.4,r=2+i%7;put(shards,new V(eye.x+Math.sin(a)*r,eye.y+Math.sin(a*3),eye.z+Math.cos(a)*r),a);
     }
     if(pulse<=0){pulse=.22;for(const t of all)if(t.point.distanceTo(eye)<=8)hurt(t,32+Math.min(68,data.scrap));}
   }
   let dirty=false;
   for(let k=0;k<6;k++){
     const mesh=units[k],pool=crew[k]??=[];mesh.count=0;pool.length=data.counts[k];
     for(let i=pool.length-1;i>=0;i--){
       const a=i*2.4+k*1.9,dist=2+Math.sqrt(i)*1.35+k*.46;
       const u=pool[i]??={p:walker.position.clone(),next:clock+(i%10)*.055,turn:0};
       const p=u.p,t=list[(i+k+u.turn)%list.length],driven=k===5&&(pilot||boarding)&&i===0;
       if(driven){
         const b=boarding;
         if(!b)p.copy(walker.position);else if(!b.waiting)p.copy(b.base);
         const open=b?T.MathUtils.clamp(Math.min(b.age,2.4-b.age)/.55,0,1):0;
         mech.draw(u,p,b?b.y:heading,dt,open);continue;
       }
       if(k===2){
         const stand=data.turrets?.[i];if(stand?.[0]===floor)p.fromArray(stand,1);
         else if(!u.placed){p.copy(walker.position);u.placed=true;}
       }else{
         const goal=(t&&(k===0||k===1||k===3)?t.point:center).clone();
         if(!t||k>1){
           const b=a+(k===3?clock*1.1:0),r=k===3?4+i%5:dist;
           goal.x+=Math.sin(b)*r;goal.z+=Math.cos(b)*r;
         }
         if(k===3)goal.y+=6+Math.sin(a+clock);
         if(k===4||k===5||(!t&&k===1)){
           goal.y=walker.scene.ground(goal.x,goal.z,center.y+1)??walker.position.y;
         }
         const delta=goal.sub(p);p.add(delta.clampLength(0,dt*[30,13,0,22,9,12][k]));
       }
       const q=t?.point;
       if(k===5&&p.distanceToSquared(eye)<42*42){
         const facing=q?Math.atan2(p.x-q.x,p.z-q.z):heading;
         u.angle??=facing;
         u.angle+=Math.atan2(Math.sin(facing-u.angle),Math.cos(facing-u.angle))*Math.min(1,dt*9);
         mech.draw(u,p,u.angle,dt);
       }else put(mesh,p,q?Math.atan2(p.x-q.x,p.z-q.z):-yaw,k===0?clock*8:0);
       if(!q||clock<u.next||p.distanceTo(q)>[1.6,1.8,42,13,58,70][k])continue;
       u.next=clock+periods[k]*(rally?.48:1);u.turn++;
       const from=p.clone();if(k===2||k===4||k===5)from.y+=k===5?2:.8;
       beam(from,q);hurt(t,power[k]*(rally?1.4:1));
       if(k===0){
         const ray=new T.Ray(q.clone(),q.clone().sub(eye).normalize());
         const next=list.find(h=>h!==t&&h.point.distanceTo(q)<12&&ray.distanceToPoint(h.point)<2);
         if(next){hurt(next,22);beam(q,next.point);}
       }
       if(radius[k])for(const h of all)if(h!==t&&h.point.distanceTo(q)<radius[k])hurt(h,power[k]*.7);
       if(k===5)for(const h of list.slice(0,3))if(h!==t){beam(from,h.point);hurt(h,68);}
       if(k===1){pool.splice(i,1);data.counts[1]--;dirty=true;burst(q,amber,8,1);}
     }
     mesh.instanceMatrix.needsUpdate=true;
   }
   mech.end();
   traces=traces.filter(l=>l.end>clock);
   for(const l of traces){
     pose.position.lerpVectors(l.p,l.q,.5);pose.lookAt(l.q);pose.scale.set(.055,.055,l.p.distanceTo(l.q));pose.updateMatrix();beams.setMatrixAt(beams.count++,pose.matrix);
   }
   beams.instanceMatrix.needsUpdate=shards.instanceMatrix.needsUpdate=true;
   if(hits.size)resolve(item,[...hits.values()]);else if(dirty)save();
 }
 return {bind,key,hud,collect,shoot,frame,hide,seat,busy:()=>!!boarding,pilot:()=>pilot};
}