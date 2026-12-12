import {FAIR_SHOPS,STAMP_SETS} from './street-fair.js';
import {ACTIVITY_SHOPS} from './activity-shops.js';
export const SHOPS={
  lens:{name:'访客侦察站',coin:'侦察币',rate:2,guide:'进关时服务自动生效。每场挑战占用 1 关，续玩同一场只算一次，重开算新的一场。',goods:{
    clue:{name:'长效追踪',cost:4,note:'使用提示时，访客的位置标记从 9 秒延长到 18 秒。',mark:'⌖',color:'#297d70'},
    scan:{name:'长效扫描',cost:7,note:'一次区域扫描持续 16 秒，可以转动镜头多查几个方向。',mark:'◎',color:'#b55c23'},
    heat:{name:'长效热成像',cost:9,note:'热成像从 5 秒延长到 10 秒，有更多时间辨认伪装。',mark:'◇',color:'#7655a5'},
    hintRadar:{name:'线索普查',cost:5,uses:2,note:'手动使用提示，同时免费扫描 5 秒。',mark:'◇',color:'#7655a5'},
    hintHeat:{name:'线索热像',cost:6,uses:2,note:'手动使用提示，同时免费开启 4 秒热成像。',mark:'◇',color:'#7655a5'}
  }},
  cargo:{name:'远征配装站',coin:'货舱券',rate:2,guide:'每份套装都装进武器库。开局前去武器库选武器，同类武器可以叠加。',goods:{
    finder:{name:'夜巡包',cost:4,note:'萤火标记枪 ×2、回声枪 ×1',stock:{firefly:2,echo:1},mark:'✧',color:'#66783a'},
    pursuit:{name:'追击包',cost:12,note:'机枪 ×1、跳星枪 ×1',stock:{machine:1,skipstar:1},mark:'↗',color:'#87652e'},
    camp:{name:'驻地包',cost:240,note:'跳跳孢子枪、双生音叉枪、星轨透镜枪各 1 件',stock:{spore:1,duet:1,lens:1},mark:'♧',color:'#407a70'},
    bridgeKit:{name:'穿门包',cost:27,stock:{"stargate":1,"sniper":1},note:'双星门炮 ×1、定星狙击枪 ×1',mark:'♧',color:'#407a70'},
    blastKit:{name:'蓄力包',cost:32,stock:{"charge":2,"rocket":1},note:'蓄力枪 ×2、火箭弹 ×1',mark:'♧',color:'#407a70'}
  }},
  flare:{name:'时间救援站',coin:'时砂',rate:3,guide:'每场挑战占用 1 关，续玩同一场只算一次。补回的时间最高到本关开局时长。',goods:{
    supplyTime:{name:'开箱补时',cost:4,note:'每成功收取一个补给箱，补回 6 秒。',mark:'◷',color:'#377d9c'},
    clueTime:{name:'线索补时',cost:6,note:'每成功使用一次提示，补回 10 秒。',mark:'⌖',color:'#aa7128'},
    rescue:{name:'最后十秒救援',cost:12,note:'倒计时降到 10 秒或更少时，自动补回 30 秒。每局救援一次。',mark:'＋',color:'#a45385'},
    radarTime:{name:'扫描补时',cost:4,uses:3,note:'成功手动使用区域扫描，补回 4 秒。',mark:'＋',color:'#a45385'},
    heatTime:{name:'热像补时',cost:5,uses:2,note:'成功手动使用热成像，补回 7 秒。',mark:'＋',color:'#a45385'}
  }},
  bounty:{name:'悬赏邮局',coin:'邮星票',rate:2,guide:'靠捕获访客赚额外金币。',goods:{
    bountyPay:{name:'五人悬赏',cost:5,uses:3,note:'在生效的每局里，每累计抓到 5 位访客，额外到账 1 金币。',mark:'✉',color:'#866329'},
    firstPay:{name:'首捕赏金',cost:1,uses:3,note:'1 张邮星票值 2 金币。每局首次捕获额外得 2 金币，三局都完成共得 6 金币，净赚 4 金币。',mark:'✉',color:'#866329'},
    clearPay:{name:'通关委托',cost:5,uses:3,note:'正式关每次通关，额外获得 8 金币。',mark:'✉',color:'#866329'}
  }},
  radio:{name:'信号抢修所',coin:'电波币',rate:1,guide:'帮助侦察工具尽快恢复。',goods:{
    shortJam:{name:'快速复频',cost:5,uses:2,note:'干扰访客发动封锁时，封锁时间从 60 秒缩短到 15 秒。',mark:'≋',color:'#437979'},
    crateRepair:{name:'补给箱抢修',cost:5,uses:3,note:'成功收取任意补给箱，立刻解除当前信号封锁。',mark:'≋',color:'#437979'},
    hitRepair:{name:'命中复频',cost:4,uses:2,note:'普通单发直接抓到访客，让当前封锁缩短 8 秒。',mark:'≋',color:'#437979'}
  }},
  climbing:{name:'攀墙教室',coin:'岩钉币',rate:2,guide:'在第一人称模式里更快登上屋顶和平台。',goods:{
    fastClimb:{name:'攀墙训练',cost:4,uses:3,note:'按住攀爬键贴墙上升时，速度提高 60%。',mark:'↟',color:'#886440'},
    highJump:{name:'高跳训练',cost:5,uses:3,note:'第一人称起跳速度提高 25%，更容易跳上低平台。',mark:'↟',color:'#886440'}
  }},
  trail:{name:'疾行驿站',coin:'飞步券',rate:2,guide:'适合第一人称长地图。',goods:{
    fastWalk:{name:'疾行训练',cost:4,uses:3,note:'第一人称向前、后退和横移的速度提高 40%。',mark:'»',color:'#477c51'},
    backStep:{name:'倒步训练',cost:3,uses:3,note:'第一人称后退速度提高 50%，可与疾行训练一起使用。',mark:'»',color:'#477c51'},
    sideStep:{name:'侧步训练',cost:4,uses:3,note:'第一人称横移速度提高 35%，方便沿墙寻找入口。',mark:'»',color:'#477c51'}
  }},
  salvageBay:{name:'磁力打捞站',coin:'磁芯币',rate:3,guide:'一边找访客，一边收附近的补给。',goods:{
    pullCrate:{name:'命中牵箱',cost:6,uses:2,note:'用普通单发直接抓到一位访客时，收取它周围 25 米内最近的一个本层补给箱。',mark:'∩',color:'#9a5555'},
    clueCrate:{name:'线索打捞',cost:7,uses:2,note:'使用提示时，收取被标记访客周围 40 米内最近的本层补给箱。',mark:'∩',color:'#9a5555'},
    heatCrate:{name:'热源寻箱',cost:8,uses:2,note:'手动开启热成像时，自动收取本层离镜头最近的一个补给箱。',mark:'∩',color:'#9a5555'}
  }},
  archiveDesk:{name:'拟态档案馆',coin:'图鉴章',rate:2,guide:'根据刚刚识破的伪装继续追踪。',goods:{
    mimicLead:{name:'同类线索',cost:5,uses:2,note:'普通单发直接抓到访客后，标出本层离它最近的同种伪装 6 秒。信号封锁时暂停。',mark:'⌖',color:'#75679c'},
    crateLead:{name:'开箱查访',cost:6,uses:2,note:'本层开箱时，若没有正在追踪的线索，标出离箱子最近的访客 5 秒。需要信号畅通。',mark:'⌖',color:'#75679c'},
    census:{name:'拟态清册',cost:4,uses:3,note:'手动扫描时报告本层剩余访客的种类和各自数量。',mark:'⌖',color:'#75679c'}
  }},
  survey:{name:'楼层测绘局',coin:'测绘券',rate:6,guide:'换层后先看哪里还藏着访客。',goods:{
    floorScan:{name:'到站普查',cost:4,uses:3,note:'每次切到另一层，免费开启 6 秒区域扫描。需要信号畅通。',mark:'▦',color:'#457b90'},
    arrivalHeat:{name:'到站热像',cost:5,uses:2,note:'换到另一层，免费开启 4 秒热成像。需要信号畅通。',mark:'▦',color:'#457b90'},
    arrivalLead:{name:'入口指引',cost:5,uses:2,note:'换层后标出本层离镜头最近的剩余访客 5 秒。需要信号畅通。',mark:'▦',color:'#457b90'}
  }},
  thermalLab:{name:'热源联动所',coin:'温晶',rate:2,guide:'让手动扫描同时找出可见的热源。',goods:{
    scanHeat:{name:'扫描联动',cost:6,uses:2,note:'手动使用区域扫描时，同时开启 4 秒热成像，不消耗热成像次数。',mark:'♨',color:'#a36437'},
    heatRadar:{name:'热像回扫',cost:5,uses:3,note:'手动开启热成像，免费获得 6 秒区域扫描。',mark:'♨',color:'#a36437'},
    crateHeat:{name:'开箱热脉冲',cost:6,uses:2,note:'本层开箱时，免费开启 3 秒热成像。需要信号畅通。',mark:'♨',color:'#a36437'}
  }},
  anchorLab:{name:'跃迁封锁所',coin:'定相石',rate:3,guide:'专门对付会换藏身处的访客。',goods:{
    phaseLock:{name:'拟态定相',cost:6,uses:2,note:'本局命中跃迁访客时，它无法发动跃迁闪避。',mark:'⊙',color:'#795c99'},
    phaseHint:{name:'跃迁追踪',cost:4,uses:3,note:'使用提示时，优先标记本层尚未抓到的跃迁访客。',mark:'⊙',color:'#795c99'},
    phaseTime:{name:'跃迁回时',cost:5,uses:2,note:'普通单发直接抓到跃迁访客，补回 12 秒，最多补到开局时长。',mark:'⊙',color:'#795c99'}
  }},
  cover:{name:'空枪保险社',coin:'保险票',rate:3,guide:'给普通单发留一次容错。',goods:{
    missCover:{name:'首发失误险',cost:7,uses:2,note:'每局第一次普通单发打空，返还这发普通弹。爆炸弹和线轴连线除外，气泡已保护的空枪不会用掉保险。',mark:'◇',color:'#46816d'},
    missRadar:{name:'空枪测向',cost:5,uses:2,note:'普通单发打空，免费扫描 5 秒，爆炸弹和线轴连线除外。需要信号畅通。',mark:'◇',color:'#46816d'},
    missHeat:{name:'空枪热感',cost:6,uses:2,note:'普通单发打空，免费开启 3 秒热成像，爆炸弹和线轴连线除外。需要信号畅通。',mark:'◇',color:'#46816d'}
  }},
  ...FAIR_SHOPS,
  ...ACTIVITY_SHOPS
};

