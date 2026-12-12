import * as T from './vendor/three.module.js';
import {WalkScene,Walker} from './walking.js';
import {newForest,layer,widths,landscapes,puzzleCount,task,roomTitle,doneCount,test,interact,formatTime,duration,growTime} from './forest-state.js';
import {riddles} from './forest-trials.js';
import {makeForest,makeHiker} from './forest-world.js';
import {harvest,watchForest,amountAt,treesIn} from './forest-store.js';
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
let eye=settings.eye==='third'?'third':'first',branches=Number.isInteger(settings.n)?clamp(settings.n,1,10):1;
let game,world,renderer,walker,width=1,height=1,mode='home',yaw=0,pitch=0,drag=null,hover=null,opened=0;
let marked='',until=0,reportTimer,playback=0,finishing=false,audio,last=0,stamp=0,treeRows=[],dialogType='',contact='',touchTime=0;
const playing=()=>mode==='play'&&!sheet.open&&!game.failed&&!game.finishAt&&!finishing&&!playback;
const third=()=>mode!=='home'&&eye==='third';
function store(){try{localStorage.setItem(key,JSON.stringify({eye,n:branches}));}catch{}}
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
   const w=readRingWallet();treeRows=treesIn(w);
   txt('balance',fmt(w.coins+(w.saleQuarters??0)/4));
   txt('treeCount',treeRows.filter(t=>!t.paid).length+' 棵生长中');
   txt('winCount',treeRows.filter(t=>t.n===branches).length+' 次通关');
   if(dialogType==='garden'&&sheet.open)gardenList();
 }catch{txt('balance','读取失败');}
}
function choose(){
 for(const [i,b] of [...$('widths').children].entries())pressed(b,i+1===branches);
 for(const b of document.querySelectorAll('[data-eye]'))pressed(b,b.dataset.eye===eye);
 txt('growth',widths(branches).length+' 层森林　·　林道 '+widths(branches).join(' → ')+' 条');
 record();
}
function setup(){
 for(let n=1;n<=10;n++){
   const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-label',n+' 条分支');
   b.onclick=()=>{branches=n;choose();store();};$('widths').append(b);
 }
 for(const b of document.querySelectorAll('[data-eye]'))b.onclick=()=>{eye=b.dataset.eye;choose();store();};
 $('rules').onclick=()=>modal('守望之树　/　评分','这棵树能存多少金币？',
  '本次有 '+puzzleCount(branches)+' 道小谜。用时在 '+formatTime(22*puzzleCount(branches))+' 内且没有出错，能拿到每秒 100 金币。\n\n每次误选图案或答错扣 5，每超出 5 秒扣 1，不足 5 秒也算。最低每秒 1 金币。选错树桩会从第一层重来。\n\n全通关后树会存满 600 秒再枯萎，一次发放 600 到 60,000 金币。离开页面也会计时，再打开游戏自动补发。',[['知道了']]);
 $('begin').onclick=start;$('orchard').onclick=garden;
}
function garden(){
 record();modal('森林手记','我的树林','',[['返回选关',home]],'garden');gardenList();
}
function gardenList(){
 const list=$('info');list.replaceChildren();
 if(!treeRows.length){list.textContent='还没有树。在迷途森林接通所有支路，种下第一棵守望之树吧。';return;}
 for(const [index,t] of treeRows.entries()){
   const row=document.createElement('div');row.className='row'+(t.paid?' old':'');
   const show=document.createElement('button');show.textContent='看树';
   show.onclick=()=>{sheet.close();viewTree(t);};
   const title=document.createElement('strong');title.textContent='第 '+(treeRows.length-index)+' 棵　·　'+t.n+' 分支';
   const status=document.createElement('div');status.dataset.index=index;
   row.append(show,title,status);
   const meter=document.createElement('meter');meter.max=t.rate*600;row.append(meter);
   list.append(row);
 }
 tickGarden();
}
function tickGarden(){
 for(const item of $('info').querySelectorAll('[data-index]')){
   const t=treeRows[Number(item.dataset.index)];if(!t)continue;
   const value=amountAt(t),left=Math.max(0,Math.ceil((t.at+growTime-Date.now())/1000));
   item.textContent=(t.paid?'已枯萎 · 已到账 '+fmt(value)+' 金币':'每秒 '+t.rate+' · 已存 '+fmt(value)+' · 剩余 '+formatTime(left))+'\n用时 '+formatTime(t.seconds)+' · 误点 '+t.misses+' 次';
   item.nextElementSibling.value=value;
 }
}
function clear(){
 clearTimeout(playback);clearTimeout(reportTimer);playback=0;marked='';hover=drag=null;keys.clear();contact='';touchTime=0;
 $('toast').hidden=$('pin').hidden=$('tooltip').hidden=true;
}
function home(){
 clear();mode='home';finishing=false;
 $('home').hidden=$('legend').hidden=false;$('adventure').hidden=true;
 game=newForest(branches,239811,'preview');choose();loadRoom(true);
}
function start(){
 clear();mode='play';finishing=false;store();
 game=newForest(branches,seed(),crypto.randomUUID());
 $('home').hidden=$('legend').hidden=true;$('adventure').hidden=false;
 loadRoom(true);status();canvas.focus({preventScroll:true});
}
function viewTree(t){
 clear();mode='garden';game=newForest(t.n,t.at>>>0,'gallery');game.room='garden';game.tree=t;
 game.depth=game.layers.length-1;game.withered=t.at+growTime<=Date.now();
 $('home').hidden=$('legend').hidden=true;$('adventure').hidden=false;
 loadRoom(true);status();
}
function status(){
 const watching=mode==='garden',l=layer(game),a=game.current,q=test(game);
 txt('level',watching?'我的树林':'第 '+(game.depth+1)+' / '+game.layers.length+' 层');
 txt('progress',l.branches.length+' 条林道');
 $('bars').innerHTML=game.layers.map((l,i)=>'<i class="'+(l.planted?'done':i===game.depth?'current':'')+'"></i>').join('');
 txt('place',watching?'守望之树':roomTitle(game));
 txt('sub',watching?'每秒 '+game.tree.rate+' 金币':q?'第 '+(a.index+1)+' / '+a.tests.length+' 谜 · '+riddles[q.kind]:game.room==='cross'?'树种 '+(l.sites[0].done?'✓':'—')+'　露水 '+(l.sites[1].done?'✓':'—'):'');
 const [title,help]=watching?['','']:task(game);
 txt('goal',title);txt('instruction',help);
 $('watch').hidden=watching;
 for(const id of ['advice','mapBtn','interact'])$(id).hidden=watching;
 $('previous').hidden=game.room!=='cross';$('replay').hidden=q?.kind!==0;
 txt('changeEye',eye==='first'?'第三人称':'第一人称');
 $('homeBtn').hidden=!watching;txt('homeBtn','我的树林');
 txt('interact',matchMedia('(pointer:coarse)').matches?'互动':'F 互动');
 const mobile=matchMedia('(pointer:coarse)').matches;
 txt('help',mobile?'点按互动':'WASD 行走　·　拖动转向　·　点击互动　·　V 切视角');
 tick();
}
function tick(){
 if(mode==='play'){
   txt('elapsed',formatTime(duration(game)));txt('errors','误点 '+game.misses+' 次');
 }
 if(mode==='garden'){
   const t=game.tree,secs=Math.max(0,Math.ceil((t.at+growTime-Date.now())/1000));
   if(!secs&&!game.withered){game.withered=true;loadRoom(false);}
   txt('goal',secs?'已存 '+fmt(amountAt(t))+' / '+fmt(t.rate*600)+' 金币':'树已枯萎 · 累计 '+fmt(t.rate*600)+' 金币');
   txt('instruction',secs?'还剩 '+formatTime(secs)+'，枯萎后一次到账。':'这棵树的记录会留在你的树林里。');
 }
 if(dialogType==='garden'&&sheet.open)tickGarden();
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
function hint(){
 if(!playing())return;
 const [,description,id]=task(game);
 const n=world.nodes.get(id);
 mark(n,5000);notice(description,false,5000);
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
 modal('本局用时 '+formatTime(duration(game)),'离开迷途森林？','本局尚未通关，退出后会从第一层重新开始。已经种下的通关树会继续储存金币。',[['继续探索'],['退出本局',home]]);
}
async function finish(){
 if(finishing)return;finishing=true;const s=game;
 try{
   const {tree}=await harvest(s);
   record();
   await new Promise(resolve=>setTimeout(resolve,Math.max(0,1850-(performance.now()-opened))));
   if(s!==game)return;
   note(5);finishing=false;
   modal('守望之树　/　'+s.n+' 分支通关','每秒存 '+tree.rate+' 金币',
     '用时 '+formatTime(tree.seconds)+'　·　误点 '+tree.misses+' 次\n树已保存在「我的树林」。10 分钟后枯萎，一次发放 '+fmt(tree.rate*600)+' 金币。',[['看看我的树',()=>viewTree(tree)],['再种一棵',home]],'done');
 }catch(e){
   finishing=false;
   modal('守望之树','暂时没能保存',e.message+'\n请重试，重复保存不会多发金币。',[['重新保存',finish],['退出本局',home]],'retry');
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
window.addEventListener('forest-payment',e=>{record();notice('守望之树已枯萎，+'+fmt(e.detail)+' 金币已到账。',false,5200);});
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
