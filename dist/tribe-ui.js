import * as T from './vendor/three.module.js';
import {exchangeCost,parts} from './factory-state.js';
import {dismantleSpare,craftDrill,buyMaterial,currency,capacity,drillPeriod,packDrill,takeOre,conflict,miningStatus,intel,veins,stations,recipes,allies,foes,nearMine,mine,drillCost,workshop,craft,costText,dist,trades,diplomacy,expedition} from './tribe-state.js';
import {caveWalls,inCave,wide,navigation,water,walls} from './siege-terrain.js';
export function world(scene){
 const tags=[],flags=[],decals=[],rock=new T.OctahedronGeometry(),cube=new T.BoxGeometry(),mats=new Map();
 function add(g,c,x,y,z,w,h,d,geo=cube,light=false){
 const key=c+'-'+light;
 if(!mats.has(key))mats.set(key,light?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,flatShading:true}));
 const o=new T.Mesh(geo,mats.get(key));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o;
 }
 function label(g,title,y,color){
 const el=document.createElement('canvas');el.width=384;el.height=80;
 const ctx=el.getContext('2d');ctx.fillStyle='#07182ce8';ctx.fillRect(0,0,384,80);ctx.fillStyle=color;ctx.fillRect(0,0,9,80);
 ctx.font='bold 40px Microsoft YaHei, sans-serif';ctx.textAlign='center';ctx.fillText(title,192,54);
 const texture=new T.CanvasTexture(el);texture.colorSpace=T.SRGBColorSpace;
 const tag=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));g.add(tag);tag.scale.set(6,1.25,1);tag.position.y=y;if(wide)tags.push([tag,g]);
 }
 const minerals=[];
 let caveFrame=()=>{};
 if(wide){
 const cavern=new T.Group();scene.add(cavern);
 const stone=new T.DodecahedronGeometry(1,0),glow=0xffc366;
 const lamp=(x,z)=>{
 add(cavern,0x5b4031,x,.65,z,.25,1.3,.25);
 add(cavern,glow,x,1.42,z,.34,.42,.34,cube,true);
 };
 for(const side of [-1,1]){
 for(const z of [4,-2,-8,-16,-28,-42,-55,-69])lamp(side*4.5,z);
 for(let j=0;j<5;j++)add(cavern,0x564936,side*3.1,.025,-3-j*3,.15,.05,3);
 }
 add(cavern,0x273140,0,.015,-42,68,.04,60);
 const sections=[];
 for(const o of caveWalls){
 const g=new T.Group();cavern.add(g);
 const x=(o.l+o.r)/2,z=(o.t+o.b)/2,w=o.r-o.l,d=o.b-o.t;
 const inner=o.t>-70&&o.b< -20;
 const h=inner?4:14;
 add(g,0x263249,x,h/2,z,w,h,d);
 const n=Math.ceil(Math.max(w,d)/3);
 for(let j=0;j<n;j++){
 const f=(j+.5)/n-.5;
 const b=add(g,[0x39465c,0x46516b,0x2b3449][j%3],x+(w>d?w*f:0),h*.45,z+(w>d?0:d*f),2.6,h*(.66+.13*Math.sin(j)),2.6,stone);
 b.rotation.y=j;
 }
 sections.push({g,o});
 }
 const roof=new T.Group();cavern.add(roof);
 add(roof,0x242940,0,14,-42,74,2,66);
 for(let j=0;j<40;j++)add(roof,0x354258,(j%8-3.5)*8,13,-18-Math.floor(j/8)*12,7,3+j%5,9,stone);
 const gate=new T.Group();cavern.add(gate);gate.position.z=-9.6;
 for(const k of [-1,1]){
 add(gate,0x7a4b32,k*5.9,4,0,.95,8,1.5);
 add(gate,glow,k*5.9,5,.82,.32,3,.2,cube,true);
 }
 add(gate,0x44312e,0,8,0,14,1.1,1.6);
 add(gate,0x202938,0,11,0,12,5.2,2.2);
 label(gate,'岩心矿洞',6.9,'#ffda83');
 for(const z of [-19,-37,-56,-68]){
 for(const x of [-30,30])add(cavern,0x71482f,x,5,z,.9,10,.9);
 add(cavern,0x60452f,0,10,z,62,.8,1);
 for(let x=-24;x<=24;x+=12)add(cavern,glow,x,9.45,z,1.6,.26,.5,cube,true);
 }
 const fall=new T.Group();cavern.add(fall);
 const ring=add(fall,0xff5137,0,.14,0,4,4,1,new T.RingGeometry(.92,1,48),true);ring.rotation.x=-Math.PI/2;
 const rubble=Array.from({length:7},(_,i)=>add(fall,0x954f3a,Math.sin(i*4)*2,9,Math.cos(i*4)*2,.9,1.3,1.1,stone));
 caveFrame=s=>{
 const h=s.hero,inside=inCave(h);
 cavern.visible=Math.hypot(h.x,h.z+42)<250;
 for(const {g,o} of sections)g.visible=!inside||Math.hypot(h.x-Math.min(o.r,Math.max(h.x,o.l)),h.z-Math.min(o.b,Math.max(h.z,o.t)))>6;
 gate.visible=!inside||h.z< -20;
 roof.visible=true;
 for(const [i,g] of minerals.entries()){
 const d=dist(h,veins[i]);
 g.visible=(inside||Math.abs(h.x)<6&&h.z<0&&h.z> -12)&&d<25;
 g.userData.cluster.scale.y=Math.max(.12,Math.min(1,(d-1.2)*.67));
 }
 const hazard=s.realm.collapse;
 fall.visible=!!hazard;
 if(hazard){
 fall.position.set(hazard.x,0,hazard.z);
 ring.material.color.setHex(Math.sin(s.time*17)>0?0xff3622:0xffbc42);
 rubble.forEach((u,i)=>{u.position.y=1+Math.min(9,hazard.left*6)+i*.25;u.rotation.x=s.time*2+i;});
 }
 };
 }
 const bases=[];
 for(const [i,[name,x,z]] of [...allies,...foes].entries()){
 const g=new T.Group();bases.push(g);scene.add(g);g.position.set(x,0,z);
 const tint=i<allies.length?0x5affb5:0xff565d;
 for(const k of [-1,1]){
 add(g,0x22384b,k*2.5,1.65,0,1.3,3.3,2.8);flags.push([i,add(g,tint,k*2.5,3.45,0,1.44,.32,3,cube,true)]);
 add(g,0x7289a0,k*2.5,4.8,0,.12,3,.12);
 flags.push([i,add(g,tint,k*2.5+.63,5.75,0,1.35,.91,.13)]);
 }
 add(g,0x344b66,0,1.5,-1.7,4,3,1.3);flags.push([i,add(g,tint,0,2.8,-.99,3.85,.23,.15,cube,true)]);
 label(g,name,7,i<allies.length?'#71feca':'#ff937a');
 }
 for(const [i,m] of veins.entries()){
 const g=new T.Group();scene.add(g);g.position.set(m.x,0,m.z);minerals.push(g);
 const cluster=new T.Group();g.add(cluster);g.userData.cluster=cluster;
 for(let j=0;j<8;j++){
 const a=j*2.4;add(cluster,0x2b394f,Math.sin(a),.28,Math.cos(a),.88,.7,.86,rock);
 add(cluster,m.color,Math.sin(a)*.76,.92,Math.cos(a)*.76,.46,1.05+(j%3)*.44,.49,rock).rotation.z=Math.sin(a)*-.47;
 }
 add(g,m.color,0,.06,0,2.1,2.1,1,new T.RingGeometry(.96,1,40),true).rotation.x=-Math.PI/2;
 label(g,m.name,3.75,'#'+m.color.toString(16).padStart(6,'0'));
 if(wide)g.children.at(-1).scale.set(3.6,.75,1);
 const rig=new T.Group();g.add(rig);decals.push(rig);
 for(const k of [-1,1])add(rig,0xf7b047,k*1.5,1.45,0,.3,3,.6);
 add(rig,0x27445e,0,2.9,0,3.5,.42,.9);add(rig,0x6affd3,0,2.95,.48,2.7,.14,.1,cube,true);
 }
 const workers=[...allies,...foes].map(([name],i)=>{
 const root=new T.Group(),body=new T.Group(),tool=new T.Group();
 scene.add(root);root.add(body);body.add(tool);
 const coat=[0x28b681,0x428cec,0xd55233,0x9964cc,0x49828d,0xd55233,0x9964cc,0x99335a,0xda4433,0x4d8bca][i%10],dark=0x202a3c;
 add(body,coat,0,1.09,0,.81,.84,.55);
 add(body,dark,0,.78,0,.86,.15,.59);
 add(body,0xefad77,0,1.74,.03,.58,.53,.56);
 add(body,0xffb51e,0,2.06,.04,.76,.29,.7);
 add(body,0xffdc42,0,1.96,.15,.85,.09,.81);
 add(body,0xfffee0,0,2.06,.43,.24,.16,.12,cube,true);
 const legs=[];
 for(const k of [-1,1]){
 add(body,dark,k*.14,1.8,.32,.075,.09,.04);
 const leg=new T.Group();leg.position.set(k*.2,.75,0);body.add(leg);legs.push(leg);
 add(leg,dark,0,-.35,0,.32,.68,.36);add(leg,0x633b22,0,-.63,.06,.35,.19,.5);
 add(body,0xffda55,k*.24,1.11,.28,.08,.69,.05);
 }
 add(body,coat,-.5,1.13,0,.22,.62,.32);
 add(body,0xefad77,-.5,.79,.03,.22,.2,.24);
 add(body,0x925331,0,1.12,-.49,.86,.73,.48);
 for(const y of [.9,1.4])add(body,0xd59859,0,y,-.49,.95,.09,.54);
 const ore=add(body,0xffffff,0,1.58,-.5,.54,.5,.38,rock);
 const mat=ore.material.clone();ore.material=mat;
 tool.position.set(.53,1.38,0);
 add(tool,coat,0,0,.28,.24,.28,.59);
 add(tool,0xefad77,0,0,.63,.25,.26,.21);
 add(tool,0x744024,0,.32,.64,.115,1.53,.115);
 add(tool,0xcce4e8,0,1.04,.64,.19,.21,1.05);
 for(const k of [-1,1])add(tool,0x75859b,0,.95,.64+k*.6,.14,.16,.32).rotation.x=k*.52;
 const tag=new T.Group();root.add(tag);
 label(tag,name.slice(0,2)+'矿工',3.32,'#ffcf55');tag.scale.set(.64,1,.64);
 tag.children[0].scale.y=.89;
 return (c,time,hero)=>{
 const m=c.miner;
 root.visible=!!(m&&c.hp&&(!wide||dist(m,hero)<180&&(!inCave(m)||inCave(hero)&&dist(m,hero)<18)));if(!root.visible)return;
 root.position.set(m.x,Math.abs(m.z+10)<3.3?.19:0,m.z);
 body.rotation.y=m.yaw;
 const dig=m.phase==='dig',walk=m.phase==='out'||m.phase==='home';
 const a=time*8+i*1.5,stride=walk?Math.sin(a)*.62:0;
 legs[0].rotation.x=stride;legs[1].rotation.x=-stride;
 body.position.y=Math.abs(stride)*.14;
 body.rotation.x=dig?.13+.16*Math.sin(a):0;
 tool.rotation.x=dig?.68+Math.sin(a)*1.03:-.48+stride*.31;
 ore.visible=!!m.load;
 mat.color.setHex(veins[m.mine].color);
 };
 });
 return s=>{
 caveFrame(s);
 workers.forEach((draw,i)=>draw(s.realm.clans[i],s.time,s.hero));
 for(const [tag,g] of tags){
 if(!g.parent||g.parent!==scene||minerals.includes(g))continue;
 const d=dist(s.hero,g.position);
 tag.visible=d<160;
 const k=Math.min(1.6,.52+d*.012);tag.scale.set(6*k,1.25*k,1);
 }
 decals.forEach((g,i)=>g.visible=s.realm.drills.some(v=>v.i===i));
 for(const [i,o] of flags)o.material=mats.get((s.realm.clans[i].ally?0x5affb5:0xff565d)+'-'+!!o.material.isMeshBasicMaterial);
 bases.forEach((b,i)=>b.visible=!!s.realm.clans[i].hp&&(!wide||dist(s.hero,s.realm.clans[i])<290));
 };
}
export function tribeUI({get,card,close,save,toast,scene,visit}){
 const $=id=>document.getElementById(id),updateWorld=world(scene);
 const board=$('intel'),hint=$('hint');
 const rows=[...allies,...foes].map(([name])=>{
 const row=document.createElement('div');
 row.innerHTML='<b>'+name.slice(0,2)+'</b><small></small><span></span><em></em>';
 board.append(row);
 return row;
 });
 const topBar=document.querySelector('.top');
 const layout=new ResizeObserver(()=>{
 const y=topBar.offsetHeight+10;
 hint.style.top=y+'px';
 board.style.top=(y+hint.offsetHeight+10)+'px';
 });
 layout.observe(topBar);layout.observe(hint);
 let lastReport=-1;
 function report(s){
 board.hidden=false;
 if(wide){
 if(s.time>=lastReport&&s.time-lastReport<.35)return;
 lastReport=s.time;
 const priority=c=>!c.hp?9:c.id===s.realm.target?0:c.raid||s.enemies.some(u=>u.clan===c.id&&!u.guard)?1:c.sortie?2:3;
 const sorted=s.realm.clans.map(c=>({c,p:priority(c),d:dist(c,s.hero)})).sort((a,b)=>a.p-b.p||a.d-b.d);
 sorted.forEach(({c},i)=>rows[c.id].style.order=i);
 const title='五十部落动向 · 敌营 '+s.realm.clans.filter(c=>!c.ally&&c.hp).length,header=board.firstElementChild;
 if(header.textContent!==title)header.textContent=title;
 }
 for(const c of s.realm.clans){
 const row=rows[c.id];
 const side=(c.ally?'友 · ':'敌 · ')+c.name.slice(0,2);
 if(row.firstElementChild.textContent!==side){
 row.firstElementChild.textContent=side;
 row.className=c.ally?'friendly':'hostile';
 }
 const [state,tone]=intel(s,c),stock=row.children[1],tag=row.children[2];
 const work=conflict(s,c)||miningStatus(c);
 if(row.lastElementChild.textContent!==work)row.lastElementChild.textContent=work;
 const count=c.hp?'驻军 '+c.reserve:'';
 if(stock.textContent!==count)stock.textContent=count;
 if(tag.textContent!==state){tag.textContent=state;tag.className=tone;}
 }
 }
 let target=null,waypoint=null,routeTime=0;
 function feedback(msg,fn){save();const top=$('card').scrollTop;fn();$('card').scrollTop=top;toast(msg);}
 const back=['返回战场',close,'gold'];
 function intro(){
 card(wide?'五十部落荒原':'部落远征 · 星陨河谷',(wide?'<p>1000 米 × 1000 米 · 主厂独立，另有 25 个盟友和 25 个敌对部落。十六处矿脉都在主厂正北的矿洞，沿琥珀色路灯步行进洞。</p>':'')+(wide?'<p>敌营 20 万生命 · 初始驻军 100 人 · 遭遇远征或盟军袭击时全部驻军出营迎战。前 15 分钟安心发展，远方部落会更晚出击。进度自动保存。</p>':'')+'<p>开局 '+(wide?15:3)+' 分钟内，敌部落不会主动出击。此后它们自行判断是否来袭，没有波次。主动进攻会提前解除对方的保护限制。</p><p>① '+(wide?'走近晶簇按 X 架矿机，再按 X 每次取一份。红圈出现就躲开落石。':'点「矿脉」选目的地，自动走近，按住 X 采矿。当地可架设矿机。')+'<br>② '+(wide?'在「工坊 → 回收点商店」购买基础物资，':'')+'在「工坊」加工基础材料，回兵工厂造 1～30 级兵。' + (wide?'每击败一名敌兵获得 1 回收点，并随机获得 1 份铁矿石、硫磺矿、磁铜或星砂，自动入库。':'击败敌人不掉材料。') + '<br>③ 点「部落」向盟友借款、要物资或联合行动，也可以主动攻打敌营。攻克所有敌营后自动返回主页。</p><p>WASD 移动，左键拖动转视角，空格自动射击，F 进厂。菜单暂停，独立存档。</p>',[[wide?'矿洞说明':'前往矿脉',mines],['查看部落',council],['返回战场',close,'gold']]);
 }
 function go(v){target=v;waypoint=null;routeTime=0;close();toast('前往'+v.name+' · WASD 取消导航');}
 function walk(input,dt){
 const {s}=get();
 if(input.x||input.z)target=null;
 if(!target)return;
 if(dist(s.hero,target)<3.55){toast('已抵达'+target.name);target=null;return;}
 if((routeTime-=dt)<=0||!waypoint||dist(s.hero,waypoint)<.18){
 waypoint=navigation()(s.hero,target);routeTime=.5;
 }
 const len=dist(waypoint,s.hero)||1,scale=Math.min(1,len/(13*dt||1))/len;
 input.x=(waypoint.x-s.hero.x)*scale;input.z=(waypoint.z-s.hero.z)*scale;
 }
 function interact(){
 const {s,d}=get(),i=nearMine(s);
 if(!wide)return;
 if(i<0){toast('靠近洞内矿脉才能操作');return;}
 const rig=s.realm.drills.find(a=>a.i===i);
 toast(rig?takeOre(s,d):mine(s,d,true));save();
 }
 function drillButton(s,d,refresh){
 return ['制造 1 台矿机 · 可用 '+s.realm.spareDrills+' 台<small>'+costText(drillCost)+'　｜　现有钢 '+d.stock[3]+'、铁矿石 '+d.stock[40]+'</small>',()=>feedback(craftDrill(s,d),refresh),'project'];
 }
 function spareActions(s,d,refresh){
 const actions=[drillButton(s,d,refresh)];
 if(s.realm.spareDrills>0)actions.push(['拆解 1 台库存矿机<small>全额返还 '+costText(drillCost)+'</small>',()=>feedback(dismantleSpare(s,d),refresh),'project']);
 return actions;
 }
 function mines(){
 const {s,d}=get(),r=s.realm,i=nearMine(s);
 const actions=[];
 if(wide){
 const rig=r.drills.find(a=>a.i===i);
 if(i>=0){
 if(rig){
 actions.push(['取 1 份 · '+veins[i].name,()=>{interact();close();},'gold'],['拆解此处矿机 · 全额返还 '+costText(drillCost),()=>feedback(packDrill(s,d),mines)]);
 }else if(r.spareDrills)actions.push(['架设 1 台矿机',()=>{interact();close();},'gold']);
 }
 actions.push(...spareActions(s,d,mines));
 const stock=r.drills.map(a=>'<p>'+veins[a.i].name+'　'+(a.ore||0)+' / '+capacity(s)+'　'+(a.ore>=capacity(s)?'已满':Math.ceil(a.time/(r.contract>s.time?2:1))+' 秒后出矿')+'</p>').join('');
 card('矿机 · 可用 '+r.spareDrills+' 台 · 已架 '+r.drills.length+' 台','<p>主厂正北，沿琥珀灯步行入洞。矿点固定，没有自动导航。深处矿种更稀有，红圈亮起请躲开落石。</p><p>开局赠送 5 台矿机。靠近矿脉按 X 放置 1 台，不再扣材料。矿机每 10～50 秒产 1 份，装满暂停。回到机器旁每按一次 X 取 1 份。先取空再拆机，每台退回 2 份钢和 1 份铁矿石，不保留整机。</p>'+stock,actions.concat([['工坊',mill],back]));
 return;
 }
 if(i>=0){
 actions.push(['开采 '+veins[i].name+' · 2.5 秒',()=>{toast(mine(s,d));close();},'gold']);
 if(!r.drills.some(a=>a.i===i))actions.push(['架矿机 · '+costText(drillCost),()=>feedback(mine(s,d,true),mines)]);
 }
 veins.forEach((v,j)=>actions.push([v.name+'　'+Math.round(dist(v,s.hero))+' 米 · '+parts[v.k]+' × '+d.stock[v.k]+'<small>'+(r.drills.some(a=>a.i===j)?'矿机运行中':'手采每批 '+v.n)+' · '+(j===5?'合金压头原料 · ':'')+'点击导航</small>',()=>go(v),'project']));
 actions.push(['回主厂',()=>go({...s.base,name:'主厂'})],['工坊',mill],back);
 card('矿脉勘探','<p>在矿点附近按住 X 连续开采，或架设矿机自动运回。每台矿机每 14 秒采一批。'+(r.contract>s.time?'青松合作剩余 '+Math.ceil(r.contract-s.time)+' 秒。':'')+'</p>',actions);
 }
 function recycleShop(){
 const {d}=get();
 const goods=exchangeCost.map((price,k)=>[
 parts[k]+' × 1　·　'+price+' 回收点<small>库存 '+d.stock[k]+'</small>',
 ()=>feedback(buyMaterial(d,k),recycleShop),'project']);
 card('回收点商店 · 余额 '+d.credits+' 点','<p>点击购买，直接放入仓库。每击败一名敌兵获得 1 回收点。</p>',goods.concat([['返回工坊',mill],back]));
 $('card').scrollTop=0;
 }
 function mill(){
 const {s,d}=get(),r=s.realm,actions=[];
 if(wide)actions.push(['回收点商店 · 余额 '+d.credits+' 点',recycleShop,'gold'],...spareActions(s,d,mill));
 for(let j=0;j<stations.length;j++){
 const [name,c]=stations[j];
 if(!r.stations[j]){
 actions.push(['建造'+name+'<small>'+costText(c)+'</small>',()=>feedback(workshop(s,d,j),mill),'project']);continue;
 }
 recipes.forEach(([station,recipe,k,n],i)=>{
 if(station!==j)return;
 const queue=r.jobs.filter(a=>a.k===k);
 actions.push([parts[k]+' +'+n+'　·　库存 '+d.stock[k]+(queue.length?'　排队 '+queue.length:'')+'<small>'+name+' · '+costText(recipe)+' · '+(j===3?8:3)+' 秒</small>',()=>feedback(craft(s,d,i),mill),'project']);
 });
 }
 const sellPrice=wide?4:12;
 actions.push(['卖 4 钢 · +'+sellPrice+' '+currency,()=>{
 if(d.stock[3]<4)return toast('需要 4 钢');
 d.stock[3]-=4;d.credits+=sellPrice;feedback('出售成功',mill);
 }],['雇工赶制 · 10 '+currency,()=>{
 if(!r.jobs.length||d.credits<10)return toast('需要工单和 10 '+currency);
 const j=r.jobs.shift();d.credits-=10;d.stock[j.k]+=j.n;feedback('已完成 '+parts[j.k],mill);
 }],[wide?'矿洞':'矿脉',mines],back);
 card('部落工坊','<p>'+veins.slice(0,8).map(v=>parts[v.k]+' '+d.stock[v.k]).join('　')+'</p><p>点击产品排队，退出菜单后开工。光晶压铸机需要精密锻台制造的合金压头。</p>',actions);
 }
 function contact(id,choice=0){
 const {s,d}=get(),c=s.realm.clans[id],debt=c.debt;
 const name=k=>k===-1?currency:parts[k],act=a=>()=>feedback(diplomacy(s,d,id,a,choice),()=>c.ally?contact(id,choice):council());
 const actions=[];
 const [k,n]=trades[choice];
 actions.push(['进入'+c.name,()=>{target=null;visit(id);},'project gold']);
 actions.push(['借 '+n+' '+name(k),act('loan'),'gold'],['直接要 '+Math.ceil(n/2)+' '+name(k)+(c.trust<=6?' · 本次会结仇':' · 信任 −6'),act('gift')],['送出 '+n+' '+name(k),act('donate')]);
 if(debt)actions.push(['归还 '+debt[1]+' '+name(debt[0]),act('repay')]);
 actions.push([id?'联合防守 · 援军 3 人':'联合采矿 · 75 秒双倍',act('coop'),'project']);
 trades.forEach(([a],j)=>actions.push([name(a),()=>contact(id,j),j===choice?'gold':'']));
 actions.push(['返回部落',council],back);
 card(c.name+' · 信任 '+c.trust,'<p>选择下方资源后借取、索要或赠送。每次只能借一笔，按原数归还增加信任。每次直接索要成功扣 6 点信任。信任归零，部落立刻转为敌对。</p><p>'+name(k)+'　你有 '+(k===-1?d.credits:d.stock[k])+'　对方有 '+(k===-1?c.bank:c.stores[k])+'<br>赠送冷却 '+Math.max(0,Math.ceil(c.gift-s.time))+' 秒 · 合作冷却 '+Math.max(0,Math.ceil(c.coop-s.time))+' 秒</p>',actions);
 }
 let friendlyPage=true;
 function council(){
 const {s}=get(),r=s.realm,actions=[];
 if(wide){
 actions.push(...[true,false].map(side=>[(side?'友方':'敌方')+'部落 · '+r.clans.filter(c=>c.ally===side&&c.hp).length,()=>{friendlyPage=side;council();},friendlyPage===side?'gold':'']),['部落地图',map],back);
 }
 const shown=wide?r.clans.filter(c=>c.ally===friendlyPage).sort((a,b)=>Number(!a.hp)-Number(!b.hp)||dist(s.hero,a)-dist(s.hero,b)):r.clans;
 for(const c of shown){
 const title=(c.ally?'友方':'敌方') +' · '+c.name+(wide?' · '+Math.round(dist(s.hero,c))+' 米':'')+'　'+intel(s,c)[0]+'<small>'+(conflict(s,c)||miningStatus(c))+'　'+c.info+' · 驻军 '+c.reserve+(c.ally?' · 信任 '+c.trust:' · 信任 '+c.trust+' · 营地 '+Math.ceil(c.hp)+' 血')+'</small>';
 actions.push([title,()=>c.ally?contact(c.id):card(c.name,'<p>主动远征将派出全军，营地失守后该部落停止出兵。撤军后仍需防备对方。敌营无法用原子弹直接摧毁。</p>',[...(wide&&c.hp?[[ '进入'+c.name,()=>{target=null;visit(c.id);}]]:[]),...(c.hp&&r.target<0?[[ '发起远征',()=>{toast(expedition(s,c.id));close();},'gold']]:[]),['前往营地',()=>go(c)],['返回',council]]),'project']);
 }
 if(!wide)for(const c of r.clans.filter(a=>a.hp).reverse())actions.unshift(['进入'+c.name,()=>{target=null;visit(c.id);},c.ally?'gold':'']);
 if(r.target>=0)actions.unshift(['撤回远征军',()=>{toast(expedition(s,-1));close();},'gold']);
 if(!wide)actions.push(['部落地图',map],back);
 $('card').scrollTop=0;
 card('部落议事厅','<p>'+status(s)+'</p><p>来访期间暂时停战，靠近居民按 T 交谈。友方部落前两次误伤会谅解，累计第三次就结仇。敌方部落受伤会立即反击。</p>',actions.concat([['近期消息',()=>card('部落消息','<p>'+(r.log.join('<br>')||'暂时没有消息')+'</p>',[['返回',council],back])]]));
 }
 function status(s){
 const r=s.realm;
 if(r.target>=0)return '进攻 '+r.clans[r.target].name;
 if(r.won)return '所有敌营已攻克';
 return s.time<r.protect?'发展保护 '+Math.ceil(r.protect-s.time)+' 秒'+(r.clans.some(c=>c.anger)?' · 已交战部落除外':''):'自由交战 · 无固定袭击';
 }
 function map(){
 const {s}=get();
 const rect=(o,c)=>'<rect x="'+o.l+'" y="'+o.t+'" width="'+(o.r-o.l)+'" height="'+(o.b-o.t)+'" fill="'+c+'"/>';
 if(wide){
 const pin=(u,color,title,kind,i,rad=10)=>'<g data-pin="'+kind+i+'" style="cursor:pointer" transform="translate('+u.x+' '+u.z+')"><circle r="19" fill="transparent"/><circle r="'+rad+'" fill="'+color+'" stroke="#092334" stroke-width="3"/><text y="-17" fill="'+color+'" font-size="22" font-weight="700" text-anchor="middle">'+title+'</text></g>';
 const spots=(arr,col)=>arr.map(u=>'<circle cx="'+u.x+'" cy="'+u.z+'" r="3" fill="'+col+'"/>').join('');
 const svg='<svg viewBox="-530 -535 1060 1060" style="display:block;width:100%;max-height:54vh;background:#102938;border-radius:10px">'+
 water.map(o=>rect(o,'#2e9db9')).join('')+walls.map(o=>rect(o,'#95aab6')).join('')+
 spots(s.friends,'#6addc9')+spots(s.enemies,'#ff6559')+
 '<g fill="#ffd274"><path d="M-12 -13L0 -35L12 -13Z"/><text x="0" y="-44" font-size="22" text-anchor="middle">矿洞</text></g>'+
 s.realm.clans.filter(c=>c.hp).map(c=>pin(c,c.ally?'#81ffd4':'#ff948b',c.name.slice(0,2),'c',c.id,11)).join('')+
 pin(s.base,'#8de7ff','主厂','b',0)+spots([s.hero],'white')+'<circle cx="'+s.hero.x+'" cy="'+s.hero.z+'" r="16" fill="none" stroke="white" stroke-width="4"/></svg>';
 card('五十部落荒原 · 1000 米 × 1000 米',svg+'<p>白圈是你，绿色是盟友，红色是敌营。金色三角是矿洞，需步行。点营地或主厂自动前往，WASD 取消。</p>',[['矿洞说明',mines],['部落',council],['回主厂',()=>go({...s.base,name:'主厂'})],back]);
 for(const el of $('card').querySelectorAll('[data-pin]')){
 const key=el.dataset.pin,i=Number(key.slice(1));
 el.onclick=()=>go(key[0]==='c'?s.realm.clans[i]:{...s.base,name:'主厂'});
 }
 return;
 }
 const dot=(u,c,label='',r=1.3)=>'<circle cx="'+u.x+'" cy="'+u.z+'" r="'+r+'" fill="'+c+'"/><text text-anchor="middle" x="'+u.x+'" y="'+(u.z-2)+'" fill="'+c+'" font-size="2.65">'+label+'</text>';
 card('星陨河谷','<svg viewBox="-52 -37 104 74" style="width:100%;background:#071927">'+water.map(o=>rect(o,'#116587')).join('')+walls.map(o=>rect(o,'#668196')).join('')+s.friends.map(u=>dot(u,'#54cbba','',.55)).join('')+s.enemies.map(u=>dot(u,'#ff7064','',.8)).join('')+veins.map(v=>dot(v,'#fcd68d',v.name.slice(0,2))).join('')+s.realm.clans.filter(c=>c.hp).map(c=>dot(c,c.ally?'#7bf6bd':'#ff8a80',c.name)).join('')+s.realm.clans.filter(c=>c.hp&&c.miner).map(c=>dot(c.miner,'#ffe09c',c.name.slice(0,2)+'矿工',.8)).join('')+dot(s.base,'#6eeaff','主厂')+dot(s.hero,'white','我')+'</svg>',[['矿脉导航',mines],['部落',council],['回主厂',()=>go({...s.base,name:'主厂'})],back]);
 }
 function hud(text,busy){
 updateWorld(get().s);report(get().s);
 const {s,d}=get(),r=s.realm,i=nearMine(s);
 const companion=s.friends.find(u=>u.kind==='partner');
 text('stat',(companion?companion.name+' '+Math.ceil(companion.until-s.time)+'秒 · ':'')+status(s)+' · 主厂 '+Math.ceil(s.base.hp)+' · 我 '+Math.ceil(s.hero.hp)+' · 友 '+s.friends.length+' · 敌 '+s.enemies.filter(a=>!a.outpost).length);
 text('line',$('line').textContent.split('回收点')[0]+currency+' '+d.credits+'　光晶 '+d.stock[8]+'　合金压头 '+d.stock[45]);
 $('next').hidden=true;
 if(wide&&!busy&&!target){
 const a=r.drills.find(m=>m.i===i);
 const msg=i<0?(inCave(s.hero)?'岩心矿洞 · 寻找发光晶簇 · 注意落石':'主厂北面 · 沿琥珀灯步行进洞 · X 架机或取矿'):
 veins[i].name+' · '+(a?'机内 '+(a.ore||0)+' / '+capacity(s)+(a.ore>=capacity(s)?' 已满':' · '+Math.ceil(a.time/(r.contract>s.time?2:1))+' 秒')+' · X 取 1 份':r.spareDrills?'X 架矿机 · 可用 '+r.spareDrills+' 台 · '+drillPeriod(i)+' 秒产 1 份':'无闲置矿机 · 去工坊制造');
 text('hint',r.collapse?'⚠ 落石 · '+r.collapse.left.toFixed(1)+' 秒 · 快离开红圈':msg);return;
 }
 if(!busy)text('hint',target?'前往'+target.name+' · '+Math.ceil(dist(s.hero,target))+' 米 · WASD 取消':i>=0?veins[i].name+' · '+parts[veins[i].k]+' '+d.stock[veins[i].k]+' · '+(r.work>0?'采集 '+r.work.toFixed(1)+' 秒':'按住 X 开采 · 矿脉菜单架矿机'):'矿脉导航 · X 采集 · 工坊加工 · F 造兵 · 部落外交');
 }
 return {intro,map,council,mines,mill,hud,walk,contact,interact};
}
