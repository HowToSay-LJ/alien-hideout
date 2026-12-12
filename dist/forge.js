import {types,axes,tunable,byCount,rainStock,used,stats,reachOf,usesLeft,addPoints,beginTest,press,emptyPoints,performanceScore} from './forge-state.js';
import {readForgeWallet,finishForge,equipItem} from './forge-store.js';
import {workshop,icon,patternIcon} from './forge-art.js';
const $=id=>document.getElementById(id),text=(id,s)=>$(id).textContent=s;
const price=n=>n.toLocaleString('zh-CN'),time=ms=>(ms/1000).toFixed(2);
const draftKey='alien-hideout:forge-draft';
const requested=new URLSearchParams(location.search).get('kind');
let kind=Object.hasOwn(types,requested)?requested:'sword',phase='intro',test,draft,busy=false,frame;
const axisNames={copies:'击败时分身',power:'攻击力',speed:'攻速',life:'耐久',range:'攻击范围'};
const axisName=k=>byCount(kind)&&k==='life'?'数量':kind==='rain'&&k==='range'?'碎裂半径':axisNames[k];
const unit=k=>k==='copies'?' 个':byCount(kind)&&k==='life'?(kind==='rain'?' 次':' 把'):k==='speed'?' / 秒':k==='range'?' 米':'';
const name=k=>types[k].title+' · '+types[k].name;
function report(msg=''){text('message',msg);$('message').hidden=!msg;}
function renderStats(v){
 return '<div class="stats">'+(kind==='mirror'?tunable(kind):axes).map(k=>'<div>'+axisName(k)+'<b>'+v[k]+unit(k)+'</b></div>').join('')+'</div>';
}
function show(section){
 cancelAnimationFrame(frame);phase=section;document.body.dataset.phase=phase;report();
 for(const item of ['intro','test','tune','done'])$(item).hidden=section!==item;
 for(const b of $('types').children){
   b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
   b.disabled=section==='test'||section==='tune';
 }
 $('back').textContent=section==='test'?'放弃本次挑战 ↗':'返回普通关 ↗';
 if(innerWidth<=740&&section!=='intro')$(section).scrollIntoView({block:'center'});
}
const descriptions={
 mirror:['自动寻访 · 连锁分身','自动攻击本层访客。你和镜像每击败一位，都会分出新的持剑镜像。每次攻击消耗 1 点共享耐久。'],
 rain:['天降十剑 · 提前标记','朝天抛出 10 把剑，标出 10 个随机落点。10 秒后碎裂，每把造成 5 点伤害，重叠可叠加。'],
 throw:['向前投掷 · 穿墙穿箱','飞行中逐渐下坠，穿过墙和箱子，命中第一只访客后消失。'],
 thrust:['正前方直刺','只命中直线上最近的一位访客。'],
 sweep:['前方半圆 · 180°','从正左扫到正右，身后的访客不受影响。'],
 spin:['全周回旋 · 360°','一次扫过身边一整圈，前后左右都能命中。']
};
function choose(k){
 kind=k;
 const throwing=kind==='comet';
 text('scopeNote','看到几，就点几。答对 10 次获得 10～100 点，可分配给攻击力、攻速、'+(throwing?'数量':'耐久')+'和攻击范围。');
 text('pointNote','每次花 1 点。攻击力或攻速加基础值的 1%，'+(throwing?'数量加 1 把，攻击范围加 0.5 米。':'耐久加 9，攻击范围加 0.05 米。')+'+10 可批量分配。');
 text('equipNote','普通关的第一和第三人称探索都能使用。'+(throwing?'左键向前投掷，可穿过墙和箱子。每次消耗 1 把，投空也算。按 J 切回狙击就能点击拾取补给箱。':'按住左键连续攻击。每次挥动消耗 1 耐久，归零时武器碎裂并消失。'));
 if(kind==='rain'){
   text('scopeNote','答对 10 次得 1～50 点，可加数量、攻速、碎裂半径。武器库不限件数，每件单独计次。');
   text('pointNote','每点可加 1 次、增加基础攻速的 1%，或让每把剑的碎裂半径增加 0.1 米。每把固定 5 点伤害。');
   text('equipNote','在普通关探索时点左键，一次升空 10 把。金色光圈标出落点和碎裂范围，10 秒后落地。已放入武器库，可继续锻造。');
 }
 if(kind==='mirror'){
   text('scopeNote','答对 10 次得 10～100 点，可提升攻击力、攻速、耐久和每次击败产生的分身数量。');
   text('pointNote','每点任选一项，攻击力 +1、攻速 +0.01 次/秒、耐久 +9 或每次分身 +1 个。所有分身继承镜像剑属性。');
   text('equipNote','进入普通关探索自动启动，按 J 切回狙击暂停。分身跟随本关进度，重新挑战时从本体开始。耐久用完，镜像剑和分身一起消失。');
 }
 text('scoreCap','4 秒内全对得 '+(kind==='rain'?50:100)+' 点。');
 text('name',name(kind));text('tag',types[kind].tag);
 const {pattern,color}=types[kind],[title,detail]=descriptions[pattern];
 $('pattern').style.color=color;
 $('pattern').innerHTML=patternIcon(pattern)+'<div><b>'+title+'</b><span>'+detail+'</span></div>';
 $('art').innerHTML=workshop(kind);$('specs').innerHTML=renderStats(stats(kind,emptyPoints(kind)));
 show('intro');
}
for(const k of Object.keys(types)){
 const b=document.createElement('button');b.dataset.kind=k;b.innerHTML=icon(k)+types[k].name;
 b.onclick=()=>choose(k);$('types').append(b);
}
const pads=[...$('pads').children];
function drawCue(){
 text('round',(test.next+1)+' / 10');
 text('target',test.targets[test.next]);
 $('steps').innerHTML=test.targets.map((_,i)=>'<i class="'+(i<test.next?'hit':i===test.next?'now':'')+'"></i>').join('');
}
function start(){
 show('test');test=beginTest(kind,performance.now());
 for(const b of pads)b.className='';
 text('errors',0);text('feedback','也可以按键盘 1、2、3');drawCue();
 function tick(){if(phase!=='test')return;text('time',time(performance.now()-test.start));frame=requestAnimationFrame(tick);}
 tick();
}
function tap(i){
 if(phase!=='test')return;
 const result=press(test,i,performance.now());
 if(!result)return;
 pads.forEach((b,j)=>b.className=j===i-1?(result.wrong?'bad':'ok'):'');
 text('errors',test.errors);
 if(result.wrong){text('feedback','点错了，扣 5 点。再试这个数字！');return;}
 if(!result.result){text('feedback','正确！下一题');drawCue();return;}
 const {ms,errors}=result.result;
 draft={kind,ms,errors,points:emptyPoints(kind),id:crypto.randomUUID()};
 startTuning();
}
$('begin').onclick=$('retry').onclick=start;
pads.forEach((b,i)=>b.onclick=()=>tap(i+1));
window.addEventListener('keydown',e=>{
 if(phase!=='test'||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing)return;
 if(['1','2','3'].includes(e.key)){e.preventDefault();tap(+e.key);}
});
function startTuning(){
 show('tune');
 const {points,delay}=performanceScore(draft.ms,draft.errors,kind);
 text('result',time(draft.ms)+' 秒 · 用时扣 '+delay+' 点 · 点错 '+draft.errors+' 次扣 '+draft.errors*5+' 点 · 获得 '+points+' 点');
 $('adjust').replaceChildren();
 for(const axis of tunable(kind)){
   const row=document.createElement('div');row.className='adjuster';
   row.innerHTML='<div>'+axisName(axis)+'<b id="v-'+axis+'"></b><small id="p-'+axis+'"></small></div>';
   for(const n of [-1,1,10]){
     const b=document.createElement('button');b.textContent=n>0?'+'+n:'−';
     b.setAttribute('aria-label',axisName(axis)+(n>0?'增加':'减少')+Math.abs(n)+'点');
     b.dataset.axis=axis;b.dataset.n=n;
     b.onclick=()=>{
       if(busy)return;
       if(n<0)draft.points[axis]=Math.max(0,draft.points[axis]-1);else addPoints(draft.points,axis,n,points);
       tune();
     };
     row.append(b);
   }
   $('adjust').append(row);
 }
 tune();
}
function tune(){
 const p=draft.points,v=stats(kind,p),left=performanceScore(draft.ms,draft.errors,kind).points-used(p);
 text('left',left);
 for(const axis of tunable(kind)){
   text('v-'+axis,v[axis]+unit(axis));
   text('p-'+axis,'已加 '+p[axis]+' 点');
 }
 for(const b of $('adjust').querySelectorAll('button'))b.disabled=busy||(+b.dataset.n>0?!left:!p[b.dataset.axis]);
 $('finish').disabled=busy||!!left;$('reset').disabled=busy||!used(p);
 sessionStorage.setItem(draftKey,JSON.stringify(draft));
}
$('reset').onclick=()=>{draft.points=emptyPoints(kind);tune();};
$('finish').onclick=async()=>{
 if(busy||phase!=='tune')return;busy=true;tune();
 try{
  const item=await finishForge(draft);sessionStorage.removeItem(draftKey);draft=null;
  text('success',name(item.kind));$('finalStats').innerHTML=renderStats(item);show('done');shelf();
 }catch(e){report('保存失败。'+e.message);}
 finally{busy=false;if(draft)tune();}
};
$('again').onclick=()=>choose(kind);
function shelf(){
 const w=readForgeWallet(),bag=w.forge??{items:[]};
 const rain=rainStock(w);
 text('stockLink','武器库 · 随机落点剑 '+rain.length+' 件 ↗');
 text('balance',price(w.coins+(w.saleQuarters??0)/4)+' 金币');
 text('count',bag.items.length+' 件');
 const area=$('shelf');area.replaceChildren();
 if(!bag.items.length)area.innerHTML='<div class="empty">还没有锻造武器，完成反应挑战就能锻造第一件。</div>';
 let ordinal=rain.length;
 for(const x of bag.items){
   if(!Object.hasOwn(types,x.kind))continue;
   const selected=bag.selected===x.id;
   const row=document.createElement('div');row.className='piece'+(selected?' on':'');
   row.innerHTML=icon(x.kind)+'<div><b>'+name(x.kind)+(x.kind==='rain'?' · '+(ordinal--):'')+'</b><span>'+descriptions[types[x.kind].pattern][0]+'</span><span>攻击 '+x.power+' · 攻速 '+x.speed+' / 秒 · '+(x.kind==='mirror'?'每次分身 '+x.copies+' 个':'范围 '+reachOf(x)+' 米')+'</span><span>'+(x.kind==='rain'?'剩余次数 ':x.kind==='comet'?'数量 ':'耐久 ')+usesLeft(x)+' / '+x.life+' · '+x.budget+' 点</span></div>';
   const b=document.createElement('button');b.textContent=selected?'已装备 · 卸下':'装备';
   b.onclick=async()=>{
     b.disabled=true;
     try{await equipItem(selected?null:x.id);shelf();}catch(e){report(e.message);b.disabled=false;}
   };
   row.append(b);area.append(row);
 }
}
choose(kind);shelf();
try{
 const saved=JSON.parse(sessionStorage.getItem(draftKey)||'null');
 if(saved&&saved.id!==readForgeWallet().lastForgeId&&Object.hasOwn(types,saved.kind)){
    draft=saved;if(saved.kind!=='mirror')draft.points.range??=0;choose(draft.kind);startTuning();
 }
}catch{sessionStorage.removeItem(draftKey);}
window.addEventListener('storage',shelf);
window.addEventListener('pageshow',e=>{if(e.persisted)shelf();});
