import * as T from './vendor/three.module.js';
import {catalogs,skills,item,newMap,saveMap,loadMap,listMaps,boxesOf,roomForBox,checkMap} from './custom-map.js';
import {createCustomWorld} from './custom-world.js';
import {waterworksId} from './echo-waterworks.js';
import {disposeWorld} from './world.js';

const $=id=>document.getElementById(id);
const requested=new URLSearchParams(location.search).get('map');
let map=loadMap(requested)||listMaps().at(-1)||newMap(true),floor=0,tab='prop',kind='tree',mode='place',selected=null;
loadMap(waterworksId);
let pose={y:0,angle:0,scale:1},history=[],world,grid,highlight,toastTimer;
const stage=$('stage'),scene=new T.Scene(),camera=new T.OrthographicCamera(-32,32,25,-25,.1,2400);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;stage.append(renderer.domElement);
scene.background=new T.Color(0xdce6dd);scene.add(new T.HemisphereLight(0xfff8e4,0xa0b3a2,2.25));
const sun=new T.DirectionalLight(0xfff0d3,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.04;scene.add(sun,sun.target);
let yaw=.64,pitch=.63,zoom=1,panX=0,panZ=0;
const ray=new T.Raycaster(),mouse=new T.Vector2(),basePlane=new T.Plane(new T.Vector3(0,1,0),0);
const round=v=>Math.round(v*10)/10;
const current=()=>map.objects.find(o=>o.id===selected);
const label=o=>catalogs[o.group][o.type];
function notify(msg){$('notice').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').textContent='',3800);}
function persist(){
 try{saveMap(map);$('saveState').textContent='已存到本机';return true;}catch{$('saveState').textContent='本机保存失败';notify('浏览器未能保存，请检查本地存储空间。');return false;}
}
function commit(fn){
 history.push(JSON.stringify(map));if(history.length>35)history.shift();fn();persist();sync();
}
function useMap(next){
 map=next;floor=0;selected=null;history=[];mode='place';zoom=1;panX=panZ=0;pose={y:0,angle:0,scale:1};
 window.history.replaceState(null,'','?map='+map.id);persist();sync();
}
function removeHelper(o){if(!o)return;scene.remove(o);o.geometry.dispose();o.material.dispose();}
function rebuild(){
 if(world){scene.remove(world.group);disposeWorld(world);}
 removeHelper(grid);removeHelper(highlight);highlight=null;
 world=createCustomWorld(map,floor);scene.add(world.group);
 const lines=[];
 for(let x=Math.ceil(-map.width/4)*2;x<=map.width/2;x+=2)lines.push(x,.014,-map.depth/2,x,.014,map.depth/2);
 for(let z=Math.ceil(-map.depth/4)*2;z<=map.depth/2;z+=2)lines.push(-map.width/2,.014,z,map.width/2,.014,z);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(lines,3));
 grid=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x799080,transparent:true,opacity:.26,depthWrite:false}));grid.position.y=floor*80;scene.add(grid);
 const chosen=world.roots.get(selected);
 if(chosen){highlight=new T.BoxHelper(chosen,0xcf742a);scene.add(highlight);}
 const span=Math.max(map.width,map.depth,48);
 sun.position.set(-span*.6,floor*80+span,span*.55);sun.target.position.set(0,floor*80,0);
 Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:span*4});sun.shadow.camera.updateProjectionMatrix();
 view();
}
function view(){
 const width=stage.clientWidth,height=stage.clientHeight,aspect=width/Math.max(height,1),span=Math.max(map.width,map.depth);
 renderer.setSize(width,height,false);
 const half=Math.max((Math.abs(Math.cos(yaw))*map.width+Math.abs(Math.sin(yaw))*map.depth)/(2*aspect),
  (Math.abs(Math.sin(yaw))*map.width+Math.abs(Math.cos(yaw))*map.depth)*Math.sin(pitch)/2+4)*1.19/zoom;
 camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
 const look=new T.Vector3(panX,floor*80+1.4,panZ),d=span*2+100;
 camera.position.set(Math.sin(yaw)*Math.cos(pitch)*d,Math.sin(pitch)*d,Math.cos(yaw)*Math.cos(pitch)*d).add(look);
 camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.render(scene,camera);
}
const chips={prop:['#72915c','#b97c5f','#c49863','#9d794e','#719598','#8bbfbe','#baa174','#a9a797','#a8a486'],alien:['#b59b87','#91a969','#bf9681','#79918d'],box:['#669fa1','#d5ac63','#a185bf','#d57848','#76bac5','#d79153','#8a8058','#7393ac','#71967c','#757bbf']};
function option(select,value,text){select.add(new Option(text,value));}
function refreshFields(){
 const target=current(),values=target||pose;
 for(const key of ['x','z','y','angle','scale']){
  $(key).disabled=(key==='x'||key==='z')&&!target;$(key).value=values[key]??'';
 }
 $('move').disabled=$('remove').disabled=!target;
 $('selectMode').setAttribute('aria-pressed',String(mode==='select'||mode==='move'));
 $('objectList').replaceChildren();option($('objectList'),'','从本层物件中选择');
 for(const [i,o] of map.objects.filter(o=>o.floor===floor).entries())option($('objectList'),o.id,(i+1)+' · '+label(o)+'　('+o.x+', '+o.y+', '+o.z+')');
 $('objectList').value=selected??'';
 $('modeLabel').textContent=mode==='move'?'点击地图，移动所选物件':mode==='select'?'点击地图选择物件':tab==='rules'?'地图规则':('正在放置　'+catalogs[tab][kind]);
}
const fields=[['name','关卡名称','text'],['width','宽度 m',20,300],['depth','长度 m',20,300],['floors','楼层数',1,12],['ammo','弹药 / 发',0,99999],['seconds','时间 / 秒',1,86400],['hints','提示次数',0,999],['boxLimit','全图箱子上限',0,999]];
for(const [key,title,min,max] of fields){
 const l=document.createElement('label'),input=document.createElement('input');l.textContent=title+' ';input.id='rule-'+key;
 input.type=min==='text'?'text':'number';if(input.type==='number'){input.min=min;input.max=max;input.step=1;}else input.maxLength=32;
 l.append(input);$('rulesFields').append(l);
 input.addEventListener('change',()=>{
  const val=input.type==='text'?input.value.trim():input.valueAsNumber;
  let msg='';
  if(!input.value.trim()||!input.checkValidity()||(key==='name'&&!val))msg='请输入有效的'+title+'。';
  else if(key==='floors'&&map.objects.some(o=>o.floor>=val))msg='要移除的楼层还有物件，请先移走或删除。';
  else if(key==='boxLimit'&&boxesOf(map).length>val)msg='上限不能低于已经放置的箱子数。';
  else if((key==='width'||key==='depth')&&map.objects.some(o=>Math.abs(key==='width'?o.x:o.z)>val/2))msg='缩小后会有物件超出边界，请先把它们移进来。';
  if(msg){notify(msg);input.value=map[key];return;}
  if(val!==map[key])commit(()=>{map[key]=val;floor=Math.min(floor,map.floors-1);});
 });
}
function panel(){
 $('floorLabel').textContent='第 '+(floor+1)+' 层 / 共 '+map.floors+' 层';
 $('mapTitle').textContent=map.name;$('overview').textContent=map.width+' × '+map.depth+' 米 · '+map.objects.filter(o=>o.group==='alien').length+' 位访客 · '+boxesOf(map).length+' 个箱子';
 $('floor').replaceChildren();for(let i=0;i<map.floors;i++)option($('floor'),i,(i+1)+' F');$('floor').value=floor;
 $('undo').disabled=!history.length;$('palettePanel').hidden=tab==='rules';$('rulesPanel').hidden=tab!=='rules';
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));
 $('boxRules').hidden=tab!=='box';$('palette').replaceChildren();
 if(tab==='rules'){
  $('library').replaceChildren();for(const m of listMaps())option($('library'),m.id,m.name);$('library').value=map.id;
  for(const [key] of fields)$('rule-'+key).value=map[key];
 }else{
  $('paletteTitle').textContent={prop:'场景物件',alien:'访客种类',box:'技能补给箱'}[tab];
  for(const [i,[k,title]] of Object.entries(catalogs[tab]).entries()){
   const b=document.createElement('button'),chip=document.createElement('b');chip.style.setProperty('--chip',chips[tab][i%chips[tab].length]);
   b.append(chip,document.createTextNode(title));b.setAttribute('aria-pressed',String(mode==='place'&&k===kind));b.addEventListener('click',()=>{kind=k;mode='place';selected=null;sync();});$('palette').append(b);
  }
  if(tab==='box'){$('quantity').value=boxesOf(map,kind).length;$('kindLimit').value=map.limits[kind];}
 }
 refreshFields();
}
function sync(){if(!current())selected=null;panel();rebuild();}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{
 tab=b.dataset.tab;kind=tab==='rules'?null:Object.keys(catalogs[tab])[0];selected=null;mode=tab==='rules'?'select':'place';sync();
};
$('floor').onchange=()=>{floor=+$('floor').value;selected=null;if(mode==='move')mode='select';sync();};
$('undo').onclick=()=>{if(history.length){map=JSON.parse(history.pop());floor=Math.min(floor,map.floors-1);selected=null;persist();sync();}};
$('library').onchange=()=>{const next=loadMap($('library').value);if(next)useMap(next);};
$('newMap').onclick=()=>{let m=newMap();m.name='自建关 '+(listMaps().length+1);useMap(m);$('rule-name').focus();$('rule-name').select();};
$('selectMode').onclick=()=>{mode='select';sync();};
$('objectList').onchange=()=>{selected=$('objectList').value;mode='select';sync();};
$('move').onclick=()=>{mode='move';panel();};
$('remove').onclick=()=>{if(current())commit(()=>{map.objects=map.objects.filter(o=>o.id!==selected);selected=null;mode='select';});};
$('overhead').onclick=()=>{pitch=pitch>1.5?.63:Math.PI/2-.001;$('overhead').textContent=pitch>1.5?'斜视':'俯视';view();};
for(const key of ['x','z','y','scale','angle'])$(key).onchange=()=>{
 const value=$(key).valueAsNumber;
 if(!Number.isFinite(value)||!$(key).checkValidity()||(key==='x'&&Math.abs(value)>map.width/2)||(key==='z'&&Math.abs(value)>map.depth/2)){notify('数值超出可摆放范围。');refreshFields();return;}
 if(key==='y')$('snap').checked=false;
 if(current())commit(()=>{current()[key]=value;});else{pose[key]=value;refreshFields();}
};
$('kindLimit').onchange=()=>{
 const n=$('kindLimit').valueAsNumber;
 if(!Number.isInteger(n)||n<boxesOf(map,kind).length||n>999){notify('上限需在已放置数量与 999 之间。');panel();return;}
 commit(()=>map.limits[kind]=n);
};
$('quantity').onchange=()=>{
 const n=$('quantity').valueAsNumber,list=boxesOf(map,kind),delta=n-list.length;
 if(!Number.isInteger(n)||n<0||delta>roomForBox(map,kind)){notify('数量需符合本类上限和全图箱子上限。');panel();return;}
 if(delta===0)return;
 commit(()=>{
  if(delta<0){const ids=new Set(list.slice(n).map(o=>o.id));map.objects=map.objects.filter(o=>!ids.has(o.id));return;}
  const cols=Math.max(1,Math.floor(map.width/3)),rows=Math.max(1,Math.floor(map.depth/3));
  const used=new Set(boxesOf(map).filter(o=>o.floor===floor).map(o=>o.x+','+o.z));
  for(let i=0,added=0;added<delta;i++){
   const x=round(-map.width/2+1.5+(i%cols)*3),z=round(map.depth/2-1.5-(Math.floor(i/cols)%rows)*3);
   if(i<cols*rows&&used.has(x+','+z))continue;
   map.objects.push(item('box',kind,x,z,Math.floor(i/(cols*rows))*1.8,floor));added++;
  }
 });
};
const canvas=renderer.domElement;
function clickMap(event){
 const rect=canvas.getBoundingClientRect();mouse.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);ray.setFromCamera(mouse,camera);
 const hits=ray.intersectObject(world.group,true);
 const owner=object=>{for(let p=object;p;p=p.parent)if(p.userData.editorId)return p.userData.editorId;return null;};
 if(mode==='select'){selected=hits.length?owner(hits[0].object):null;sync();return;}
 const moving=mode==='move'?current():null;
 if(mode==='move'&&!moving)return;
 const auto=$('snap').checked,offset=floor*80;
 const hit=auto?hits.find(h=>!moving||owner(h.object)!==moving.id):null;
 basePlane.constant=-(offset+(auto?0:(moving||pose).y));
 const p=hit?hit.point:ray.ray.intersectPlane(basePlane,new T.Vector3());if(!p)return;
 const x=round(p.x),z=round(p.z),y=auto?round(Math.max(0,p.y-offset)):(moving||pose).y;
 if(Math.abs(x)>map.width/2||Math.abs(z)>map.depth/2||y>60){notify('请在地图边界内、离地 0～60 米的位置摆放。');return;}
 if(moving){commit(()=>{Object.assign(moving,{x,y,z});mode='select';});return;}
 if(tab==='rules')return;
 if(tab==='box'&&roomForBox(map,kind)<=0){notify('箱子数量已达上限，可在下方面板调整。');return;}
 commit(()=>{const o=item(tab,kind,x,z,y,floor,pose.angle,pose.scale);map.objects.push(o);selected=o.id;});
}
let drag=null;
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{if(drag)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,panX,panZ,pan:e.button===2||e.shiftKey,moved:false};};
canvas.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>4)drag.moved=true;if(!drag.moved)return;
 if(drag.pan){const k=2*camera.top/stage.clientHeight;panX=drag.panX-k*(dx*Math.cos(yaw)+dy*Math.sin(yaw));panZ=drag.panZ+k*(dx*Math.sin(yaw)-dy*Math.cos(yaw));}
 else{yaw=drag.yaw-dx*.008;pitch=T.MathUtils.clamp(drag.pitch+dy*.006,.18,Math.PI/2-.001);$('overhead').textContent=pitch>1.5?'斜视':'俯视';}
 view();
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{if(!drag||e.pointerId!==drag.id)return;const click=!drag.moved&&!drag.pan;drag=null;if(click)clickMap(e);};
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.0015),.45,12);view();};
$('preview').onclick=()=>{const error=checkMap(map);if(error){notify(error);return;}if(persist())location.assign('./?custom='+encodeURIComponent(map.id));};
new ResizeObserver(view).observe(stage);useMap(map);
