import {enableSiegeTiers,troopHealth,factoryOf,restoreFactories,profile,advanceFactories,loot,novas,missing,parts} from './factory-state.js';
import {modeRules,lootRules} from './game-settings.js';
import {wide,halfX,halfZ,buildable,navigation,covered,constrain} from './siege-terrain.js';
export const mainCost={2:6,3:4,5:1},branchCost={2:10,3:7,5:3};
import {reserveLimit,frontier,setupTribes,settle,tickRealm,partnerLost,nearMine,mine,campHit,veins,allies,foes} from './tribe-state.js';
enableSiegeTiers();
if(frontier)setupTribes();
export const waveReward=wave=>50*Math.ceil(wave/3);
export const item={id:'siege',kind:'factory'};
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const clamp=(n,r)=>Math.max(-r,Math.min(r,n));
const cruiserHP=60000;
export const projects=[
 ['星核巡洋舰','每秒齐射 4 个目标，单发 210 伤害。独立血条 '+cruiserHP+' 点。',{14:1,13:2,7:3}],
 ['超频指挥塔','所有士兵永久提升 50% 射速。',{12:2,5:4,7:1}],
 ['战地维修站','每秒恢复你和我方单位 5% 生命，修复厂房 10 点。',{11:3,5:3,2:8}]
];
export const recipeText=(d,i)=>Object.entries(projects[i][2]).map(([k,v])=>parts[k]+' '+d.stock[k]+'/'+v).join('　');
function actor(kind,x,z,max){return {kind,x,z,max,hp:max,cool:0,yaw:Math.PI};}
export function siege(raw=null,tribal=frontier){
 if(tribal)setupTribes();
 const s=raw??{run:{floor:0},wave:0,time:0,left:0,spawn:0,kills:0,boost:false,repair:false,
   hero:actor('hero',0,5,550),base:actor('base',0,11,1800),friends:[],enemies:[],phase:'prep',seq:0};
 // Completed ten-wave saves can continue with their existing army.
 if(s.phase==='won'){s.phase='prep';s.delay=30;}
 s.delay??=s.wave?30:60;
 s.branches??=[];
 if(raw)s.run.factories=restoreFactories(s.run.factories);
 const d=factoryOf(s.run,item);
 if(!raw){
   d.sites[0]=[0,0,11,0];d.stock.splice(0,11,24,24,18,14,9,6,3,2,0,0,2);
   for(const [k,n] of Object.entries(mainCost))d.stock[k]-=n;
   d.credits=15;d.autoSteel=false;
 }
 if(tribal)settle(s,d);
 // Keep the health fraction of troops from older saves.
 for(const u of s.friends)if(u.kind==='troop'||u.kind==='ship'){
   const max=u.kind==='ship'?cruiserHP:troopHealth(u.b.tier,u.b.mask);
   if(u.max!==max){u.hp=max*(u.hp/u.max);u.max=max;}
 }
 delete s.lives;
 if(s.phase==='lost'&&s.base.hp>0){
   s.phase='fight';Object.assign(s.hero,actor('hero',0,7,s.hero.max));s.immune=4;
 }
 s.immune??=0;s.strikes??=[];
 for(const u of [s.hero,...s.friends,...s.enemies])constrain(u);
 const events=[];
 const emit=(type,a,b,tint)=>events.push({type,x:a.x,z:a.z,toX:b?.x,toZ:b?.z,tint});
 const note=text=>events.push({type:'note',text});
 // One basic material per credited kill. Award one recycling point as well.
 const salvage=[40,41,42,6];
 function rewardDefeat(){
   d.credits++;
   const k=salvage[Math.floor(Math.random()*salvage.length)];
   d.stock[k]++;
   let msg=events.find(e=>e.salvage);
   if(!msg){msg={type:'note',salvage:{}};events.push(msg);}
   msg.salvage[k]=(msg.salvage[k]||0)+1;
   msg.text='回收点 +'+Object.values(msg.salvage).reduce((a,b)=>a+b,0)+' · '+Object.entries(msg.salvage).map(([id,n])=>parts[id]+' +'+n).join('、');
 }
 const add=u=>{u.id=++s.seq;s.friends.push(u);};
 // Site keys identify parallel assembly lines on this battlefield.
 function line(id=0){
   if(!d.sites[id])return null;
   return factoryOf({floor:id,factories:s.run.factories},item);
 }
 function siteError(x,z,id=0){
   if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>halfX-3||z<(wide?-78:-4)||z>halfZ-4||
     ![-1.6,0,1.6].every(dx=>[-1,0,1.6].every(dz=>buildable(x+dx,z+dz))))return '请在己方平地选址，避开墙和河道';
   if(wide&&Math.abs(x)<38&&z< -9&&z> -76)return '矿洞内只能安装矿机';
   if(tribal&&(veins.some(v=>distance(v,{x,z})<4)||[...allies,...foes].some(([,a,b])=>Math.hypot(x-a,z-b)<6)))return '请避开矿脉和营地';
   if(distance(s.hero,{x,z})<2.6||Math.hypot(x,z-7)<2.5)return '请避开指挥官和复活点';
   if(Object.entries(d.sites).some(([i,p])=>(!id||+i!==id)&&Math.hypot(p[0]-x,p[2]-z)<5)||
     d.plants.some(p=>p&&Math.hypot(p[1]-x,p[3]-z)<3.8))return '请避开厂房和设备';
   if(id&&!line(id))return '副厂已被摧毁';
   if(!id&&missing(d,branchCost).length)return '副厂材料不足';
   return '';
 }
 function deploy(x,z,id=0){
   const error=siteError(x,z,id);
   if(error)return error;
   let unit=s.branches.find(b=>b.slot===id);
   if(!id){
     id=1;while(d.sites[id])id++;
     if(id>999)return '没有可用厂位';
     for(const [k,n] of Object.entries(branchCost))d.stock[k]-=n;
     unit=actor('branch',x,z,1800);unit.slot=id;s.branches.push(unit);
   }
   unit.x=x;unit.z=z;d.sites[id]=[x,0,z,0];line(id);
   return '';
 }
 function recruit(order){
   const b=profile(order.tier,order.mask),pos=d.sites[order.floor];
   const u=actor('troop',pos[0],pos[2]+1.9,troopHealth(b.tier,b.mask));
   u.key=String(order.tier*4096+order.mask);u.b=b;u.slot=order.floor;add(u);
 }
 function rescueOffer(){
   let count=0,hp=0;
   for(const u of s.friends)if(u.kind==='troop'&&u.hp>0){count++;hp+=u.hp;}
   return {count,hp};
 }
 function rescue(){
   if(s.phase!=='lost'||s.base.hp>0)return false;
   const {hp}=rescueOffer();
   if(!hp)return false;
   s.friends=s.friends.filter(u=>u.kind!=='troop');
   for(const order of Object.values(d.network.lines))order.groups={};
   s.base.hp=hp;
   s.base.max=Math.max(s.base.max,hp);
   if(!s.hero.hp){Object.assign(s.hero,actor('hero',0,7,s.hero.max));s.immune=4;}
   s.phase='fight';
   return true;
 }
 function sendRepair(id){
   const u=s.friends.find(t=>t.id===id&&t.kind==='troop'&&t.hp>0);
   if(!u||s.phase==='lost'||s.base.hp>=s.base.max||u.repairing)return false;
   u.repairing=true;
   return true;
 }
 function build(i){
   if(i===1&&s.boost||i===2&&s.repair||missing(d,projects[i][2]).length)return false;
   for(const [k,n] of Object.entries(projects[i][2]))d.stock[k]-=n;
   if(!i)add(actor('ship',0,12,cruiserHP));else if(i===1)s.boost=true;else s.repair=true;
   return true;
 }
 function start(){
   if(tribal||s.phase!=='prep')return;
   s.phase='fight';delete s.divisions;s.wave++;s.left=7+3*s.wave;s.spawn=0;
   note('第 '+s.wave+' 波来袭'+(s.wave%100===0?' · 万星主宰与三大首领来袭！':s.wave%50===0?' · 噬星帝皇、裂星巨神与母舰来袭！':s.wave%5?'':s.wave%10?' · 母舰入侵！':' · 母舰与裂星巨神来袭！'));
 }
 function spawn(){
   const w=s.wave,k=7+3*w-s.left,gate=(k+w)%3;
   const sovereign=w%100===0&&s.left===4;
   const emperor=sovereign||(w%50===0&&s.left===3);
   const titan=emperor||(w%10===0&&s.left===2);
   const boss=titan||(w%5===0&&s.left===1),heavy=w>=3&&k%4===3,fast=k%4===2;
   const x=sovereign?38:emperor?18:titan?-18:boss?0:(gate-1)*38+(Math.random()-.5)*4;
   const unit=makeEnemy(x,-33,{sovereign,emperor,titan,boss,heavy,fast});
   if(emperor)unit.split=sovereign?5:4;
   s.enemies.push(unit);s.left--;s.spawn=Math.max(1.2,4.5-.2*Math.min(w,10)-Math.max(0,w-10)*.06);
 }
 function makeEnemy(x,z,{sovereign=false,emperor=false,titan=false,boss=false,heavy=false,fast=false}){
   const w=s.wave;
   // Keep the opening difficulty. Use steady increases beyond wave ten.
   const late=Math.max(0,w-10),early=Math.min(9,w-1);
   const power=1.53**early*(1+.14*late);
   const attack=1.14**early*(1+.045*late);
   const unit=actor(boss?'boss':heavy?'tank':fast?'runner':'alien',x,z,
      Math.round((titan?20400:boss?6800:heavy?1250:fast?260:470)*power));
   unit.sovereign=sovereign;unit.emperor=emperor;
   if(emperor){unit.hp=unit.max*=sovereign?1000:20;note(sovereign?'万星主宰降临！':'噬星帝皇降临！避开紫色环带！');}
   unit.titan=titan;unit.id=++s.seq;unit.yaw=0;
   unit.damage=Math.round((titan?145:boss?95:heavy?38:fast?15:20)*attack)*(sovereign?1000:emperor?20:1);
   unit.cool=.55;
   unit.speed=(boss?2.7:heavy?3.6:fast?8:5.2)*(1+Math.min(.4,late*.015));unit.range=boss?16:heavy?12:fast?1.7:11;
   return unit;
 }
 function divide(parent){
   const rank=parent.split-1;
   const angle=parent.id*2.4;
   for(const side of [-1,1]){
     const child=makeEnemy(parent.x+side*2*Math.cos(angle),parent.z+side*2*Math.sin(angle),
       {emperor:rank===4,titan:rank>=3,boss:rank>=2,heavy:rank===1});
     child.split=rank;constrain(child);
     (s.offspring??=[]).push(child);
   }
   s.divisions??=[0,0,0,0];
   s.divisions[rank]=(s.divisions[rank]||0)+2;
   if(s.divisions[rank]===2)note('首领分裂 · '+['普通兵','橙色重甲兵','母舰','裂星巨神','噬星帝皇'][rank]+' 出现！');
 }
 function damage(u,amount,enemy,pack=false){
   if(u.hp<=0||u===s.hero&&s.immune>0)return;
   u.hp=Math.max(0,u.hp-amount);u.flash=.1;
   if(u.outpost)campHit(s,u,note);
   if(u.hp)return;
   emit('boom',u,null,enemy?0xff6865:0x5ceaff);
   if(enemy){
     if(tribal){
       if(!u.outpost){
         s.kills++;
         if(wide)rewardDefeat();
       }
       return;
     }
     if(u.split>0)divide(u);
     const credits=u.sovereign?1000000:u.emperor?20000:u.titan?1000:u.kind==='boss'?100:u.kind==='tank'?10:1;
     s.kills++;loot(d,pack,credits);
     if(lootRules().extra)loot(d,false,0);
   }else if(u.kind==='troop'){
     if(u.ally)return;
     const groups=line(u.slot??0).groups;
     if(!--groups[u.key])delete groups[u.key];
   }else if(u.kind==='branch'){
     const order=line(u.slot);
     for(const [key,n] of Object.entries(order.groups))d.groups[key]=(d.groups[key]||0)+n;
     for(const t of s.friends)if(t.slot===u.slot)t.slot=0;
     delete d.sites[u.slot];delete d.network.lines[u.slot];
     note('副厂 '+u.slot+' 被摧毁，幸存部队已编入主厂');
   }
 }
 function nova(i,target){
   if(!d.novaStock[i]||s.phase!=='fight')return false;
   d.novaStock[i]--;
   for(const u of s.enemies)if(!u.outpost&&distance(u,target)<=novas[i].radius)damage(u,u.kind==='boss'?u.max*(i?.45:.25)/(u.sovereign?2000:u.emperor?40:u.titan?2:1):u.hp,true);
   return true;
 }
 function step(dt,input={}){
   if(s.phase==='lost')return;
   if(dt>.1){step(dt/2,input);step(dt/2,input);return;}
   s.time+=dt;s.immune=Math.max(0,s.immune-dt);
   const route=navigation();
   advanceFactories(s.run,item,dt,recruit);
   if(tribal){
     if(!wide&&input.mine&&s.realm.work<=0&&nearMine(s)>=0)mine(s,d);
     tickRealm(s,d,dt,note,route);
   }
   if(!tribal&&s.phase==='prep'&&(s.delay-=dt)<=1e-8)start();
   if(!tribal&&s.phase==='fight'&&s.left&&s.enemies.length<80&&(s.spawn-=dt)<=0){
     const group=Math.min(s.left,80-s.enemies.length,22,5+Math.floor(s.wave*.7));
     for(let i=0;i<group;i++)spawn();
   }
   const all=[s.hero,s.base,...s.branches,...s.friends];
   for(const u of [...all,...s.enemies]){u.flash=Math.max(0,(u.flash||0)-dt);u.cool-=dt;}
   if(s.repair)for(const u of all)u.hp=Math.min(u.max,u.hp+(u===s.base||u.kind==='branch'?10:u.max*.05)*dt);
   function move(u,v,speed,stop=0){
     if(wide&&u!==s.hero&&distance(u,v)>38)speed=Math.max(speed,12);
     if(u!==s.hero&&(distance(u,v)>stop||covered(u,v))){
       const p=route(u,v);
       if(p!==v)stop=0;
       v=p;
     }
     const r=distance(u,v);
     if(r<.01)return;
     u.yaw=Math.atan2(v.x-u.x,v.z-u.z);
     const f=Math.min(dt*speed,Math.max(0,r-stop))/r;
     const steps=Math.max(1,Math.ceil(r*f/.65)),dx=(v.x-u.x)*f/steps,dz=(v.z-u.z)*f/steps;
     for(let i=0;i<steps;i++){
       u.x=clamp(u.x+dx,halfX-1);u.z=clamp(u.z+dz,halfZ-1);constrain(u);
     }
   }
   const h=s.hero;
   if(input.x||input.z){
     move(h,{x:h.x+10*(input.x||0),z:h.z+10*(input.z||0)},13);
     for(const pos of [[0,0,11],...s.branches.map(b=>[0,b.x,b.z]),...d.plants]){
       if(!pos)continue;
       const dx=h.x-pos[1],dz=h.z-pos[3],r=Math.hypot(dx,dz),limit=pos.length===3?2.3:1.36;
       if(r<limit){h.x=pos[1]+dx*limit/(r||1);h.z=pos[3]+dz*limit/(r||1);}
     }
   }
   constrain(h);
   const base=s.base;
   const manual=input.repair&&distance(h,base)<=5&&base.hp<base.max;
   if(manual){
     base.hp=Math.min(base.max,base.hp+90*dt);
     if(h.cool<=0){emit('beam',h,base,0x53ffac);h.cool=.12;}
     if(base.hp===base.max)note('主厂已修复');
   }
   if(input.yaw!=null)h.yaw=Math.PI-input.yaw;
   const nearest=(u,list)=>list.reduce((a,v)=>v.hp>0&&(!a||distance(u,v)<distance(u,a))?v:a,null);
   const scale=modeRules().damage;
   for(const u of [h,...s.friends]){
     const ship=u.kind==='ship',hero=u===h,b=u.b;
     if(u.kind==='raider'){
       const home=s.realm.clans[u.ally-1],camp=s.realm.clans[u.raidTarget];
       if(!camp.hp||!home.sortie||home.sortie.returning){
         u.goingHome=true;
         move(u,home,wide?13:7,0);
         if(distance(u,home)<1.6){u.hp=0;home.reserve=Math.min(18,home.reserve+1);}
         continue;
       }
       const foe=nearest(u,s.enemies.filter(v=>v.hp&&!v.outpost&&distance(u,v)<12&&!covered(u,v)));
       const target=foe||camp;
       move(u,target,wide&&distance(u,target)>30?13:7,7);
       if(u.cool<=0&&distance(u,target)<=10&&!covered(u,target)){
         u.cool=.8;u.yaw=Math.atan2(target.x-u.x,target.z-u.z);
         emit('beam',u,target,0x91ff76);
         if(foe)damage(foe,b.damage*scale,true);
         else{
           const outpost=s.enemies.find(v=>v.outpost&&v.clan===camp.id);
           if(outpost)damage(outpost,22,true);
           else campHit(s,{clan:camp.id,hp:Math.max(0,camp.hp-22)},note);
         }
       }
       continue;
     }
     if(u.kind==='partner'){
 move(u,h,15,1.6);
 if(u.job!=='护卫')continue;
 }
 if(hero&&manual)continue;
     if(u.repairing){
       if(base.hp>=base.max)delete u.repairing;
       else{
         move(u,base,b.move,2.1);
         if(distance(u,base)<=2.2){
           const amount=Math.min(u.hp,base.max-base.hp);
           base.hp=Math.min(base.max,base.hp+amount);
           emit('beam',u,base,0x53ffac);
           delete u.repairing;
           damage(u,amount,false);
           note((b.tier+1)+' 级兵'+(u.hp?'剩余 '+Math.ceil(u.hp)+' 血':'已牺牲')+' · 主厂生命 +'+Math.ceil(amount));
         }
         continue;
       }
     }
     const candidates=tribal&&!hero?s.enemies.filter(v=>s.realm.target===v.clan||distance(v,s.base)<26||distance(v,u)<16||s.branches.some(t=>distance(v,t)<18)):s.enemies;
     const visible=candidates.filter(v=>v.hp&&!covered(u,v));
     const aimed=hero&&input.aim?nearest(input.aim,visible):null;
     const target=aimed&&distance(aimed,u)<=37?aimed:nearest(u,visible)||nearest(u,candidates);
     const range=hero?37:ship?54:b.range*.43;
     if(!hero&&u.kind!=='partner'){
       const a=u.id*2.4,r=tribal?3+Math.sqrt(u.id%Math.max(40,s.friends.length))*.72:1.95+Math.sqrt(u.id%40)*.82;
       const origin=d.sites[u.slot||0];
       const home={x:origin[0]+Math.cos(a)*r*1.8,z:origin[2]-(u.slot?3:7)+Math.sin(a)*r*.71};
       constrain(home);
       if(target&&(covered(u,target)||distance(home,target)>range*.88||covered(home,target)))move(u,target,ship?10:b.move,range*.72);
       else move(u,home,ship?10:b.move);
     }
     if(!target||distance(u,target)>range||covered(u,target))continue;
     if(hero&&!input.fire)continue;
     u.yaw=Math.atan2(target.x-u.x,target.z-u.z);
     if(u.cool>0)continue;
     u.cool=hero?.23:ship?1:1/(b.speed*(s.boost?1.5:1));
     let shots=hero?1:ship?4:b.targets;
     const fire=v=>{
       emit('beam',u,v,hero?0xffdf66:ship?0xc67fff:0x56fff0);
       damage(v,(hero?48:ship?210:b.damage)*scale,true,b?.pack);shots--;
     };
     fire(target);
     if(shots)for(const v of s.enemies){
       if(v!==target&&v.hp&&distance(u,v)<=range&&!covered(u,v))fire(v);
       if(!shots)break;
     }
   }
   for(const u of s.enemies){
     if(!u.hp||u.outpost)continue;
     if(tribal){
       const clan=s.realm.clans[u.clan];
       if(u.retreat){
         move(u,clan,u.speed,1);
         if(distance(u,clan)<1.5){u.hp=0;if(clan.hp)clan.reserve=Math.min(reserveLimit(clan),clan.reserve+1);}
         continue;
       }
       if(u.duel){
         const battle=s.realm.contest;
         if(!battle||!clan.hp){u.retreat=true;continue;}
         const mine=veins[battle.mine];
         const rival=nearest(u,s.enemies.filter(t=>t.duel&&!t.retreat&&t.clan!==u.clan&&t.hp&&distance(t,mine)<10));
         const target=rival&&distance(u,mine)<10?rival:mine;
         move(u,target,u.speed,target===mine?2:4);
         if(target===rival&&distance(u,rival)<=7&&!covered(u,rival)&&u.cool<=0){
           u.cool=.8+Math.random()*.4;
           emit('beam',u,rival,u.clan%2===0?0xff8752:0xc39bff);
           damage(rival,u.damage*2,false);
         }
         continue;
       }
       if(u.guard){
         if(!clan.hp){u.guard=false;}
         else{
           const v=nearest(u,all.filter(t=>t.hp&&distance(t,clan)<22&&!covered(u,t)));
           if(!v){if(u.post)move(u,u.post,u.speed,.15);else move(u,clan,u.speed,4);continue;}
           move(u,v,u.speed,u.range*.8);
           if(distance(u,v)<=u.range&&u.cool<=0&&!covered(u,v)){
             u.cool=1.2;emit('beam',u,v,0xff5241);damage(v,u.damage,false);
           }
           continue;
         }
       }
     }
     if(u.kind==='boss'){
       u.salvo=(u.salvo??2)-dt;
       if(u.salvo<=0){
         const rage=u.hp<=u.max*.5;
         u.salvo=rage?3.6:6;
         if(u.emperor){
           s.strikes.push({x:u.x,z:u.z,time:2.4,power:u.damage,ring:true});
           note('噬星脉冲！进入内圈或撤出外圈！');
         }else if(u.titan){
           s.strikes.push({x:h.x,z:h.z,time:1.8,power:u.damage,cross:true});
           note('裂星巨神锁定！斜向跑出金色十字！');
         }else{
           const targets=[h,nearest(u,s.friends),rage?s.base:null].filter(Boolean);
           for(const t of targets)s.strikes.push({x:t.x,z:t.z,time:1.8,power:u.damage});
           note(rage?'母舰狂暴！躲开红圈，保护厂房！':'母舰锁定！快离开红圈！');
         }
       }
     }
     const v=nearest(u,all.filter(t=>!covered(u,t)));const focus=v&&distance(u,v)<u.range+2.4?v:s.base;
     move(u,focus,u.speed,u.range*.86);
     if(distance(u,focus)<=u.range&&!covered(u,focus)&&u.cool<=0){
       if(u.kind==='tank'||u.kind==='boss'){
         for(const near of all)if(near!==focus&&distance(near,focus)<(u.kind==='boss'?6:3.5))damage(near,u.damage*.56,false);
       }
       u.cool=u.kind==='runner'?.65:1.14;
       emit('beam',u,focus,0xff5241);damage(focus,u.damage,false);
     }
   }
   for(const p of s.strikes)if((p.time-=dt)<=0){
     if(p.ring){
       emit('ring',p,null,0xe369ff);
       for(const t of all){
         const r=distance(t,p);
         if(r>=8&&r<=24)damage(t,p.power*(t===s.base?.65:1.8),false);
       }
       continue;
     }
     emit(p.cross?'cross':'strike',p,null,0xff3761);
     for(const t of all)if(p.cross?Math.min(Math.abs(t.x-p.x),Math.abs(t.z-p.z))<=2:distance(t,p)<=5)damage(t,p.power*(t===s.base?.65:1.8),false);
   }
   s.strikes=s.strikes.filter(p=>p.time>0);
   if(tribal)for(const u of s.friends){
     if(u.kind==='partner'&&!u.hp)partnerLost(s,u,note);
   }
   for(const team of [s.friends,s.enemies]){
     // Returning units and the commander have right of way through formations.
     const cells=new Map();
     for(const a of team){
       if(a.outpost||!a.hp||a.repairing||a.retreat)continue;
       const col=Math.floor(a.x/1.5),row=Math.floor(a.z/1.5);
       for(let i=col-1;i<=col+1;i++)for(let j=row-1;j<=row+1;j++){
         const nearby=cells.get(i*2048+j);
         if(!nearby)continue;
         for(const b of nearby){
           if((a.kind==='raider')!==(b.kind==='raider')||!!a.goingHome!==!!b.goingHome)continue;
           const dx=a.x-b.x,dz=a.z-b.z,r2=dx*dx+dz*dz;
           if(r2>=2.1025)continue;
           const r=Math.sqrt(r2),f=(1.45-r)*.21/(r||1),x=(dx||.01)*f,z=dz*f;
           a.x+=x;b.x-=x;a.z+=z;b.z-=z;
         }
       }
       const k=col*2048+row;
       if(!cells.has(k))cells.set(k,[]);
       cells.get(k).push(a);
     }
     for(const u of team)constrain(u);
   }
   s.branches=s.branches.filter(b=>b.hp);
   s.enemies=s.enemies.filter(u=>u.hp);s.friends=s.friends.filter(u=>u.hp);
   // Children join after all attacks, so a single blast cannot consume several generations.
   if(s.offspring?.length){s.enemies.push(...s.offspring);s.offspring=[];}
   if(!s.base.hp){s.phase='lost';return;}
   if(!h.hp){
     Object.assign(h,actor('hero',0,7,h.max));s.immune=4;
     note('指挥官满血复活 · 无敌 4 秒');
   }
   if(!tribal&&s.phase==='fight'&&!s.left&&!s.enemies.length){
     s.strikes=[];
     s.phase='prep';s.delay=30;
     const cargo=[8,8,10,12,6,5,5,4,3,2,2];
     const reward=waveReward(s.wave);
     cargo.forEach((n,i)=>d.stock[i]+=n);d.credits+=reward;
     h.hp=Math.min(h.max,h.hp+150);s.base.hp=Math.min(s.base.max,s.base.hp+120);
     note('第 '+s.wave+' 波守住了！资源补给到达 · 能量块 +2 · 星核 +2 · 回收点 +'+reward);
   }
 }
 return {s,d,step,events,start,build,nova,rescueOffer,rescue,sendRepair,line,siteError,deploy};
}