import {exchangeCost,supply,enableSiegeTiers,parts,shops,gear,profile,troopHealth} from './factory-state.js';
import {navigation,wide,inCave,buildable} from './siege-terrain.js';
import {lootRules} from './game-settings.js';
export const frontier=wide||new URLSearchParams(globalThis.location?.search).get('map')==='tribes';
export const veins=[
 ['赤铁矿脉',-8,5,40,8,0xff9861],['硫磺矿脉',9,4,41,6,0xffda54],
 ['磁铜矿脉',-18,10,42,6,0x5bf7d9],['星砂矿脉',18,10,6,6,0x94beff],
 ['强光矿脉',-19,-17,8,4,0xfff3a1],['黑暗矿脉',19,-17,43,3,0xb786ff],
 ['陨星矿脉',0,-27,9,2,0xff7599],['晶能矿脉',31,8,44,5,0x65efff]
].map(([name,x,z,k,n,color])=>({name,x,z,k,n,color}));
if(wide){
 const points=[[-7,-20],[7,-20],[-26,-23],[26,-23],[-25,-41],[25,-41],[-10,-65],[10,-65],[9,-35],[-9,-35],[24,-53],[-24,-53],[26,-65],[-26,-65],[8,-54],[-8,-54]];
 points.forEach(([x,z],i)=>{
 const source=veins[i%8];
 if(i<8)Object.assign(source,{x,z});
 else veins.push({...source,x,z,name:source.name+' · 深层'});
 });
}
export const stations=[
 ['铸件台',{}],['化工坊',{2:4,3:2}],['电磁车间',{2:5,3:4}],['精密锻台',{2:6,3:5,7:2}]
];
export const recipes=[
 [0,{40:3},3,4],[0,{40:2},2,5],[0,{40:1},0,10],[0,{41:1},1,10],
 [1,{41:2,6:1},4,6],[2,{42:2},5,6],[2,{42:2,6:1},7,5],[2,{44:2,5:1},10,4],
 [3,{43:2,3:2},45,1],[3,{43:1,42:1},2,15]
];
export const allies=[['青松部落',-41,10,'擅长矿业，会派矿队协作'],['白帆部落',41,10,'擅长守备，会派援军协防']];
export const foes=[['赤沙部落',-40,-27,'冒失，喜欢小队偷袭'],['灰岩部落',40,-27,'胆小，常常囤兵不出']];
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
if(wide){
 allies[0][1]=-203;allies[0][2]=134;allies[1][1]=212;allies[1][2]=201;
 allies.push(['青竹部落',-430,252,'沿西岸驻防'],['金穗部落',-88,396,'南部平原的守军'],['海风部落',428,410,'从东南增援']);
 foes[0][1]=-420;foes[0][2]=-235;foes[1][1]=424;foes[1][2]=-192;
 foes.push(['夜狼部落',-253,-425,'从西北山口出击'],['烬火部落',52,-230,'控制中央河道'],['霜角部落',345,-448,'驻扎北部高地']);
 const expand=(side,names,points)=>names.split(' ').forEach((name,i)=>{
 const [x,z]=points[i];
 side.push([name+'部落',x,z,(x<0?'西':'东')+(z<0?'北':'南')+' · 距主厂 '+Math.round(Math.hypot(x,z-11))+' 米']);
 });
 expand(allies,'松涛 云杉 碧湖 银湾 麦田 鹿鸣 石桥 星泉 暖阳 萤森 茶岭 珊瑚 清溪 流萤 芦湾 桦林 晨露 橙谷 蓝港 风铃',
 [[-456,60],[-12,228],[-264,456],[264,456],[456,216],[192,324],[-348,146],[-156,240],[48,324],[-456,456],[-300,60],[288,60],[36,132],[336,148],[108,240],[-204,384],[-96,147],[-72,300],[-264,216],[324,240]]);
 expand(foes,'玄铁 黑潮 寒鸦 狂沙 断刃 赤焰 冰牙 幽谷 雷峰 荆棘 暮雪 墨石 苍鹰 狼烟 焦土 幽泉 怒涛 铁壁 暗月 裂谷',
 [[-132,-312],[456,-60],[168,-456],[-384,-60],[-168,-60],[156,-60],[-456,-456],[156,-324],[456,-312],[312,-60],[-120,-456],[312,-252],[-456,-336],[-288,-252],[180,-228],[-324,-144],[456,-408],[96,-144],[0,-320],[-96,-228]]);
}
export const drillCost=wide?{3:2,40:1}:{2:3,3:3,5:1};
export function craftDrill(s,d){
 if(!wide)return '此地图不支持制造矿机';
 if(!pay(d,drillCost))return '材料不足 · 需要 '+costText(drillCost);
 s.realm.spareDrills++;
 return '矿机 +1 · 可用 '+s.realm.spareDrills+' 台';
}
export const trades=[[-1,30],[2,6],[3,6],[5,4],[7,3],[10,2],[40,8],[41,6],[42,5]];
export const costText=c=>Object.entries(c).map(([k,n])=>parts[k]+' × '+n).join('、');
export function setupTribes(){
 enableSiegeTiers();
 if(parts.length===40)parts.push('铁矿石','硫磺矿','磁铜','暗纹合金','晶能矿','合金压头');
 shops[2][1][45]=1;
 gear[4][0]='采矿背包';gear[4][3]=wide?'矿机储量上限 +2':'编队携带时手采 +1';
}
const enemyCampHP=200000;
export const reserveLimit=c=>c.ally?18:150;
export function settle(s,d){
 setupTribes();
 while(d.stock.length<parts.length)d.stock.push(0);
 d.network.frontier=true;d.network.recycle=wide;
 if(s.realm){if(wide)s.realm.spareDrills??=5;
 for(const c of s.realm.clans)if(c.ally&&c.trust<=0)betray(s,c.id,'信任归零');return;}
 s.phase='fight';s.left=0;
 d.stock.splice(0,11,...(wide?[50,50,15,8,0,6,0,0,0,0,0]:[12,12,9,6,0,4,0,0,0,0,0]));d.credits=45;
 s.realm={protect:wide?900:180,target:-1,guide:0,work:0,drills:[],spareDrills:wide?5:0,stations:[true,false,false,false],jobs:[],log:[],won:false,
 clans:[...allies,...foes].map(([name,x,z,info],i)=>({name,x,z,info,id:i,ally:i<allies.length,
 hp:i<allies.length?12000:enemyCampHP,max:i<allies.length?12000:enemyCampHP,bank:90,stores:{2:16,3:18,5:10,7:9,10:6,40:16,41:12,42:10},
 reserve:i<allies.length?5:100,trust:55,debt:null,gift:0,coop:0,next:10+Math.random()*15,decision:'开采与储备',until:0,anger:false}))};
}
export const currency=wide?'回收点':'银币';
export function buyMaterial(d,k){
 const price=exchangeCost[k];
 if(!wide||!price)return '商品不可用';
 if(d.credits<price)return '还差 '+(price-d.credits)+' 回收点';
 supply(d,k);
 return parts[k]+' +1 · 回收点 −'+price;
}
export function pay(d,c){
 if(Object.entries(c).some(([k,n])=>d.stock[k]<n))return false;
 for(const [k,n] of Object.entries(c))d.stock[k]-=n;
 return true;
}
export function nearMine(s){if(wide&&!inCave(s.hero))return -1;return veins.findIndex(v=>dist(v,s.hero)<=4.6);}
function log(s,msg){
 s.realm.log.unshift(Math.floor(s.time/60)+'分'+Math.floor(s.time%60)+'秒　'+msg);
 s.realm.log.length=Math.min(10,s.realm.log.length);
 return msg;
}
export const drillPeriod=i=>[10,12,16,18,30,36,50,25][i%8];
export const capacity=s=>s.friends.some(u=>u.b?.pack)?8:6;
export function takeOre(s,d){
 const i=nearMine(s),a=s.realm.drills.find(m=>m.i===i);
 if(!wide||!a)return '靠近矿机再取矿';
 if(!a.ore)return '尚无成品 · 还需 '+Math.ceil(a.time)+' 秒';
 a.ore--;const k=veins[i].k;d.stock[k]++;
 return parts[k]+' +1 · 机内剩余 '+a.ore;
}
function refundDrill(d){
 for(const [k,n] of Object.entries(drillCost))d.stock[k]+=n;
 return '矿机已拆解 · 全额返还 '+costText(drillCost);
}
export function dismantleSpare(s,d){
 if(!wide||!s.realm.spareDrills)return '没有闲置矿机';
 s.realm.spareDrills--;
 return refundDrill(d);
}
export function packDrill(s,d){
 const i=nearMine(s),a=s.realm.drills.find(m=>m.i===i);
 if(!wide||!a)return '靠近矿机再拆卸';
 if(a.ore)return '先取完机内的矿石';
 s.realm.drills.splice(s.realm.drills.indexOf(a),1);
 return refundDrill(d);
}
export function mine(s,d,auto=false){
 const r=s.realm,i=nearMine(s),v=veins[i];
 if(wide&&!auto)return '矿洞只能架机开采';
 if(!v)return '走到矿脉 4.6 米内再开采';
 if(auto){
 if(r.drills.some(a=>a.i===i))return '此处已有矿机';
 if(wide){
 if(!r.spareDrills)return '没有闲置矿机 · 可拆旧机退料，再到工坊制造';
 r.spareDrills--;
 r.drills.push({i,time:drillPeriod(i),ore:0});
 return '矿机运转中 · 剩余 '+r.spareDrills+' 台';
 }
 if(!pay(d,drillCost))return '矿机需要 '+costText(drillCost);
 r.drills.push({i,time:14});return '矿机已架设，每 14 秒送回一批';
 }
 if(r.work>0)return '采矿中';
 r.work=2.5;r.mining=i;return '采集中 · 留在矿点 2.5 秒';
}
export function craft(s,d,i){
 const r=s.realm,[station,c,k,n]=recipes[i];
 if(!r.stations[station])return '先建'+stations[station][0];
 if(!pay(d,c))return '缺材料，需要 '+costText(c);
 r.jobs.push({station,k,n,time:station===3?8:3});return parts[k]+' 已排入工坊';
}
export function workshop(s,d,i){
 if(s.realm.stations[i])return '已建成';
 if(!pay(d,stations[i][1]))return '需要 '+costText(stations[i][1]);
 s.realm.stations[i]=true;return '建成'+stations[i][0];
}
function helper(s,c){
 const b=profile(c.id===0?0:1,0),hp=troopHealth(b.tier);
 s.friends.push({kind:'troop',b,id:++s.seq,hp,max:hp,x:c.x+Math.random()*2,z:c.z,ally:c.id+1,cool:0,yaw:0});
}
export function betray(s,id,reason='遭到袭击'){
 const r=s.realm,c=r.clans[id];
 if(!c?.ally)return false;
 Object.assign(c,{ally:false,anger:true,trust:0,coop:0,decision:reason,info:'原盟友 · 已与你决裂',next:4,until:0});
 delete c.sortie;
 if(!id)r.contract=0;
 r.won=false;
 for(const u of s.friends)if(u.ally===id+1){
 s.enemies.push({id:u.id,kind:'grunt',clan:id,x:u.x,z:u.z,hp:u.hp,max:u.max,damage:u.b?.damage||16,cool:.7,range:8,speed:4,yaw:u.yaw});
 }
 s.friends=s.friends.filter(u=>u.ally!==id+1);
 log(s,c.name+'因'+reason+'转为敌对，合作中止');
 return true;
}
export function partnerLost(s,u,note){
 const c=s.realm.clans[u.village];
 const before=c.trust;
 c.trust=Math.max(0,before-1);
 const hostile=c.ally&&!c.trust;
 if(hostile)betray(s,c.id,'信任归零');
 const change=before?'信任 −1，剩余 '+c.trust:'信任已为 0';
 note(log(s,c.name+'的'+u.name+'在合作中阵亡 · '+change+(hostile?'，已转为敌对！':'')));
}
export function diplomacy(s,d,id,action,choice=0){
 const c=s.realm.clans[id];if(!c?.ally)return '不是盟友';
 const [k,n]=trades[choice],money=k===-1,name=money?currency:parts[k];
 const take=(k,n)=>{if(k===-1)d.credits+=n;else d.stock[k]+=n;};
 const send=(k,n)=>{if(k===-1)c.bank+=n;else c.stores[k]+=n;};
 if(action==='repay'){
 if(!c.debt)return '当前无债务';
 const [a,b]=c.debt;if((a===-1?d.credits:d.stock[a])<b)return '库存不足，无法还清';
 take(a,-b);send(a,b);c.debt=null;c.trust=Math.min(100,c.trust+10);return log(s,c.name+' · 已归还，信任上升');
 }
 if(action==='donate'){
 if((money?d.credits:d.stock[k])<n)return '你的库存不足';
 take(k,-n);send(k,n);c.trust=Math.min(100,c.trust+8);return log(s,'援助'+c.name+' '+name+' × '+n);
 }
 if(action==='coop'){
 if(c.trust<40||c.coop>s.time||c.reserve<3)return '需要信任 40、盟友至少 3 名驻军，且合作冷却结束';
 c.coop=s.time+110;c.reserve-=3;
 if(!id){s.realm.contract=s.time+75;return log(s,'青松派遣矿工，75 秒内采矿双倍');}
 for(let i=0;i<3;i++)helper(s,c);
 return log(s,c.name+'派出 3 名二级兵，已加入我方编队');
 }
 if(action!=='loan'&&action!=='gift')return '未知请求';
 const gift=action==='gift',amount=gift?Math.ceil(n/2):n;
 if(gift&&c.gift>s.time)return '请等待赠送冷却结束';
 if(!gift&&(c.debt||c.trust<20))return '请先清偿旧债，且信任至少 20';
 if((money?c.bank:c.stores[k])<amount+2)return '盟友需要保留自己的储备';
 send(k,-amount);take(k,amount);
 if(gift){c.gift=s.time+90;c.trust=Math.max(0,c.trust-6);if(!c.trust){betray(s,id,'信任归零');return c.name+'赠送'+name+' × '+amount+'，信任归零，已转为敌对！';}}else c.debt=[k,n];
 return log(s,c.name+(gift?'赠送':'借出')+name+' × '+amount);
}
function fighter(s,c,guard){
 const heavy=c.id===allies.length+1&&Math.random()<.35,hp=heavy?400:150;
 s.enemies.push({id:++s.seq,clan:c.id,guard,kind:heavy?'tank':'grunt',x:c.x+Math.random()*3-1.5,z:c.z+2,hp,max:hp,cool:1,damage:heavy?23:12,speed:heavy?2.4:3.6,range:heavy?9:6,yaw:0});
}
function defending(s,c){
 return s.realm.target===c.id||s.realm.clans.some(a=>a.ally&&a.sortie?.target===c.id&&a.sortie.engaged&&!a.sortie.returning);
}
function guardCount(s,c){
 return s.enemies.filter(u=>u.clan===c.id&&u.guard&&!u.duel&&!u.retreat&&u.hp>0).length;
}
function deployGuards(s,c,limit){
 const n=wide?c.reserve:Math.min(limit,c.reserve);
 c.reserve-=n;
 if(wide&&n){delete c.raid;c.mobilized=true;}
 const occupied=new Set(wide?s.enemies.filter(u=>u.clan===c.id&&u.hp&&u.post).map(u=>u.post.slot):[]);
 let slot=0;
 for(let i=0;i<n;i++){
 fighter(s,c,true);
 if(!wide)continue;
 const u=s.enemies.at(-1);
 // Spiral posts leave space for the gate and neighbouring defenders.
 while(slot<600){
 const j=slot++;
 if(occupied.has(j))continue;
 const radius=Math.sqrt(20+1.04*j),angle=j*2.39996323;
 const x=c.x+Math.cos(angle)*radius,z=c.z+Math.sin(angle)*radius;
 if(!buildable(x,z))continue;
 u.post={slot:j,x,z};u.x=x;u.z=z;u.yaw=Math.atan2(x-c.x,z-c.z);
 break;
 }
 }
 return n;
}
export function expedition(s,id){
 const r=s.realm,c=r.clans[id];
 if(id===-1){
 r.target=-1;s.enemies=s.enemies.filter(u=>!u.outpost);
 return log(s,'撤回远征部队，驻守主副厂');
 }
 if(!c||c.ally||!c.hp)return '无可进攻的营地';
 if(r.target!==-1)return '请先撤回当前远征部队';
 delete c.raid;
 r.target=id;c.anger=true;c.decision='保卫营地';
 s.enemies.push({id:++s.seq,kind:'branch',outpost:true,clan:id,x:c.x,z:c.z,hp:c.hp,max:c.max,cool:0,damage:1,yaw:0});
 const sent=deployGuards(s,c,Math.max(0,6-guardCount(s,c)));
 if(wide&&sent)return log(s,c.name+'全军迎战 · '+sent+' 名驻军出营');
 return log(s,'向'+c.name+'发起远征，其他部落的保护时间不变');
}
function sendRaid(s,c,note){
 const r=s.realm;
 const targets=r.clans.filter(a=>!a.ally&&a.hp>0);
 if(!targets.length)return;
 targets.sort((a,b)=>dist(a,c)-dist(b,c));
 const enemy=targets[wide?Math.floor(Math.random()*Math.min(3,targets.length)):Math.random()<.75?0:targets.length-1];
 const n=Math.min(c.reserve-3,3+Math.floor(Math.random()*3));
 c.reserve-=n;
 c.sortie={target:enemy.id,until:s.time+(wide?165:32)};
 c.until=s.time+90+Math.random()*45;
 for(let i=0;i<n;i++){
 helper(s,c);
 Object.assign(s.friends.at(-1),{kind:'raider',raidTarget:enemy.id});
 }
 c.decision='袭击'+enemy.name;
 note(log(s,c.name+'派出 '+n+' 人袭击'+enemy.name));
}
function updateRaid(s,c,note){
 const order=c.sortie,t=s.realm.clans[order.target];
 const squad=s.friends.filter(u=>u.ally===c.id+1&&u.kind==='raider'&&u.hp);
 if(!squad.length){
 delete c.sortie;
 note(log(s,c.name+(order.returning?'袭击结束，部队已撤回':'袭击队全军覆没')));
 return;
 }
 if(order.returning)return;
 if(!t.hp||s.time>=order.until||squad.every(u=>u.hp<u.max*.25)){
 order.returning=true;return;
 }
 if(!order.engaged&&squad.some(u=>dist(u,t)<17)){
 order.engaged=true;order.until=Math.min(order.until,s.time+28);
 if(wide||!guardCount(s,t)){
 const sent=deployGuards(s,t,3);
 if(wide&&sent)note(log(s,t.name+'全军迎战 · '+sent+' 名驻军出营'));
 }
 }
}
export function intel(s,c){
 if(c.ally){
 const team=s.friends.filter(u=>u.hp&&u.ally===c.id+1);
 const squad=team.filter(u=>u.kind==='raider');
 const extra=team.length-squad.length;
 const jobs=[];
 if(c.sortie&&squad.length)jobs.push((c.sortie.returning?'回撤':'袭击'+s.realm.clans[c.sortie.target].name.slice(0,2))+' '+squad.length+'人');
 if(!c.id&&s.realm.contract>s.time)jobs.push('联合采矿 '+Math.ceil(s.realm.contract-s.time)+'秒');
 if(extra)jobs.push('协防 '+extra+'人');
 if(jobs.length)return [jobs.join(' · '),'aid'];
 if(c.until>s.time)return ['休整 · '+Math.ceil(c.until-s.time)+' 秒','quiet'];
 return [c.reserve<6?'补充兵力':c.reserve>=18?'驻防':'囤兵','build'];
 }
 const troops=s.enemies.filter(u=>u.hp&&u.clan===c.id&&!u.guard&&!u.outpost);
 const next=troops.filter(u=>!u.retreat);
 if(!c.hp)return ['已攻克','quiet'];
 if(c.raid)return ['集结 '+c.raid.n+' 人 · '+Math.max(1,Math.ceil(c.raid.at-s.time))+' 秒后出击','warn'];
 if(next.length)return ['进攻中 · '+next.length+' 人','attack'];
 if(defending(s,c))return ['守门 '+guardCount(s,c)+' 人','warn'];
 if(troops.length)return ['撤退中 · '+troops.length+' 人','quiet'];
 if(!c.anger&&s.time<s.realm.protect)return ['和平发展','quiet'];
 if(s.time<c.until)return ['休整 · '+Math.ceil(c.until-s.time)+' 秒','quiet'];
 if(c.reserve<(c.id===allies.length?3:6))return ['补充兵力','build'];
 return [c.decision==='观望'?'观望':'囤兵','build'];
}
// A worker carries ore home before it becomes available for trade.
const circuits=[[0,2,4,2,0,1],[1,7,3,5,1,0],[4,6,2,0,4,1],[5,6,7,3,1,2]];
const longRoutes=wide?[...allies,...foes].map(([,x,z])=>
 veins.map((v,i)=>i).sort((a,b)=>dist({x,z},veins[a])-dist({x,z},veins[b])).slice(0,3)):[];
