import {items,road,last,fresh,allowed,place,sell,cost,upgrade,reach,tick,start} from './defense-state.js';
import {field} from './defense-art.js';
import {modeRules} from './game-settings.js';
const $=id=>document.getElementById(id),board=$('board'),view=field(board),modal=$('modal'),rules=modeRules(),key='alien-defense-v1';
let s=fresh(),chosen=4,focus=null,hover=null,timer,elapsed=0;
try{s=JSON.parse(localStorage.getItem(key))||s;}catch{}
function notify(msg){clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=msg;timer=setTimeout(()=>$('notice').hidden=true,2200);}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{notify('本地存档空间不足')}}
function button(parent,title,fn){
 const el=document.createElement('button');el.innerHTML=title;el.onclick=fn;parent.append(el);return el;
}
const buttons=items.map(([name,price],i)=>{
 const el=button($(i<4?'traps':'towers'),name+'<span>◆ '+price+'</span>',()=>pick(i));
 el.style.setProperty('--c','#'+items[i][6].toString(16).padStart(6,'0'));return el;
});
function pick(i,b=null){
 chosen=i;focus=b;hover=null;
 buttons.forEach((el,j)=>el.classList.toggle('on',i===j&&!b));
 const t=items[i],lv=b?.lv||1;
 $('tools').replaceChildren();
 $('info').innerHTML='<strong>'+t[0]+'　Lv.'+lv+'</strong><br>'+t[2]+'<br>伤害 '+Math.round(t[4]*1.75**(lv-1)*rules.damage)+'　间隔 '+(t[3]*(1-.055*(lv-1))).toFixed(2)+' 秒'+(i>=4?'<br>射程 '+reach({type:i,lv}).toFixed(1)+' 格':'');
 if(b){
 if(lv<5)button($('tools'),'升级 ◆ '+cost(b),()=>{if(!upgrade(s,b))return notify('资金不足');save();pick(i,b)});
 button($('tools'),'回收 +'+Math.floor(.75*b.spent),()=>{sell(s,b);save();pick(i)});
 button($('tools'),'完成',()=>pick(i));
 }
 $('hint').textContent=b?'选中设施 · 可升级到 5 级或按 75% 回收':i<4?'点击橙色道路布置机关 · 点击已有设施管理':'点击蓝色地块建塔 · 红门出敌，保护青色核心';
}
function preview(e){
 const {x,z}=view.pick(e);
 if(x<0||x>14||z<0||z>8)return null;
 return {x,z,type:chosen,lv:1,ok:allowed(s,x,z,chosen)&&s.coins>=items[chosen][1]};
}
board.onpointermove=e=>hover=preview(e);
board.onpointerleave=()=>hover=null;
board.onclick=e=>{
 if(modal.open||!s.hp)return;
 const p=preview(e);if(!p)return;
 const {x,z}=p,b=s.builds.find(a=>a.x===x&&a.z===z);
 if(b)return pick(b.type,b);
 if(focus){pick(chosen);return;}
 if([0,last].includes(road(x,z)))return notify('入口和核心不能建造');
 if(!allowed(s,x,z,chosen))return notify(chosen<4?'机关只能放在橙色道路上':'防御塔只能建在蓝色地块上');
 if(!place(s,x,z,chosen))return notify('还差 '+(items[chosen][1]-s.coins)+' 资金');
 hover=null;save();
};
function dialog(title,desc,actions){
 hover=null;modal.innerHTML='<h2>'+title+'</h2><p>'+desc+'</p>';
 for(const [name,fn] of actions)button(modal,name,fn);
 if(!modal.open)modal.showModal();
}
function reset(){s=fresh();save();pick(4);modal.close();}
function pause(){
 save();
 if(!s.hp)return dialog('核心失守','第 '+s.wave+' 波 · 共击败 '+s.kills+' 名敌人',[['重新布防',reset],['回主页',()=>location.assign('./')]]);
 dialog('战场暂停','进度已保存，可随时回来继续。',[['继续',()=>modal.close()],['重新布防',()=>dialog('清空本局？','只会重置机关塔防。',[['取消',pause],['确认重开',reset]])]]);
}
modal.oncancel=e=>{if(!s.hp)e.preventDefault()};
$('pause').onclick=pause;
$('help').onclick=()=>dialog('守住折星峡谷','从 320 资金开始，先选一座塔，再点蓝色地块建造。橙色道路用来放机关，入口和核心不能建造。<br><br>试试把冰阵放在地雷附近，下游再放回弹板，让敌人重复踩机关。所有机关自动重新装填。<br><br>红门出敌，每 5 波有首领。漏掉普通敌人扣 1 点核心，重甲扣 3 点，首领扣 8 点。击败敌人和守住每波都能赚资金。波次无上限。',[['返回战场',()=>modal.close()]]);
$('start').onclick=()=>{
 if(!s.builds.length)return notify('请先建造至少一个机关或防御塔');
 start(s);save();if(s.wave%5===0)notify('首领会随最后一批敌人出现');
};
window.onpagehide=save;
document.onvisibilitychange=()=>{if(document.hidden){save();if(s.live&&!modal.open)pause();}};
window.onkeydown=e=>{if(e.key==='Escape'&&!modal.open){e.preventDefault();if(focus)pick(chosen);else pause();}};
$('map').textContent='折星峡谷　/　'+rules.name;
pick(4);if(s.live||!s.hp)pause();
let then=performance.now(),prev='';
function frame(now){
 let dt=modal.open?0:Math.min(.1,(now-then)/1000);then=now;
 if(s.live&&dt){
 for(let left=dt;left>0;left-=.025)tick(s,Math.min(.025,left),rules.damage,view.fx);
 elapsed+=dt;
 if(!s.live||!s.hp||elapsed>1){save();elapsed=0;}
 if(!s.hp)pause();else if(!s.live)notify('第 '+s.wave+' 波守住了！资金 +'+(65+s.wave*5));
 }
 const wave=s.wave+Number(!s.live);
 const status=[s.hp,s.coins,wave,s.live,s.kills,s.left+s.units.length].join('/');
 if(status!==prev){
 prev=status;
 $('wave').textContent='第 '+wave+' 波'+(wave%5?'':' · 首领');
 $('money').textContent='◆ '+s.coins;
 $('hp').textContent='核心 '+s.hp+'/20';
 $('stats').textContent='击败 '+s.kills+(s.live?'　剩余 '+(s.left+s.units.length):'');
 $('start').disabled=s.live;$('start').textContent=s.live?'迎战中':'迎战第 '+wave+' 波';
 }
 view.render(s,dt,focus?null:hover,focus||(hover?.ok?hover:null));
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
