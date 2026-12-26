import {expandSea,goods,colors,plants,hulls,fresh,construct,improve,toggle,costs,order,power,maxPower,start,step,fire,dash,command,have} from './tide-state.js?v=2';
import {ocean} from './tide-art.js?v=2';
import {modeRules} from './game-settings.js';
const $=id=>document.getElementById(id),view=ocean($('sea'),$('labels'),$('chart')),rules=modeRules(),modal=$('modal'),key='alien-tide-v1';
let s=fresh(),tab=0,index=0,mouse=null,armed=false,time=0,timer;
try{s=JSON.parse(localStorage.getItem(key))||s;}catch{}
expandSea(s);
const keys=new Set(),text=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
function save(){try{localStorage.setItem(key,JSON.stringify(s));}catch{toast('存档空间不足');}}
function toast(v){clearTimeout(timer);$('toast').hidden=false;text($('toast'),v);timer=setTimeout(()=>$('toast').hidden=true,2550);}
function btn(parent,name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;parent.append(b);return b;}
function dialog(title,desc,actions){
 keys.clear();armed=false;modal.innerHTML='<h2>'+title+'</h2><p>'+desc+'</p>';
 for(const [title,fn] of actions)btn(modal,title,fn);
 if(!modal.open)modal.showModal();
}
function reset(){
 dialog('重建母舰？','本局舰队与物资会清空。其他玩法的存档不受影响。',[['取消',pause],['确认重建',()=>{s=fresh();index=0;modal.close();menu(0);save();}]]);
}
function pause(){
 save();
 if(s.phase==='lost')return dialog('母舰沉没','第 '+s.wave+' 波 · 击沉 '+s.kills+' 艘敌舰',[['重建母舰',reset],['返回主页',()=>location.assign('./')]]);
 dialog('海战暂停','第 '+s.wave+' 波 · 已击沉 '+s.kills+' 艘敌舰，进度已保存。',[['继续',()=>modal.close()],['重新开始',reset]]);
}
modal.oncancel=e=>{if(s.phase==='lost')e.preventDefault();};
$('help').onclick=()=>dialog('潮汐船坞 · 航海指南','<b>第一步</b>　点击开始整备。两艘打捞艇自动搬货，熔炼炉把废铁制成钢板，船台默认连续生产快炮艇。点击物资箱指定优先打捞，金色血条代表正在返航。<br><br><b>扩建</b>　去加工建电路台、鱼雷厂，再造雷击舰。设备和每座船台都耗电。缺电就停机，或到母舰改装建发电机。切换舰种不取消正在建造的船。<br><br><b>海战</b>　M 切换全图，滚轮缩放，点击右上角雷达远航。白点是母舰，红点是敌人，蓝点和金点是物资。点击海面或 WASD 航行，点敌舰集火。F 后点海面炮击，空格自动瞄准，Shift 加速两秒。敌人会劫走物资，击沉后可打捞。每五波的裂海巨鲸会轰炸红圈。守住后舰队保留，补给 12 废铁、5 蓝晶和 2 钢板。',[['知道了',()=>modal.close()]]);
$('pause').onclick=pause;
const format=c=>Object.entries(c).map(([i,n])=>goods[i]+n).join(' ');
const lack=c=>Object.entries(c).filter(([i,n])=>s.stock[i]<n).map(([i,n])=>goods[i]+(n-s.stock[i])).join(' ');
const upgrades=[['发电机','永久增加 3 电力'],['扩建船台','同时多造一艘，常占 1 电'],['装甲龙骨','装甲上限与当前值 +350'],['火控中枢','全舰武器伤害 +25% 基础值'],['紧急维修','恢复 240 点母舰装甲']];
let cards=[];
function menu(i){
 tab=i;cards=[];$('panel').replaceChildren();
 ['ships','factory','upgrade'].forEach((id,j)=>$(id).classList.toggle('on',i===j));
 $('slip').hidden=$('auto').hidden=!!i;
 $('slip').replaceChildren();
 s.slips.forEach((_,j)=>$('slip').add(new Option('船台 '+(j+1),j)));$('slip').value=index;
 const list=[hulls,plants,upgrades][i];
 list.forEach(([name],j)=>{
 const a=document.createElement('article');a.innerHTML='<b></b><small></small><span></span><div></div>';
 $('panel').append(a);const [title,desc,cost,row]=a.children;
 title.textContent=name;
 desc.textContent=i===0?hulls[j][8]+' · '+hulls[j][2]+'秒':i===2?upgrades[j][1]:j===4?'每秒回盾 14，上限 180':format(plants[j][2])+' → '+goods[plants[j][3]]+plants[j][4]+' / '+plants[j][5]+'秒';
 const action=btn(row,['生产','建造','改装'][i],()=>{
 if(!i){order(s,index,j);toast('船台 '+(index+1)+' 连续生产'+name);}
 else if(i===1){
 const p=s.plants[j];
 if(p.on&&power(s)+plants[j][6]>maxPower(s))return toast('扩建前请先腾出 '+plants[j][6]+' 电力');
 if(!construct(s,j))return toast('还缺 '+lack(plants[j][1]));
 toast(name+(p.on?'已开机':'已建好，供电不足，暂时停机'));
 }else{
 if(!improve(s,j))return toast(lack(costs(s)[j])?'还缺 '+lack(costs(s)[j]):j===4?'母舰已满血':'请先腾出 1 电力');
 if(j===1){index=s.slips.length-1;menu(0);}
 toast(name+'完成');
 }
 save();
 });
 const toggleBtn=i===1?btn(row,'开机',()=>{if(!toggle(s,j))toast('电力不足，先停其他设备或扩建发电机');save();}):null;
 cards.push({a,title,cost,action,toggleBtn});
 });
}
$('slip').onchange=()=>index=Number($('slip').value);
$('auto').onclick=()=>{const d=s.slips[index];d.auto=!d.auto;save();};
['ships','factory','upgrade'].forEach((id,i)=>$(id).onclick=()=>menu(i));
['guard','chase','escort'].forEach((id,i)=>$(id).onclick=()=>{s.stance=i;s.focus=0;});
$('start').onclick=()=>{if(!s.started)s.started=true;else start(s);save();};
function aim(){if(!s.blast)armed=!armed;}
$('fire').onclick=aim;$('dash').onclick=()=>dash(s);
function mapMode(){view.toggleMap();mouse=null;text($('mapKey'),view.overview?'跟随 M':'全图 M');}
 $('mapKey').onclick=mapMode;
 $('chart').onclick=e=>{s.goal=view.radarPoint(e);armed=false;toast('远航目标已设定 · WASD 可随时接管');};
 $('sea').onwheel=e=>{e.preventDefault();view.zoomBy(Math.sign(e.deltaY)*.16);text($('mapKey'),'全图 M');mouse=e;};
 $('sea').onpointermove=e=>mouse=e;