function contest(s,note){
 const r=s.realm;
 const battle=r.contest;
 if(battle){
 const pair=(battle.ids||[2,3]).map(i=>r.clans[i]);
 const units=s.enemies.filter(u=>u.duel&&!u.retreat&&u.hp);
 const alive=pair.filter(c=>c.hp&&units.some(u=>u.clan===c.id));
 if(alive.length===2&&s.time<battle.end)return;
 const win=alive.length===1?alive[0]:null,v=veins[battle.mine];
 for(const c of pair){
 c.miner.load=c===win?v.n:0;
 c.miner.phase='home';
 }
 for(const u of units)u.retreat=true;
 note(log(s,v.name+'争夺结束，'+(win?win.name+'夺得'+parts[v.k]+' × '+v.n:'双方撤退')));
 delete r.contest;
 r.nextContest=s.time+75;
 return;
 }
 if(s.time<(wide?180:r.protect)||s.time<r.nextContest)return;
 const miners=r.clans.filter(c=>!c.ally&&c.hp&&!c.raid&&c.reserve>=3&&r.target!==c.id&&c.miner?.phase==='dig');
 const a=miners.find(c=>c.miner.checked!==c.miner.trip&&miners.some(d=>d!==c&&d.miner.mine===c.miner.mine));
 if(!a)return;
 const b=miners.find(c=>c!==a&&c.miner.mine===a.miner.mine),pair=[a,b];
 b.miner.checked=b.miner.trip;
 if(a.miner.mine!==b.miner.mine||a.miner.checked===a.miner.trip)return;
 a.miner.checked=a.miner.trip;
 if(Math.random()>=.6)return;
 const mine=a.miner.mine;
 r.contest={mine,ids:[a.id,b.id],end:s.time+(wide?135:42)};
 for(const c of pair){
 c.miner.phase='waiting';
 c.reserve-=2;
 for(let i=0;i<2;i++){
 fighter(s,c,true);
 const u=s.enemies.at(-1);
 u.duel=true;u.speed=5;u.cool=.4+Math.random();
 }
 }
 note(log(s,a.name.slice(0,2)+'和'+b.name.slice(0,2)+'各派 2 人争夺'+veins[mine].name));
}
export function conflict(s,c){
 if(!(s.realm.contest?.ids|| (s.realm.contest?[2,3]:[])).includes(c.id))return '';
 const n=s.enemies.filter(u=>u.clan===c.id&&u.duel&&!u.retreat&&u.hp).length;
 return '争夺'+veins[s.realm.contest.mine].name.slice(0,2)+'矿 '+n+'人';
}
export function miningStatus(c){
 const m=c.miner;
 if(!c.hp||!m)return '';
 if(m.phase==='waiting')return '等待守军';
 if(m.phase==='home'&&!m.load)return '空手回营';
 const v=veins[m.mine];
 return m.phase==='home'?'运回'+parts[v.k]+' × '+m.load:m.phase==='unload'?'入库整理':(m.phase==='dig'?'开采':'前往')+v.name.slice(0,2)+'矿';
}
function workMine(c,dt,route,s){
 const path=wide?longRoutes[c.id]:circuits[c.id];
 const m=c.miner??={x:c.x,z:c.z+2.5,yaw:0,phase:'out',trip:0,mine:path[0],load:0};
 const v=veins[m.mine];
 if(m.phase==='waiting')return;
 if(m.phase==='unload'){
 if((m.left-=dt)<=0){m.mine=path[++m.trip%path.length];m.phase='out';
 if(!c.ally&&s.time>=s.realm.protect&&!(s.time<s.realm.nextContest)){
 const rival=s.realm.clans.find(a=>!a.ally&&a!==c&&a.hp&&a.miner?.phase==='out');
 if(rival&&(!wide||dist(c,veins[rival.miner.mine])<300)&&Math.random()<.38)m.mine=rival.miner.mine;
 }}
 return;
 }
 if(m.phase==='dig'){
 if((m.left-=dt)<=0){m.load=wide?1:v.n+(c.id===0?2:0);m.phase='home';}
 return;
 }
 const back=m.phase==='home',goal=back?c:v;
 if(!m.leg||m.leg.goalX!==goal.x||m.leg.goalZ!==goal.z||dist(m,m.leg)<.01){
 const next=route(m,goal);
 m.leg={x:next.x,z:next.z,goalX:goal.x,goalZ:goal.z,final:next===goal};
 }
 const p=m.leg.final?goal:m.leg,r=dist(m,p),stop=p===goal?(back?2.6:1.85):0;
 if(r>0){
 const step=Math.min(dt*(wide?10:4.6),Math.max(0,r-stop))/r;
 m.yaw=Math.atan2(p.x-m.x,p.z-m.z);
 m.x+=(p.x-m.x)*step;m.z+=(p.z-m.z)*step;
 }
 if(p!==goal||dist(m,goal)>stop+.001)return;
 if(back){
 if(m.load)c.stores[v.k]=(c.stores[v.k]||0)+m.load;
 m.load=0;m.left=3;m.phase='unload';
 }else{m.left=wide?drillPeriod(m.mine):8;m.phase='dig';}
}
export function tickRealm(s,d,dt,note,route=navigation()){
 const r=s.realm;
 const batch=(i,manual)=>{
 const v=veins[i],extra=lootRules().extra+(manual&&s.friends.some(u=>u.b?.pack)?1:0);
 const n=(v.n+extra)*(r.contract>s.time?2:1);
 d.stock[v.k]+=n;if(manual)note(parts[v.k]+' +'+n);
 };
 if(r.returnees?.length){
 r.returnees=r.returnees.filter(a=>{
 const home=r.clans[a.village];
 a.goodbye+=dt;
 const goal=a.goodbye<1.5?s.hero:a.gate;
 const p=route(a,goal),len=dist(a,p);
 const angle=Math.atan2(p.x-a.x,p.z-a.z)-a.yaw;
 a.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*10);
 if(a.goodbye<1.5)return true;
 const step=Math.min(len,dt*(wide?10:4.8));
 if(len>0){a.x+=(p.x-a.x)*step/len;a.z+=(p.z-a.z)*step/len;}
 a.stride+=step;
 if(dist(a,a.gate)>.05)return true;
 const resident=home.locals?.[a.local];
 if(resident)delete resident.away;
 note(a.name+'已回到'+home.name);
 return false;
 });
 }
 const companion=s.friends.find(u=>u.kind==='partner');
 if(companion){
 const a=companion;
 if((a.work-=dt)<=1e-8){
 a.work+=5;
 if(a.job==='采矿'){
 const i=nearMine(s);
 if(wide){const rig=r.drills.find(t=>t.i===i);if(rig&&rig.ore<capacity(s))rig.time=Math.max(.1,rig.time-2);}
 else if(i>=0&&dist(a,veins[i])<=7)batch(i,true);else a.work=0;
 }else if(a.job==='治疗'&&s.hero.hp>0){
 s.hero.hp=Math.min(s.hero.max,s.hero.hp+35);
 }else if(a.job==='锻造'||a.job==='补给'){
 const k=a.job==='锻造'?2:3,n=k===2?2:1;
 d.stock[k]+=n;note(a.name+' · '+parts[k]+' +'+n);
 }
 }
 if(s.time>=a.until-1e-8){
 s.friends=s.friends.filter(u=>u!==a);
 const home=r.clans[a.village],resident=home.locals?.[a.local];
 if(resident)resident.away=true;
 Object.assign(a,{goodbye:0,stride:0,flash:0,gate:{x:home.x,z:home.z}});
 (r.returnees??=[]).push(a);
 note(a.name+'完成合作，准备返回'+home.name);
 }
 }
 if(wide){
 r.work=0;
 const limit=capacity(s);
 for(const a of r.drills){
 a.ore??=0;
 if(a.ore>=limit)continue;
 a.time-=dt*(r.contract>s.time?2:1);
 if(a.time<=0){a.time+=drillPeriod(a.i);a.ore++;}
 }
 if(!inCave(s.hero)){delete r.collapse;r.hazardIn=9;}
 else if(r.collapse){
 const hit=r.collapse;
 if((hit.left-=dt)<=0){
 if(dist(hit,s.hero)<hit.radius&&s.immune<=0){
 s.hero.hp=Math.max(0,s.hero.hp-120);s.hero.flash=.25;note('落石击中 · 生命 −120');
 }
 delete r.collapse;r.hazardIn=8+Math.random()*8;
 }
 }else if((r.hazardIn=(r.hazardIn??9)-dt)<=0){
 r.collapse={x:s.hero.x,z:s.hero.z,radius:4,left:2.6};
 note('注意落石！离开红圈');
 }
 }else{
 if(r.work>0){
 if(r.mining!==nearMine(s)){r.work=0;note('离开矿脉，采集中断');}
 else if((r.work-=dt)<=0)batch(r.mining,true);
 }
 for(const drill of r.drills)if((drill.time-=dt)<=0){batch(drill.i,false);drill.time=14;}
 }
 const used=new Set();
 r.jobs=r.jobs.filter(j=>{
 if(used.has(j.station))return true;
 used.add(j.station);if((j.time-=dt)>0)return true;
 d.stock[j.k]+=j.n;note(parts[j.k]+' 加工完成 × '+j.n);return false;
 });
 for(const c of r.clans){
 if(!c.hp)continue;
 if(c.ally&&c.trust<=0){betray(s,c.id,'信任归零');note(c.name+'信任归零，已转为敌对！');}
 workMine(c,dt,route,s);
 if(c.sortie)updateRaid(s,c,note);
 if(c.raid&&s.time>=c.raid.at){
 const n=Math.min(c.reserve,c.raid.n);
 delete c.raid;
 for(let i=0;i<n;i++)fighter(s,c,false);
 c.reserve-=n;c.until=s.time+45+Math.random()*50;c.decision='派兵袭击';
 note(log(s,c.name+'自行出击，发现 '+n+' 名敌兵'));
 }
 const underAttack=!c.ally&&defending(s,c);
 if(wide&&c.mobilized&&!underAttack){
 delete c.mobilized;
 for(const u of s.enemies)if(u.clan===c.id&&u.guard&&!u.duel&&u.hp)u.retreat=true;
 }
 if(underAttack&&c.reserve>0&&(wide||!guardCount(s,c))){
 const n=deployGuards(s,c,3);
 note(log(s,c.name+'增派 '+n+' 人守门，剩余驻军 '+c.reserve+' 人'));
 }
 if((c.next-=dt)>0||c.raid)continue;
 c.next=12+Math.random()*18;
 c.bank+=6;
 for(const k of Object.keys(c.stores))if(!veins.some(v=>v.k===Number(k)))c.stores[k]+=c.id===0?2:1;
 if(c.bank>=10&&c.reserve+(wide&&underAttack?guardCount(s,c):0)<reserveLimit(c)){c.reserve++;c.bank-=5;}
 if(c.ally){
 c.decision='生产与储备';
 if((!wide||s.friends.filter(u=>u.ally&&u.kind==="troop").length<10)&&c.reserve>=5&&s.enemies.some(u=>!u.guard&&!u.outpost&&dist(u,s.base)<22)&&c.trust>=45&&Math.random()<(c.id?.65:.24)){
 c.reserve-=2;helper(s,c);helper(s,c);c.decision='援防友军';note(log(s,c.name+'主动出兵协防'));
 }else if(!c.sortie&&s.time>=r.protect&&s.time>=c.until&&c.reserve>=6&&(!wide||r.clans.filter(a=>a.sortie).length<4)&&Math.random()<(wide?.08:c.id?.46:.32)){
 sendRaid(s,c,note);
 }
 continue;
 }
 if(underAttack)continue;
 if(c.miner?.phase==='waiting')continue;
 if(!c.anger&&s.time<r.protect){c.decision='和平发展';continue;}
 const active=s.enemies.filter(u=>u.clan===c.id&&!u.guard&&!u.outpost);
 if(active.length){
 if(active.length===1&&Math.random()<.55){
 active[0].retreat=true;c.decision='撤退整顿';c.until=s.time+60;
 }else c.decision='持续进攻';
 continue;
 }
 if(s.time<c.until||c.reserve<(c.id===allies.length?3:6)){c.decision='休整补员';continue;}
 if(wide){
 const distance=dist(c,s.base);
 if(!c.anger&&s.time<r.protect+Math.max(0,distance-200)*2){c.decision='囤积兵力';continue;}
 if(s.time<(r.nextAttack||0)||r.clans.filter(a=>a.raid).length+new Set(s.enemies.filter(u=>!u.guard&&!u.outpost&&!u.retreat).map(u=>u.clan)).size>=3)continue;
 }
 const risk=s.friends.length>c.reserve*2?.52:1;
 if(Math.random()>(c.id===allies.length?.54:.31)*risk){c.decision=Math.random()<.5?'观望':'囤积兵力';continue;}
 const n=Math.min(c.reserve-1,2+Math.floor(Math.random()*(c.id===allies.length?3:5)));
 if(wide)r.nextAttack=s.time+80+Math.random()*100;
 c.raid={n,at:s.time+5};c.decision='集结出击';
 note(log(s,c.name+'正在集结，5 秒后派出 '+n+' 人'));
 }
 contest(s,note);
}
export function campHit(s,u,note){
 const c=s.realm.clans[u.clan];c.hp=u.hp;
 if(c.hp===0){
 if(s.realm.target===c.id)s.realm.target=-1;
 delete c.raid;c.decision='已被攻克';
 s.realm.won=s.realm.clans.every(a=>a.ally||!a.hp);
 note(log(s,s.realm.won?'所有敌营均已攻克 · 远征胜利':c.name+'已被攻克'));
 }
}
