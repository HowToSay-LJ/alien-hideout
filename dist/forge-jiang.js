import * as T from './vendor/three.module.js';
import {useJiang} from './forge-store.js';
import {createCopies} from './jiang-copies.js';
import {skills,manaLeft,canCast,skillKeys,skillPage,moveSpeed,activeSkills,manaCost,battlePower} from './jiang-kit.js';
import {companionWalker,targetsNear,stepCompanion,planAttack,chooseAttack} from './jiang-combat.js';
import {jiangView} from './jiang-view.js';

export function createJiang(scene,camera,state,toast,resolve,refresh,broken){
 const view=jiangView(scene),ray=new T.Raycaster(),dir=new T.Vector3();
 const copies=createCopies(scene,resolve);
 let actor=null;
 const hud=document.createElement('div');hud.id='jiangHud';hud.hidden=true;
 document.getElementById('playHud').append(hud);
 function clear(){
   actor=null;copies.clear();view.hide();hud.hidden=true;
 }
 const active=()=>!!actor;
 const controlled=()=>!!actor?.manual;
 function toggle(){
   const s=state();
   if(!s.ok)return;
   if(controlled()){act(null);return;}
   if(actor){clear();toast('已收回笑笑蒋先生，剩余攻击次数保留。');}
   else{
     const speed=moveSpeed(s.item.points),walker=companionWalker(s.player,s.yaw,speed),pos=walker.position;
     actor={walker,pos,yaw:s.yaw,floor:s.floor,id:s.item.id,manual:false,page:0,nextSkill:0,speed,search:0,scan:.4,distance:0,pending:false};
     view.pose(pos,s.yaw,0,false,0,false);
     toast('笑笑蒋先生已到场 · 自动战斗'+(s.item.points.control?' · U 接管':''),1800);
   }
   refresh();
 }
 function scope(a){
   const s=state();
   return a===actor&&s.ok&&s.floor===a.floor&&a.id===s.item?.id;
 }
 function scan(s,a,origin){
   const all=targetsNear(s.world,s.floor,origin);
   const maxReach=Math.max(s.item.range,...s.item.points.skills.map(k=>s.item.range*skills[k].reach));
   const area=s.player.scene;
   for(const t of all){
     if(t.d>maxReach)break;
     dir.copy(t.point).sub(origin).normalize();
     ray.set(origin,dir);ray.far=Math.max(0,t.d-.25);
     const box=origin.clone().lerp(t.point,.5);
     t.hidden=area.near(box.x,box.z,t.d*.5+.4).some(e=>e.object.visible&&!e.object.userData.nukeDestroyed&&ray.intersectObject(e.object,false).length);
   }
   return all;
 }
 async function act(id,auto=false){
   const a=actor;
   if(!a||!scope(a))return;
   if(a.pending){if(id==='control')a.toggleAfter=true;return;}
   const s=state(),item={...s.item,power:battlePower(s.item,s.mission)},now=Date.now();
   if(id==='control'&&a.manual){a.manual=false;refresh();toast('已恢复自动战斗');return;}
   if(!canCast(item,id,now)){
     if(!auto)toast(id==='control'&&!item.points.control?'未学习心灵操控':id&&manaLeft(item,now)<manaCost(item,id,now)?'魔力不足，正在恢复':'攻击或技能冷却中',850);
     return;
   }
   const origin=a.pos.clone();origin.y+=1.05;
   let plan;
   if(id!=='control'){
     const all=scan(s,a,origin);
     a.blocked=!!all[0]?.hidden;
     if(auto){
       plan=chooseAttack(item,origin,all,k=>canCast(item,k,now),a.search<=0,Math.random,a.nextSkill);
       if(a.search<=0&&all.length)a.search=3;
     }else{
       const aim=camera.getWorldDirection(new T.Vector3());
       if(id&&['blast','wave'].includes(skills[id].type))plan=planAttack(item,origin,all.map(t=>({...t,hidden:false})),id,false,aim);
       else plan=planAttack(item,origin,all,id,false,aim);
     }
     if(!plan){if(!auto)toast(id?'射程内没有目标':'靠近到 4 米内再普攻',950);return;}
     id=plan.id;
   }
   const valid=()=>scope(a)&&a.manual===!auto&&(plan.buff||plan.blind||plan.hits.some(t=>!t.a.found&&!t.a.phaseUntil&&t.a.group.visible));
   a.pending=true;
   try{
     const paid=await useJiang(item.id,id,id==='control'?()=>scope(a)&&!a.manual:valid);
     if(!paid||state().mission!==s.mission||state().floor!==s.floor)return;
     if(id==='control'){
       if(actor!==a)return;
       a.manual=true;
       refresh();toast('接管成功 · WASD 走位 · 空格跳跃 · 左键普攻 · [ 和 ] 翻页 · Z / X / F 放技能 · U 退出');return;
     }
     if(id&&auto&&!plan.buff){
       const ids=activeSkills(item.points);
       a.nextSkill=(ids.indexOf(id)+1)%ids.length;
     }
     if(plan.hits.length){
       const to=plan.hits[0].point;
       a.yaw=Math.atan2(to.x-a.pos.x,a.pos.z-to.z);
       resolve(paid,plan.hits);
     }
     if(!paid.broken&&actor===a){
       view.pulse(plan,origin);
       a.note=plan.blind?'盲放 · '+skills[id].name:id?skills[id].name:'手杖普攻';
       a.noteUntil=now+900;
     }
     if(paid.broken){clear();broken();}
   }catch(e){toast('召唤物操作失败。'+e.message);a.scan=1;}
   finally{
     a.pending=false;
     if(a.toggleAfter&&actor===a){a.toggleAfter=false;act('control');}
   }
 }
 function key(e){
   if(!actor||!state().ok||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
   const slot=skillKeys.findIndex(key=>e.code==='Key'+key);
   const turn=e.code==='BracketLeft'?-1:e.code==='BracketRight'?1:0;
   if(e.code!=='KeyU'&&!(actor.manual&&(slot>=0||turn||e.code==='Space')))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(e.repeat)return;
   if(e.code==='KeyU')act('control');
   else if(e.code==='Space')actor.walker.jump();
   else if(turn)actor.page=skillPage(activeSkills(state().item.points),actor.page+turn).page;
   else if(slot>=0){
     const id=skillPage(activeSkills(state().item.points),actor.page).list[slot];
     if(id)act(id);else toast('这个技能位没有装备技能。');
   }
 }
 function move(a,s,dt){
   let heading;
   if(a.manual){
     const f=Number(s.keys.has('w'))-Number(s.keys.has('s')),r=Number(s.keys.has('d'))-Number(s.keys.has('a'));
     if(f||r)heading=s.yaw+Math.atan2(r,f);
   }else{
     const nearest=targetsNear(s.world,s.floor,a.pos)[0];
     const goal=nearest?.point??s.player.position;
     if(nearest?nearest.d>3.8||a.blocked:goal.distanceTo(a.pos)>2.5)
       heading=Math.atan2(goal.x-a.pos.x,a.pos.z-goal.z);
   }
   const {x,z}=a.pos;
   const travelled=stepCompanion(a.walker,heading,dt,!a.manual);
   if(!travelled)return false;
   a.yaw=Math.atan2(a.pos.x-x,z-a.pos.z);
   a.distance+=travelled;
   return true;
 }
 function frame(dt){
   if(!actor)return;
   const s=state(),a=actor;
   if(a.floor!==s.floor||a.id!==s.item?.id||!s.playing){clear();refresh();return;}
   if(!s.ok){hud.hidden=true;view.hide();copies.hide();return;}
   const moving=move(a,s,dt);
   const now=Date.now();
   view.pose(a.pos,a.yaw,a.distance,moving,dt,a.manual,!a.walker.grounded,s.item.freeUntil>now);
   copies.frame(s,a,dt,now);
   if(!scope(a))return;
   a.search-=dt;a.scan-=dt;
   if(!a.manual&&a.scan<=0){a.scan=.16;act(null,true);}
   hud.hidden=false;
   const m=Math.floor(manaLeft(s.item,now));
   const ids=activeSkills(s.item.points);
   const {page,count,list}=skillPage(ids,a.page);
   const hints=(a.manual?list:ids.length>skillKeys.length?[]:ids).map((id,i)=>{
     const cd=Math.ceil(((s.item.cooldowns?.[id]??0)-now)/1000);
     return (a.manual?skillKeys[i]+' ':'')+skills[id].name+(cd>0?' '+cd+'秒':'');
   });
   if(count>1)hints.unshift(a.manual?'[ '+(page+1)+' / '+count+' ] 翻页':ids.length+' 个技能轮流施放');
   const text=(a.manual?'操控中 · U 退出':'自动 · '+(a.noteUntil>now?a.note:Math.round(a.pos.distanceTo(s.player.position))+' 米'))+
     '　魔力 '+m+'/'+s.item.mana+'　移速 '+a.speed+' 米/秒'+(hints.length?'\n'+hints.join('　'):'');
   const buffs=[];
   if(s.item.copiesUntil>now)buffs.push('分身 ×5 · '+Math.ceil((s.item.copiesUntil-now)/1000)+' 秒');
   if(s.item.freeUntil>now)buffs.push('免魔 · '+Math.ceil((s.item.freeUntil-now)/1000)+' 秒');
   if(s.item.points.skills.includes('valor'))buffs.push('攻击 '+battlePower(s.item,s.mission)+'（+'+5*(s.mission.jiangDefeats?.[s.item.id]??0)+'%）');
   const label=buffs.length?text+'\n'+buffs.join('　'):text;
   if(hud.textContent!==label)hud.textContent=label;
 }
 function follow(direction){
   if(!controlled()||!state().ok)return;
   const eye=actor.pos.clone();eye.y+=1.45;
   const offset=direction.clone().multiplyScalar(-4.7);offset.y+=1;
   const len=offset.length();offset.normalize();
   ray.set(eye,offset);ray.far=len+.25;
   const block=ray.intersectObjects(state().player.scene.near(eye.x,eye.z,6).map(e=>e.object),false)[0];
   camera.position.copy(eye).addScaledVector(offset,block?Math.max(.05,block.distance-.24):len);
   camera.lookAt(eye.addScaledVector(direction,4));
 }
 return {clear,toggle,key,frame,follow,active,controlled};
}
