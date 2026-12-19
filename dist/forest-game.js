import * as T from './vendor/three.module.js';
import {WalkScene,Walker} from './walking.js';
import {newForest,layer,widths,landscapes,puzzleCount,fullTime,rewardRange,task,roomTitle,doneCount,test,interact,formatTime,duration,growTime} from './forest-state.js';
import {riddles} from './forest-trials.js';
import {makeForest,makeHiker} from './forest-world.js';
import {harvest,watchForest,amountAt,gardenState,available,claimed,claimTree,treeTotal,nextFruitAt} from './forest-store.js';
import {trees,speciesOf,fruitRounds,isFruit,yieldSize,rewardText} from './tree-species.js';
import {readRingWallet} from './ring-store.js';

const $=id=>document.getElementById(id),txt=(id,v)=>$(id).textContent=v;
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
const canvas=$('forest'),sheet=$('sheet'),scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.06,105);
const ray=new T.Raycaster(),wallRay=new T.Raycaster(),hiker=makeHiker(),keys=new Set();
const sun=new T.DirectionalLight(0xffedc5,2.32),skyLight=new T.HemisphereLight(0xfffbee,0xc6dcac,1.69);
sun.position.set(-13,22,10);sun.castShadow=true;
Object.assign(sun.shadow.camera,{near:.2,far:65,left:-20,right:20,top:20,bottom:-20});
sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.00038;
scene.add(sun,skyLight,hiker.body);
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const fmt=n=>n.toLocaleString('zh-CN');
const key='alien-hideout:tree-style',clamp=T.MathUtils.clamp;
let settings={};
try{settings=JSON.parse(localStorage.getItem(key))||{};}catch{}
let species=Object.hasOwn(trees,settings.species)?settings.species:'watch';
let eye=settings.eye==='third'?'third':'first',branches=Number.isInteger(settings.n)?clamp(settings.n,1,10):1;
let game,world,renderer,walker,width=1,height=1,mode='home',yaw=0,pitch=0,drag=null,hover=null,opened=0;
let marked='',until=0,reportTimer,playback=0,finishing=false,audio,last=0,stamp=0,treeRows=[],dialogType='',contact='',touchTime=0;
const playing=()=>mode==='play'&&!sheet.open&&!game.failed&&!game.finishAt&&!finishing&&!playback;
const third=()=>mode!=='home'&&eye==='third';
function store(){try{localStorage.setItem(key,JSON.stringify({eye,n:branches,species}));}catch{}}
function notice(str,wrong=false,ms=2500){
 clearTimeout(reportTimer);txt('toast',str);$('toast').className=wrong?'wrong':'';$('toast').hidden=false;
 reportTimer=setTimeout(()=>$('toast').hidden=true,ms);
}
function note(i){
 try{
   audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
   const n=audio.createOscillator(),vol=audio.createGain(),now=audio.currentTime;
   n.type='sine';n.frequency.value=[293.66,369.99,440,587.33,739.99,880][i];
   vol.gain.setValueAtTime(.001,now);vol.gain.exponentialRampToValueAtTime(.075,now+.021);
   vol.gain.exponentialRampToValueAtTime(.001,now+.55);
   n.connect(vol).connect(audio.destination);n.start();n.stop(now+.57);
 }catch{}
}
function modal(cap,title,body,buttons,type=''){
 keys.clear();hover=drag=null;dialogType=type;
 $('gardenMessage').hidden=true;
 txt('cap',cap);txt('heading',title);txt('info',body);$('options').replaceChildren();
 for(const [label,act] of buttons){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{sheet.close();dialogType='';act?.();};$('options').append(b);
 }
 if(!sheet.open)sheet.showModal();
}
sheet.oncancel=e=>{if(['failure','done','retry'].includes(dialogType))e.preventDefault();};
function record(){
 try{
   const w=readRingWallet(),{rows,wins}=gardenState(w,branches,Date.now(),species);
   treeRows=rows;
   txt('balance',fmt(w.coins+(w.saleQuarters??0)/4));
   updateGardenBadge(Date.now());
   txt('winCount',wins+' 次通关');
   const viewed=mode==='garden'?game.tree.id:dialogType==='done'?game.id:null;
   if(viewed&&!rows.some(t=>t.id===viewed)){
     if(sheet.open)sheet.close();
     dialogType='';home();return;
   }
   if(mode==='garden')game.tree=rows.find(t=>t.id===viewed);
   if(dialogType==='garden'&&sheet.open)gardenList();
 }catch{txt('balance','读取失败');}
}
function treeIcon(spec){
 const color='#'+spec.color.toString(16).padStart(6,'0'),fruit='#'+spec.accent.toString(16).padStart(6,'0');
 return `<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse fill="#78a05c" cx="30" cy="54" rx="21" ry="4"/>
 <path stroke="#764729" stroke-linecap="round" stroke-width="6" d="M30 52V22m0 20-11-10m11 11 12-12"/>
 <g fill="${color}"><circle cx="17" cy="26" r="13"/><circle cx="42" cy="26" r="14"/><circle cx="30" cy="17" r="16"/></g>
 <circle fill="${fruit}" stroke="#fff5ce" stroke-width="2" cx="30" cy="23" r="12"/>
 <text x="30" y="28" fill="#373d30" text-anchor="middle" font-size="15" font-weight="bold">${spec.symbol}</text>
 <g fill="${fruit}"><circle cx="14" cy="36" r="4"/><circle cx="46" cy="36" r="4"/></g></svg>`;
}
function pickSpecies(){
 modal('迷途森林　/　'+branches+' 分支','选择树种','',[['返回']],'species');
 const grid=document.createElement('div');grid.className='tree-grid';
 for(const [id,spec] of Object.entries(trees)){
   const b=document.createElement('button');b.className='tree-option';pressed(b,id===species);
   b.innerHTML=treeIcon(spec)+'<span><b>'+spec.name+'</b><small>难度 '+(1+spec.rank)+' · '+puzzleCount(branches,id)+' 道谜</small><em>'+spec.fruit+'</em></span>';
   b.onclick=()=>{sheet.close();dialogType='';species=id;store();home();};
   grid.append(b);
 }
 $('info').replaceChildren(grid);
}
function updateGardenBadge(now){
 const active=treeRows.filter(t=>now<t.at+growTime);
 const ready=active.filter(t=>available(t,now)>0).length;
 const label=ready?ready+' 棵可领取':active.length+' 棵生长中';
 if($('treeCount').textContent!==label){
   txt('treeCount',label);txt('midGarden',ready?'我的树林 · 可领 '+ready:'我的树林');
   $('treeCount').classList.toggle('ready',!!ready);
   $('midGarden').classList.toggle('ready',!!ready);
 }
}
function nextFruitLabel(t,now){
 const next=nextFruitAt(t,now);
 return next===null?'已全部成熟':'下一份 '+formatTime(Math.ceil((next-now)/1000));
}
function rangeLabel(){
 const low=fruitRounds*yieldSize(species,branches,0),high=fruitRounds*yieldSize(species,branches,1);
 return (species==='skill'?'扫描和热成像各':species==='weapon'?'随机武器 × ':'')+(low===high?low:low+'～'+high)+
  (species==='skill'?' 次':species==='weapon'?'':' '+speciesOf(species).fruit);
}
function choose(){
 for(const [i,b] of [...$('widths').children].entries())pressed(b,i+1===branches);
 for(const b of document.querySelectorAll('[data-eye]'))pressed(b,b.dataset.eye===eye);
 const {min,max}=rewardRange(branches);
 txt('rateRange','每秒 '+fmt(min)+'～'+fmt(max)+' 金币');
 txt('maxPayout','10 分钟最多 '+fmt(max*600)+' · 评分规则');
 const spec=speciesOf(species);
 $('treeIcon').innerHTML=treeIcon(spec);
 txt('treeName',spec.name);
 txt('treeRank','难度 '+(spec.rank+1)+' / 7 · '+spec.fruit);
 if(spec.rank){
   txt('rateRange','10 分钟共 '+rangeLabel());
   txt('maxPayout','逐份积攒 · 随时领取 · 查看规则');
 }
 txt('growth',widths(branches).length+' 层 · '+puzzleCount(branches,species)+' 道谜 · 林道 '+widths(branches).join(' → '));
 record();
}
function setup(){
 $('speciesBtn').onclick=pickSpecies;
 for(let n=1;n<=10;n++){
   const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-label',n+' 条分支');
   b.onclick=()=>{branches=n;choose();store();};$('widths').append(b);
 }
 for(const b of document.querySelectorAll('[data-eye]'))b.onclick=()=>{eye=b.dataset.eye;choose();store();};
 $('rules').onclick=()=>{
   const spec=speciesOf(species);
   if(spec.rank){
     modal(spec.name+'　/　难度 '+(spec.rank+1),'10 分钟共 '+rangeLabel(),
       spec.info+'\n\n每层的种园和露泉合计多 '+spec.rank+' 道谜。本局共 '+puzzleCount(branches,species)+' 道谜，满分用时 '+formatTime(fullTime(branches,species))+'。\n\n从 100 分起，每误点扣 5 分，超时每 5 秒扣 1 分。每增加 3 个分支或得分达到 80 分，奖励档位提高。武器和元宝每两档多结 5 件。\n\n每次成熟一份，存到「我的树林」。可随时领取已成熟的奖励，不会重置生长时间。离线也计时，10 分钟后自动补发未领的部分。',[['知道了']]);
     return;
   }
   const {min,max}=rewardRange(branches);
   modal('守望之树　/　'+branches+' 分支','每秒 '+fmt(min)+'～'+fmt(max)+' 金币',
    '本局共 '+puzzleCount(branches)+' 道小谜。用时不超过 '+formatTime(fullTime(branches))+' 且没有误点，可以拿满分。\n\n满分 100 分。每次误选图案或答错扣 5 分，超时每 5 秒扣 1 分，不足 5 秒也算。最低 1 分。分数越高，每秒存得越多。'+(branches>1?'从第二层起，选错树桩会回到第一层。':'')+
    '\n\n每多选一个分支，每秒保底多 111 金币，上限多 1,100 金币。\n\n10 分钟共存 '+fmt(min*600)+'～'+fmt(max*600)+' 金币。随时到「我的树林」领取，不影响生长。到期自动补发剩余金币，树随即消失。离线也计时。',[['知道了']]);
 };
 $('begin').onclick=start;$('orchard').onclick=garden;
}
function garden(){
 const inRun=mode==='play';
 if(inRun&&!playing())return;
 record();
 modal(inRun?'本局计时继续':'森林手记','我的树林','',inRun?[['继续探索']]:[['返回选关']],'garden');
 gardenList();
}
function receipt(message,error=false){
 if(dialogType==='garden'&&sheet.open){
   txt('gardenMessage',message);
   $('gardenMessage').hidden=false;
   $('gardenMessage').classList.toggle('error',error);
 }else notice(message,error,3500);
}
const pendingClaims=new Set();
async function takeCoins(id,button){
 if(pendingClaims.has(id))return;
 pendingClaims.add(id);button.disabled=true;
 try{
   const tree=treeRows.find(t=>t.id===id);
   const amount=await claimTree(id);
   if(!amount)record();
   receipt(amount?'已领取 '+rewardText(tree,amount):'暂时没有可领取的奖励。');
   if(amount)note(4);
 }catch(e){receipt('未能领取。'+e.message,true);}
 finally{pendingClaims.delete(id);tick();}
}
function gardenList(){
 const list=$('info');list.replaceChildren();
 if(!treeRows.length){list.textContent='现在没有生长中的树。去迷途森林种一棵吧！';return;}
 for(const [index,t] of treeRows.entries()){
   const row=document.createElement('div');row.className='row';
   const show=document.createElement('button');show.textContent='看树';
   show.onclick=()=>{sheet.close();dialogType='';viewTree(t.id);};
   const title=document.createElement('strong');title.textContent=speciesOf(t.species).name+' · '+t.n+' 分支 · 第 '+t.number+' 棵';
   const status=document.createElement('div');status.dataset.index=index;
   if(mode!=='play')row.append(show);
   row.append(title,status);
   const meter=document.createElement('meter');meter.max=treeTotal(t);row.append(meter);
   const take=document.createElement('button');
   take.className='take';take.textContent='领取奖励';
   take.onclick=()=>takeCoins(t.id,take);
   row.append(take);list.append(row);
 }
 tickGarden();
}
function tickGarden(){
 for(const item of $('info').querySelectorAll('[data-index]')){
   const t=treeRows[Number(item.dataset.index)];if(!t)continue;
   const now=Date.now(),value=amountAt(t,now),left=Math.max(0,Math.ceil((t.at+growTime-now)/1000));
   item.textContent='每秒 '+fmt(t.rate)+' · 已领 '+fmt(claimed(t))+' · 剩余 '+formatTime(left)+'\n用时 '+formatTime(t.seconds)+' · 误点 '+t.misses+' 次';
   if(isFruit(t))item.textContent='已存 '+rewardText(t,available(t,now))+' · 已领 '+fmt(claimed(t))+' / '+fmt(treeTotal(t))+' 份\n'+nextFruitLabel(t,now)+' · 剩余 '+formatTime(left);
   item.nextElementSibling.value=value;
   updateTake(item.parentElement.querySelector('.take'),t,now);
 }
}
function updateTake(button,t,now){
 const amount=available(t,now),busy=pendingClaims.has(t.id);
 button.disabled=busy||!amount;
 const label=busy?'领取中…':amount?'领取 '+rewardText(t,amount):isFruit(t)?(claimed(t)===treeTotal(t)?'已全部领取':'果实生长中…'):'正在积攒金币…';
 if(button.textContent!==label)button.textContent=label;
}
function clear(){
 clearTimeout(playback);clearTimeout(reportTimer);playback=0;marked='';hover=drag=null;keys.clear();contact='';touchTime=0;
 $('toast').hidden=$('pin').hidden=$('tooltip').hidden=true;
}
function home(){
 clear();mode='home';finishing=false;
 $('home').hidden=$('legend').hidden=false;$('adventure').hidden=true;
 game=newForest(branches,239811,'preview',Date.now(),species);choose();loadRoom(true);
}
function start(){
 clear();mode='play';finishing=false;store();
 game=newForest(branches,seed(),crypto.randomUUID(),Date.now(),species);
 $('home').hidden=$('legend').hidden=true;$('adventure').hidden=false;
 loadRoom(true);status();canvas.focus({preventScroll:true});
}
function viewTree(id){
 record();
 const t=treeRows.find(row=>row.id===id);
 if(!t){home();return;}
 clear();mode='garden';game=newForest(t.n,t.at>>>0,'gallery',Date.now(),t.species);game.room='garden';game.tree=t;
 game.depth=game.layers.length-1;
 $('home').hidden=$('legend').hidden=true;$('adventure').hidden=false;
 loadRoom(true);status();
}
function status(){
 const watching=mode==='garden',l=layer(game),a=game.current,q=test(game);
 txt('level',watching?'我的树林':'第 '+(game.depth+1)+' / '+game.layers.length+' 层');
 txt('progress',l.branches.length+' 条林道');
 $('bars').innerHTML=game.layers.map((l,i)=>'<i class="'+(l.planted?'done':i===game.depth?'current':'')+'"></i>').join('');
 txt('place',watching?speciesOf(game.tree.species).name:roomTitle(game));
 txt('sub',watching?(isFruit(game.tree)?'共结 '+rewardText(game.tree,treeTotal(game.tree)):'每秒 '+fmt(game.tree.rate)+' 金币'):q?'第 '+(a.index+1)+' / '+a.tests.length+' 谜 · '+riddles[q.kind]:game.room==='cross'?'树种 '+(l.sites[0].done?'✓':'—')+'　露水 '+(l.sites[1].done?'✓':'—'):'');
 const [title,help]=watching?['','']:task(game);
 txt('goal',title);txt('instruction',help);
 $('watch').hidden=watching;
 for(const id of ['advice','mapBtn','interact'])$(id).hidden=watching;
 $('previous').hidden=game.room!=='cross';$('replay').hidden=q?.kind!==0;
 txt('changeEye',eye==='first'?'第三人称':'第一人称');
 $('homeBtn').hidden=$('takeCoins').hidden=!watching;
 $('midGarden').hidden=watching;
 txt('interact',matchMedia('(pointer:coarse)').matches?'互动':'F 互动');
 const mobile=matchMedia('(pointer:coarse)').matches;
 txt('help',mobile?'点按互动':'WASD 行走　·　拖动转向　·　点击互动　·　V 切视角');
 tick();
}
function tick(){
 updateGardenBadge(Date.now());
 if(mode==='play'){
   txt('elapsed',formatTime(duration(game)));txt('errors','误点 '+game.misses+' 次');
 }
 if(mode==='garden'){
   const t=game.tree,now=Date.now(),secs=Math.max(0,Math.ceil((t.at+growTime-now)/1000));
   if(!secs){record();return;}
   txt('goal','可领 '+rewardText(t,available(t,now)));
   txt('instruction','已领 '+rewardText(t,claimed(t))+' · 剩余 '+formatTime(secs)+'。到期自动补发。');
   if(isFruit(t))txt('instruction',nextFruitLabel(t,now)+' · 已领 '+fmt(claimed(t))+' 份 · 剩余 '+formatTime(secs));
   updateTake($('takeCoins'),t,now);
 }
 if((dialogType==='garden'||dialogType==='done')&&sheet.open){
   if(treeRows.length&&Date.now()>=treeRows.at(-1).at+growTime)record();
   else if(dialogType==='garden')tickGarden();
 }
}
function reset(){
 keys.clear();walker.reset();hover=null;yaw=0;pitch=third()?-.20:-.045;
 if(mode==='home'){yaw=-.14;pitch=-.115;}
 if(game.room==='garden'||game.room==='grown')pitch=third()?-.072:.164;
 camera();
}
function camera(){
 const a=width/height;
 cam.clearViewOffset();cam.aspect=a;
 cam.fov=mode==='home'?57:third()?61:72;
 // Keep both ends of the puzzle row in view when the game is in a narrow side panel.
 if(mode==='play'){
   const row=test(game)?.size, count=layer(game).branches.length;
   const span=row===6?.81:row===5?.75:game.room==='cross'&&layer(game).paths.length>=5?.93:
     game.room==='fork'&&count>=5?(count>=7?1.23:1.01):.6;
   const horizontal=span*(third()?.77:1);
   cam.fov=Math.max(cam.fov,Math.min(96,2*Math.atan(horizontal/a)*180/Math.PI));
 }
 const forward=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 hiker.body.visible=third();
 if(mode==='home'){
   const small=width<=700,offset=small?0:$('home').getBoundingClientRect().right*.39;
   const bottom=small?$('home').offsetHeight*.64:0;
   cam.position.set(1.9,3.72,10.6);
   cam.setViewOffset(width,height,-offset,bottom,width,height);
 }else if(third()){
   const focus=walker.eye.clone();focus.y+=.38;
   wallRay.set(focus,forward.clone().negate());wallRay.far=4.9;
   const near=wallRay.intersectObject(world.solids,true)[0];
   const dist=near?Math.max(.38,near.distance-.34):4.84;
   cam.position.copy(focus).addScaledVector(forward,-dist);
   cam.position.y=Math.max(.55,cam.position.y);
   if(dist<1.04)hiker.body.visible=false;
 }else cam.position.copy(walker.eye);
 cam.rotation.set(pitch,-yaw,0,'YXZ');
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 hiker.body.position.copy(walker.position);hiker.body.rotation.y=-yaw;
}
function resize(){
 width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
 renderer.setSize(width,height,false);camera();
}
function loadRoom(entry){
 if(world){scene.remove(world.root);world.dispose();}
 world=makeForest(game,mode==='home');
 scene.add(world.root);scene.background=new T.Color(world.sky);
 scene.fog=new T.FogExp2(world.sky,.033);
 const saved=entry?undefined:{position:walker.position.toArray()};
 walker=new Walker(new WalkScene(world.solids),saved);
 walker.walkScale=.77;walker.spawn.position.set(0,0,12.1);
 if(entry)reset();
 opened=performance.now();renderer.shadowMap.needsUpdate=true;
 marked='';hover=null;contact='';touchTime=0;$('tooltip').hidden=$('pin').hidden=true;
}
function center(n){return n.obj.localToWorld(n.focus.clone());}
function mark(n,ms){
 if(!n)return;
 const v=center(n).sub(walker.eye).normalize();
 const p=center(n).project(cam);
 if(p.z>1||Math.abs(p.x)>.66||Math.abs(p.y)>.57){
   yaw=Math.atan2(v.x,-v.z);pitch=clamp(Math.asin(v.y)-(third()?.11:0),-1.12,.84);camera();
 }
 marked=n.id;until=performance.now()+ms;
}
import {modeRules} from './game-settings.js';
function hint(){
 if(!playing())return;
 const [,description,id]=task(game);
 const n=world.nodes.get(id);
 mark(n,5000*modeRules().hint);notice(description,false,5000*modeRules().hint);
}
function listen(){
 if(!playing()||test(game)?.kind!==0)return;
 const q=test(game);q.played=true;q.n=0;keys.clear();
 let index=0;
 function next(){
   if(index===q.song.length){playback=0;notice('按刚才的顺序点击萤火灯。');status();return;}
   const i=q.song[index++],n=world.nodes.get('piece'+i);
   note(i);mark(n,580);
   n.light.scale.setScalar(1.5);notice('第 '+index+' 声　·　'+(i+1)+' 号灯',false,600);
   playback=setTimeout(()=>{n.light.scale.setScalar(1);playback=setTimeout(next,190);},580);
 }
 next();
}
function route(){
 if(!playing())return;
 const rows=game.layers.map((l,i)=>{
   const head=(i===game.depth?'▶ ':l.planted?'✓ ':'')+'第 '+(i+1)+' 层 · '+landscapes[i];
   return head+'\n树桩 '+l.chosen.length+'/2　图案地点 '+doneCount(l.sites)+'/2　林道 '+doneCount(l.branches)+'/'+l.branches.length;
 });
 const rest=layer(game).branches.filter(b=>!b.done).map(b=>b.sign+1);
 modal('迷途森林　/　路线图','你的种树路线',rows.join('\n\n')+(game.room==='fork'&&rest.length?'\n\n待探索林道　'+rest.join('、'):''),[['继续探索']]);
}
function quit(){
 if(mode==='garden'){home();return;}
 if(sheet.open||finishing||game.finishAt||game.failed)return;
 modal('本局用时 '+formatTime(duration(game)),'离开迷途森林？','本局尚未通关，退出后会从第一层重新开始。已经种下的树会继续生长。',[['继续探索'],['退出本局',home]]);
}
async function finish(){
 if(finishing)return;finishing=true;const s=game;
 try{
   const {tree}=await harvest(s);
   record();
   await new Promise(resolve=>setTimeout(resolve,Math.max(0,1850-(performance.now()-opened))));
   if(s!==game)return;
   if(claimed(tree)>=treeTotal(tree)||Date.now()>=tree.at+growTime){home();return;}
   note(5);finishing=false;
   if(isFruit(tree)){
     modal(speciesOf(tree.species).name+'　/　'+s.n+' 分支通关','共结 '+rewardText(tree,treeTotal(tree)),
       '用时 '+formatTime(tree.seconds)+'　·　误点 '+tree.misses+' 次\n每次存入 '+rewardText(tree,1)+'，在「我的树林」随时领取。10 分钟后自动补发剩余奖励。\n'+speciesOf(tree.species).info,
       [['看树并领取',()=>viewTree(s.id)],['再种一棵',home]],'done');
     return;
   }
   modal('守望之树　/　'+s.n+' 分支通关','每秒存 '+fmt(tree.rate)+' 金币',
     '用时 '+formatTime(tree.seconds)+'　·　误点 '+tree.misses+' 次\n10 分钟共存 '+fmt(tree.rate*600)+' 金币。可以随时到「我的树林」领取，到期补发剩余金币，树随即消失。',[['看看我的树',()=>viewTree(s.id)],['再种一棵',home]],'done');
 }catch(e){
   finishing=false;
   modal(speciesOf(s.species).name,'暂时没能保存',e.message+'\n请重试，重复保存不会多发奖励。',[['重新保存',finish],['退出本局',home]],'retry');
 }
}
function use(id){
 if(!playing())return;
 if(!id){notice('对准物件按 F，也可以直接点击。');return;}
 const result=interact(game,id);
 marked='';$('pin').hidden=true;
 if(result.fail){
   note(0);status();
   modal('第 '+(game.depth+1)+' 层　/　误入枯木','选错树桩了','这次的路线断开了。重新进入会回到迷途森林第一层，树桩图案也会改变。',[['从第一层重来',start],['返回选关',home]],'failure');return;
 }
 if(result.play){listen();return;}
 if(result.move){keys.clear();loadRoom(true);}
 else if(result.update)loadRoom(false);
 status();
 if(result.passed||result.plant)note(5);else if(result.wrong)note(0);else if(result.move)note(3);
 else if(test(game)?.kind===0&&id.startsWith('piece'))note(+id.at(-1));
 notice(result.text+(result.wrong?'　误点 +1':''),result.wrong);
 if(result.finish)finish();
}
$('previous').onclick=()=>use('back');$('replay').onclick=listen;
$('homeBtn').onclick=()=>{home();garden();};
$('midGarden').onclick=garden;
$('takeCoins').onclick=()=>{if(mode==='garden')takeCoins(game.tree.id,$('takeCoins'));};
$('advice').onclick=hint;$('mapBtn').onclick=route;$('quit').onclick=quit;
$('recenter').onclick=()=>{reset();marked='';};
$('changeEye').onclick=()=>{
 if(playback)return;
 eye=eye==='first'?'third':'first';pitch=third()?-.2:-.045;
 store();camera();status();canvas.focus({preventScroll:true});
};
function pick(point){
 ray.setFromCamera(point,cam);
 const n=world.pick(ray);
 if(marked&&performance.now()<until&&world.nodes.has(marked)){
   const dest=world.nodes.get(marked),m=center(dest).project(cam);
   if(m.z<1&&Math.hypot((m.x-point.x)*width/2,(m.y-point.y)*height/2)<32)return dest;
 }
 return n;
}
function ahead(){
 let best;
 for(const n of world.nodes.values()){
   const x=n.x-walker.position.x,z=n.z-walker.position.z,d=Math.hypot(x,z);
   if(d<3.18&&(x*Math.sin(yaw)-z*Math.cos(yaw))>.52*d&&(!best||d<best.d))best={n,d};
 }
 return best;
}
const target=()=>ahead()?.n??pick({x:0,y:0});
$('interact').onclick=()=>use(target()?.id);
function point(e){
 const b=canvas.getBoundingClientRect();
 return {x:(e.clientX-b.left)*2/width-1,y:1-(e.clientY-b.top)*2/height};
}
canvas.onpointerdown=e=>{
 if(e.button!==0||drag||sheet.open)return;
 canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
};
canvas.onpointermove=e=>{
 if(!drag){hover=point(e);return;}
 if(drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<5)return;
 drag.moved=true;hover=null;
 yaw=drag.yaw+dx*.005;pitch=clamp(drag.pitch-dy*.005,-1.17,third()?.34:1.22);
 camera();
};
canvas.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 const click=!drag.moved;drag=null;
 if(!click)return;
 const n=pick(point(e));
 if(mode==='home'){if(n?.id.startsWith('stump'))start();return;}
 if(n)use(n.id);
};
canvas.onpointerleave=()=>hover=null;
canvas.onlostpointercapture=()=>drag=null;
for(const btn of document.querySelectorAll('[data-key]')){
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key);};
 btn.onlostpointercapture=()=>keys.delete(btn.dataset.key);
}
window.addEventListener('keydown',e=>{
 if(mode==='home'||sheet.open||e.metaKey||e.altKey||e.ctrlKey)return;
 if(e.code==='Space'&&e.target.tagName==='BUTTON')return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 keys.add(e.code);
 if(e.code==='KeyV')$('changeEye').click();
 if(e.code==='KeyR')reset();
 if(e.code==='Space')walker.jump();
 if(e.code==='KeyF')use(target()?.id);
 if(e.code==='KeyH')hint();
 if(e.code==='KeyM')route();
 if(e.code==='Escape')quit();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();hover=drag=null;});
