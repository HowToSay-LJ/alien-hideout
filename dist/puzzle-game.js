import * as T from './vendor/three.module.js';
import {WalkScene, Walker} from './walking.js';
import {makeRoom,roomTheme} from './puzzle-world.js';
import {act,makePuzzle,mission,goal,chapters,names,prize,slotId,rooms,tools,visitorsFor,nextVisitor} from './puzzle-state.js';
import {activeRoute} from './puzzle-paths.js';
import {insideChamber,keyCount,keyCode} from './puzzle-keys.js';
import {stats,awardPuzzle} from './puzzle-store.js';

const $=id=>document.getElementById(id),canvas=$('scene');
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on));
const format=n=>n.toLocaleString('zh-CN');
const clamp=T.MathUtils.clamp;
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const preferences='alien-hideout:puzzle-options';
let settings={};
try{settings=JSON.parse(localStorage.getItem(preferences))||{};}catch{}
const lastThemes=Array.isArray(settings.lastThemes)?settings.lastThemes.slice(0,3):[];
let chapter=chapters[settings.chapter]&&Number.isInteger(settings.chapter)?settings.chapter:0;
let length=Number.isInteger(settings.length)?clamp(settings.length,3,10):3;
let mode=settings.mode==='walk'?'walk':'overview';
const icons=[
 '<rect width="44" height="44" fill="#cce7b9"/><path d="M8 36h28M12 34V15l10-6 10 6v19M8 16l14-8 14 8M17 34V18h10v16" stroke="#295c49"/><path d="m22 20 2 4-2 4-2-4Z" fill="#936516"/>',
 '<rect width="44" height="44" fill="#c9eaf0"/><path d="M7 30q4-4 8 0t8 0 8 0 7 0M10 35q3-3 7 0t8 0 7 0M22 26Q10 26 9 15q8 0 13 11 4-10 13-11-2 11-13 11M22 24q-8-8 0-16 8 8 0 16" stroke="#256477"/>',
 '<rect width="44" height="44" fill="#e2dcf6"/><g stroke="#60478d"><ellipse cx="22" cy="22" rx="17" ry="7" transform="rotate(-32 22 22)"/><circle cx="22" cy="22" r="11"/><circle cx="22" cy="22" r="3.5" fill="#f6c963"/><path d="M11 7v6m-3-3h6m19 20v7m-3.5-3.5h7"/></g>'
];
let state,world,walker,playing=false,held='',player=null,marked='',markUntil=0;
let renderer,width=1,height=1,angle,elevation,zoom,yaw,pitch,spawned,buildBridge=false;
let drag=null,hover=null,beam=null,tipTimer,playback=0,previewSeed=seed();
const keys=new Set(),scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.075,150);
const caster=new T.Raycaster(),light=new T.DirectionalLight(0xfff2d9,2.15);
light.position.set(-10,19,9);
light.castShadow=true;
Object.assign(light.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:54});
light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.035;light.shadow.bias=-.0004;
scene.add(light,new T.HemisphereLight(0xfffafa,0xb3c8d7,1.74));
const walking=()=>playing&&mode==='walk';
const locked=()=>!playing||state.completed||$('dialog').open;
const focus=n=>n.obj.localToWorld(n.focus.clone());
const title=()=>chapters[chapter].name+' · '+names[length]+'连';
const text=(id,value)=>$(id).textContent=value;
function storeOptions(){try{localStorage.setItem(preferences,JSON.stringify({chapter,length,mode,lastThemes}));}catch{}}
function balance(){
 try{
   const {balance,records}=stats();
   text('balance',format(balance));text('wins','已通关 '+(records[slotId(chapter,length)]||0)+' 次');
 }catch{text('balance','读取失败');text('wins','无法读取存档');}
}
function choose(){
 for(const [i,b] of [...$('chapters').children].entries())pressed(b,i===chapter);
 for(const [i,b] of [...$('lengths').children].entries())pressed(b,i+3===length);
 for(const b of document.querySelectorAll('[data-mode]'))pressed(b,mode===b.dataset.mode);
 text('reward','+'+format(prize(length))+' 金币');text('rule',length+' 谜 · 找齐 '+visitorsFor(length)+' 只外星人');
 text('interval',length===3?'解开第三谜后，会出现一只外星人。':'第 '+Array.from({length:visitorsFor(length)},(_,i)=>Math.min(length,(i+1)*3)).join('、')+' 谜解开后，各出现一只外星人。');
 text('previewRoom',chapters[chapter].name+' · 随机预览');
 balance();storeOptions();
}
function lobby(){
 playing=false;held='';clearEffects();previewSeed=seed();
 $('play').hidden=true;$('lobby').hidden=$('preview').hidden=false;
 choose();preview();
}
function preview(){
 state=makePuzzle(chapter,length,previewSeed);
 loadRoom(true);
}
function start(){
 // Keep only a colour preference for each opening scene. No unfinished run is restored.
 let run;
 do{run=makePuzzle(chapter,length,seed());}
 while(run.seed===state?.seed||roomTheme(run)===lastThemes[chapter]);
 state=run;lastThemes[chapter]=roomTheme(run);state.runId=crypto.randomUUID();
 playing=true;held='';clearEffects();storeOptions();
 $('play').hidden=false;$('lobby').hidden=$('preview').hidden=true;
 loadRoom(true);status();canvas.focus({preventScroll:true});
}
function setup(){
 $('preview').firstElementChild.id='previewRoom';
 chapters.forEach((c,i)=>{
  const b=document.createElement('button');
  b.innerHTML='<svg viewBox="0 0 44 44" aria-hidden="true" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+icons[i]+'</svg><div><b>'+c.name+'</b><small>'+c.tag+'</small></div>';
  b.onclick=()=>{if(chapter!==i){chapter=i;previewSeed=seed();choose();preview();}};
  $('chapters').append(b);
 });
 for(let n=3;n<=10;n++){
  const b=document.createElement('button');b.textContent=names[n]+'连';
  b.onclick=()=>{length=n;choose();};$('lengths').append(b);
 }
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;choose();};
 $('start').onclick=start;
}
function report(message,style='',ms=2900){
 clearTimeout(tipTimer);text('report',message);$('report').className=style;$('report').hidden=false;
 tipTimer=setTimeout(()=>$('report').hidden=true,ms);
}
function modal(tag,heading,copy,actions){
 keys.clear();hover=drag=null;
 text('tag',tag);text('dialogTitle',heading);text('copy',copy);$('buttons').replaceChildren();
 actions.forEach(([label,fn],i)=>{
  const button=document.createElement('button');button.textContent=label;
  if(!i)button.className='primary';
  button.onclick=()=>{$('dialog').close();fn?.();};$('buttons').append(button);
 });
 $('dialog').showModal();
}
$('dialog').oncancel=e=>{if(state.completed)e.preventDefault();};
function reset(){
 angle=playing ? .13 : .39;elevation=playing ? .72 : .59;zoom=1;
 walker?.reset();yaw=walker?.spawn.yaw||0;pitch=-.13;hover=null;
 camera();
}
function camera(){
 cam.clearViewOffset();cam.aspect=width/height;
 if(walking()){
  cam.fov=69;cam.position.copy(walker.eye);
  cam.rotation.set(pitch,-yaw,0,'YXZ');
 }else{
  cam.fov=40;
  const small=width<=700;
  const left=playing||small?0:$('lobby').getBoundingClientRect().right;
  const bottom=playing||!small?0:$('lobby').offsetHeight+17;
  const available=Math.max(100,width-left);
  const radius=zoom*Math.max(30*height/Math.max(85,height-bottom),40*height/available+6);
  cam.far=Math.max(150,radius+75);
  cam.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)).multiplyScalar(radius);
  cam.position.y+=.44;cam.lookAt(0,.44,0);
  if(left||bottom)cam.setViewOffset(width,height,-left/2,bottom/2,width,height);
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 if(scene.fog){scene.fog.near=cam.position.length()+14;scene.fog.far=scene.fog.near+42;}
}
function resize(){
 width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
 renderer.setSize(width,height,false);camera();
}
function loadRoom(entry=false,animate=false){
 const previous=!entry&&walker?{position:walker.position.toArray()}:null;
 if(world){scene.remove(world.group);world.dispose();}
 world=makeRoom(state);scene.add(world.group);
 scene.background=new T.Color(world.sky);
 scene.fog=new T.Fog(world.sky,cam.position.length()+14,cam.position.length()+56);
 world.group.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=!o.material.transparent&&o.position.y>.12;
  o.receiveShadow=!o.material.transparent;
 });
 renderer.shadowMap.needsUpdate=true;
 walker=new Walker(new WalkScene(world.solids),previous);
 if(!state.branch&&state.room==='vault')walker.spawn.position.set(0,0,3.65);
 spawned=performance.now()/1000;buildBridge=animate;
 if(entry)reset();
 hover=null;$('tooltip').hidden=true;
}
function status(){
 const view=state.branch||state,t=goal(view),route=activeRoute(state);
 text('stage',title());text('number',Math.min(length,state.solved+(state.waiting?0:1))+' / '+length);
 text('visitorCount','外星人 '+state.caught+' / '+visitorsFor(length));
 text('visitorEta',state.completed?'已找齐':state.waiting?'已现身':'再解 '+(nextVisitor(state)-state.solved)+' 谜现身');
 $('visitors').classList.toggle('ready',state.waiting);
 $('steps').innerHTML=state.plan.map((_,i)=>'<i class="'+(i<state.solved?'past':i===state.solved&&!state.waiting?'now':'')+'"></i>').join('');
 const [objective,,,detail]=mission(state);
 text('room',rooms[view.room]);text('objective',objective);
 $('keyStrip').hidden=state.waiting||state.completed||(!insideChamber(state)&&t!=='find')||!!state.branch;
 $('branchLine').hidden=!state.branch;
 if(state.branch)text('branchLine',state.branch.label+'机关　·　'+(state.branch.completed?'已解开':'星门可返回'));
 text('keyCount','钥匙 '+keyCount(state)+' / 3');text('keyCode',keyCode(state));
 const help={
   visitor:walking()?'留意金色天线，对准后按 F':'找找金色天线，点击外星人',
   switch:'点击三个红色把手',find:'解开三扇门里的机关',sun:'选中日光棱镜，再点击太阳板',
   rune:state.room==='study'?'按大厅石碑上的顺序激活符印':'阅读石碑，再从月牙门进入书库',
   moon:state.room==='study'?'别忘了记下石碑上的方向':'选中月光石，再点击月牙靶',
   dial:'红点标北，点击可顺时针转动',water:'从水源开始，接到另一端',weight:'数一数每组果实的个数，点击选择',
   echo:'记住钟声和编号，点唱片可以重听',orbit:'已经点亮 '+view.orbitStep+' / 4 颗',
   mirror:'让光线抵达另一枚水晶',grid:'点击一盏灯也会翻转上下左右的灯'
 };
 text('extra',state.completed?'所有机关都已解开':world.targets.has('next')?'点击发光的星门进入下一间':detail||help[t]);
 text('mode',walking()?'切到全景':'第一人称');
 text('keys',walking()?'WASD 移动 · 拖动转向 · F 互动 · 空格跳跃':'点击互动 · 拖动旋转 · 滚轮缩放 · H 提示');
 $('reticle').hidden=!walking();
 $('belt').replaceChildren();$('belt').hidden=state.waiting||state.completed||!state.items.length||insideChamber(state)||t==='find'||!!state.branch||!!route;
 state.items.forEach((k,i)=>{
  const b=document.createElement('button');pressed(b,held===k);
  b.innerHTML='<span class="'+k+'">'+(k==='sun'?'☀':'☾')+'</span>'+(i+1)+'　'+tools[k];
  b.onclick=()=>equip(i);$('belt').append(b);
 });
}
function equip(i){
 if(locked()||$('belt').hidden||playback||!state.items[i])return;
 held=state.items[i];status();
 report('已选中'+tools[held]+'，点击对应的光板。','success',1750);canvas.focus({preventScroll:true});
}
import {modeRules} from './game-settings.js';
function hint(){
 if(locked()||playback)return;
 const [,help,id]=mission(state),n=world.targets.get(id);
 report(help,'success',6200*modeRules().hint);if(!n)return;
 marked=id;markUntil=performance.now()+6200*modeRules().hint;
 if(walking()){
   const d=focus(n).sub(walker.eye).normalize();
   yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);
 }else{
   const v=focus(n).project(cam);
   if(Math.abs(v.x)>.84||Math.abs(v.y)>.7)reset();
 }
 camera();
}
$('hint').onclick=hint;
$('journal').onclick=()=>{
 if(locked()||playback)return;
 const notes=[...state.clues];
 if(keyCount(state))notes.push('三钥门 · 赤铜、青玉、紫晶\n钥匙图案　'+keyCode(state)+'\n在藏光宝室找到图案相同的石匣。');
 const lines=notes.length?notes.join('\n\n'):'暂无线索。读过的石碑会自动记在这里。';
 modal(title(),'线索簿',lines+'\n\n已解开 '+state.solved+' / '+length+' 谜，找到 '+state.caught+' / '+visitorsFor(length)+' 只外星人。\n通关 +'+format(prize(length))+' 金币',[['继续探索']]);
};
$('leave').onclick=()=>{
 if(locked())return;
 modal(title(),'退出这次解谜？','已解开 '+state.solved+' / '+length+' 谜。这一局还没有奖励，重新进入会生成新地图，从第一谜开始。',[['继续解谜'],['退出本局',lobby]]);
};
$('mode').onclick=()=>{
 if(locked())return;mode=walking()?'overview':'walk';keys.clear();reset();status();storeOptions();
};
$('resetView').onclick=reset;
function chime(i){
 try{
  player??=new AudioContext();
  if(player.state==='suspended')player.resume();
  const osc=player.createOscillator(),gain=player.createGain(),now=player.currentTime;
  osc.frequency.value=[392,494,587,784,988][i];osc.type='sine';
  gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.15,now+.02);
  gain.gain.exponentialRampToValueAtTime(.001,now+.52);
  osc.connect(gain).connect(player.destination);osc.start();osc.stop(now+.55);
 }catch{} // Visual cues are sufficient when sound is disabled.
}
function listen(){
 const melody=(state.branch||state).melody;
 let i=0;
 function next(){
  if(i===melody.length){
   report('轮到你了，依次点钟。');playback=0;return;
  }
  const k=melody[i++],id='bell'+k,bell=world.targets.get(id);
  chime(k);report('第 '+i+' 声　·　'+(k+1)+' 号钟','success',610);
  marked=id;markUntil=performance.now()+510;
  bell.obj.scale.setScalar(1.22);
  playback=setTimeout(()=>{bell.obj.scale.setScalar(1);playback=setTimeout(next,220);},510);
 }
 next();
}
function clearBeam(){
 if(!beam)return;
 scene.remove(beam);beam.geometry.dispose();beam.material.dispose();beam=null;
}
function clearEffects(){
 clearTimeout(playback);playback=0;keys.clear();drag=hover=null;
 clearBeam();marked='';$('tooltip').hidden=$('marker').hidden=$('report').hidden=true;
}
function illuminate(end,item){
 clearBeam();
 const start=new T.Vector3(.2,-.9,.97).unproject(cam),d=end.clone().sub(start);
 beam=new T.Mesh(new T.CylinderGeometry(.065,.026,d.length(),9),new T.MeshBasicMaterial({color:item==='sun'?0xffef94:0x91fcff,transparent:true,depthTest:false}));
 beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 beam.position.copy(start).lerp(end,.5);beam.renderOrder=10;beam.userData.time=performance.now();
 scene.add(beam);
}
async function finish(run){
 try{
   const amount=await awardPuzzle(run);
   balance();
   await new Promise(resolve=>setTimeout(resolve,1350));
   if(run!==state||!playing)return;
   chime(4);
   const actions=[['再来一局',start],['返回选关',lobby]];
   if(length<10)actions.unshift(['挑战'+names[length+1]+'连',()=>{length++;start();}]);
   modal(chapters[chapter].name+'　/　全部解开',names[length]+'连通关！','已找到全部 '+run.caught+' 只外星人。\n+'+format(amount)+' 金币，已存入你的游戏存档。\n下次挑战将重新生成地图和谜底。',actions);
 }catch(e){
   if(run!==state||!playing)return;
   modal(title(),'奖励暂未确认',e.message+'\n请重试，已到账的奖励不会重复领取。',[['重新领取',()=>finish(run)],['放弃重试',lobby]]);
 }
}
function use(n){
 if(locked()||playback)return;
 if(!n){if(held||walking())report('这里没有机关。试试对准发光的物件。','',1600);return;}
 const before=goal(state),result=act(state,n.id,held);
 marked='';$('marker').hidden=true;
 if(result.clue){
   modal(rooms[state.room]+'　/　已记入线索簿','石碑上的刻字',result.text,[['记住了']]);return;
 }
 if(result.play){status();listen();return;}
 if(result.caught){chime(4);held='';}
 else if(n.id.startsWith('bell'))chime(Number(n.id.slice(-1)));
 else if(result.pass||result.key)chime(3);
 else if(result.move)chime(1);
 if(result.pass&&n.id==='target'){
   illuminate(focus(n),held);held='';
 }
 if(result.move||result.pass||result.caught||result.changed||(!state.waiting&&/^(lever|rune|dial|pipe|lamp|planet|fruit|mirror)\d$/.test(n.id))){
   loadRoom(result.move,result.pass&&before==='sun');
   status();
 }
 const message=result.appeared?'外星人现身了！在'+rooms[state.room]+'里找找看。':result.text;
 report((result.pass?'第 '+state.solved+' 谜解开！　':'')+message,result.pass||result.caught||result.key?'success':result.wrong?'wrong':'');
 if(result.finish)finish(state);
}
function pick(point){
 caster.setFromCamera(point,cam);return world.hit(caster);
}
function coords(e){
 const r=canvas.getBoundingClientRect();
 return {x:(e.clientX-r.left)*2/width-1,y:1-(e.clientY-r.top)*2/height};
}
canvas.onpointerdown=e=>{
 if(e.button!==0||drag||$('dialog').open)return;
 canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,elevation,yaw,pitch,moved:false};
};
canvas.onpointermove=e=>{
 if(!drag){hover=coords(e);return;}
 if(drag.id!==e.pointerId)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(x,y)<5)return;
 drag.moved=true;hover=null;
 if(walking()){yaw=drag.yaw+x*.005;pitch=clamp(drag.pitch-y*.005,-1.51,1.51);}
 else{angle=drag.angle-x*.007;elevation=clamp(drag.elevation+y*.006,.14,1.49);}
 camera();
};
canvas.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 const click=!drag.moved;drag=null;
 if(click&&!locked())use(pick(coords(e)));
};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointerleave=()=>hover=null;
canvas.onwheel=e=>{
 if(walking())return;
 e.preventDefault();zoom=clamp(zoom*Math.exp(.001*e.deltaY),.28,1.65);camera();
};
function key(e){
 if(e.altKey||e.ctrlKey||e.metaKey||locked())return;
 if(e.code==='Space'&&e.target.tagName==='BUTTON')return;
 if(['Space','ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
 keys.add(e.code);if(e.repeat)return;
 if(e.code==='KeyF')use(pick({x:0,y:0}));
 if(e.code==='Space'&&walking())walker.jump();
 if(e.code==='KeyH')hint();
 if(e.code==='KeyR')reset();
 if(e.code==='Escape')$('leave').click();
 if(e.code==='Digit1'||e.code==='Digit2')equip(+e.code.slice(-1)-1);
}
window.addEventListener('keydown',key);
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();hover=drag=null;});
window.addEventListener('storage',balance);
window.addEventListener('pageshow',e=>{
 if(e.persisted){$('dialog').close();lobby();}
});
function place(el,x,y){el.style.left=x+'px';el.style.top=y+'px';}
function markers(now){
 const marker=$('marker'),tooltip=$('tooltip');
 marker.hidden=true;tooltip.hidden=true;
 if(locked())return;
 if(marked&&now<markUntil){
  const n=world.targets.get(marked);
  if(n){
   const v=focus(n).project(cam);
   if(v.z<1&&v.z>-1){marker.hidden=false;place(marker,(1+v.x)*width/2,(1-v.y)*height/2);}
  }
 }
 const point=walking()?{x:0,y:0}:hover;
 if(!point||playback||drag)return;
 const hit=pick(point);canvas.style.cursor=hit?'pointer':'grab';
 if(!hit)return;
 text('tooltip',hit.name+(walking()?' · F':''));tooltip.hidden=false;
 place(tooltip,clamp((point.x+1)*width/2,84,width-84),clamp((1-point.y)*height/2+(walking()?42:-30),22,height-22));
}
let last=performance.now();
const down=k=>keys.has(k)?1:0;
function frame(now){
 const dt=clamp((now-last)/1000,0,.08);last=now;
 if(walking()&&!locked()){
   yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*1.86;
   pitch=clamp(pitch+(down('ArrowUp')-down('ArrowDown'))*dt*1.33,-1.51,1.51);
   walker.step(dt,down('KeyW')-down('KeyS'),down('KeyD')-down('KeyA'),yaw);
   camera();
 }
 if(beam){
  beam.material.opacity=1-(now-beam.userData.time)/510;
  if(beam.material.opacity<=0)clearBeam();
 }
 world.frame(now/1000,now/1000-spawned,buildBridge);
 if(state.waiting&&now/1000-spawned<.5)renderer.shadowMap.needsUpdate=true;
 if(buildBridge&&now/1000-spawned>=1){renderer.shadowMap.needsUpdate=true;buildBridge=false;}
 markers(now);renderer.render(scene,cam);requestAnimationFrame(frame);
}
function boot(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 setup();lobby();resize();new ResizeObserver(resize).observe($('view'));
 $('loading').hidden=true;requestAnimationFrame(frame);
}
try{boot();}catch(e){text('loading','地图加载失败，请刷新后重试。'+e.message);throw e;}