$('sea').onpointerleave=()=>mouse=null;
$('sea').onclick=e=>{
 const p=view.pick(e);
 if(armed){fire(s,p,rules.damage,view.fx);armed=false;return;}
 const msg=command(s,p);if(msg)toast(msg);
};
window.onkeydown=e=>{
 if(modal.open||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Space')e.preventDefault();
 if(e.repeat)return;
 keys.add(e.code);
 if(e.code==='Escape'){e.preventDefault();if(armed)armed=false;else pause();}
 if(e.code==='KeyM')mapMode();
 if(e.code==='KeyF')aim();
 if(e.key==='Shift')dash(s);
 if(e.code==='Space'&&s.enemies.length){fire(s,s.enemies.find(e=>e.id===s.focus||e.boss)||s.enemies[0],rules.damage,view.fx);armed=false;}
};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>keys.clear();
window.onpagehide=save;
document.onvisibilitychange=()=>{if(document.hidden){save();if(s.started&&!modal.open)pause();}};
$('mode').textContent='沉星海域　/　'+rules.name;
const stocks=goods.map((name,i)=>{
 const el=document.createElement('span');el.style.color=colors[i];el.textContent=name;const n=document.createElement('strong');el.append(n);$('stock').append(el);return n;
});
function hud(){
 stocks.forEach((el,i)=>text(el,String(s.stock[i])));
 text($('hp'),'装甲 '+Math.ceil(s.base.hp)+'/'+s.base.max+(s.shield?' · 盾 '+Math.floor(s.shield):''));
 text($('wave'),'第 '+s.wave+' 波'+(s.wave%5===0?' · 巨鲸':'')+(s.phase==='prep'?' · '+Math.ceil(s.timer)+'秒':''));
 text($('energy'),'电力 '+power(s)+'/'+maxPower(s));
 text($('start'),!s.started?'开始整备':s.phase==='prep'?'提前迎战':'敌舰 '+(s.enemies.length+s.left));
 $('start').disabled=s.phase!=='prep';
 text($('army'),'舰队 '+s.fleet.length+' · 打捞艇 '+s.fleet.filter(u=>!u.type).length+' · 击沉 '+s.kills);
 ['guard','chase','escort'].forEach((id,i)=>$(id).classList.toggle('on',s.stance===i));
 $('fire').disabled=s.blast>0;$('dash').disabled=s.boost>0;
 text($('fire'),s.blast?'主炮 '+s.blast.toFixed(1):armed?'取消瞄准':'主炮 F');
 text($('dash'),s.boost?'冲刺 '+s.boost.toFixed(1):'冲刺 Shift');
 text($('tips'),!s.started?'点击「开始整备」出航 · M 全图 · 滚轮缩放 · 点击雷达远航':armed?'点击海面发射主炮':s.strikes.length?'裂海巨鲸锁定！驶离红圈，Shift 加速':s.fleet.some(u=>u.type===2)&&!s.stock[5]?'雷击舰缺鱼雷 · 在加工栏启动鱼雷厂':'点击航行 · 点箱子优先打捞 · 点敌舰集火 · 空格开炮');
 const d=s.slips[index],p=s.plants;
 text($('line'),tab===1?'设备自动加工 · 停机保留进度':tab===2?'船台 '+s.slips.length+' · 发电机 '+s.generators+' · 火控 '+s.guns:d.work!==null?hulls[d.work][0]+' '+d.time.toFixed(1)+'秒 → '+(d.auto?hulls[d.type][0]:'停单'):!d.auto?'已停单':hulls[d.type][0]+' · '+(lack(hulls[d.type][1])?'缺 '+lack(hulls[d.type][1]):'待生产'));
 text($('auto'),d.auto?'停止接单':'恢复生产');
 cards.forEach(({a,cost,title,action,toggleBtn},j)=>{
 const c=tab===2?costs(s)[j]:tab?plants[j][1]:hulls[j][1];
 text(cost,format(c));cost.style.color=have(s,c)?'#91eed2':'#ffca89';
 if(!tab){
 text(title,hulls[j][0]+' ×'+s.fleet.filter(u=>u.type===j).length);
 const selected=d.type===j&&d.auto;
 text(action,selected?'连续生产中':'切换生产');a.classList.toggle('chosen',selected);
 }else if(tab===1){
 const v=p[j];
 text(title,plants[j][0]+' ×'+v.count+' · '+plants[j][6]+'电/台');
 text(action,v.count?'扩建':'建造');toggleBtn.hidden=!v.count;text(toggleBtn,v.on?'停机':'开机');
 a.classList.toggle('chosen',v.on);
 if(v.on&&j!==4&&v.jobs.some(n=>n>0))text(action,'扩建 '+Math.max(...v.jobs).toFixed(1)+'s');
 }
 });
}
let then=performance.now(),hudTimer=0;
function frame(now){
 const dt=modal.open?0:Math.min(.1,(now-then)/1000);then=now;
 if(dt&&s.started&&s.phase!=='lost'){
 const prev=s.wave;
 const input={x:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),z:Number(keys.has('KeyS'))-Number(keys.has('KeyW'))};
 for(let t=dt;t>0;t-=.04)step(s,Math.min(t,.04),input,rules.damage,view.fx);
 if(s.wave!==prev)toast('守住第 '+prev+' 波 · 补给已入库');
 if(s.phase==='lost')pause();
 if((time+=dt)>1){save();time=0;}
 }
 if((hudTimer-=dt)<=0||!s.started){hud();hudTimer=.11;}
 view.render(s,dt,mouse?view.pick(mouse):null,armed);requestAnimationFrame(frame);
}
menu(0);hud();if(s.started)pause();requestAnimationFrame(frame);
