import {rotate,createPuzzle,trace,hintIndex,activeLines,harvestAmount,interval,lifetime,harvests,plantsPerPlot,canalBends} from './canal-state.js';
import {saveDraft,readDraft,collectCanals,draftKey} from './canal-store.js';
import {tileArt,fieldArt,gateArt,fruitName} from './canal-art.js';
import {readRingWallet} from './ring-store.js';
import {WALLET} from './save-store.js';

import {makeFarmView} from './canal-world.js';
const $=id=>document.getElementById(id);
let p,mode='setup',quantity=1,history=[],hint=-1,saving=false,toastTimer,lines=[],lastList='';
const money=n=>n.toLocaleString('zh-CN');
const clock=ms=>{
 const s=Math.max(0,Math.ceil(ms/1000));
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
};
function toast(message){
 $('toast').textContent=message;$('toast').hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2600);
}
function summary(rows){
 return rows.map(([name,value])=>`<div><span>${name}</span><b>${value}</b></div>`).join('');
}
let view,visiting=null,inFarm=true,buildTimer,unavailable=false;
function displayFarm(){
 if(!inFarm||unavailable){showBoard();return;}
 const {wet}=trace(p);
 const line=visiting??{...p,start:p.finishedAt,bends:canalBends({...p,tiles:mode==='won'?p.tiles:p.solution}),
   wet:mode==='play'?p.beds.map(i=>wet.has(i)):undefined};
 const count=(line.wet?line.wet.filter(Boolean).length:line.plots)*plantsPerPlot;
 $('plantCount').textContent=(mode==='setup'&&!visiting?'预览 · ':'')+fruitName(line.fruit)+' '+count+' 株';
 $('guide').textContent='WASD 行走 · 拖动转向 · 滚轮缩放 · 空格跳跃';
 $('switchView').textContent=mode==='play'?'返回解谜':'俯视水路';
 $('tour').hidden=false;$('fields').hidden=$('valley').hidden=true;
 $('undo').hidden=$('hint').hidden=true;
 $('tourTime').textContent='';
 clearTimeout(buildTimer);
 try{
   view??=makeFarmView($('orchard'),$('stick'));
   view.show(line);
 }catch(e){
   unavailable=true;console.error(e);showBoard();
   toast('无法启动 3D，请检查浏览器的 WebGL 支持');
 }
}
function enlarge(on){
 $('tour').classList.toggle('large',on);
 $('expand').textContent=on?'缩小':'全屏';
 $('exitTour').textContent=visiting?'返回果田列表':'返回';
 if(on)$('orchard').focus({preventScroll:true});
}
function showBoard(){
 view?.pause();inFarm=false;enlarge(false);
 $('tour').hidden=true;$('fields').hidden=$('valley').hidden=false;
 $('switchView').textContent='第三人称看田';
 $('switchView').hidden=unavailable;
}
function leaveTour(){
 const wasVisit=!!visiting;
 visiting=null;enlarge(false);
 if(wasVisit){render();$('farms').click();}
}
$('switchView').onclick=()=>{inFarm=!inFarm;render();};
$('expand').onclick=()=>{if(visiting)leaveTour();else enlarge(!$('tour').classList.contains('large'));};
$('exitTour').onclick=leaveTour;
$('homeView').onclick=()=>{view?.respawn();$('orchard').focus({preventScroll:true});};
$('hop').onclick=()=>{view?.hop();$('orchard').focus({preventScroll:true});};
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&$('tour').classList.contains('large'))leaveTour();
});
function balances(){
 const wallet=readRingWallet();
 $('balance').textContent=money(wallet.coins+(wallet.saleQuarters??0)/4);
 lines=activeLines(wallet);
 $('number').textContent=lines.length;
 lastList='';
 tick();
}
function tick(){
 const now=Date.now();
 const shown=visiting??(mode==='won'?{start:p.finishedAt,width:p.width,plots:p.plots}:null);
 if(shown&&!$('tour').hidden){
   const remaining=shown.start+lifetime-now;
   if(visiting&&remaining<=0){leaveTour();toast('这条水路已到期');}
   else $('tourTime').textContent='剩余 '+clock(remaining)+' · '+Math.ceil((interval-(now-shown.start)%interval)/1000)+' 秒后 +'+money(harvestAmount(shown))+' 金币';
 }
 if(!visiting&&mode==='won'){
   const left=p.finishedAt+lifetime-now;
   if(left<=0){
     if(p.stage<p.total)start(p.stage+1,p.total);
     else{localStorage.removeItem(draftKey);preview();}
     toast('这条水路已收完最后一批果子');
   }else{
     $('stageNo').textContent='剩余 '+clock(left);
     $('rules').textContent=fruitName(p.fruit)+'已自动种好。下次收成还有 '+Math.ceil((interval-(now-p.finishedAt)%interval)/1000)+' 秒，到账 '+money(harvestAmount(p))+' 金币。';
   }
 }
 if(!$('list').open)return;
 const active=lines.filter(l=>l.start+lifetime>now);
 const key=active.map(l=>l.id).join(',');
 if(key!==lastList||!active.length){
   const total=active.reduce((s,l)=>s+harvestAmount(l),0);
   $('total').textContent=active.length?`${active.length} 条水路 · 共 ${active.reduce((s,l)=>s+l.plots*plantsPerPlot,0)} 株 · 每 50 秒 +${money(total)} 金币`:'还没有果田，先疏通一条水路吧。';
   $('lines').innerHTML=active.map(l=>`<div class="line">${fieldArt(l.fruit,true,true)}<div><b>${fruitName(l.fruit)} · ${l.plots*plantsPerPlot} 株</b><small>每株 ${l.width} 金币 · 每 50 秒 +${money(harvestAmount(l))} 金币</small></div><time></time><button class="visit">走进去</button></div>`).join('');
   lastList=key;
 }
 active.forEach((l,i)=>{
   const row=$('lines').children[i];
   row.querySelector('time').textContent=clock(l.start+lifetime-now);
   row.querySelector('button').onclick=()=>{
     if(l.start+lifetime<=Date.now())return;
     visiting=l;$('list').close();
     const prior=inFarm;inFarm=true;displayFarm();inFarm=prior;
     if(!unavailable){enlarge(true);$('expand').textContent='退出参观';}else visiting=null;
   };
 });
}
function estimate(){
 const width=+$('width').value,n=+$('plots').value;
 $('widthText').textContent=width+' 米';
 $('lengthText').textContent=n*10+' 米 · '+n+' 块田';
 $('quantity').textContent=quantity+' 条';
 $('minus').disabled=quantity===1;$('plus').disabled=quantity===5;
 const perLine=harvestAmount({width,plots:n});
 $('estimate').innerHTML=summary([
   ['每株每 50 秒','+'+width+' 金币'],
   [n*plantsPerPlot+' 株合计','+'+money(perLine)+' 金币 / 次'],
   ['每条 5 分钟','+'+money(perLine*harvests)+' 金币'],
   ['全部 '+quantity+' 条',n*quantity*plantsPerPlot+' 株 · '+money(perLine*harvests*quantity)+' 金币']
 ]);
 $('difficulty').textContent=['轻松','适中','困难','挑战'][Math.floor((width+n-4)/5)];
}
function preview(){
 mode='setup';history=[];hint=-1;inFarm=true;enlarge(false);
 $('setup').hidden=false;$('play').hidden=true;
 estimate();
 p={...createPuzzle(+$('width').value,+$('plots').value),fruit:Math.random()<.5?'melon':'berry'};
 render();
}
function start(stage=1,total=quantity){
 if(stage>1)p={...createPuzzle(p.width,p.plots),fruit:p.fruit==='melon'?'berry':'melon'};
 p={...p,id:crypto.randomUUID(),initial:p.tiles.slice(),stage,total};
 saveDraft(p);
 enter();
}
function enter(){
 mode='play';history=[];hint=-1;inFarm=false;enlarge(false);
 $('setup').hidden=true;$('play').hidden=false;
 $('stage').textContent='第 '+p.stage+' 条水路';
 $('stageNo').textContent=p.stage+' / '+p.total;
 $('stats').innerHTML=summary([
   ['水路尺寸',`宽 ${p.width} 米 · 长 ${p.plots*10} 米`],
   ['沿线作物',fruitName(p.fruit)+' · '+p.plots*plantsPerPlot+' 株'],
   ['每株每 50 秒','+'+p.width+' 金币'],
   ['每次收成','+'+money(harvestAmount(p))+' 金币'],
   ['5 分钟收成','+'+money(harvestAmount(p)*harvests)+' 金币']
 ]);
 $('rules').textContent='从左边的泉眼出发，点击方格顺时针旋转。让蓝色水流经过所有果苗，接到右边的出口。多余的干渠可以留空。';
 $('next').hidden=true;$('reset').hidden=false;
 $('leave').textContent='返回开渠计划';
 render();
 if(trace(p).solved)finish();
}
function render(){
 const {wet,watered,out,solved}=trace(p),grid=$('grid'),won=mode==='won';
 if(visiting)return;
 if(!inFarm||unavailable)showBoard();
 $('caption').textContent=mode==='setup'?'水路预览':won?'果田丰收':'疏通水路';
 $('wet').textContent=mode==='setup'?p.plots+' 块果田':'已浇灌 '+watered+' / '+p.plots;
 $('undo').hidden=$('hint').hidden=mode!=='play'||solved;
 $('undo').disabled=!history.length;
 if(inFarm&&!unavailable){displayFarm();return;}
 grid.style.setProperty('--cols',p.plots);
 grid.style.setProperty('--max',Math.min(p.plots*96,Math.floor(348*p.plots/p.rows))+'px');
 if(grid.childElementCount!==p.tiles.length+2){
   grid.replaceChildren();
   p.tiles.forEach((_,i)=>{
     const tile=document.createElement('button');
     tile.onclick=()=>turn(i);grid.append(tile);
   });
   for(const c of ['in','out']){
     const gate=document.createElement('div');gate.className='gate '+c;grid.append(gate);
   }
 }
 p.tiles.forEach((mask,i)=>{
   const bed=p.beds.includes(i),water=wet.get(i),b=grid.children[i];
   b.className='tile'+(water?' flowing':'')+(hint===i?' hint':'');
   b.setAttribute('aria-label',`第 ${Math.floor(i/p.plots)+1} 行第 ${i%p.plots+1} 列，${['','上','右','上右','下','上下','右下','','左','左上','左右','','下左'][mask]}${bed?'，果苗':''}${water?'，已通水':''}${hint===i?'，提示位置':''}`);
   b.setAttribute('aria-disabled',won||solved?'true':'false');
   const key=[mask,water,bed,p.width].join('/');
   if(b.dataset.art!==key){b.innerHTML=tileArt(mask,water,bed,p.width);b.dataset.art=key;}
 });
 for(const [inlet,y] of [[true,p.inlet],[false,p.outlet]]){
   const g=grid.querySelector(inlet?'.in':'.out');
   g.style.top=(y+.5)*100/p.rows+'%';g.innerHTML=gateArt(inlet,inlet||out);
 }
 $('fields').innerHTML=p.beds.map(i=>fieldArt(p.fruit,wet.has(i),won)).join('');
 $('guide').textContent=won?'沿线果田已经全部种好，收益自动存入钱包。':solved?'正在开闸放水…':hint>=0?'转动金框里的水渠，接通下一段。':mode==='setup'?'每 10 米一块果田 · 通水自动种果，无需购买种子':out?'水已到出口，还有果苗没浇到，试试绕一条路。':'点击水渠旋转 90°，带果苗的格子都要通水。';
}
function turn(i){
 if(saving||mode==='won')return;
 if(mode==='setup')start();
 if(mode!=='play'||trace(p).solved)return;
 history.push({i,mask:p.tiles[i]});p.tiles[i]=rotate(p.tiles[i]);
 if(hint!==i||p.tiles[i]===p.solution[i])hint=-1;
 if(trace(p).solved)finish();
 else{saveDraft(p);render();}
}
async function finish(){
 if(saving)return;
 saving=true;
 try{
   p.finishedAt??=Date.now();saveDraft(p);render();
   const {line}=await collectCanals(p);
   p.finishedAt=line.start;mode='won';inFarm=true;
   $('stage').textContent='水路已疏通';
   $('reset').hidden=true;$('next').hidden=false;
   $('next').textContent=p.stage<p.total?'疏通下一条 →':'再开水路 →';
   $('leave').textContent='查看我的果田';
   render();balances();
 }catch(e){
   $('guide').textContent='保存失败，'+e.message;
   $('next').hidden=false;$('next').textContent='重新保存';
 }finally{saving=false;}
}
$('width').oninput=$('plots').oninput=()=>{
 estimate();clearTimeout(buildTimer);buildTimer=setTimeout(preview,100);
};
$('width').onchange=$('plots').onchange=()=>{if(p.width!==+$('width').value||p.plots!==+$('plots').value)preview();};
$('minus').onclick=()=>{quantity--;estimate();};
$('plus').onclick=()=>{quantity++;estimate();};
$('start').onclick=()=>{
 clearTimeout(buildTimer);
 if(p.width!==+$('width').value||p.plots!==+$('plots').value)preview();
 start();
};
$('next').onclick=()=>{
 if(mode!=='won'){finish();return;}
 if(p.stage<p.total)start(p.stage+1,p.total);
 else{localStorage.removeItem(draftKey);preview();}
};
$('reset').onclick=()=>{
 if(saving)return;
 p.tiles=p.initial.slice();history=[];hint=-1;delete p.finishedAt;
 saveDraft(p);render();
};
$('hint').onclick=()=>{hint=hintIndex(p);render();};
$('undo').onclick=()=>{
 if(saving||!history.length)return;
 const {i,mask}=history.pop();p.tiles[i]=mask;hint=-1;saveDraft(p);render();
};
$('farms').onclick=()=>{view?.release();$('list').showModal();balances();};
$('close').onclick=()=>$('list').close();
$('leave').onclick=()=>{
 if(saving)return;
 if(mode==='won'){$('farms').click();return;}
 if(history.length&&!confirm('放弃这道未完成的谜题？已经通水的果田不受影响。'))return;
 localStorage.removeItem(draftKey);preview();
};
function load(){
 const draft=readDraft();
 if(!draft){preview();return;}
 p=draft;
 $('width').value=p.width;$('plots').value=p.plots;quantity=p.total;
 if(p.finishedAt&&p.finishedAt+lifetime<=Date.now()){
   if(p.stage<p.total)start(p.stage+1,p.total);
   else{localStorage.removeItem(draftKey);preview();}
 }else enter();
}
window.addEventListener('storage',e=>{
 if(e.key===WALLET||!e.key)balances();
 if(e.key===draftKey&&!visiting)load();
});
window.addEventListener('canal-payment',e=>toast('果田收成  +'+e.detail+' 金币'));
window.addEventListener('pageshow',e=>{if(e.persisted){load();balances();}});
setInterval(tick,500);
balances();load();
