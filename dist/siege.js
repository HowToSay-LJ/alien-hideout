import * as T from './vendor/three.module.js';
import {wide,halfX,halfZ,buildable,fortress,mapName,water,walls} from './siege-terrain.js';
import {siege,waveReward,distance,branchCost,mainCost,projects,recipeText} from './siege-state.js';
import {battleground} from './siege-art.js';
import {factorySite} from './factory-site.js';
import {factoryPanel} from './factory-panel.js';
import {shops,facilities,ammo,novas,profile,processing,missing,powerShortage,parts} from './factory-state.js';
import {novaFX} from './nova-fx.js';
import {frontier,veins,allies,foes} from './tribe-state.js';
import {enterVillage,nearby,chances,speak,role,tasks,clock} from './village-state.js';
import {villageView} from './village-art.js';
import {tribeUI} from './tribe-ui.js';
import {modeRules} from './game-settings.js';
const $=id=>document.getElementById(id),key=wide?'alien-hideout-frontier-50-v1':frontier?'alien-hideout-tribes-v1':'alien-hideout-siege-1'+(fortress?'-fortress':'');
const mapTip=fortress?'两道河、六座错位桥。中央桥后有矮墙，留意两翼水池外侧的绕行通道。':'地面部队走三座桥过河。';
document.querySelector('.brand small').textContent='STARFORGE / '+mapName;
$('stage').setAttribute('aria-label',mapName);
const stage=$('stage'),view=battleground(stage,$('health'));
let branchPlan=-1;
let battle,s,d,placing=-1,bomb=-1,speed=1,fire=false,aim=null,elapsed=0,msgTimer;
const keys=new Set(),effects=[];
let px=innerWidth/2,py=innerHeight*.62;
const cursor=new T.Vector3(-6,0,9);
const anchor={position:new T.Vector3(0,0,13),buildPoint:cursor,grounded:true,scene:{
   ground:()=>0,clear:(x,z)=>Math.abs(x)<halfX-1&&z>(wide?-78:-7)&&z<halfZ-1&&(!wide||Math.abs(x)>38||z> -9||z< -76)&&buildable(x,z)&&(!frontier||!veins.some(v=>Math.hypot(v.x-x,v.z-z)<3)&&![...allies,...foes].some(([,a,b])=>Math.hypot(x-a,z-b)<5))&&!s.branches.some(b=>Math.hypot(x-b.x,z-b.z)<3.65)
}};
function toast(text){
 $('msg').textContent=text;$('msg').hidden=false;clearTimeout(msgTimer);
 msgTimer=setTimeout(()=>$('msg').hidden=true,3200);
}
function save(){try{localStorage.setItem(key,JSON.stringify(s));}catch{toast('存档空间不足');}}
const site=factorySite(view.scene,toast,save);
const ui=factoryPanel(save,close,plan);
const blocked=()=>!$('modalBackdrop').hidden||!$('overlay').hidden;
const ended=()=>s.phase==='lost';
let drag=null,activePointer=null;
function stopPointer(){activePointer=null;drag=null;fire=false;}
function release(){keys.clear();stopPointer();}
stage.onlostpointercapture=stopPointer;
const footprint=new T.Mesh(new T.BoxGeometry(4,.14,3.8),new T.MeshBasicMaterial({transparent:true,opacity:.65}));
view.scene.add(footprint);footprint.visible=false;
function cancel(){branchPlan=-1;footprint.visible=false;placing=bomb=-1;site.cancel();}
function plan(i){
 stopPointer();cancel();placing=i;site.planKiln(i);
 toast('点击绿色预览放置'+facilities[i][0]+' · B 取消');
}
function close(){
 $('overlay').hidden=true;$('modalBackdrop').hidden=true;ui.el.hidden=true;release();save();
}
function panel(page=-1,id=0){
 if(ended())return;release();cancel();
 $('modalBackdrop').hidden=false;const line=battle.line(id);
 line.siegeLine=true;ui.open(line,page);

}
function card(title,content,buttons){
 release();cancel();$('overlay').hidden=false;
 $('card').innerHTML='<h2>'+title+'</h2>'+content;
 for(const [label,action,css] of buttons){
   const b=document.createElement('button');b.innerHTML=label;b.className=css||'';b.onclick=action;$('card').append(b);
 }
}
const price=cost=>Object.entries(cost).map(([k,n])=>parts[k]+' × '+n).join('、');
function planBranch(id){
 close();cancel();branchPlan=id;
 toast((id?'搬迁副厂 '+id:'新建副厂')+' · 左键选择绿色空地 · B 取消');
}
function repairs(){
 const base=s.base,need=base.max-base.hp;
 const actions=[];
 const troops=s.friends.filter(t=>t.kind==='troop').sort((a,b)=>distance(a,base)-distance(b,base));
 for(const u of troops.filter(t=>t.repairing)){
   actions.push(['撤回 '+(u.b.tier+1)+' 级兵 · 距主厂 '+Math.ceil(distance(u,base))+' 米',()=>{
     delete u.repairing;close();toast('已撤回维修命令');
   }]);
 }
 if(need>0)for(let tier=0;tier<ammo.length;tier++){
   const u=troops.find(t=>!t.repairing&&t.b.tier===tier);
   if(!u)continue;
   actions.push(['派出 '+(tier+1)+' 级兵 · '+(u.hp>need?'预计剩余 '+Math.ceil(u.hp-need)+' 血':'预计牺牲')+'<small>距主厂 '+Math.ceil(distance(u,base))+
     ' 米 · 剩余生命 '+Math.ceil(u.hp)+' · 预计修复 '+Math.ceil(Math.min(need,u.hp))+'</small>',()=>{
     if(battle.sendRepair(u.id)){close();toast('士兵正在回厂 · 可在维修菜单撤回');}
   },'project']);
 }
 actions.push(['返回战场',close,'gold']);
 card('维修主厂　'+Math.ceil(base.hp)+' / '+Math.ceil(base.max),
   '<p>靠近主厂 5 米内按住 T，每秒修复 90 点，维修期间无法射击。</p><p>'+
   (!need?'主厂已满血。':!troops.length?'暂无可派遣士兵。':'每级优先派最近的兵。抵达时只扣实际修复的生命值。血量用尽才牺牲，否则返回战斗。主厂提前修满则保留士兵。')+'</p>',actions);
}
function branches(){
 const actions=[['配置主厂 · '+ammo[d.tier][0],()=>{close();panel();}]];
 for(const b of s.branches){
   const id=b.slot,line=battle.line(id);
   actions.push(['配置副厂 '+id+'　'+Math.ceil(b.hp)+' / '+b.max+' HP<small>'+ammo[line.tier][0]+
     ' · '+(line.paused?'已暂停':'已启用')+' · 坐标 '+b.x+'，'+b.z+'</small>',()=>{close();panel(-1,id);},'project'],
     ['移动副厂 '+id,()=>planBranch(id)]);
 }
 actions.push(['新建副厂　＋',()=>{
   const lack=missing(d,branchCost);
   if(lack.length){toast('还缺 '+lack.map(k=>parts[k]+' × '+(branchCost[k]-d.stock[k])).join('、'));return;}
   planBranch(0);
 },'gold'],['返回战场',close]);
 card('主厂与副工厂','<p>开局自动建主厂，已扣 '+price(mainCost)+'。每座副厂需要 '+price(branchCost)+
   '。</p><p>库存　零件 '+d.stock[2]+' · 钢 '+d.stock[3]+' · 电芯 '+d.stock[5]+
   '</p><p>同层共用物资与设备。各厂独立配装、出兵，可免费移动副厂。主厂被毁即战败。</p>',actions);
}
function dock(){
 const actions=projects.map(([name,info],i)=>{
   const owned=i===1?s.boost:i===2?s.repair:false;
   return [name+(owned?'　✓ 已建成':'')+'<small>'+info+'<br>'+recipeText(d,i)+'</small>',()=>{
     if(owned)return;
     if(!battle.build(i)){toast('材料不足 · 去兵工厂的加工页备料');return;}
     close();toast(name+'已就位');
   },'project'];
 });
 card('重工船坞','<p>使用兵工厂的加工材料。战舰可重复建造，升级全军共享。</p>',[...actions,['去加工',()=>{close();panel(5)}],['返回战场',close,'gold']]);
}
const drawVillage=frontier?villageView(view):null;
function visit(id){
 if(!enterVillage(s,id))return;
 view.reset();cancel();close();
}
function leaveVillage(){
 if(!s.realm?.visit)return;
 delete s.realm.visit;cancel();view.reset();release();save();
}
function talk(){
 if(blocked()||!s.realm?.visit)return;
 const v=s.realm.visit,c=s.realm.clans[v.id],list=nearby(s);
 if(!list.length){toast(v.fighting?'交战中无法谈话':'走近居民，距离不超过 6 米');return;}
 const partner=s.friends.find(a=>a.kind==='partner');
 function show(u,message=''){
 const {help,join}=chances(c);
 const wait=k=>Math.max(0,Math.ceil((u[k]||0)-clock(s)));
 const buttons=[];
 if(!wait('chatAt'))buttons.push(['聊一聊 · 获助 '+help+'%',()=>{const line=speak(s,d,u,false);save();show(u,line);},'gold']);
 if(!partner&&!wait('inviteAt'))buttons.push(['谈合作 · 成功 '+join+'%',()=>{
 const line=speak(s,d,u,true);save();
 if(s.friends.some(a=>a.kind==='partner')){close();toast(line);}else show(u,line);
 },'gold']);
 buttons.push(['找其他人',choose],['结束交谈',close]);
 const info=[wait('chatAt')?'聊天等待 '+wait('chatAt')+' 秒':'',partner?'同行中 · '+partner.name:wait('inviteAt')?'邀请等待 '+wait('inviteAt')+' 秒':''].filter(Boolean).join('　');
 card(c.name+' · '+u.name+'　信任 '+c.trust,'<p>'+(message||'有什么需要我帮忙的？')+'</p><p>合作 60 秒 · '+tasks[role(u)]+'。离开部落后开始计时。</p><p>'+info+'</p>',buttons);
 }
 function choose(){
 card('附近的居民','<p>'+c.name+' · '+(c.ally?'友方':'敌方')+' · 信任 '+c.trust+'。信任越高，居民越乐意帮忙。</p>',[...list.map(u=>[u.name+' · '+role(u)+'<small>'+Math.hypot(u.x-v.hero.x,u.z-v.hero.z).toFixed(1)+' 米</small>',()=>show(u),'project']),['返回',close]]);
 }
 choose();
}
$('talk').onclick=talk;
$('leave').onclick=leaveVillage;
const tribes=frontier?tribeUI({visit,get:()=>({s,d}),card,close,save,toast,scene:view.scene}):null;
if(tribes){
 document.title=wide?'五十部落荒原 · 部落远征':'部落远征 · 造兵保卫战';
 document.body.classList.toggle('wide',wide);
 document.querySelector('.brand small').textContent=wide?'五十部落荒原 / 1000 米 × 1000 米':'星陨河谷 / 部落远征';
 $('stage').setAttribute('aria-label','部落远征');
 for(const [name,fn] of [['部落',tribes.council],['工坊',tribes.mill],[wide?'矿洞':'矿脉',tribes.mines]]){
 const button=document.createElement('button');button.textContent=name;button.onclick=fn;button.className='gold';
 $('first').parentNode.insertBefore(button,$('first').parentNode.firstElementChild.nextSibling);
 }
}else{
 const a=document.createElement('a');a.href='./siege.html?map=tribes';a.textContent='部落远征';a.className='gold';$('maps').before(a);
}
function help(){
 if(tribes)return tribes.intro();
 card('星铸保卫战　/　'+modeRules().name,`<p>无限波次，越往后敌人越多、血越厚、攻击越强。指挥官可无限次满血复活，复活后无敌 4 秒。主厂被毁后，可牺牲所有存活士兵继续本波。剩余血量全部转给主厂，超过上限则永久提高本局主厂血量上限。</p>
 <p>${mapTip}墙能挡住地面直射，飞行单位可越过障碍。每 5 波出现一艘母舰，母舰会轰炸红圈，半血后狂暴。光晶弹、星核弹分别可炸掉母舰 25%、45% 的总血量。每 10 波还有裂星巨神，血量是同波母舰的 3 倍，原子弹对它的伤害比例减半。斜向跑出金色十字，避免波及主厂。每 50 波噬星帝皇登场，生命和攻击均为同波裂星巨神的 20 倍。紫色环带在 2.4 秒后爆发，离圆心不足 8 米或超过 24 米可躲避。每 100 波额外出现万星主宰，生命与攻击是同波帝皇的 50 倍。击败后分裂为两位噬星帝皇，各自继续分裂。帝皇 → 2 裂星巨神 → 4 母舰 → 8 重甲兵 → 16 普通兵。</p>
 <p>① 先点「放一级压弹机」，在己方半场点空地。每 1.5 秒出兵，首波整备 60 秒，后续 30 秒，到点自动开战，可提前迎战。点击「副工厂」建厂、移动或单独配装。</p>
 <p>② 按住鼠标左键拖动转视角，松开即停，Q / E 也能转向，R 朝向敌军入口。WASD 移动，按住鼠标右键瞄准连射，按住空格自动射击最近的敌人。士兵会主动追击。金条是你，青条是友军，红条是敌军。</p>
 <p>③ 最高 30 级兵，可直接建目标等级的熔炉、压弹机。每个能量块提供 100 能量，三十级合金每份需要 155 能量。F 进厂，建退火炉、压弹机、配装备。击败敌人掉材料，普通兵和快兵给 1 回收点，橙色重装兵给 10 点，母舰给 100 点，裂星巨神给 1000 点，噬星帝皇给 20000 点，万星主宰给 100 万点。每波守住另送补给和回收点，前 3 波每波 50 点，之后每 3 波提高 50 点。重工船坞可以造巡洋舰。G / Shift + G 选择原子弹，再点落点。</p>
 <p>主厂受损时，靠近按住 T 亲自维修，或点「修主厂」派士兵回厂。每补 1 血扣士兵 1 血，血量用尽才牺牲。</p>
 <p>菜单内暂停。自动保存本局，与普通关存档分开。</p>`,[['返回战场',close,'gold']]);
}
function maps(){
 if(s.realm?.visit)return pause();
 if(tribes&&!ended())return tribes.map();
 save();
 const rect=({l,r,t,b},color)=>'<rect x="'+l+'" y="'+t+'" width="'+(r-l)+'" height="'+(b-t)+'" fill="'+color+'"/>';
 const dot=(u,r,c)=>'<circle cx="'+u.x+'" cy="'+u.z+'" r="'+r+'" fill="'+c+'"/>';
 const chart='<svg viewBox="-50 -36 100 72" style="background:#122b3c;border-radius:10px;width:100%;max-height:38vh">'+
   water.map(o=>rect(o,'#208cba')).join('')+walls.map(o=>rect(o,'#97adbb')).join('')+
   [-38,0,38].map(x=>dot({x,z:-34},1.5,'#ff756f')).join('')+
   s.friends.map(u=>dot(u,.55,'#55eac2')).join('')+s.enemies.map(u=>dot(u,.8,'#ff756f')).join('')+
   s.branches.map(u=>dot(u,1.7,'#55eac2')).join('')+dot(s.base,2.6,'#55eac2')+dot(s.hero,1.35,'#ffcf57')+'</svg>';
 card('战术地图 · '+mapName,chart+'<p>红色为敌军与入口，青色为我军与工厂，黄色为你。</p><p>'+mapTip+' 两张地图分别存档。</p>',
 [['返回战场',ended()?result:close,'gold'],[fortress?'切换到三桥防线':'切换到双河要塞',()=>location.assign(fortress?'./siege.html':'./siege.html?map=fortress')]]);
}
$('maps').onclick=maps;
function pause(){
 if(ended())return;
 card('战场暂停',tribes?'<p>远征进度已保存 · 击败 '+s.kills+' 名敌兵</p>':'<p>进度已保存。第 '+(s.wave+Number(s.phase==='prep'))+' 波 · 击败 '+s.kills+' 名外星人</p>',[['继续',close,'gold'],...(s.realm?.visit?[]:[['战术地图',maps]]),['重新开局',()=>card('重新开局？','本局的厂房、士兵和进度会被替换。<br>',[['取消',pause],['确认重开',()=>init(null)]])]]);
}
function result(){
 const {hp,count}=battle.rescueOffer();
 const actions=[['再来一局',()=>init(null)],...(tribes?[]:[['战术地图',maps]]),['返回主页',()=>location.href='./?v=forge-67']];
 if(count)actions.push(['牺牲全部 '+count+' 名士兵，复活主厂<small>恢复 '+Math.ceil(hp).toLocaleString()+' 血 · '+(tribes?'继续远征':'继续第 '+s.wave+' 波')+'</small>',()=>{
   if(!battle.rescue())return;
   close();toast('主厂复活 · 当前生命 '+Math.ceil(s.base.hp).toLocaleString());
 },'project gold']);
 const info=count?'主副厂的士兵全部牺牲，巡洋舰保留。超出上限的生命会提高本局主厂上限。':'没有存活的士兵，无法复活主厂。';
 card('主厂失守','<p>'+(tribes?'远征':'第 '+s.wave+' 波')+' · 击败 '+s.kills+' 名外星人</p><p>'+info+'</p>',actions);
}
function init(raw){
 battle=siege(raw);({s,d}=battle);site.bind(d,0,anchor,0);close();cancel();
 if(ended())result();else if(raw)pause();else if(tribes)tribes.intro();else if(fortress)maps();
}
function chooseBomb(i){
 if(s.phase!=='fight'||!d.novaStock[i]){toast('请在兵工厂内生产，迎战期间才能使用');return;}
 stopPointer();cancel();bomb=i;fire=false;
}
function point(){
 const p=view.pick(px,py);
 aim=p;
 if(!p){cursor.set(0,-50,0);return;}
 cursor.set(Math.round(p.x*2)/2,0,Math.round(p.z*2)/2);
}
const combatInput=()=>!blocked()&&!ended()&&branchPlan<0&&placing<0&&bomb<0;
stage.onpointermove=e=>{
 if(drag&&drag.id===e.pointerId&&combatInput()&&(e.buttons&1)){
   view.turn((e.clientX-drag.x)*.006,(e.clientY-drag.y)*.004);
   drag.x=e.clientX;drag.y=e.clientY;
 }
 px=e.clientX;py=e.clientY;
};
stage.onpointerdown=e=>{
 if(blocked()||ended())return;
 if(combatInput()){
   if(e.button!==0&&e.button!==2)return;
   activePointer=e.pointerId;stage.setPointerCapture(e.pointerId);
   if(e.button===0)drag={id:e.pointerId,x:e.clientX,y:e.clientY};
   else fire=true;
   return;
 }
 if(e.button!==0)return;
 px=e.clientX;py=e.clientY;point();
 if(branchPlan>=0){
   if(!aim){toast('请点击战场地面');return;}
   const error=battle.deploy(cursor.x,cursor.z,branchPlan);
   if(error){toast(error);return;}
   toast(branchPlan?'副厂已搬迁，保留生产进度':'副厂建成，点击「副工厂」单独配装');
   cancel();save();return;
 }
 if((placing>=0||bomb>=0)&&!aim){toast('请瞄准战场地面');return;}
 if(placing>=0){
   site.interact();
   if(d.plants[placing]){placing=-1;save();}
   else toast('请选择己方空地，避开门口和已有设备');
   return;
 }
 if(bomb>=0){
   if(battle.nova(bomb,aim)){
     effects.push(novaFX(view.scene,aim,novas[bomb].radius,bomb===1));save();
   }
   bomb=-1;return;
 }
};
// Mouse events also report a second button while the first is held.
stage.onmousedown=e=>{
 if(!combatInput()||(!drag&&!fire))return;
 if(e.button===2)fire=true;
 if(e.button===0&&!drag)drag={id:activePointer,x:e.clientX,y:e.clientY};
};
window.addEventListener('mouseup',e=>{
 if(e.button===0)drag=null;
 if(e.button===2)fire=false;
});
stage.oncontextmenu=e=>e.preventDefault();
window.onpointerup=window.onpointercancel=stopPointer;
window.addEventListener('blur',release);
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||ended())return;
 if(s.realm?.visit&&e.code==='KeyF'){if(!blocked())leaveVillage();return;}
 if(s.realm?.visit&&e.code==='KeyT'&&!e.repeat){talk();return;}
 if(s.realm?.visit&&e.code==='KeyG')return;
 if(e.code==='Escape'||e.code==='KeyF'&&!e.repeat){
   if(blocked())close();else if(branchPlan>=0||placing>=0||bomb>=0)cancel();else if(e.code==='Escape')pause();else panel();
   return;
 }
 if(blocked())return;
 if(e.code==='Space')e.preventDefault();
 keys.add(e.code);
 if(e.repeat)return;
 if(wide&&e.code==='KeyX'&&!s.realm?.visit&&combatInput())tribes.interact();
 if(e.code==='KeyG')chooseBomb(e.shiftKey?1:0);
 if(e.code==='KeyB')cancel();
 if(e.code==='KeyR')view.reset();
};
window.onkeyup=e=>keys.delete(e.code);
window.onpagehide=save;
document.onvisibilitychange=()=>{if(document.hidden){save();release();if(!blocked())pause();}};
$('next').onclick=()=>{battle.start();save();};
$('rate').onclick=()=>{speed=speed===1?2:1;$('rate').textContent=speed+'×';};
$('pause').onclick=pause;$('help').onclick=help;$('first').onclick=()=>plan(shops.length);
$('repairs').onclick=repairs;
$('branches').onclick=branches;
$('factory').onclick=()=>panel();$('devices').onclick=()=>panel(1);
$('dock').onclick=dock;$('crystal').onclick=()=>chooseBomb(0);$('galaxy').onclick=()=>chooseBomb(1);
function hud(){
 const first=!d.plants[shops.length],prep=s.phase==='prep',p=profile(d.tier,d.mask);
 const lack=missing(d,p.cost),reason=processing(d,p)||powerShortage(d,p)||(lack.length?'缺 '+lack.map(k=>parts[k]).join('、'):'');
 const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v;};
 const emperor=s.enemies.find(u=>u.sovereign)||s.enemies.find(u=>u.emperor),pulse=s.strikes.find(p=>p.ring);
 text('stat',(emperor?(emperor.sovereign?'万星主宰 ':'噬星帝皇 ')+Math.ceil(emperor.hp).toLocaleString()+' · ':'')+'第 '+(s.wave+Number(prep))+' 波 ∞　 ·　主厂 '+Math.ceil(s.base.hp)+'　 ·　我 '+Math.ceil(s.hero.hp)+' 无限复活　 ·　友军 '+s.friends.length+'　 ·　敌军 '+(s.left+s.enemies.length));
 text('repairs',s.friends.some(t=>t.repairing)?'维修中 · 撤回':'修主厂');
 text('branches','副工厂 · '+s.branches.length);
 text('line',(s.divisions?'分裂累计　'+(s.divisions[4]?'帝皇 '+s.divisions[4]+' · ':'')+'巨神 '+s.divisions[3]+' · 母舰 '+s.divisions[2]+' · 重甲 '+s.divisions[1]+' · 普通 '+s.divisions[0]+'　｜　':'')+'主厂 '+ammo[d.tier][0]+'　'+(d.paused?'已暂停':reason||(1.5-d.progress).toFixed(1)+' 秒出兵')+'　 |　钢 '+d.stock[3]+'　能量块 '+d.stock[10]+'　回收点 '+d.credits+'（守住 +'+waveReward(s.wave+Number(prep))+'）　击败 '+s.kills);
 text('hint',pulse?'噬星脉冲 · 离开紫色环带！ '+pulse.time.toFixed(1)+' 秒':s.strikes.length?(s.strikes.some(p=>p.cross)?'斜向躲开金色十字，避开红圈！ ':'母舰轰炸 · 快躲开红圈！ ')+s.strikes[0].time.toFixed(1)+' 秒':branchPlan>=0?(branchPlan?'移动副厂 '+branchPlan:'建造副厂')+' · 左键点绿色空地 · B 取消':placing>=0?facilities[placing][0]+' · 左键点绿色空地建造，B 取消':bomb>=0?novas[bomb].name+' · 点选落点，B 取消':s.base.hp<s.base.max&&distance(s.hero,s.base)<=5?(keys.has('KeyT')?'正在维修主厂 · 每秒 +90':'按住 T 维修主厂 · 或点击「修主厂」派兵'):first?'先点下方「放一级压弹机」 · 左键拖动转视角':prep?'下一波 '+(7+3*(s.wave+1))+' 名敌军'+((s.wave+1)%100===0?'（万星主宰＋帝皇＋巨神＋母舰）':(s.wave+1)%50===0?'（噬星帝皇＋裂星巨神＋母舰）':(s.wave+1)%5?'':(s.wave+1)%10?'（含母舰）':'（母舰＋裂星巨神）')+' · F 管理':'WASD 移动 · 左键拖动转视角 · 右键射击 · 空格自动 · F 管理');
 text('next','迎战第 '+(s.wave+1)+' 波 · '+Math.max(0,Math.ceil(s.delay))+' 秒');
 $('first').hidden=!first;$('next').hidden=!prep;
 text('crystal','光晶 × '+d.novaStock[0]);text('galaxy','星核 × '+d.novaStock[1]);
 if(tribes)tribes.hud(text,placing>=0||branchPlan>=0||bomb>=0);
}
let last=performance.now();
function frame(now){
 const dt=Math.min(.1,(now-last)/1000)*speed;last=now;
 const v=s.realm?.visit;
 document.body.classList.toggle('visiting',!!v);
 if(v){
   const c=s.realm.clans[v.id],t=blocked()||document.hidden?0:dt;
   view.turn((Number(keys.has('KeyE'))-Number(keys.has('KeyQ')))*t*2.4/speed,0);
   const dx=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),dz=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
   const a=Math.cos(view.yaw),b=Math.sin(view.yaw);
   const ally=c.ally,hits=c.friendlyHits;
   const result=drawVillage(s,{x:dx*a-dz*b,z:dx*b+dz*a,yaw:view.yaw,fire,auto:keys.has('Space')},t,toast);
   $('stat').textContent=c.name+' · '+(c.ally?'友好':'敌对')+' · 生命 '+Math.ceil(s.hero.hp);
   $('hint').textContent=v.fighting?'居民正在反击':(c.ally?'误伤 '+(c.friendlyHits||0)+'/3 · '+(c.friendlyHits===2?'再打中一次就结仇！':'第三次命中会结仇'):'临时停战 · 伤人会遭反击')+' · 信任 '+c.trust+' · '+(nearby(s).length?'按 T 交谈':'靠近居民按 T 交谈');
   $('line').textContent='WASD 移动 · 左键转向 · 右键射击 · 空格攻击最近的人 · F 离开';
   $('sight').hidden=blocked();
   elapsed+=t;
   if(result){leaveVillage();toast('你被击倒，已返回河谷');}
   else if(ally!==c.ally||hits!==c.friendlyHits||elapsed>2){save();elapsed=0;}
   requestAnimationFrame(frame);return;
 }
 if(!blocked()&&!document.hidden&&!ended()){
   view.turn((Number(keys.has('KeyE'))-Number(keys.has('KeyQ')))*dt*2.4/speed,0);
   const dx=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),dz=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
   const a=Math.cos(view.yaw),b=Math.sin(view.yaw);
   const input={x:dx*a-dz*b,z:dx*b+dz*a,yaw:view.yaw,fire:fire||keys.has('Space'),aim:fire?view.aimAt(innerWidth/2,innerHeight/2,s.enemies):null};
   input.repair=keys.has('KeyT')&&combatInput();
   if(tribes){input.mine=keys.has('KeyX')&&combatInput();tribes.walk(input,dt);}
   battle.step(dt,input);
   for(const e of battle.events)if(e.type==='note')toast(e.text);else view.effect(e);
   battle.events.length=0;
   if(s.realm?.won){
     save();release();location.replace('./?v=forge-72&victory='+(wide?'frontier':'tribes'));return;
   }
   if(ended()){save();result();}
   elapsed+=dt;if(elapsed>2){save();elapsed=0;}
 }
 const t=blocked()?0:dt;
 view.follow(s.hero,placing>=0||branchPlan>=0);
 if(placing>=0||branchPlan>=0)point();
 if(branchPlan>=0){
   if(branchPlan&&!battle.line(branchPlan))cancel();
   else{
     footprint.visible=!!aim;
     footprint.position.set(cursor.x,.16,cursor.z);
     footprint.material.color.setHex(battle.siteError(cursor.x,cursor.z,branchPlan)?0xff414f:0x43ffd4);
   }
 }
 site.frame(t,s.time,!d.paused&&d.magazines[d.tier]>0);
 for(let i=effects.length-1;i>=0;i--){
   const fx=effects[i];if(!fx.frame(fx.age+=dt)){
     fx.group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose();}});
     fx.group.removeFromParent();effects.splice(i,1);
   }
 }
 $('sight').hidden=!combatInput();stage.style.cursor=drag?'grabbing':'crosshair';
 hud();view.render(s,t);requestAnimationFrame(frame);
}
const previous=JSON.parse(localStorage.getItem(key)||'null');
if(previous?.realm?.won){
 try{localStorage.setItem(key+'-victory',JSON.stringify(previous));}catch{toast('胜局存档空间不足');}
}
init(previous?.realm?.won?null:previous);requestAnimationFrame(frame);