import {createFlock,squeaker} from './chicken.js';
import {useChicken} from './forge-store.js';
import {GRAVITY} from './walking.js';

export function chickenControls(scene,camera,audio,resolve,burst,toast,read){
 const squeak=squeaker(audio),flock=createFlock(scene,resolve,burst,squeak);
 const state={ride:false,charge:0,plane:false,landing:false,boost:false,bank:0};
 let firing=false,rounds=0,flightWalker,takeoff=0,charging=false,laying=false,eggTime=0,eggs=0,ready=0,pending=false,lastWarning=0,heldId,session;
 function cancel(){firing=false;charging=laying=false;state.charge=0;lastWarning=0;}
 function active(){const s=read();return s.enabled&&s.item?.kind==='chicken';}
 function hud(item){
   const cd=Math.ceil(((item.flockUntil||0)-Date.now())/1000);
   const charge=charging?(state.charge>=8?'⚠ 快松手！':'充气 ')+state.charge.toFixed(1)+' / 10 秒':'左键追击 · 长按蓄力';
   const storm=Math.ceil(((item.stormUntil||0)-Date.now())/1000);
   const rain='T '+(cd>0?cd+'秒':'千鸡雨')+' · Shift+T '+(storm>0?storm+'秒':'万鸡雨');
   if(state.plane)return '尖叫轰炸机 · '+(state.landing?'安全降落中':'空格升 X降 Shift加速 · 左键连射 右键投蛋 · F降落')+' · '+rain+' · 耐久 '+item.durability;
   return '疯狂尖叫鸡 · '+charge+' · 右键下蛋 · '+rain+' · F 飞机 · Y '+(state.ride?'下鸡':'骑鸡')+' · 耐久 '+item.durability+' · J 狙击';
 }
 async function use(type,amount=0){
   if(pending||!active())return;
   const s=read(),id=s.item.id,floor=s.run.floor;
   if(type==='storm'&&(s.item.stormUntil>Date.now()||s.item.durability<10)){toast(s.item.durability<10?'万鸡雨需要 10 点耐久':'万鸡雨还在冷却');return;}
   if(type==='rain'&&s.item.flockUntil>Date.now()){toast('鸡群还在集合，稍等一下');return;}
   const valid=()=>active()&&read().item.id===id&&s.run===read().run&&s.run.floor===floor;
   pending=true;
   try{
     const item=await useChicken(id,type,valid);
     if(!item||read().run!==s.run||s.run.floor!==floor)return;
     if(type==='pop'){
       s.walker.grounded=false;s.walker.velocityY=Math.sqrt(2*GRAVITY*50);
       squeak(-2,true);burst(s.walker.eye,0xffb226,32,2);
       toast('嘭！你把自己发射出去了！',1700);
     }else{
       if(type==='storm')toast('万鸡雨！10000 只尖叫鸡出动，持续 15 秒',2200);
       if(type==='gun'){rounds=9;ready=.1;}
       flock.launch(type==='egg'&&state.plane?'bomb':type,item,s.run,s.world,s.walker,camera,amount);
       if(type==='rain')toast('鸡不可失！1000 只尖叫鸡正在落下',1700);
       if(type==='egg'){eggs=9;eggTime+=.1;}
       if(type==='shot')ready=1/item.speed;
     }
     if(item.broken){state.ride=false;cancel();toast('尖叫鸡没气了，已切回狙击。');}
   }catch(e){toast('尖叫鸡发射失败。'+e.message);}
   finally{pending=false;}
 }
 function down(button){
   if(!active())return false;
   if(button===0&&state.plane){firing=true;fireGun(read());return true;}
   if(button===0&&!charging&&ready<=0){
     charging=true;state.charge=0;lastWarning=0;
   }else if(button===2&&!laying){
     laying=true;
     if(eggTime<=1e-8&&!eggs)use('egg');
   }
   return true;
 }
 function up(button){
   if(button===0)firing=false;
   if(button===2){laying=false;return;}
   if(button!==0||!charging)return;
   const amount=state.charge;
   charging=false;state.charge=0;
   if(active())use(amount>=10?'pop':'shot',amount);
 }
 function key(e){
   if(!active()||!['KeyK','KeyT','KeyY','KeyF'].includes(e.code))return false;
   if(e.repeat)return true;
   if(e.code==='KeyK')down(0);
   if(e.code==='KeyT')use(e.shiftKey?'storm':'rain');
   if(e.code==='KeyF'){
     cancel();state.ride=false;
     if(state.plane){state.landing=true;toast('展开机翼，自动降落');}
     else{
       state.plane=true;state.landing=false;flightWalker=read().walker;takeoff=.55;
       squeak(2,true);toast('尖叫轰炸机起飞！空格上升 · X 下降 · Shift 加速 · F 降落',3000);
     }
   }
   if(e.code==='KeyY'){
     if(state.plane){state.landing=true;return true;}
     state.ride=!state.ride;squeak(2,true);
     toast(state.ride?'骑鸡出发！WASD 移动 · 空格弹跳 · Y 下鸡':'已下鸡');
   }
   return true;
 }
 function fireGun(s){
   if(ready>1e-8||pending)return;
   if(!rounds)use('gun');
   else{flock.launch('gun',s.item,s.run,s.world,s.walker,camera);rounds--;ready=.1;}
 }
 function frame(dt,playing){
   const s=read();
   if(state.plane&&s.walker!==flightWalker)state.plane=state.landing=false;
   flock.frame(dt,s.run,s.world,playing);
   if(s.item?.id!==heldId||session!==s.run){
     if(heldId!==undefined){cancel();state.ride=false;rounds=eggs=0;ready=eggTime=0;}
     heldId=s.item?.id;session=s.run;
   }
   if(!active()){cancel();if(!s.equipped)state.ride=false;return;}
   if(!playing)return;
   ready=Math.max(0,ready-dt);eggTime=laying?Math.max(-dt,eggTime-dt):Math.max(0,eggTime-dt);
   if(state.plane&&firing)fireGun(s);
   if(charging){
     state.charge=Math.min(10,state.charge+dt);
     if(state.charge>=8&&Math.floor(state.charge)>lastWarning){
       lastWarning=Math.floor(state.charge);squeak(3);
       if(lastWarning<10)toast('快松手！还有 '+(10-lastWarning)+' 秒爆炸',900);
     }
     if(state.charge>=10-1e-8&&!pending){state.charge=10;up(0);}
   }
   if(laying&&eggTime<=1e-8&&!pending){
     if(!eggs)use('egg');
     else{flock.launch(state.plane?'bomb':'egg',s.item,s.run,s.world,s.walker,camera);eggs--;eggTime+=.1;}
   }
 }
 function fly(walker,dt,forward,side,yaw,keys){
   if(!state.plane)return false;
   if(walker!==flightWalker){state.plane=false;return false;}
   if(!active())state.landing=true;
   state.boost=!state.landing&&keys.has('shift')&&!!(forward||side);
   state.bank+=((state.landing?0:-side*.3)-state.bank)*Math.min(1,dt*6);
   if(state.landing){
     if(walker.landDragon(dt)){state.plane=state.landing=false;cancel();toast('平稳着陆');}
   }else{
     if(keys.has('x'))takeoff=0;
     const lift=Number(takeoff>0||keys.has(' '))-Number(keys.has('x'));
     walker.fly(dt,forward,side,yaw,lift,state.boost?2.4:1.25);
     takeoff-=dt;
   }
   return true;
 }
 function jump(walker){
   if(state.plane)return true;
   if(!state.ride||!active())return false;
   if(walker.jump()){walker.velocityY*=1.55;squeak(2,true);}
   return true;
 }
 return {state,fly,active,frame,down,up,key,hud,cancel,jump};
}