export const SERVICE_USES={clue:2,scan:2,heat:3,supplyTime:2,clueTime:3,rescue:1,
  ...Object.fromEntries(Object.values(SHOPS).flatMap(shop=>Object.entries(shop.goods).filter(([,item])=>item.uses).map(([id,item])=>[id,item.uses])))};

export function migrateServiceUses(wallet){
  let changed=false;
  if(wallet.marketServices?.wallGrip>0){
    const coins=wallet.marketCoins??={};coins.climbing=(coins.climbing??0)+3;
    delete wallet.marketServices.wallGrip;changed=true;
  }
  for(const [id,uses] of Object.entries(SERVICE_USES)){
    if(wallet.marketServices?.[id]===true){wallet.marketServices[id]=uses;changed=true;}
  }
  if(wallet.firstPayPrice!==1){
    // Each old pack has three uses, either assigned to distinct runs or still in stock.
    const assigned=Object.values(wallet.marketRuns??{}).filter(ids=>Array.isArray(ids)&&ids.includes('firstPay')).length;
    const remaining=wallet.marketServices?.firstPay??0;
    const packs=Math.ceil((assigned+remaining)/SERVICE_USES.firstPay);
    if(packs>0){const coins=wallet.marketCoins??={};coins.bounty=(coins.bounty??0)+packs;}
    wallet.firstPayPrice=1;changed=true;
  }
  return changed;
}

