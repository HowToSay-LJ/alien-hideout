import {SITES} from './gold-sites.js';

export const GOLD_PRICE={worm:1,carpet:5,bean:20};
export const FORTUNE=10_000_000, COOLDOWN=600_000, RESPONSE=20;
export const ISLAND_REFRESH=300_000;
export function islandClock(readyAt,now=Date.now()){
  const secs=Math.max(0,Math.ceil((readyAt-now)/1000));
  return [Math.floor(secs/60),secs%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export const GOLD_NAMES={house:'附身物件',pit:'地下土坑',pad:'藏宝岛',ore:'野外黄金'};
export const GOLD_TIERS=[
  ['coins',20,'20 金币'],['lotteryCoins',50,'50 星彩币'],['coins',100,'100 金币'],
  [null,0,'响应十 · 10 米感应'],['towerCoins',100,'100 塔印币'],['coins',500,'500 金币'],
  ['fragments',1,'1 枚碎片'],['coins',2000,'2,000 金币'],['fragments',2,'2 枚碎片'],['coins',10000,'10,000 金币']
];
const skyExtras=[['fragments',1,'碎片 ×1'],['starCoins',30,'星铸币 ×30'],['lotteryCoins',50,'星彩币 ×50'],['coins',80,'金币 ×80']];
export const ISLAND_PRIZES=[
  ['coins',5,'5 金币'],['lotteryCoins',3,'3 星彩币'],['coins',12,'12 金币'],['starCoins',2,'2 星铸币'],
  ['coins',8,'8 金币'],['towerCoins',5,'5 塔印币'],['coins',10,'10 金币'],['explorerCoins',2,'2 探宝币'],
  ['starCoins',4,'4 星铸币'],['coins',15,'15 金币'],['coins',9,'9 金币'],['lotteryCoins',6,'6 星彩币'],
  ['coins',6,'6 金币'],['towerCoins',3,'3 塔印币'],['coins',11,'11 金币'],['explorerCoins',1,'1 探宝币']
];
// The weakest gift beats the previous island's best gift of the same currency.
function upgradeGifts(previous,rings){
  const best={};
  for(const [currency,value] of previous)best[currency]=Math.max(best[currency]??0,value);
  return Array.from({length:rings},(_,ring)=>ISLAND_PRIZES.map(([currency,value,label])=>{
    const amount=2*best[currency]+Math.floor(value*(ring+1)/2);
    return [currency,amount,label.replace(/^\d+/,String(amount))];
  })).flat();
}
const richPrizes=upgradeGifts(ISLAND_PRIZES,2);
export const ISLANDS=[
  {name:'藏宝岛 A',side:100,prizes:ISLAND_PRIZES,beans:0,fragments:0},
  {name:'藏宝岛 B',side:140,prizes:richPrizes,beans:1,fragments:0},
  {name:'C 岛 · 好东西岛',side:180,prizes:upgradeGifts(richPrizes,3),beans:2,fragments:3},
  {name:'D 岛 · 武器岛',side:200,fee:100,boxes:50,beans:0,fragments:0}
].map(spec=>({...spec,boxes:spec.boxes??spec.prizes.length}));
export const islandSpec=number=>ISLANDS[number];
// Preserve the original A/B/C layouts when adding a fourth island.
export const islandSeed=e=>e.number===3?39+e.level:e.level*3+e.number;
export const islandNumber=seed=>seed>=39?3:seed%3;
export const islandProgress=(g,key)=>g.islands?.[key]??[];
export const isBonusIsland=e=>e.kind==='pad'&&e.number>=2;
export const chestOpened=(g,e)=>isBonusIsland(e)?!!(e.number===2?g.fragmentChests:g.gearChests)?.[e.key]:
  !!g.collected[e.key]&&!g.repeatReady?.[e.key];
export const remainingSite=(g,e)=>!chestOpened(g,e)||(e.kind==='pad'&&islandProgress(g,e.key).length<islandSpec(e.number).boxes);
// Each payment grants access for one visit. The ticket never goes into the save.
const visits=new WeakMap();
export const endVisit=ticket=>visits.delete(ticket);
// Multi-floor maps have shared finds. A second access point never pays a second time.
export const siteName=e=>e.kind==='pad'?islandSpec(e.number).name:(e.spider?'背金蜘蛛':GOLD_NAMES[e.kind])+' '+String.fromCharCode(65+e.number);
export function floorLoot(level,floor){
  const site=SITES[level]?.[floor];
  if(!site)return [];
  return Object.keys(site).map(field=>{
    const slot=Number(field.match(/\d+$/)?.[0]??1)-1,kind=field.replace(/\d+$/,'');
    const count=level===12?3:kind==='house'?SITES[level].length:2;
    // Keep all existing pad assignments. The final map already rotated A/B/C.
    const number=field==='ore3'||field==='pad4'?3:field==='pad3'&&level!==12?2:(floor+slot)%count;
    return {level,floor,slot,kind,number,spider:kind==='ore'&&number===(level%2),key:level+'/'+number+'/'+kind,xyz:site[field]};
  });
}
export const sites=[...new Map(SITES.flatMap((rows,i)=>rows.flatMap((_,f)=>floorLoot(i,f).map(e=>[e.key,e])))).values()];
export const catalog=sites.filter(e=>!isBonusIsland(e));
export const GOLD_TOTAL=catalog.length;
export const PIT_COUNT=catalog.filter(e=>e.kind==='pit').length;
function restock(g,key){
  // The 100 unique gold records never reset with the per-round treasure.
  if(g.collected[key]){g.repeatReady??={};g.repeatReady[key]=true;}
  if(g.fragmentChests)delete g.fragmentChests[key];
  if(g.gearChests)delete g.gearChests[key];
  if(g.islands)delete g.islands[key];
  delete g.islandReadyAt[key];
}
export function treasure(wallet,now=Date.now()){
  const g=wallet.gold??{collected:{},opened:{},worms:0,beans:0,carpet:false,nextClaim:0,version:2};
  g.beans??=0;
  // The old C chest on the last map counted as gold. Its replacement is hidden on 12F.
  if(g.version===2&&g.collected['12/2/pad']){
    g.collected['12/3/ore']=true;
    delete g.collected['12/2/pad'];
  }
  if(g.version!==2){
    // Preserve the total and all matching keys from the original single-spot layout.
    const valid=new Set(catalog.map(e=>e.key));
    for(const table of [g.collected,g.opened]){
      for(const key of Object.keys(table)){
        if(valid.has(key))continue;
        const [level,,kind]=key.split('/');
        const spare=catalog.filter(e=>!g.collected[e.key]&&!g.opened[e.key]);
        const dest=spare.find(e=>e.level===Number(level)&&e.kind===kind)??spare.find(e=>e.kind===kind)??spare[0];
        if(dest&&table===g.collected)g.collected[dest.key]=true;
        if(dest&&table===g.opened&&dest.kind===kind)g.opened[dest.key]=true;
        else if(table===g.opened&&kind==='pit')g.worms++;
        delete table[key];
      }
    }
    g.version=2;
  }
  if(!g.islandReadyAt){
    g.islandReadyAt={};
    // Old cleared islands have no completion time. Let their owners return immediately.
    for(const e of sites)if(e.kind==='pad'&&!remainingSite(g,e))restock(g,e.key);
  }
  for(const [key,at] of Object.entries(g.islandReadyAt))if(now>=at)restock(g,key);
  return g;
}
export const tally=gold=>Object.keys(gold.collected).length;
export const canHear=(n,distance)=>n>=RESPONSE && distance<=10;
export const nextClaimIn=(g,now=Date.now())=>Math.max(0,g.nextClaim-now);

// This runs inside the same wallet lock as all other shop and reward operations.
export function goldTrade(wallet,action,now=Date.now(),random=Math.random,drawPrize){
  const g=treasure(wallet,now),n=tally(g);
  const commit=result=>{wallet.gold=g;return result;};
  if(action.op==='buy'){
    const item=action.item, price=GOLD_PRICE[item];
    if(!Object.hasOwn(GOLD_PRICE,item)||wallet.coins<price)return false;
    if(item==='carpet'){
      if(g.carpet)return false;
      g.carpet=true;
    }else if(item==='bean'){
      if(!Number.isSafeInteger(g.beans+1))return false;
      g.beans++;
    }else{
      const remaining=PIT_COUNT-Object.keys({...g.opened,...g.collected}).filter(k=>k.endsWith('/pit')).length;
      if(g.worms>=remaining)return false;
      g.worms++;
    }
    wallet.coins-=price;
    return commit({item});
  }
  if(action.op==='claim'){
    if(n!==GOLD_TOTAL||nextClaimIn(g,now)>0||!Number.isSafeInteger(wallet.coins+FORTUNE))return false;
    wallet.coins+=FORTUNE;
    g.nextClaim=now+COOLDOWN;
    return commit({coins:FORTUNE});
  }
  const {level,floor,kind}=action;
  if(!Number.isInteger(level)||!Number.isInteger(floor))return false;
  const entry=floorLoot(level,floor).find(v=>v.kind===kind&&v.slot===(action.slot??0));
  if(!entry)return false;
  const key=entry.key;
  const island=kind==='pad'?islandSpec(entry.number):null;
  const collect=result=>{
    if(island&&!remainingSite(g,entry))g.islandReadyAt[key]=now+ISLAND_REFRESH;
    return commit(result);
  };
  const needsBean=island?.beans>0;
  if(action.op==='plant'||action.op==='sail'){
    if(!island||action.walking!==true||!remainingSite(g,entry))return false;
    if(action.op==='sail'){
      if(!island.fee||!Number.isSafeInteger(wallet.coins)||wallet.coins<island.fee)return false;
      wallet.coins-=island.fee;
    }else{
      if(!needsBean||g.beans<island.beans)return false;
      g.beans-=island.beans;
    }
    const ticket={};
    visits.set(ticket,key);
    return commit({ticket});
  }
  if(island&&(action.walking!==true||((needsBean||island.fee)?visits.get(action.ticket)!==key:!g.carpet)))return false;
  if(island?.fee){
    const main=action.op==='take',idx=action.prize,found=islandProgress(g,key);
    if(!drawPrize||action.atChest!==true)return false;
    if(main){
      if(chestOpened(g,entry))return false;
    }else if(action.op!=='find'||!Number.isInteger(idx)||idx<0||idx>=island.boxes||found.includes(idx))return false;
    const gear=drawPrize(main,random);
    const amount=(wallet.stock[gear.id]??0)+1;
    if(!Number.isSafeInteger(amount))return false;
    wallet.stock[gear.id]=amount;
    if(main){
      g.gearChests??={};g.gearChests[key]=gear.id;
    }else{
      g.islands??={};g.islands[key]=[...found,idx];
    }
    return collect({gear,main});
  }
  if(action.op==='find'){
    const idx=action.prize,found=islandProgress(g,key);
    if(!island||!Number.isInteger(idx)||!island.prizes[idx]||found.includes(idx))return false;
    const [currency,amount,label]=island.prizes[idx];
    if(!Number.isSafeInteger((wallet[currency]??0)+amount))return false;
    wallet[currency]=(wallet[currency]??0)+amount;
    g.islands??={};g.islands[key]=[...found,idx];
    return collect({prize:idx,label});
  }
  if(island&&g.collected[key]&&g.repeatReady?.[key]){
    if(action.op!=='take'||action.atChest!==true)return false;
    const [currency,amount,label]=skyExtras[Math.floor(random()*skyExtras.length)];
    const value=amount*(needsBean?2:1);
    if(!Number.isSafeInteger((wallet[currency]??0)+value))return false;
    wallet[currency]=(wallet[currency]??0)+value;
    delete g.repeatReady[key];
    return collect({repeat:label.replace(/\d+$/,String(value))});
  }
  if(g.collected[key])return false;
  if(action.op==='open'){
    if(g.opened[key]||!['house','pit'].includes(kind))return false;
    if(kind==='pit'){
      if(g.worms<1)return false;
      g.worms--;
    }
    g.opened[key]=true;
    return commit({opened:true});
  }
  if(action.op!=='take')return false;
  if((kind==='house'||kind==='pit')&&!g.opened[key])return false;
  if(island&&action.atChest!==true)return false;
  if(island?.fragments){
    if(chestOpened(g,entry)||!Number.isSafeInteger((wallet.fragments??0)+island.fragments))return false;
    wallet.fragments=(wallet.fragments??0)+island.fragments;
    g.fragmentChests??={};g.fragmentChests[key]=true;
    return collect({fragments:island.fragments});
  }
  const count=n+1;
  const tier=count%5===0?GOLD_TIERS[count/5-1]:null;
  let extra=null;
  if(island&&count<=50&&(needsBean||random()<.5)){
    const [currency,amount,label]=skyExtras[Math.floor(random()*skyExtras.length)];
    const value=needsBean?amount*2:amount;
    extra=[currency,value,label.replace(/\d+$/,String(value))];
  }
  for(const award of [tier,extra]){
    if(award?.[0])wallet[award[0]]=(wallet[award[0]]??0)+award[1];
  }
  delete g.opened[key];g.collected[key]=true;
  return collect({count,tier:tier?.[2],extra:extra?.[2]});
}
