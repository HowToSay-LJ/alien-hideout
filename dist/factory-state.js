// Mission-local supplies and blueprints. Parts are abstract game tokens.
export const parts=['弹壳','火药','零件','钢','双基火药','电芯','星砂','磁环','光晶','星核','能量块','钢水','星砂熔液','光晶坯','星核芯'];
export const processes=[
 [{3:1},1], [{3:2,6:1},1], [{6:2,8:1},1], [{6:3,8:2,9:1},1]
];
export const converterCost={2:4,3:2,5:1},blockPower=100,draw=[0,0,10,20,30];
export const shops=[
 ['退火炉',{2:4,3:2},'二级弹 · 钢制装备'],
 ['星砂熔炉',{2:8,3:6,5:3},'三级弹 · 电磁装备'],
 ['光晶压铸机',{2:14,3:8,6:5,7:3},'四级弹 · 光能装备'],
 ['星核装配塔',{2:20,5:10,7:6,8:4,9:2},'五级弹 · 星核装备']
];
export const presses=[
 ['一级压弹机',{0:2,1:1}],
 ['二级压弹机',{2:4,3:2}],
 ['三级压弹机',{2:8,5:3,6:2}],
 ['四级压弹机',{2:12,7:4,8:2}],
 ['五级压弹机',{2:18,7:8,8:5,9:2}]
];
export const novas=[
 {name:'光晶原子弹',radius:60,seconds:4,cost:{13:2}},
 {name:'星核原子弹',radius:85,seconds:7,cost:{14:1}}
];
export const facilities=[...shops,...presses],pressTime=.5;
export const assemblySeconds=1.5;
const siegeHealth=[220,350,1200,4000,15000];
export const troopHealth=(tier,mask=0)=>siegeHealth[tier]+(mask&8?80:0);
export const ammo=[
 ['一级弹','轻装连射',16,assemblySeconds,{0:1,1:1}],
 ['二级弹','钢芯破甲',39,assemblySeconds,{11:1,4:1}],
 ['三级弹','电弧跳跃至 2 人',56,assemblySeconds,{12:1,5:1}],
 ['四级弹','光束同时命中 4 人',82,assemblySeconds,{5:2,7:1,13:1}],
 ['五级弹','星核齐射 7 人',145,assemblySeconds,{7:2,14:1}]
];
// name, workshop level, cost, effect
export const gear=[
 ['侦察镜',0,{2:1},'射程 +12 米'],
 ['快装匣',0,{0:2},'射速 +25%'],
 ['动力靴',0,{2:1,1:1},'移动 +60%'],
 ['钢臂',1,{3:2},'攻击 +20'],
 ['回收背包',1,{2:2,3:1},'击败多抽 1 件'],
 ['增压器',1,{4:2},'射速 +50%'],
 ['电弧线圈',2,{5:2,6:1},'多打 1 人'],
 ['磁轨枪',2,{7:1,3:2},'攻击 ×1.6'],
 ['透视雷达',3,{7:1,8:1},'射程 +45 米'],
 ['光翼',3,{8:2,5:2},'飞行 · 移速翻倍'],
 ['星核副炮',4,{9:1,7:2},'多打 3 人'],
 ['分光棱镜',4,{9:1,8:3},'射速翻倍']
];
export const color=['#80e6ce','#8dbcff','#cdabff','#ffc86c','#ff897c'];
let independentFurnaces=false;
export function hasFurnace(d,tier){
 return tier===0||(tier>0&&tier<=d.level&&(!independentFurnaces||!!d.plants[tier-1]));
}
export const canInstallConverter=d=>independentFurnaces||d.level>0;
const targetCount=[1,1,2,4,7];
// The endless battlefield loads this catalogue before constructing any factories.
export function enableSiegeTiers(){
 independentFurnaces=true;
 if(ammo.length>5)return;
 const ranks=[
   ['六','雷磁','电弧卫士',230,22000,9,'#45ccff'],
   ['七','赤焰','熔岩突击兵',360,32000,11,'#ff632e'],
   ['八','霜晶','极地重卫',540,50000,13,'#a8fbff'],
   ['九','辉光','光矛骑士',800,75000,15,'#fff264'],
   ['十','龙鳞','龙甲禁卫',1200,110000,18,'#65ff72'],
   ['十一','紫电','雷霆猎手',1800,160000,21,'#ad81ff'],
   ['十二','曜金','金甲统领',2600,230000,24,'#ffaa29'],
   ['十三','星潮','深海战将',3800,330000,28,'#4381ff'],
   ['十四','日冕','烈阳神卫',5500,480000,32,'#ff458d'],
   ['十五','银河','银河元帅',8000,700000,38,'#fffae5'],
   ['十六','苍雷','雷刃先锋',10000,850000,41,'#64dfff'],
   ['十七','流火','赤羽重骑',12500,1050000,44,'#ff8052'],
   ['十八','玄冰','冰川守卫',15500,1300000,47,'#94ffed'],
   ['十九','紫曜','紫电裁决者',19000,1550000,50,'#bc8aff'],
   ['二十','白金','白金统帅',24000,1900000,54,'#fff099'],
   ['二十一','黑曜','黑曜猎手',29000,2300000,57,'#929eff'],
   ['二十二','赤晶','赤晶破阵者',36000,2800000,60,'#ff4965'],
   ['二十三','碧潮','潮汐督军',44000,3400000,63,'#39fadc'],
   ['二十四','星砂','星砂天卫',54000,4100000,66,'#ffc392'],
   ['二十五','极光','极光战神',66000,4900000,70,'#baef66'],
   ['二十六','陨铁','陨星巨卫',81000,5900000,73,'#f69246'],
   ['二十七','天狼','天狼将军',99000,7100000,76,'#67aeff'],
   ['二十八','龙晶','龙晶神将',121000,8500000,79,'#fa80c6'],
   ['二十九','耀阳','耀阳神王',148000,10100000,82,'#ffe245'],
   ['三十','万星','万星大元帅',180000,12000000,86,'#efffff']
 ];
 ranks.forEach(([rank,metal,name,damage,hp,hits,tint],j)=>{
   const step=j+1,rare=Math.ceil(step/3),tier=ammo.length;
   parts.push(metal+'合金');
   processes.push([{3:step+1,6:step,8:rare,9:rare},1]);
   draw.push(35+j*5);
   // Equipment costs rise more slowly than ammunition costs.
   const metalParts=Math.round(8*j/9),fuel=Math.round(5*j/9);
   const rings=Math.floor(j/3),core=Math.floor(j/4);
   shops.push([metal+'熔炉',{2:22+metalParts,3:9+fuel,7:7+rings,8:5+rings,9:3+core},rank+'级弹 · '+name]);
   presses.push([rank+'级压弹机',{2:20+metalParts,5:7+fuel,7:9+rings,8:6+rings,9:3+core}]);
   ammo.push([rank+'级弹',name+' · 齐射 '+hits+' 人',damage,assemblySeconds,{[10+tier]:1,5:rare,7:rare}]);
   siegeHealth.push(hp);targetCount.push(hits);color.push(tint);
 });
 facilities.splice(0,facilities.length,...shops,...presses);
}
export function factoryOf(run,item){
 const trial=item.facDemo===true;
 const base=(run.factories??={})[item.id]??={
  stock:(trial?[1000,1000,800,800,600,500,400,300,200,100,300]:[10,10,4,2,3,0,0,0,0,0,1]).concat(shops.map(()=>0)),
  autoSteel:true,smelted:0,jobs:shops.map(()=>0),queue:shops.map(()=>0),plants:facilities.map(()=>null),
  novaStock:[0,0],novaTime:[0,0],magazines:ammo.map(()=>0),pressJobs:ammo.map(()=>0),pressQueue:ammo.map(()=>0),
  sites:{},converter:false,energy:shops.map(()=>0),
  level:0,lines:{},turn:0,credits:trial?200:0
 };
 return workshop(base,run.floor??0);
}
// Only production orders and garrisons belong to the floor. The network
// owns the shared resources. Non-enumerable links keep saves acyclic.
function workshop(base,index){
 const line=base.lines[index]??={tier:0,mask:0,progress:0,supply:0,paused:false,groups:{}};
 if(!Object.hasOwn(line,'network')){
   Object.defineProperties(line,{network:{value:base},floor:{value:Number(index)}});
   for(const k of ['novaStock','novaTime','magazines','pressJobs','pressQueue','stock','sites','jobs','queue','autoSteel','smelted','plants','converter','energy','credits','level']){
     Object.defineProperty(line,k,{get:()=>base[k],set:v=>{base[k]=v;}});
   }
 }
 return line;
}
// Transfer only the soldiers present at departure. Later production stays
// in the origin's garrison until the player returns.
export function moveTroops(run,item,to){
 if(item?.kind!=='factory'||to===run.floor||!run.factories?.[item.id])return 0;
 const src=factoryOf(run,item),dest=workshop(src.network,to);
 const n=countArmy(src);
 dest.arrivals={...src.groups};
 for(const [k,v] of Object.entries(src.groups))dest.groups[k]=(dest.groups[k]||0)+v;
 src.groups={};src.arrivals={};
 return n;
}
export function garrisons(d){
 const floors=Object.keys(d.sites);
 return floors.map(i=>{
   const line=workshop(d.network,i),p=profile(line.tier,line.mask);
   const status=line.paused?'暂停':processing(line,p)||powerShortage(line,p)||(missing(line,p.cost).length?'缺料':'生产中');
   return {floor:Number(i),count:countArmy(line),tier:line.tier,status};
 });
}
const cached=new WeakMap();
function order(line){
 const key=line.tier*4096+line.mask;
 let plan=cached.get(line);
 if(!plan||plan.key!==key){
   plan={key,recipe:profile(line.tier,line.mask)};
   cached.set(line,plan);
 }
 return plan.recipe;
}
export function advanceFactories(run,item,dt,onRecruit){
 const base=run.factories?.[item.id];
 if(!base?.lines||!(dt>0))return false;
 const floors=Object.keys(base.sites);
 if(!floors.length)return false;
 let local=false;
 while(dt>0){
   const step=Math.min(dt,.25);dt-=step;
   const start=base.turn%floors.length;
   const wanted=shops.map(()=>0),demand=ammo.map(()=>0);
   for(const i of floors){
     const line=workshop(base,i);
     if(!line.paused)demand[line.tier]++;
   }
   for(let i=0;i<2;i++)if(base.novaTime[i]>0){
     base.novaTime[i]-=step;
     if(base.novaTime[i]<1e-8){base.novaTime[i]=0;base.novaStock[i]++;}
   }
   // Steel runs independently of the active floor and troop orders.
   if(base.autoSteel&&base.plants[0]&&!base.jobs[0])startProcess(base,0);
   for(let i=0;i<base.level;i++){
     if(base.plants[i]&&base.jobs[i]>0){
       base.jobs[i]=Math.max(0,base.jobs[i]-step);
       if(base.jobs[i]<1e-8){base.jobs[i]=0;base.stock[11+i]++;if(i===0)base.smelted++;}
     }
   }
   for(let t=0;t<ammo.length;t++){
     if(!base.plants[t+shops.length])continue;
     if(base.pressJobs[t]>0){
       base.pressJobs[t]=Math.max(0,base.pressJobs[t]-step);
       if(base.pressJobs[t]<1e-8){base.pressJobs[t]=0;base.magazines[t]++;}
     }
     if(base.pressJobs[t]||(!base.pressQueue[t]&&(!demand[t]||base.magazines[t]>demand[t])))continue;
     const recipe=ammo[t][4];
     if(missing(base,recipe).length){
       if(t>0&&!base.stock[10+t])wanted[t-1]=1;
       continue;
     }
     pay(base,recipe);
     base.pressJobs[t]=pressTime;
     if(base.pressQueue[t])base.pressQueue[t]--;
   }
   for(let j=0;j<floors.length;j++){
     const pos=(start+j)%floors.length,line=workshop(base,floors[pos]);
     if(produce(line,order(line),step)){
       onRecruit?.(line);
       if(line.floor===(run.floor??0))local=true;
       base.turn=(pos+1)%floors.length;
     }
   }
   for(let i=0;i<base.level;i++){
     if(!(i===0&&base.autoSteel)&&!base.jobs[i]&&(base.queue[i]||base.stock[11+i]<wanted[i]))startProcess(base,i);
   }
 }
 return local;
}
export function gearCost(tier,i){
 return tier===0&&i===5?{1:2}:gear[i][2];
}
export function profile(tier,mask){
 const has=i=>(mask&(1<<i))!==0;
 const energy=shops.map(()=>0);

 const cost={};

 gear.forEach((g,i)=>{
   if(!has(i))return;
   if(g[1]>=2)energy[g[1]-1]+=5;
   for(const [k,v] of Object.entries(gearCost(tier,i)))cost[k]=(cost[k]||0)+v;
 });
 return {tier,mask,cost,energy,seconds:assemblySeconds,
 damage:Math.round((ammo[tier][2]+20*has(3))*(has(7)?1.6:1)),
 speed:(1+.25*has(1)+.5*has(5))*(has(11)?2:1),
 range:32+12*has(0)+45*has(8),move:7*(1+.6*has(2))*(has(9)?2:1),
 targets:targetCount[tier]+Number(has(6))+3*has(10),wing:has(9),pack:has(4)};
}
export const missing=(d,c)=>Object.keys(c).filter(k=>d.stock[k]<c[k]);
export const countArmy=d=>Object.values(d.groups).reduce((a,b)=>a+b,0);
function pay(d,c){for(const k in c)d.stock[k]-=c[k];}
export function buildConverter(d){
 if(!canInstallConverter(d)||d.converter||missing(d,converterCost).length)return false;
 pay(d,converterCost);d.converter=true;return true;
}
export function charge(d,i){
 if(!d.plants[i]||!d.converter||!Number.isInteger(i)||i<1||i>=d.level||d.stock[10]<1)return false;
 d.stock[10]--;d.energy[i]+=blockPower;return true;
}
export function powerShortage(d,p){
 const absent=shops.findIndex((_,i)=>!d.plants[i]&&(p.tier===i+1||gear.some((g,j)=>g[1]===i+1&&(p.mask>>j&1))));
 if(absent>=0)return shops[absent][0]+'需在室外放置';
 const names=[];
 p.energy.forEach((n,i)=>{if(n&&(!d.converter||d.energy[i]<n))names.push(shops[i][0]);});
 return names.length?(d.converter?names.join('、')+'缺能':'请建能量转换器'):'';
}
export function freeSite(d,pos){
 return !d.plants.some(p=>p&&p[0]===d.floor&&Math.hypot(p[1]-pos[0],p[3]-pos[2])<2.35);
}
export function placeFurnace(d,pos,i=0){
 if(!Number.isInteger(i)||!facilities[i]||d.plants[i]||!d.sites[d.floor]||!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isFinite)||!freeSite(d,pos))return false;
 if(i>=shops.length){
   const t=i-shops.length,c=presses[t][1];
   if(t>d.level||(t&&!d.plants[t-1])||missing(d,c).length)return false;
   pay(d,c);
 }else if(independentFurnaces){
   const cost=shops[i][1];
   if(missing(d,cost).length)return false;
   pay(d,cost);
   d.level=Math.max(d.level,i+1);
 }else if(i>d.level)return false;
 else if(i===d.level){
   if((i>0&&(!d.converter||!d.plants[i-1]))||missing(d,shops[i][1]).length)return false;
   pay(d,shops[i][1]);d.level++;
 }
 d.plants[i]=[d.floor,...pos];return true;
}
export function novaBlock(d,i){
 const n=novas[i];
 if(!d.sites[d.floor])return '先在本层建星铸兵工厂';
 if(d.novaTime[i])return '凝聚中 · '+d.novaTime[i].toFixed(1)+' 秒';
 const lack=missing(d,n.cost);
 if(lack.length)return '缺 '+lack.map(k=>parts[k]).join('、');
 return '';
}
export function makeNova(d,i){
 if(!novas[i]||novaBlock(d,i))return false;
 pay(d,novas[i].cost);d.novaTime[i]=novas[i].seconds;
 return true;
}
export function processBlock(d,i){
 if(i>=d.level)return '未建造';
 if(!d.plants[i])return '请在室外放置'+shops[i][0];
 if(i&&(!d.converter||d.energy[i]<draw[i+1]))return shops[i][0]+'缺能';
 const lack=missing(d,processes[i][0]);
 return lack.length?'缺 '+lack.map(k=>parts[k]).join('、'):'';
}
function startProcess(d,i){
 if(processBlock(d,i))return;
 pay(d,processes[i][0]);d.energy[i]-=draw[i+1];
 d.jobs[i]=processes[i][1];
 if(d.queue[i])d.queue[i]--;
}
export function processing(d,p){
 const t=p.tier,i=t-1;
 if(!d.plants[t+shops.length])return '请在厂外建造'+presses[t][0];
 if(d.magazines[t])return '';
 if(d.pressJobs[t])return ammo[t][0]+'压制中';
 if(i<0||d.stock[11+i]){
   const lack=missing(d,ammo[t][4]);
   return lack.length?'压弹缺 '+lack.map(k=>parts[k]).join('、'):'等待'+presses[t][0];
 }
 if(!d.plants[i])return processBlock(d,i);
 return d.jobs[i]?parts[11+i]+'加工中 '+d.jobs[i].toFixed(1)+' 秒':processBlock(d,i)||'等待加工'+parts[11+i];
}
export function select(d,tier,mask){
 if(!hasFurnace(d,tier)||gear.some((g,i)=>(mask>>i&1)&&!hasFurnace(d,g[1])))return;
 if(tier!==d.tier||mask!==d.mask)d.progress=0;
 d.tier=tier;d.mask=mask;
}
// Two hundred equally likely slots per independent roll.
export const weights=[36,36,34,28,20,16,12,8,6,3,1];
const pool=weights.flatMap((weight,i)=>Array(weight).fill(i));
export function loot(d,bonus=false,credits=1){
 const gain={};

 for(let i=0;i<(bonus?5:4);i++){
   const k=pool[Math.floor(Math.random()*pool.length)];
   d.stock[k]++;gain[k]=(gain[k]||0)+1;
 }
 d.credits+=credits;
 return Object.entries(gain).map(([k,n])=>parts[k]+'+'+n).join(' ');
}
export const exchangeCost=[1,1,1,2,3,4,5,7,10,16,25];
export function supply(d,k){
 if(d.network?.frontier&&!d.network.recycle)return;
 if(!exchangeCost[k]||d.credits<exchangeCost[k])return;
 d.credits-=exchangeCost[k];d.stock[k]++;
}
export function produce(d,p,dt){
 if(!d.network.frontier)d.supply+=dt;
 if(d.supply>=3){d.supply-=3;d.stock[0]++;d.stock[1]++;}
 if(d.paused||!d.plants[shops.length+p.tier]||!d.magazines[p.tier]||missing(d,p.cost).length||powerShortage(d,p))return false;
 d.progress+=dt;
 if(d.progress+1e-8<p.seconds)return false;
 d.magazines[p.tier]--;pay(d,p.cost);p.energy.forEach((n,i)=>d.energy[i]-=n);d.progress=Math.max(0,d.progress-p.seconds);
 const key=d.tier*4096+d.mask;
 d.groups[key]=(d.groups[key]||0)+1;
 return true;
}
export function restoreFactories(raw,current=0){
 const clean={};
 for(const [id,d] of Object.entries(raw??{})){
   if(!/^[a-zA-Z0-9-]{1,80}$/.test(id)||!Array.isArray(d?.stock)||!(d.stock.length<=parts.length&&[10,11,15,25,parts.length].includes(d.stock.length))||!d.stock.every(n=>Number.isSafeInteger(n)&&n>=0)||!Number.isInteger(d.level)||d.level<0||d.level>shops.length)continue;
   const stock=d.stock.slice();
   if(stock.length===10)stock.push(id==='factory-demo'?300:3);
   while(stock.length<parts.length)stock.push(0);
   const energy=shops.map((_,i)=>i>0&&i<d.level&&Number.isSafeInteger(d.energy?.[i])&&d.energy[i]>=0?d.energy[i]:0);
   const f={stock,energy,converter:canInstallConverter(d)&&d.converter===true,level:d.level,lines:{},turn:Number.isSafeInteger(d.turn)&&d.turn>=0?d.turn:0,credits:0};
   if(Number.isSafeInteger(d.credits)&&d.credits>=0)f.credits=d.credits;
   f.sites={};
   for(const [floor,pos] of Object.entries(d.sites??{})){
     if(/^\d{1,3}$/.test(floor)&&Array.isArray(pos)&&pos.length===4&&pos.every(Number.isFinite))f.sites[floor]=pos;
   }
   f.autoSteel=d.autoSteel!==false;
   f.smelted=Number.isSafeInteger(d.smelted)&&d.smelted>=0?d.smelted:0;
   f.jobs=processes.map(([,time],i)=>i<f.level&&d.jobs?.[i]>0&&Number.isFinite(d.jobs[i])?Math.min(time,d.jobs[i]):0);
   f.queue=processes.map((_,i)=>i<f.level&&Number.isSafeInteger(d.queue?.[i])&&d.queue[i]>0?d.queue[i]:0);
   f.plants=facilities.map((_,i)=>{
     // Presses follow the furnace array, whose length varies by save version.
     const oldCount=d.plants?.length===9?4:d.plants?.length===29?14:shops.length;
     const slot=i<shops.length?(i<oldCount?i:-1):oldCount+i-shops.length;
     const pos=d.plants?.[slot]??(i===0?d.furnace:null);
     return (i<shops.length?i<f.level:i-shops.length<=f.level)&&Array.isArray(pos)&&pos.length===4&&pos.every(Number.isFinite)&&f.sites[pos[0]]?pos:null;
   });
   f.novaStock=novas.map((_,i)=>Number.isSafeInteger(d.novaStock?.[i])&&d.novaStock[i]>0?d.novaStock[i]:0);
   f.novaTime=novas.map((n,i)=>Number.isFinite(d.novaTime?.[i])?Math.max(0,Math.min(n.seconds,d.novaTime[i])):0);
   for(const key of ['magazines','pressQueue']){
     f[key]=ammo.map((_,t)=>f.plants[t+shops.length]&&Number.isSafeInteger(d[key]?.[t])&&d[key][t]>0?d[key][t]:0);
   }
   f.pressJobs=ammo.map((_,t)=>f.plants[t+shops.length]&&Number.isFinite(d.pressJobs?.[t])&&d.pressJobs[t]>0?Math.min(pressTime,d.pressJobs[t]):0);
   // Older saves only had one army. Assign it once, never per factory.
   const home=f.sites[current]?current:(Object.keys(f.sites)[0]??current);
   const lines=d.lines??{[home]:d};
   for(const [index,rawLine] of Object.entries(lines)){
     if(!/^\d{1,3}$/.test(index)||!rawLine)continue;
     const line=workshop(f,index);
     const {tier,mask,paused,supply,progress,groups}=rawLine;
     if(Number.isInteger(tier)&&Number.isInteger(mask)&&mask>=0&&mask<4096)select(line,tier,mask);
     if(Number.isFinite(progress)&&progress>=0)line.progress=Math.min(progress,assemblySeconds-.001);
     if(Number.isFinite(supply)&&supply>=0&&supply<3)line.supply=supply;
     line.paused=!!paused;
     for(const [k,v] of Object.entries(groups??{}))if(/^\d+$/.test(k)&&+k<(f.level+1)*4096&&Number.isSafeInteger(v)&&v>0&&v<=100000)line.groups[k]=v;
     if(rawLine.arrivals){
       line.arrivals={};
       for(const [k,v] of Object.entries(rawLine.arrivals))if(Number.isSafeInteger(v)&&v>0&&v<=line.groups[k])line.arrivals[k]=v;
     }
   }
   clean[id]=f;
 }
 return clean;
}