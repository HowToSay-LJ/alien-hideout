// The two stores share the game's wallet and transaction lock, but keep separate stock and currencies.
const equipment=[
 ['sonar','声呐柜台',[
  ['pocket','口袋声呐',0,'显示四个画面区域的人数 4 秒。',{scan:4}],
  ['sweep','长波扫描盘',8,'区域扫描持续 14 秒。',{scan:14}],
  ['chime','报时声呐',12,'扫描 8 秒，并补回 8 秒关卡时间。',{scan:8,time:8}],
  ['beacon','追踪声呐',18,'扫描 8 秒，并标记最近的本层访客 5 秒。',{scan:8,mark:'near',seconds:5}],
  ['array','双频阵列',26,'扫描 12 秒，同时开启 8 秒热成像。',{scan:12,heat:8}]
 ]],
 ['optic','光学柜台',[
  ['ember','萤光镜',4,'开启 6 秒热成像。',{heat:6}],
  ['lantern','长明观察镜',13,'开启 15 秒热成像。',{heat:15}],
  ['prism','远望棱镜',17,'开启 7 秒热成像，并标记本层离镜头最远的访客 6 秒。',{heat:7,mark:'far',seconds:6}],
  ['alpine','登高镜',19,'标记本层藏得最高的访客 10 秒。',{mark:'high',seconds:10}],
  ['ground','低地镜',15,'标记本层藏得最低的访客 10 秒。',{mark:'low',seconds:10}]
 ]],
 ['track','访客追踪台',[
  ['trail','寻踪罗盘',6,'标记本层离镜头最近的访客 9 秒。',{mark:'near',seconds:9}],
  ['phase','跃迁测向仪',14,'只标记本层跃迁访客，持续 14 秒。',{mark:'phase',seconds:14}],
  ['silent','静频猎星仪',14,'只标记本层干扰访客，持续 14 秒。',{mark:'jammer',seconds:14}],
  ['outpost','远端信标',16,'标记本层最远的访客 15 秒。',{mark:'far',seconds:15}],
  ['relay','接力探针',23,'标记最近访客 12 秒，同时补回 12 秒关卡时间。',{mark:'near',seconds:12,time:12}]
 ]],
 ['aid','应急补给台',[
  ['clock','备用发条',6,'补回 18 秒关卡时间。',{time:18}],
  ['repair','便携复频器',9,'立即解除当前信号封锁。',{repair:true}],
  ['magnet','寻箱磁环',14,'收取本层离镜头最近的未开补给箱。',{crate:true}],
  ['carrier','夜巡补给车',24,'收取最近的本层补给箱，同时开启 7 秒热成像。',{crate:true,heat:7}],
  ['rescue','救援电台',32,'解除信号封锁，扫描 10 秒，并补回 20 秒。',{repair:true,scan:10,time:20}]
 ]]
];
export const GEAR=Object.fromEntries(equipment.flatMap(([group,section,rows])=>rows.map(([id,name,price,note,effect])=>[id,{id,group,section,name,price,note,effect}])));
const commissions=[
 ['route','指定关卡',[
  ['yard','庭院投递',0,5,'通关第 1 关。',1,'wins',{level:1}],
  ['third','第三站巡查',2,14,'通关第 3 关。',1,'wins',{level:3}],
  ['sixth','第六站接应',4,25,'通关第 6 关。',1,'wins',{level:6}],
  ['ninth','第九站夜班',8,65,'通关第 9 关。',1,'wins',{level:9}],
  ['final','终局密函',15,160,'通关第 13 关。',1,'wins',{level:13}]
 ]],
 ['scout','技能委托',[
  ['lead','跟线索走',1,8,'一局至少用 1 次普通提示并通关。',1,'wins',{hint:1}],
  ['radar','声呐试航',2,11,'一局至少手动用 1 次区域扫描并通关。',1,'wins',{radar:1}],
  ['heat','热像试航',2,11,'一局至少手动用 1 次热成像并通关。',1,'wins',{heat:1}],
  ['dual','双镜联查',3,20,'一局手动用过扫描和热成像，再通关。',1,'wins',{radar:1,heat:1}],
  ['independent','独立观察员',4,24,'一局使用 0 次普通提示并通关。',1,'wins',{noHints:true}]
 ]],
 ['supply','补给委托',[
  ['parcel','顺路提货',1,8,'一局开至少 1 个箱子并通关。',1,'wins',{boxes:1}],
  ['freight','整车提货',3,20,'一局开至少 3 个箱子并通关。',1,'wins',{boxes:3}],
  ['sixBoxes','六箱交货',3,23,'在通关的场次中累计开 6 个箱子。',6,'boxes'],
  ['dozen','十二箱交货',6,46,'在通关的场次中累计开 12 个箱子。',12,'boxes'],
  ['courier','连续出勤',4,32,'完成 3 场各开过至少 1 个箱子的正式挑战。',3,'wins',{boxes:1}]
 ]],
 ['expedition','远征委托',[
  ['return','双程船票',1,12,'累计通关 2 场正式挑战。',2,'wins'],
  ['fleet','五站远征',5,40,'累计通关 5 场正式挑战。',5,'wins'],
  ['visitors','访客点名',2,16,'在通关的场次中累计找到 12 位访客。',12,'visitors'],
  ['crowd','访客大会',6,50,'在通关的场次中累计找到 36 位访客。',36,'visitors'],
  ['advanced','深空执勤',7,64,'累计通关 2 场第 7 关或更高的正式挑战。',2,'wins',{minLevel:7}]
 ]],
 ['expert','高级任务',[
  ['expertCargo','深区补给线',0,150,'在第 7 关及以上累计开 18 个补给箱。只有通关的场次才计数。',18,'boxes',{minLevel:7}],
  ['expertRelay','双镜夜巡',0,220,'在第 8 关及以上完成两场挑战，每场都要手动用过扫描和热成像。',2,'wins',{minLevel:8,radar:1,heat:1}],
  ['expertNinth','无提示搜查',0,280,'通关第 9 关，找齐全部 90 位访客，全程使用 0 次普通提示。',1,'wins',{level:9,noHints:true}],
  ['expertTour','三站巡回',0,360,'分别通关第 7、8、9 关，各完成一次，顺序不限。',3,'levels',{levels:[7,8,9]}],
  ['expertPrecision','零失误三冠',0,500,'分别打通第 10、11、12 关的零失误挑战，顺序不限。',3,'levels',{levels:[10,11,12]}],
  ['expertFinal','终局搜救队',0,800,'在同一场第 13 关挑战中开至少 6 个补给箱，使用 0 次普通提示，并完成通关。',1,'wins',{level:13,boxes:6,noHints:true}]
 ]]
];
export const JOBS=Object.fromEntries(commissions.flatMap(([group,section,rows])=>rows.map(([id,name,price,reward,note,goal,metric,rule={}])=>[id,{id,group,section,name,price,reward,note,goal,metric,rule}])));
export const STORES={
 depot:{name:'深空勘探总署',coin:'勘探券',rate:2,items:GEAR,guide:'每件仪器能用两次，用完会从我的仪器中移除。剩余次数可以带到下一关。每场正式挑战最多启动两次。'},
 guild:{name:'星际委托大厅',coin:'委托章',rate:2,items:JOBS,guide:'最多同时接三单。接单后进入或继续正式关，通关才计进度。完成后回大厅领金币，可重复接单。'}
};
export function instrumentLeft(wallet,id){
 return wallet.instruments?.includes(id)?wallet.instrumentCharges?.[id]??2:0;
}
function removeInstrument(wallet,id){
 wallet.instruments=wallet.instruments.filter(item=>item!==id);
 delete wallet.instrumentCharges[id];
 if(wallet.instrument===id)wallet.instrument=null;
}
export function migrateInstruments(wallet,saves){
 if(wallet.instrumentCharges||!wallet.instruments?.length)return false;
 wallet.instrumentCharges=Object.fromEntries(wallet.instruments.map(id=>[id,2]));
 // Old mission saves recorded the use count without the instrument name.
 if(wallet.instruments.length===1){
  const id=wallet.instruments[0];
  const spent=saves.reduce((sum,s)=>sum+(Number.isInteger(s?.instrumentUses)?Math.max(0,Math.min(2,s.instrumentUses)):0),0);
  wallet.instrumentCharges[id]=Math.max(0,2-spent);
  if(!wallet.instrumentCharges[id])removeInstrument(wallet,id);
 }
 return true;
}
export function spendInstrument(wallet,{id,runId,used}){
 if(!Object.hasOwn(GEAR,id)||wallet.instrument!==id||!instrumentLeft(wallet,id))return false;
 if(typeof runId!=='string'||!/^[a-z0-9-]{1,80}$/i.test(runId)||Object.hasOwn(Object.prototype,runId)||!Number.isInteger(used)||used<0||used>=2)return false;
 const next=Math.max(used,wallet.instrumentRuns?.[runId]??0)+1;
 if(next>2)return false;
 const left=instrumentLeft(wallet,id)-1;
 (wallet.instrumentRuns??={})[runId]=next;
 (wallet.instrumentCharges??={})[id]=left;
 if(!left)removeInstrument(wallet,id);
 return {left,used:next};
}
export function grandTrade(wallet,a){
 const store=Object.hasOwn(STORES,a.store)&&STORES[a.store];
 if(!store)return false;
 const balance=wallet.storeTokens?.[a.store]??0;
 if(a.type==='grandExchange'){
  const cost=a.amount*store.rate;
  if(!Number.isSafeInteger(a.amount)||a.amount<1||!Number.isSafeInteger(cost)||!Number.isSafeInteger(balance+a.amount)||wallet.coins<cost)return false;
  wallet.coins-=cost;(wallet.storeTokens??={})[a.store]=balance+a.amount;return true;
 }
 const item=Object.hasOwn(store.items,a.id)&&store.items[a.id];if(!item)return false;
 if(a.store==='depot'){
  const owned=wallet.instruments??[];
  if(a.type==='grandBuy'&&!owned.includes(a.id)&&balance>=item.price){
   (wallet.instruments??=[]).push(a.id);(wallet.storeTokens??={}).depot=balance-item.price;
   (wallet.instrumentCharges??={})[a.id]=2;
   wallet.instrument??=a.id;return true;
  }
  if(a.type==='grandEquip'&&owned.includes(a.id)&&wallet.instrument!==a.id){wallet.instrument=a.id;return true;}
 }else{
  const active=wallet.commissions??{},job=active[a.id];
  if(a.type==='grandBuy'&&!job&&Object.keys(active).length<3&&balance>=item.price){
   (wallet.commissions??={})[a.id]={progress:0,runs:[]};(wallet.storeTokens??={}).guild=balance-item.price;return true;
  }
  if(a.type==='grandClaim'&&job?.progress>=item.goal){wallet.coins+=item.reward;delete active[a.id];return true;}
  if(a.type==='grandDrop'&&job&&job.progress<item.goal){delete active[a.id];return true;}
 }
 return false;
}
export function enrollJobs(wallet,runId){
 if(typeof runId!=='string'||!runId||Object.hasOwn(wallet.claims,runId))return false;
 let changed=false;
 for(const [id,job] of Object.entries(wallet.commissions??{})){
  if(job.progress>=JOBS[id].goal||job.runs.includes(runId))continue;
  job.runs.push(runId);changed=true;
 }
 return changed;
}
export function advanceJobs(wallet,runId,level,stats){
 const ready=[];
 if(!stats)return ready;
 for(const [id,job] of Object.entries(wallet.commissions??{})){
  const item=JOBS[id],r=item.rule;
  if(!job.runs.includes(runId)||job.progress>=item.goal)continue;
  job.runs=job.runs.filter(run=>run!==runId);
  if((r.level&&level!==r.level)||(r.minLevel&&level<r.minLevel)||(r.noHints&&stats.hint!==0))continue;
  if(['hint','radar','heat','boxes'].some(k=>r[k]&&!(stats[k]>=r[k])))continue;
  if(r.levels){
   if(!r.levels.includes(level)||job.levels?.includes(level))continue;
   (job.levels??=[]).push(level);
  }
  const gain=item.metric==='wins'||r.levels?1:stats[item.metric];
  if(!Number.isSafeInteger(gain)||gain<=0)continue;
  job.progress=Math.min(item.goal,job.progress+gain);
  if(job.progress===item.goal){ready.push(item.name);job.runs=[];}
 }
 return ready;
}
