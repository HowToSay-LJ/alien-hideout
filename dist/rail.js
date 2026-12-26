import {cars,fresh,price,fit,repair,switchTrack,depart,tick,blast,pulse} from './rail-state.js?v=2';
import {sceneFor} from './rail-art.js?v=2';
import {modeRules} from './game-settings.js';
const $=id=>document.getElementById(id),board=$('board'),view=sceneFor(board),key='alien-rail-v1',rules=modeRules(),modal=$('modal');
let s=fresh(),active=1,watch=0,mouse=null,elapsed=0,timer;
try{s=JSON.parse(localStorage.getItem(key))||s;}catch{}
function note(str){$('note').hidden=false;$('note').textContent=str;clearTimeout(timer);timer=setTimeout(()=>$('note').hidden=true,2600);}
function save(){try{localStorage.setItem(key,JSON.stringify(s));}catch{note('存档空间不足');}}
function button(parent,label,fn){
 const x=document.createElement('button');x.innerHTML=label;x.onclick=fn;parent.append(x);return x;
}
function dialog(title,desc,actions){
 modal.innerHTML='<h2>'+title+'</h2><p>'+desc+'</p>';
 for(const [label,fn] of actions)button(modal,label,fn);
 if(!modal.open)modal.showModal();
}
function restart(){
 dialog('重新启程？','只会重置这列车的进度。',[['取消',pause],['确认重开',()=>{s=fresh();active=1;watch=0;modal.close();menu();save();}]]);
}
function pause(){
 save();
 if(s.phase==='lost')return dialog('列车失守','抵达 '+(s.stage-1)+' 站，击败 '+s.kills+' 名外星人。',[['重新启程',restart],['返回主页',()=>location.assign('./')]]);
 dialog('列车暂停','当前行程已经保存。',[['继续',()=>modal.close()],['重新启程',restart]]);
}
modal.oncancel=e=>{if(s.phase==='lost')e.preventDefault();};
$('mode').textContent='裂谷线　/　'+rules.name;
$('pause').onclick=pause;
$('help').onclick=()=>dialog('星轨护送战','车站内点击「追加车厢」，再选装备，零件足够就能一直往后挂。长列车可以拖动滑条或按 A / D 切换视角。点已有车厢可升级到 5 级或换装。全车共用 500 点装甲。<br><br>发车后 6 秒内按 W 选上轨补装甲，按 S 选下轨拿零件并迎战伏兵。经过补给箱自动领取。<br><br>炮塔自动开火。点击敌群用主炮轰击，或按空格自动瞄准。按 E 震退敌人并减速 3 秒。<br><br>每 5 站遭遇首领。到站清场后才能整备，击败敌人和到站都奖励零件。独立自动存档。',[['知道了',()=>modal.close()]]);
function follow(n){
 watch=Math.max(0,Math.min(s.train.length,n));mouse=null;
 if(s.phase==='dock'){active=Math.max(0,watch-1);menu();}
}
$('seek').oninput=e=>follow(Number(e.target.value));
$('prev').onclick=()=>follow(watch-1);$('nextCar').onclick=()=>follow(watch+1);
$('front').onclick=()=>follow(0);$('tail').onclick=()=>follow(s.train.length);
$('enemy').onclick=()=>{const u=s.units.find(v=>v.kind==='boss')||s.units[0];if(u)follow(Math.round((5-u.x)/2.55));};
function menu(){
 $('viewbar').hidden=s.train.length<=6;
 $('seek').max=s.train.length;
 $('enemy').hidden=s.phase!=='run';
 const dock=s.phase==='dock';$('dock').hidden=!dock;$('fight').hidden=dock;
 if(!dock)return;
 active=Math.min(active,s.train.length);
 if(active===s.train.length)watch=s.train.length;
 $('slots').replaceChildren();$('shop').replaceChildren();
 const shown=6,first=Math.max(0,Math.min(active-2,s.train.length-shown));
 for(let i=first;i<Math.min(first+shown,s.train.length);i++){
 const b=s.train[i],el=button($('slots'),(i+1)+' · '+cars[b.type][0]+' Lv.'+b.lv,()=>follow(i+1));
 el.classList.toggle('on',i===active);
 }
 const append=button($('slots'),'＋ 追加车厢',()=>{active=s.train.length;menu();});
 append.className='append'+(active===s.train.length?' on':'');
 const b=s.train[active];
 $('tip').textContent=b?'选择同款升级，换装将替换原设备':'选装备加挂第 '+(active+1)+' 节车厢';
 cars.forEach(([name,n,c,desc],t)=>{
 const same=b?.type===t,cost=same?price(b):n,max=same&&b.lv>=5;
 const apply=()=>{if(fit(s,active,t)){if(!b)active++;menu();save();}};
 const el=button($('shop'),name+'<small>'+desc+'</small><span>'+(max?'已满级':(same?'升级':b?'换装':'安装')+' ◆'+cost)+'</span>',()=>{
 if(!b||same)return apply();
 dialog('确认换装？','用 '+name+' 替换第 '+(active+1)+' 节的 '+cars[b.type][0]+'，旧装备和等级不保留。',[['取消',()=>modal.close()],['换装 ◆'+cost,()=>{modal.close();apply();}]]);
 });
 el.style.setProperty('--c','#'+c.toString(16));el.disabled=max||s.cash<cost;
 });
 $('repair').disabled=s.cash<40||s.hp>=500;
 $('go').textContent='前往第 '+s.stage+' 站 ▶';
}
$('repair').onclick=()=>{repair(s);save();menu();};
$('go').onclick=()=>{watch=0;depart(s);s.route=s.hp>415?1:-1;menu();save();};
function auto(){if(s.phase!=='run')return;const u=s.units.find(u=>u.kind==='boss')||s.units[0];if(u)blast(s,u,rules.damage,view.fx);}
$('blast').onclick=auto;$('pulse').onclick=()=>pulse(s);
$('upper').onclick=()=>switchTrack(s,-1);$('lower').onclick=()=>switchTrack(s,1);
board.onpointermove=e=>mouse=view.pick(e);board.onpointerleave=()=>mouse=null;
board.onclick=e=>{if(!modal.open)blast(s,view.pick(e),rules.damage,view.fx);};
window.onkeydown=e=>{
 if(e.repeat||modal.open)return;
 if(e.code==='Escape'){e.preventDefault();pause();return;}
 if(e.code==='KeyA')follow(watch-1);
 if(e.code==='KeyD')follow(watch+1);
 if(s.phase!=='run')return;
 if(e.code==='KeyW')switchTrack(s,-1);if(e.code==='KeyS')switchTrack(s,1);
 if(e.code==='Space'){e.preventDefault();auto();}
 if(e.code==='KeyE')pulse(s);
};
window.onpagehide=save;
document.onvisibilitychange=()=>{if(document.hidden){save();if(s.phase==='run'&&!modal.open)pause();}};
function label(id,val){if($(id).textContent!==val)$(id).textContent=val;}
function hud(){
 if(!$('viewbar').hidden){
 $('seek').value=watch;label('viewCount',(watch?'第 '+watch+' 节':'车头')+' / 共 '+s.train.length+' 节');
 $('prev').disabled=!watch;$('nextCar').disabled=watch===s.train.length;
 $('enemy').disabled=!s.units.length;
 }
 const run=s.phase==='run',lock=s.p>=30;
 label('journey','第 '+s.stage+' 站'+(s.stage%5===0?' · 首领':''));
 label('money','◆ '+s.cash);
 label('hp','装甲 '+s.hp+'/500'+(s.shield?'　盾 '+s.shield:''));
 $('bar').style.width=(100*s.p/120)+'%';
 label('caption',run?(!lock?'岔路选择剩余 '+Math.ceil((30-s.p)/5)+' 秒':s.p>=120?'到站清场 · 剩余 '+s.units.length+' 名':(s.route<0?'上轨 · 维修线':'下轨 · 矿区线')+'　'+Math.floor(s.p)+' / 120 米　·　点击敌群开炮'):'车站整备　·　自动迎击，点击战场发射主炮　·　击败 '+s.kills);
 if(!run)return;
 for(const [id,r] of [['upper',-1],['lower',1]]){
 $(id).disabled=lock;$(id).classList.toggle('on',s.route===r);
 }
 for(const [id,t,k] of [['blast',s.cd,'空格 · 主炮'],['pulse',s.pulse,'E · 震退']]){
 $(id).disabled=t>0;label(id,k+(t>0?' '+t.toFixed(1)+'s':''));
 }
}
menu();if(s.phase!=='dock')pause();
let last=performance.now();
function frame(now){
 const dt=modal.open?0:Math.min(.1,(now-last)/1000);last=now;
 if(s.phase==='run'&&dt){
 const bonus=s.bonus,boss=s.boss;
 for(let n=dt;n>0;n-=.025)tick(s,Math.min(.025,n),rules.damage,view.fx);
 if(!bonus&&s.bonus)note(s.route<0?'维修完成 · 最多恢复 140 点':'零件 +90 · 伏兵来袭！');
 if(!boss&&s.boss)note('拦截首领出现 · 空格锁定首领');
 elapsed+=dt;if(elapsed>1||s.phase!=='run'){save();elapsed=0;}
 if(s.phase==='lost')pause();
 if(s.phase==='dock'){active=s.train.length;menu();note('安全抵达 · 零件 +'+(80+6*(s.stage-1)));}
 }
 hud();view.render(s,dt,mouse,active,s.train.length>6?watch:0);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