const officialServices=new Set(Object.values(ACTIVITY_SHOPS).flatMap(shop=>Object.keys(shop.goods).filter(id=>shop.goods[id].official)));

export function startMarketServices(wallet,runId,official=false){
  if(typeof runId!=='string'||!/^[a-z0-9-]{1,80}$/i.test(runId)||Object.hasOwn(Object.prototype,runId))return false;
  const active=wallet.marketRuns?.[runId]??[];
  const available=Object.keys(SERVICE_USES).filter(id=>wallet.marketServices?.[id]>0&&!active.includes(id)&&(official||!officialServices.has(id)));
  if(!available.length)return false;
  for(const id of available){
    if(--wallet.marketServices[id]===0)delete wallet.marketServices[id];
  }
  (wallet.marketRuns??={})[runId]=[...active,...available];
  return true;
}

export function tradeAtMarket(wallet,{type,shop,id,amount}){
  if(!Object.hasOwn(SHOPS,shop))return false;
  const store=SHOPS[shop],balance=wallet.marketCoins?.[shop]??0;
  if(type==='marketExchange'){
    const total=amount*store.rate;
    if(!Number.isSafeInteger(amount)||amount<1||!Number.isSafeInteger(total)||!Number.isSafeInteger(balance+amount)||wallet.coins<total)return false;
    wallet.coins-=total;(wallet.marketCoins??={})[shop]=balance+amount;
    return true;
  }
  if(type!=='marketBuy'||!Object.hasOwn(store.goods,id))return false;
  const item=store.goods[id];
  if(item.play||item.stamps){
    if(balance<item.cost)return false;
    if(item.play){
      if(wallet.fairGames?.includes(id))return false;
      (wallet.fairGames??=[]).push(id);
    }else{
      const album=wallet.stampBook??={};
      const owned=album[id]??=[];
      const missing=STAMP_SETS[id].filter(mark=>!owned.includes(mark));
      if(!missing.length)return false;
      owned.push(missing[Math.floor(Math.random()*missing.length)]);
    }
    wallet.marketCoins[shop]=balance-item.cost;return true;
  }
  if(balance<item.cost||(!item.stock&&wallet.marketServices?.[id]))return false;
  if(item.stock){
    for(const [weapon,n] of Object.entries(item.stock))if(!Number.isSafeInteger((wallet.stock[weapon]??0)+n))return false;
    for(const [weapon,n] of Object.entries(item.stock))wallet.stock[weapon]=(wallet.stock[weapon]??0)+n;
  }else{
    (wallet.marketServices??={})[id]=SERVICE_USES[id];
  }
  wallet.marketCoins[shop]=balance-item.cost;return true;
}

export function refundRetiredCosmetics(wallet){
  if(!wallet.marketOwned&&!wallet.marketWear)return false;
  const prices={lens:{jade:4,sun:7,lilac:9},flare:{ripple:4,fountain:6,spiral:9}};
  for(const [shop,goods] of Object.entries(prices)){
    const owned=new Set(wallet.marketOwned?.[shop]);
    const refund=Object.entries(goods).reduce((sum,[id,price])=>sum+(owned.has(id)?price:0),0);
    if(refund){const coins=wallet.marketCoins??={};coins[shop]=(coins[shop]??0)+refund;}
  }
  delete wallet.marketOwned;delete wallet.marketWear;return true;
}
