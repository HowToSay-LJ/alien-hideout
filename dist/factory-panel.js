import {presses,weights,processes,processBlock,processing,garrisons,parts,shops,ammo,gear,gearCost,color,profile,select,missing,supply,exchangeCost,countArmy,converterCost,buildConverter,charge,blockPower,draw as ammoPower,powerShortage} from './factory-state.js';
export function factoryPanel(save,resume,planKiln){
 const el=document.createElement('section');
 el.id='factoryModal';el.className='modal';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','星铸兵工厂');
 document.getElementById('modalBackdrop').append(el);
 let d,tab=0;
 const cost=c=>Object.entries(c).map(([i,n])=>'<span class="'+(d.stock[i]<n?'low':'')+'">'+parts[i]+' '+d.stock[i]+'/'+n+'</span>').join('　');
 const btn=(act,i,title,sub,disabled=false,on=false,extra='')=>'<button data-action="'+act+'" data-n="'+i+'" '+(disabled?'disabled':'')+' class="'+(on?'on':'')+'"><b>'+title+'</b><small>'+sub+'</small>'+extra+'</button>';
 function draw(){
   const p=profile(d.tier,d.mask),lack=missing(d,p.cost);
   const power=p.energy.map((n,i)=>n?'<span class="'+(d.energy[i]<n?'low':'')+'">'+shops[i][0]+' '+d.energy[i]+'/'+n+'</span>':'').filter(Boolean).join('　');
   if(tab===-1){
     el.innerHTML='<header><div><small>第 '+(d.floor+1)+' 层厂房　 /　随行兵 '+countArmy(d)+' 名</small><h2>星铸兵工厂</h2></div><button data-action="exit">返回战场　F</button></header>'+
       '<div class="assembly" style="--tone:'+color[d.tier]+'"><b>'+ammo[d.tier][0]+' · '+p.seconds+' 秒 / 兵</b><div>'+(d.paused?'生产暂停':processing(d,p)||powerShortage(d,p)||(lack.length?'缺少 '+lack.map(i=>parts[i]).join('、'):'生产线就绪'))+'</div><progress max="'+p.seconds+'" value="'+d.progress+'"></progress></div>'+
       '<div class="facCards">'+btn('tab',0,'配置','调整弹药、设备与士兵装备',false,true)+btn('tab',6,'压弹机',presses[d.tier][0]+(d.plants[d.tier+4]?' · 成品 '+d.magazines[d.tier]:' · 待建造'))+btn('tab',3,'仓库','库存与材料兑换')+btn('tab',4,'部队','查看各层驻军和生产状态')+'</div>';
     return;
   }
   let cards='';
   if(tab===0)cards=ammo.map(([name,note,damage,time,c],i)=>btn('ammo',i,name+' × '+d.magazines[i]+' · '+note+' · '+Object.entries(d.groups).reduce((sum,[k,v])=>sum+((+k>>12)===i?v:0),0)+' 兵',damage+' 伤害　'+time+' 秒'+(i>=2?'　加工耗能 '+ammoPower[i]:'')+(i>d.level?'　需要'+shops[i-1][0]:!d.plants[i+4]?'　需建'+presses[i][0]:''),i>d.level,d.tier===i,'<small>'+cost(c)+'</small>')).join('');
   if(tab===6)cards=presses.map(([name,c],i)=>{
     const pos=d.plants[i+4],need=i&&!d.plants[i-1]?'先建'+shops[i-1][0]:'';
     if(!pos)return btn('kiln',i+4,name+' · '+(need||'室外选址'),'生产'+ammo[i][0]+' · F 确认建造',!!need||!!missing(d,c).length,false,'<small>'+cost(c)+'</small>');
     const lack=missing(d,ammo[i][4]);
     const status=d.pressJobs[i]?'压制中':lack.length?'缺 '+lack.map(k=>parts[k]).join('、'):'就绪';
     return '<div>'+btn('batch',i,name+' · 第 '+(pos[0]+1)+' 层',ammo[i][0]+' × '+d.magazines[i]+' · '+status,false,i===d.tier,
       '<small>'+cost(ammo[i][4])+'</small><small>排队 '+d.pressQueue[i]+' · 点击追加 1 份</small>')+
       (d.pressQueue[i]?btn('unbatch',i,'取消排队','保留正在压制的弹药'):'')+'</div>';
   }).join('');
   if(tab===1){
     const card=([name,c,note],i)=>{
       const pos=d.plants[i],owned=i<d.level;
       if(pos){
         const title=name+' · '+(pos[0]+1)+' 层室外';
         if(i===0)return btn('tab',5,title,(d.autoSteel?'跨层连续炼钢':'按需炼钢')+' · 钢水 '+d.stock[11]+' · 点击管理');
         return btn('charge',i,title,'余能 '+d.energy[i]+' · '+note,!d.converter||!d.stock[10],false,'<small>'+(!d.converter?'先建能量转换器':!d.stock[10]?'去仓库兑换能量块':'转换 1 块 → 充入 '+blockPower+' 能量')+'</small>');
       }
       const need=owned||!i?'':!d.plants[i-1]?'先放置'+shops[i-1][0]:!d.converter?'先造能量转换器':'';
       return btn('kiln',i,name+' · '+(need||'室外选址'),owned?'已有设备，免费放置':note+' · F 确认建造',!!need||(!owned&&!!missing(d,c).length),false,owned?'':'<small>'+cost(c)+'</small>');
     };
     const converter=btn('converter',0,'能量转换器 · '+(d.converter?'已建成':d.level?'建造':'先造退火炉'),'能量块 × '+d.stock[10]+'　每块 '+blockPower+' 能量',d.converter||!d.level||!!missing(d,converterCost).length,d.converter,d.converter?'':'<small>'+cost(converterCost)+'</small>');
     cards=btn('tab',6,'压弹机','建造各级压弹机、查看成品弹')+card(shops[0],0)+converter+shops.slice(1).map((shop,i)=>card(shop,i+1)).join('');
   }
   if(tab===2)cards=gear.map(([name,lv,c,note],i)=>btn('gear',i,(d.mask>>i&1?'✓ ':'')+name+' · '+note,'不减速'+(lv>=2?'　'+shops[lv-1][0]+'耗能 5':'')+(lv>d.level?'　需要'+shops[lv-1][0]:''),lv>d.level,!!(d.mask>>i&1),'<small>'+cost(gearCost(d.tier,i))+'</small>')).join('');
   if(tab===5)cards=processes.map(([input,sec],i)=>{
     const status=d.plants[i]&&d.jobs[i]?'加工中 · 还需 '+d.jobs[i].toFixed(1)+' 秒':processBlock(d,i)||'待机';
     return '<div>'+btn('queue',i,shops[i][0]+' → '+parts[i+11]+' × '+d.stock[i+11],status+' · 排队 '+d.queue[i],!d.plants[i],false,
       '<small>'+cost(input)+'</small><small>'+sec+' 秒 · '+(i?'耗能 '+ammoPower[i+1]:'直接燃烧')+' · 点击追加 1 份</small><progress max="'+sec+'" value="'+(d.jobs[i]?sec-d.jobs[i]:0)+'"></progress>')+
       (i===0&&d.plants[0]?btn('steel',0,d.autoSteel?'连续炼钢中 · 切换为按需':'按需炼钢 · 开启连续炼钢','跨层累计产出 '+d.smelted+' 份 · 原钢剩余 '+d.stock[3],false,d.autoSteel):'')+
       (d.queue[i]?btn('clear',i,'清空排队','保留正在加工的材料'):'')+'</div>';
   }).join('');
   if(tab===3)cards=parts.map((n,i)=>i>=11?btn('tab',5,n+' × '+d.stock[i],shops[i-11][0]+'加工获得'):btn('buy',i,n+' × '+d.stock[i],exchangeCost[i]+' 回收点换 1 件 · 单抽 '+(weights[i]/2)+'%',d.credits<exchangeCost[i])).join('');
   if(tab===4)cards=Object.entries(d.groups).map(([k,n])=>{
     const a=profile(+k>>12,+k&4095);
     return btn('view',0,ammo[a.tier][0].replace('弹','兵')+' · '+n+' 名',gear.filter((_,i)=>a.mask>>i&1).map(g=>g[0]).join('、')||'轻装',true,true);
   }).join('')||'<p>返回战场后，首批士兵将自动出厂。</p>';
   if(tab===4){
     const reports=garrisons(d).map(x=>btn('view',x.floor,'第 '+(x.floor+1)+' 层 · '+x.count+' 兵'+(x.floor===d.floor?' · 当前层':''),ammo[x.tier][0]+' · '+x.status,true,x.floor===d.floor)).join('');
     const totals=[0,0,0,0,0];
     for(const [key,n] of Object.entries(d.groups))totals[Number(key)>>12]+=n;
     const summary=totals.map((n,i)=>'<span style="color:'+color[i]+'">'+ammo[i][0].replace('弹','兵')+' × '+n+'</span>').join('　');
     cards=reports+'<b style="grid-column:1/-1">随行编队　'+summary+'</b>'+cards;
   }
   const y=el.scrollTop;
   el.innerHTML='<header><div><small>工厂武器　 /　兵力 '+countArmy(d)+'　 /　回收点 '+d.credits+'</small><h2>星铸兵工厂</h2></div><button data-action="exit">返回战场　F</button></header>'+
   '<div class="assembly" style="--tone:'+color[d.tier]+'"><b>'+ammo[d.tier][0]+'　'+p.seconds+' 秒 / 兵　·　攻击 '+p.damage+'　·　每秒 '+p.speed+' 轮　·　目标 '+p.targets+'　·　'+p.range+' 米</b><div>弹药用料　'+cost(ammo[d.tier][4])+'</div><div>每兵消耗 1 份成品弹（库存 '+d.magazines[d.tier]+'）　'+(cost(p.cost)||'无额外装备')+'</div>'+(power?'<div>余能 / 装备耗能　'+power+'</div>':'')+'<progress max="'+p.seconds+'" value="'+d.progress+'"></progress><div>'+(d.paused?'已暂停':processing(d,p)?processing(d,p)+' · 查看压弹机':powerShortage(d,p)?powerShortage(d,p)+' · 请到设备页供能':lack.length?'缺少 '+lack.map(k=>parts[k]).join('、')+'，补齐后自动继续':'返回战场自动生产')+'</div></div>'+
   '<nav>'+['弹药','设备','装备','仓库','部队','加工','压弹机'].map((x,i)=>'<button data-action="tab" data-n="'+i+'" class="'+(tab===i?'on':'')+'">'+x+'</button>').join('')+'</nav>'+
   '<p>'+['每级弹药都需要同级压弹机。三级兵紫环、四级兵金色肩甲、五级兵红色冠甲，亮标数量对应等级。选三级弹后，需先在厂外建星砂熔炉，充能加工星砂熔液，备好电芯。','四台加工设备都要在厂外单独选址。退火炉直接燃烧，其他设备建好后点击对应卡片充能。','所有配装每 1.5 秒出一名士兵。装备越多越费料，已出厂的士兵保留原配置。','每击败一人随机获得 4 件材料和 1 回收点。每 3 秒自动补 1 弹壳和 1 火药。','随行兵和你一起换层。离开后新造的兵留在原层，回来时自动加入队伍。各层共用材料、设备和能量。','连续炼钢时，每秒消耗 1 钢产出 1 钢水，换层不停。想保留钢可切换为按需。其他设备按需加工。原料与能量在加工开始时扣除，成品入库后才能压弹。','每台只生产对应等级的弹药。厂外建好后按需自动压弹，每份 0.5 秒。点击已建机器可提前备货，成品各层共用。'][tab]+'</p>'+
   '<div class="facCards">'+cards+'</div><footer><span>换配置会重置当前生产进度，出厂时扣装配材料。</span><button data-action="light">一级轻装</button><button data-action="pause">'+(d.paused?'恢复生产':'暂停生产')+'</button></footer>';
   el.scrollTop=y;
 }
 el.onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   const act=b.dataset.action,i=Number(b.dataset.n);
   if(act==='exit'){resume();return;}
   if(act==='tab')tab=i;
   if(act==='kiln'){resume();planKiln(i);return;}
   if(act==='batch')d.pressQueue[i]++;
   if(act==='unbatch')d.pressQueue[i]=0;
   if(act==='steel')d.autoSteel=!d.autoSteel;
   if(act==='queue')d.queue[i]++;
   if(act==='clear')d.queue[i]=0;
   if(act==='converter')buildConverter(d);
   if(act==='charge')charge(d,i);

   if(act==='ammo')select(d,i,d.mask);
   if(act==='gear')select(d,d.tier,d.mask^(1<<i));
   if(act==='buy')supply(d,i);
   if(act==='light'){select(d,0,0);d.paused=false;tab=0;}
   if(act==='pause')d.paused=!d.paused;
   if(act!=='tab')save();
   draw();
 };
 return {el,open(data){d=data;tab=-1;draw();el.hidden=false;el.scrollTop=0;}};
}