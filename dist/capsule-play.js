import * as T from './vendor/three.module.js';
import {factorySite} from './factory-site.js';
import {circus,total,kings,price,interval,petName,depart} from './capsule-state.js';
import {petArt,capsuleBuilding} from './capsule-art.js';
const V=T.Vector3;
const pointOf=a=>a.group.localToWorld(a.focus.clone());
export function capsuleCombat(scene,resolve,save,toast){
 const site=factorySite(scene,toast,save,capsuleBuilding);
 const art=petArt(scene);
 let line,world,item,player,time=0,shown='',until=0;
 const groups=Array.from({length:18},()=>[]),units=[],fx=[];
 const center=new V(),goal=new V(),offset=new V();
 function hide(){art.hide();site.hide();}
 function leaveFloor(){
   hide();line=null;fx.length=units.length=0;
   for(const g of groups)g.length=0;
   shown='';time=until=0;
 }
 function bind(run,w,h,walker,yaw){
   const next=circus(run,h);
   if(next!==line||w!==world)leaveFloor();
   line=next;world=w;player=walker;item=h;
   site.bind(line,line.floor,player,yaw);
   return line;
 }
 function reward(run,h){
   circus(run,h).network.scrap+=3;
 }
 function arrived(k){
   site.release();shown=(k>=9?'合成成功！':'出蛋！')+petName(k);until=time+1.65;
 }
 function whistle(){toast(depart(line),1400);save();}
 function targets(){
   const list=[];
   for(const a of world.targets){
     if(a.floor!==line.floor||a.found||a.phaseUntil||!a.group.visible)continue;
     const point=pointOf(a);list.push({a,point,dist:point.distanceTo(player.eye)});
   }
   return list.sort((a,b)=>a.dist-b.dist);
 }
 function fire(h){
   const t=targets()[0];
   if(!t||t.dist>h.range){toast('射程内没有访客 · F 建扭蛋厂',950);return;}
   fx.push({from:player.eye.clone(),to:t.point.clone(),kind:'ball',life:.16,age:0});
   resolve(h,[t]);
 }
 function assemble(dt){
   units.length=0;
   for(let k=0;k<18;k++){
     const g=groups[k];g.length=Math.min(g.length,line.counts[k]);
     for(let j=0;j<line.counts[k];j++){
       const arriving=j<line.arrivals[k]||!site.built();
       const u=g[j]??={k,p:arriving?player.position.clone():site.exit(),yaw:0,phase:units.length*2.4,
         since:1,age:arriving?1:0,turn:0,hit:0,ground:0};
       u.age+=dt;u.since+=dt;units.push(u);
     }
   }
 }
 function seek(u,dt,speed,air){
   const p=u.p;
   if(!air){
     if(u.ground<=time){
       u.ground=time+.12;
       u.height=player.scene.ground(p.x,p.z,Math.max(goal.y,p.y)+1.3)??goal.y;
     }
     goal.y=u.height;
   }
   offset.subVectors(goal,p);
   if(offset.lengthSq()>.002){
     u.yaw=Math.atan2(offset.x,offset.z);
     p.add(offset.clampLength(0,speed*dt));
   }
 }
 function frame(dt){
   time+=dt;
   const net=line.network,train=net.train>0;
   site.frame(dt,time,line.auto&&net.scrap>=price(line));
   assemble(dt);art.start();
   const all=targets(),hits=new Map();
   const hit=(t,damage)=>{
     const prev=hits.get(t.a);
     if(prev)prev.damage+=damage;
     else hits.set(t.a,{a:t.a,point:t.point,damage});
   };
   for(let i=fx.length-1;i>=0;i--){
     const f=fx[i];f.age+=dt;
     if(f.a&&!f.a.found&&!f.a.phaseUntil)f.to=pointOf(f.a);
     art.effect(f);
     if(f.age>=f.life){
       if(f.a&&!f.a.found&&!f.a.phaseUntil)hit({a:f.a,point:f.to},f.power);
       fx.splice(i,1);
     }
   }
   const bonus=Math.floor((item.power-40)/2);
   const engine=units[0],first=train&&engine&&all.length?all.reduce((a,b)=>
     a.point.distanceToSquared(engine.p)<b.point.distanceToSquared(engine.p)?a:b):null;
   for(let i=0;i<units.length;i++){
     const u=units[i],p=u.p,k=u.k,h=Math.floor(k%9/3),leg=k%3,big=k>=9;
     const multiplier=(big?4:1)*(leg===1?1.5:1);
     if(train){
       const prev=units[i-1];
       if(prev){
         const gap=(big?1.1:.73)+(prev.k>=9?1.1:.73);
         offset.subVectors(p,prev.p);
         if(offset.lengthSq()<.001)offset.set(-Math.sin(prev.yaw),0,-Math.cos(prev.yaw));
         goal.copy(prev.p).add(offset.setLength(gap));
         seek(u,dt,43,true);
         u.yaw=Math.atan2(prev.p.x-p.x,prev.p.z-p.z);
         art.link(center.copy(prev.p).setY(prev.p.y+.45),goal.copy(p).setY(p.y+.45),0xffcb4b,.1);
       }else{
         goal.copy(first?.point??player.position);goal.y-=first?.55:0;
         seek(u,dt,32,true);
       }
       if(time>=u.hit){
         center.copy(p);center.y+=.6;
         for(const t of all)if(center.distanceToSquared(t.point)<(big?12:7)){
           hit(t,Math.round((53+bonus)*multiplier));u.hit=time+.24;
         }
       }
     }else{
       const radius=[2.15,6,19][h]+(leg===2?8:0);
       const index=all.length?(i+u.turn)%all.length:0,t=all[index];
       if(u.age<.32){
         goal.copy(site.exit(3));goal.x+=Math.sin(u.phase)*.8;goal.z+=Math.cos(u.phase)*.8;
       }
       else if(t){
         goal.copy(t.point);goal.y-=leg===2?1.28:.66;
         // Spread pets around the target so matching hatches stay individually visible.
         const r=Math.min(radius*.68,1.1+Math.sqrt(i)*.8);
         goal.x+=Math.sin(u.phase)*r;goal.z+=Math.cos(u.phase)*r;
       }else{
         const r=2+Math.sqrt(i)*.83;
         goal.copy(player.position);goal.x+=Math.sin(u.phase)*r;goal.z+=Math.cos(u.phase)*r;
       }
       // Let close-range pets leap onto high ledges once directly under a visitor.
       const leap=t&&Math.abs(t.point.y+.02-p.y)>.95&&Math.hypot(t.point.x-p.x,t.point.z-p.z)<radius;
       seek(u,dt,[16,10,12][leg],leg===2||leap);
       if(t){
         u.yaw=Math.atan2(t.point.x-p.x,t.point.z-p.z);
         center.copy(p);center.y+=(big?1.1:.73)+(leg===2?.72:0);
         if(u.age>.39&&u.since>=[.65,1.08,1.14][h]&&center.distanceToSquared(t.point)<=radius*radius){
           const power=Math.round(([75,32,28][h]+bonus)*multiplier);
           if(h===1){
             fx.push({from:t.point.clone(),to:t.point.clone(),kind:'wave',radius:7,life:.36,age:0});
             for(const other of all)if(other.point.distanceToSquared(t.point)<=49)hit(other,power);
           }else{
             const count=h===0?1:3;
             let shots=0;
             for(let n=0;n<all.length&&shots<count;n++){
               const q=all[(index+n)%all.length],dist=center.distanceTo(q.point);
               if(dist>radius)continue;
               fx.push({from:center.clone(),to:q.point.clone(),a:q.a,kind:h?'bread':'glove',
                 life:Math.min(.46,.09+dist/47),age:0,power});
               shots++;
             }
           }
           u.since=0;
           if(h===2)u.turn++;
         }
       }
     }
     art.draw(u,time,train,train&&i===0);
   }
   art.finish();
   if(hits.size)resolve(item,[...hits.values()]);
 }
 function hud(){
   const n=total(line),net=line.network;
   const production=!site.built()?'':!line.auto?' · 手动':net.scrap<price(line)?' · 等零件':' · '+(interval-line.elapsed).toFixed(1)+' 秒出蛋';
   const special=net.train>0?'列车冲撞 '+Math.ceil(net.train)+' 秒':net.rest>0?'发车冷却 '+Math.ceil(net.rest)+' 秒':'G 发车'+(n<3?' '+n+'/3':'');
   return '怪兽扭蛋厂 · '+site.hint()+' · 零件 '+net.scrap+production+' · '+n+' 只'+(kings(line)?'（皇冠 '+kings(line)+'）':'')+' · '+special+' · 耐久 '+item.durability+(time<until?' ｜ '+shown:'');
 }
 return {bind,site,frame,fire,arrived,whistle,reward,hud,hide,leaveFloor};
}