window.addEventListener('storage',record);
window.addEventListener('forest-payment',e=>{record();receipt('树木已到期，已补发 '+e.detail+'。');});
window.addEventListener('pageshow',e=>{if(e.persisted)record();});
function overlays(now){
 $('pin').hidden=$('tooltip').hidden=true;
 if(mode==='home'||sheet.open||game.finishAt||game.failed)return;
 if(marked&&now<until&&world.nodes.has(marked)){
   const p=center(world.nodes.get(marked)).project(cam);
   if(p.z<1&&p.z> -1){
     const el=$('pin');el.hidden=false;
     el.style.left=(1+p.x)*width/2+'px';el.style.top=(1-p.y)*height/2+'px';
   }
 }
 if(drag||playback||mode==='garden')return;
 const n=hover?pick(hover):target();canvas.style.cursor=n?'pointer':'grab';
 if(n){
   const el=$('tooltip');el.hidden=false;
   if(el.textContent!==n.name)el.textContent=n.name;
   el.style.left=hover?clamp((1+hover.x)*width/2,95,width-95)+'px':'50%';
   el.style.top=hover?clamp((1-hover.y)*height/2-28,22,height-30)+'px':'calc(50% + 36px)';
 }
}
const down=k=>keys.has(k)?1:0;
function frame(now){
 const dt=clamp((now-last)/1000,0,.07);last=now;
 if((playing()||mode==='garden')&&!sheet.open){
   yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*1.98;
   pitch=clamp(pitch+(down('ArrowUp')-down('ArrowDown'))*dt*1.42,-1.17,third()?.34:1.22);
   const forward=down('KeyW')-down('KeyS'),side=down('KeyD')-down('KeyA');
   const prev=walker.distance;
   walker.step(dt,forward,side,yaw);walker.speed=(walker.distance-prev)/Math.max(.001,dt*5);
   if(forward||side)hover=null;
   camera();
   if(mode==='play'&&forward>0&&Math.abs(side)<.5){
     const near=ahead(),id=near?.n.id;
     if(id&&/^(stump|path|site|gate|return)/.test(id)&&near.d<(id.startsWith('stump')?2.07:1.38)){
       if(contact===id)touchTime+=dt;else{contact=id;touchTime=0;}
       if(touchTime>.44){keys.clear();contact='';touchTime=0;use(id);}
     }else contact='';
   }else contact='';
 }
 if(now-stamp>=300){tick();stamp=now;}
 hiker.pose(now/1000,walker);
 world.frame(now/1000,(now-opened)/1000);
 if((third()&&walker.speed>.01)||now-opened<1800)renderer.shadowMap.needsUpdate=true;
 overlays(now);renderer.render(scene,cam);requestAnimationFrame(frame);
}
function boot(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 setup();home();resize();new ResizeObserver(resize).observe($('forest'));
 watchForest();$('loading').hidden=true;requestAnimationFrame(frame);
}
try{boot();}catch(e){txt('loading','森林加载失败。'+e.message);throw e;}
