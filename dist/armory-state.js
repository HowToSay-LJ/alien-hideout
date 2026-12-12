import {ELITE_WEAPONS} from './elite-weapons.js';
import {grandTrade,enrollJobs,advanceJobs,spendInstrument} from './grand-stores.js';
import {specialTrade} from './special-missions.js';
import {goldTrade} from './gold-state.js';
import {buildIslandDraw} from './gold-drops.js';
import {tradeAtMarket,refundRetiredCosmetics,migrateServiceUses,startMarketServices} from './star-market.js';
import {FIELD_WEAPONS} from './field-weapons.js';
import {exchangeLotteryCoins,spinWheel,redeemFragments} from './lottery.js';
import {drawPyramid} from './pyramids.js';
import {EDIT_COST,EDIT_LIMIT,EXCHANGE_RATE,validEditPlan,upgradeEditDrafts} from './supply-edits.js';
import {availableSupplyKinds,getSupplies,SUPPLY_VERSION} from './supplies.js';

export const BASIC_SHOT_INTERVAL = 280;
const ROCKET_RADIUS = 30;
const GATE_RADIUS = 45;
export const CHARGE_MS = 3000;
export function chargeRadius(heldMs = 0) {
  return 5 + 20 * Math.min(1, Math.max(0, heldMs / CHARGE_MS));
}
export const WEAPONS = {
  pulse: {name: '脉冲手枪', price: 1, rounds: 16, interval: 240, radius: 1.4, color: '#517b60', glyph: '◉', note: '击中表面时，脉冲捕获 1.4 米内的访客。'},
  echo: {name: '回声枪', price: 4, rounds: 20, interval: 250, radius: 3, color: '#56788e', glyph: '≋', note: '声波沿落点扩散，捕获半径 3 米内的访客。'},
  firefly: {name: '萤火标记枪', price: 6, rounds: 24, interval: 220, radius: 12, markSeconds: 4, color: '#77772e', glyph: '✧', note: '命中就捕获。萤火还会标记落点 12 米内最近的一位剩余访客，持续 4 秒。'},
  arc: {name: '弧光枪', price: 9, rounds: 24, interval: 240, radius: 6, color: '#796499', glyph: 'ϟ', note: '直接命中访客后，弧光再捕获 6 米内最近的一位。'},
  sniper: {name: '定星狙击枪', price: 12, rounds: 30, interval: 230, radius: 2, color: '#4b7880', glyph: '⌖', note: '开火时准星保持稳定。稍微打偏，也能捕获落点 2 米内最近的访客。'},
  vine: {name: '藤蔓枪', price: 14, rounds: 20, interval: 250, radius: 2, height: 16, color: '#407255', glyph: '❧', note: '打在树根或墙脚，藤蔓会向上长 16 米，捕获沿途水平半径 2 米内的同层访客。'},
  machine: {name: '机枪', price: 18, rounds: 80, interval: 125, radius: 0, color: '#677b88', glyph: '▥', note: '按住射击连续发射，每秒最多 8 发。'},
  skipstar: {name: '跳星枪', price: 24, rounds: 16, interval: 260, radius: 5, hopRadius: 7, limit: 3, color: '#84547f', glyph: '✶', note: '星弹从落点 5 米内锁定第一位访客，再向 7 米内最近的访客跳跃。一发最多捕获 3 位。'},
  charge: {name: '蓄力枪', price: 30, rounds: 10, interval: 240, radius: 5, color: '#826443', glyph: '◎', note: '按住蓄力，松开发射。爆炸半径从 5 米逐渐增至 25 米，3 秒蓄满。'},
  rocket: {name: '火箭弹', price: 50, rounds: 10, interval: 250, radius: ROCKET_RADIUS, color: '#bf663e', glyph: '✷', note: `撞击地形后在本层爆开，捕获半径 ${ROCKET_RADIUS} 米内的访客。`},
  stargate: {name: '双星门炮', price: 80, rounds: 12, interval: 240, radius: GATE_RADIUS, color: '#555397', glyph: '∞', note: `先点地面或墙面放起点，再点终点，捕获连线 ${GATE_RADIUS} 米内的同层访客。连一次耗 1 发，也可直接点中访客单抓。`},
  ...ELITE_WEAPONS,
};
export const REWARDS = [1, 1, 1, 10, 10, 10, 2, 2, 30, 40, 40, 40, 1500];
export const CAPTURES_PER_COIN = 10;
export const USE_MS = 60_000;
export function weaponUseMs(id){
  if(id==='beacon' || Object.hasOwn(FIELD_WEAPONS,id))return null;
  return WEAPONS[id].rounds>=100?180_000:USE_MS;
}
function sameWeaponClass(first,id){
  return (weaponUseMs(first)===null)===(weaponUseMs(id)===null);
}
const drawIslandPrize=buildIslandDraw(WEAPONS,id=>weaponUseMs(id)===null);
export function loadoutUseMs(counts){
  let total=0;
  for(const [id,n] of Object.entries(counts)){
    const duration=weaponUseMs(id);
    if(duration===null)return null;
    total+=duration*n;
  }
  return total;
}
function weaponDeadline(counts,startedAt){
  const duration=loadoutUseMs(counts);
  return duration===null?null:startedAt+duration;
}
export function loadoutCounts(wallet){
  const first=wallet.active?.id??wallet.selected;
  return wallet.active?.stack??wallet.selectedStack??(first?{[first]:1}:{});
}
export function stackedCapacity(counts){
  let rounds=0,pieces=0;
  for(const [id,n] of Object.entries(counts)){rounds+=WEAPONS[id].rounds*n;pieces+=n;}
  return pieces>1?Math.round(rounds*14/10):rounds;
}
export function weaponReturnPlan(wallet){
  const a=wallet.active;
  if(!a || !Object.hasOwn(WEAPONS,a.id) || weaponUseMs(a.id)!==null || !Number.isSafeInteger(a.rounds) || a.rounds<=0)return null;
  const counts=a.stack??{[a.id]:1};
  const shares=Object.entries(counts).map(([id,count])=>({id,weight:BigInt(count)*BigInt(WEAPONS[id].rounds)}));
  const total=shares.reduce((sum,row)=>sum+row.weight,0n);
  // Apportion whole rounds by original ammo contribution, with deterministic ties across weapon switches.
  let left=a.rounds;
  for(const row of shares){
    const numerator=BigInt(a.rounds)*row.weight;
    row.rounds=Number(numerator/total);row.fraction=numerator%total;left-=row.rounds;
  }
  shares.sort((x,y)=>x.fraction===y.fraction?x.id.localeCompare(y.id):x.fraction>y.fraction?-1:1);
  for(let i=0;i<left;i++)shares[i].rounds++;
  return shares.map(({id,rounds})=>{
    const ammo=rounds+(wallet.returnAmmo?.[id]??0),size=WEAPONS[id].rounds;
    return {id,rounds,units:Math.floor(ammo/size),remainder:ammo%size};
  });
}
export function nextStackWeapon(a){
  const ids=Object.keys(a?.stack??{});
  return ids.length>1?ids[(ids.indexOf(a.id)+1)%ids.length]:null;
}
export function canStack(wallet,id){
  const active=wallet.active,first=active?.id??wallet.selected;
  if(!Object.hasOwn(WEAPONS,first)||!Object.hasOwn(WEAPONS,id)||!sameWeaponClass(first,id))return false;
  return (wallet.stock[id]||0)>(active?0:loadoutCounts(wallet)[id]||0);
}
export const clearsNeeded = index => index === 0 ? 3 : index === 1 ? 2 : 1;
// Active items have already left stock. Selected items are still reserved in it.
export function saleCount(wallet,id){
  if(!Object.hasOwn(WEAPONS,id))return 0;
  const reserved=wallet.active?0:loadoutCounts(wallet)[id]??0;
  const available=(wallet.stock[id]??0)-reserved;
  return Number.isSafeInteger(available)&&available>0?available:0;
}
export const saleValue=(id,quantity=1)=>WEAPONS[id].price*quantity/4;
export const coinBalance=wallet=>wallet.coins+(wallet.saleQuarters??0)/4;
export const newWallet = () => ({coins: 0, lotteryCoins: 0, ingots: 0, fragments: 0, firstPayPrice:1, captureRemainder: 0, captureClaims: {}, wins: Array(13).fill(0), claims: {}, stock: {}, selected: null, active: null});
export function armed(wallet, now = Date.now()) {
  const a = wallet.active;
  if(!a || !Object.hasOwn(WEAPONS,a.id) || !(a.rounds>0))return null;
  return (a.until===null ? weaponUseMs(a.id)===null : a.until>now) ? a : null;
}

const oldFlightCapacity={scoutwing:6,towshuttle:5};
export function upgradeWallet(wallet,now=Date.now()){
  let edited=upgradeEditDrafts(wallet);
  if(refundRetiredCosmetics(wallet))edited=true;
  if(migrateServiceUses(wallet))edited=true;
  const a=wallet.active;
  if(a?.partner){
    a.stack={[a.id]:1};a.stack[a.partner]=(a.stack[a.partner]||0)+1;
    delete a.partner;edited=true;
  }
  if(wallet.selectedExtra){
    wallet.selectedStack={[wallet.selected]:1};
    wallet.selectedStack[wallet.selectedExtra]=(wallet.selectedStack[wallet.selectedExtra]||0)+1;
    delete wallet.selectedExtra;edited=true;
  }
  if(a && Object.hasOwn(WEAPONS,a.id) && a.startedAt===undefined && Number.isFinite(a.until) && a.until>now){
    a.startedAt=a.until-USE_MS;
    a.until=weaponDeadline(loadoutCounts(wallet),a.startedAt);
    edited=true;
  }
  if(a && Object.hasOwn(oldFlightCapacity,a.id) && a.capacity==null){
    a.capacity=WEAPONS[a.id].rounds;
    if(a.rounds>0)a.rounds+=a.capacity-oldFlightCapacity[a.id];
    edited=true;
  }
  if(a?.id==='spool' && a.spoolShotParity==null){
    a.rounds+=WEAPONS.spool.rounds-4;
    a.spoolShotParity=0;
    edited=true;
  }
  const stocked=Object.hasOwn(wallet.stock??{},'archive');
  if(!stocked && wallet.selected!=='archive' && wallet.active?.id!=='archive')return edited;
  if(stocked)delete wallet.stock.archive;
  if(wallet.selected==='archive')wallet.selected=null;
  if(wallet.active?.id==='archive')wallet.active=null;
  return true;
}

// Each operation runs against the last committed wallet under one origin-wide lock.
export function applyArmory(wallet, action, now = Date.now()) {
  if(action.type==='upgradeWallet')return upgradeWallet(wallet,now);
  if (!armed(wallet, now)) wallet.active = null;
  const id = action.id;
  const gun = Object.hasOwn(WEAPONS, id) ? WEAPONS[id] : null;
  switch (action.type) {
    case 'gold': return goldTrade(wallet,action,now,Math.random,drawIslandPrize);
    case 'grandBuy': case 'grandEquip': case 'grandExchange': case 'grandClaim': case 'grandDrop':
      return grandTrade(wallet,action);
    case 'enrollJobs': return enrollJobs(wallet,action.runId);
    case 'spendInstrument': return spendInstrument(wallet,action);
    case 'openSpecialBoard': case 'acceptSpecial': case 'winSpecial': return specialTrade(wallet,action);
    case 'marketBuy':
    case 'marketExchange': return tradeAtMarket(wallet,action);
    case 'startMarketServices': return startMarketServices(wallet,action.runId,action.official===true);
    case 'openPyramidChest':
    case 'restartPyramid': return drawPyramid(wallet,action);
    case 'exchangeLotteryCoins': return exchangeLotteryCoins(wallet,action.amount);
    case 'exchangeExplorerCoins': return exchangeLotteryCoins(wallet,action.amount,true);
    case 'spinWheel': return spinWheel(wallet,action.wheel);
    case 'redeemFragments': return redeemFragments(wallet);
    case 'upgradeEdits': return upgradeEditDrafts(wallet);
    case 'exchange': {
      const cost=action.amount*EXCHANGE_RATE;
      if(!Number.isSafeInteger(action.amount)||action.amount<1||!Number.isSafeInteger(cost)||wallet.coins<cost)return false;
      wallet.coins-=cost;
      wallet.starCoins=(wallet.starCoins||0)+action.amount;
      return true;
    }
    case 'buyEditBundle': {
      const {level,seed}=action;
      if(!Number.isInteger(level)||level<0||level>=REWARDS.length||wallet.editDrafts?.[level]||(wallet.starCoins||0)<EDIT_COST)return false;
      const plan={level,seed,version:2,bundlePaid:true,steps:[]};
      if(!validEditPlan(plan,level,availableSupplyKinds(level)))return false;
      (wallet.editDrafts??={})[level]=plan;
      wallet.starCoins-=EDIT_COST;
      return true;
    }
    case 'supplyEdit': {
      const {level,step,delta}=action;
      if(!Number.isInteger(level)||level<0||level>=REWARDS.length||!step||!['add','contents'].includes(step.op)||
        (delta!==1&&delta!==-1)||step.kind!==undefined)return false;
      const previous=wallet.editDrafts?.[level];
      if(!previous?.bundlePaid)return false;
      const steps=[...previous.steps];
      if(delta===1){
        if(steps.length>=EDIT_LIMIT)return false;
        steps.push(step.op==='add'?{op:'add',floor:step.floor}:{op:'contents'});
      }else{
        const i=steps.findLastIndex(s=>s.op===step.op&&(s.op==='contents'||s.floor===step.floor));
        if(i<0)return false;
        steps.splice(i,1);
      }
      const plan={...previous,steps};
      if(!validEditPlan(plan,level,availableSupplyKinds(level))||!getSupplies(level,level<6?0:plan.seed,SUPPLY_VERSION,plan))return false;
      wallet.editDrafts[level]=plan;
      return true;
    }
    case 'takeSupplyEdits': {
      const {level,runId,style}=action;
      if(!Number.isInteger(level)||level<0||level>=REWARDS.length||!runId||!['walk','observer'].includes(style))return null;
      const slot=style+'-'+level,receipt=wallet.editReceipts?.[slot];
      if(receipt?.runId===runId)return receipt.plan;
      const plan=wallet.editDrafts?.[level];
      if(!plan?.steps.length)return null;
      (wallet.editReceipts??={})[slot]={runId,plan};
      delete wallet.editDrafts[level];
      return plan;
    }
    case 'captures': {
      if (!action.runId || !action.ids?.length) return null;
      const ledger = wallet.captureClaims ??= {};
      const credited = new Set(Object.hasOwn(ledger, action.runId) ? ledger[action.runId] : []);
      const before = credited.size;
      for (const id of action.ids) {
        if (Number.isInteger(id) && id >= 0) credited.add(id);
      }
      if (credited.size === before) return null;
      ledger[action.runId] = [...credited];
      const total = (wallet.captureRemainder ?? 0) + credited.size - before;
      let coins = Math.floor(total / CAPTURES_PER_COIN);
      if(before===0 && wallet.marketRuns?.[action.runId]?.includes('firstPay'))coins+=2;
      if(wallet.marketRuns?.[action.runId]?.includes('bountyPay')){
        const progress=wallet.bountyProgress??={};
        const count=(progress[action.runId]??0)+credited.size-before;
        coins+=Math.floor(count/5);progress[action.runId]=count%5;
      }
      wallet.captureRemainder = total % CAPTURES_PER_COIN;
      wallet.coins += coins;
      return {coins};
    }
    case 'win': {
      const i = action.level;
      if (!Number.isInteger(i) || i < 0 || i >= REWARDS.length || !action.runId) return null;
      if (Object.hasOwn(wallet.claims, action.runId)) return wallet.claims[action.runId];
      const wins = ++wallet.wins[i], every = clearsNeeded(i);
      const bonus=wallet.marketRuns?.[action.runId]?.includes('clearPay')?8:0;
      const coins = (wins % every === 0 ? REWARDS[i] : 0)+bonus;
      wallet.coins += coins;
      const receipt = {coins, wins, every, remaining: every - wins % every};
      const ready=advanceJobs(wallet,action.runId,i+1,action.stats);
      if(ready.length)receipt.ready=ready;
      wallet.claims[action.runId] = receipt;
      return receipt;
    }
    case 'sell': {
      const quantity=action.quantity??1;
      if(!gun||!Number.isSafeInteger(quantity)||quantity<1||quantity>saleCount(wallet,id))return false;
      // Keep the wallet's integer coin invariant. Four quarter-coins convert automatically.
      const quarters=gun.price*quantity+(wallet.saleQuarters??0);
      const coins=wallet.coins+Math.floor(quarters/4);
      if(!Number.isSafeInteger(quarters)||!Number.isSafeInteger(coins))return false;
      wallet.stock[id]-=quantity;
      wallet.coins=coins;
      wallet.saleQuarters=quarters%4;
      return {quantity,amount:saleValue(id,quantity)};
    }
    case 'buy':
      if (!gun || wallet.coins < gun.price) return false;
      wallet.coins -= gun.price;
      wallet.stock[id] = (wallet.stock[id] || 0) + 1;
      return true;
    case 'select':
      if (wallet.active || (id !== null && (!gun || !wallet.stock[id]))) return false;
      wallet.selected = id;
      delete wallet.selectedStack;
      return true;
    case 'stack': {
      const a=wallet.active,first=a?.id??wallet.selected;
      if(first!==action.first || (a?.token??null)!==(action.token??null) || !canStack(wallet,id))return false;
      const previous=loadoutCounts(wallet),counts={...previous,[id]:(previous[id]||0)+1};
      if(!a){wallet.selectedStack=counts;return true;}
      const capacity=stackedCapacity(counts);
      wallet.stock[id]--;a.stack=counts;a.rounds+=capacity-stackedCapacity(previous);a.capacity=capacity;
      if(a.until!==null)a.until+=weaponUseMs(id);
      if(id==='spool')a.spoolShotParity??=0;
      return true;
    }
    case 'unstack': {
      const counts=wallet.selectedStack;
      if(wallet.active || wallet.selected!==action.first || !gun || !(counts?.[id]>(id===wallet.selected?1:0)))return false;
      if(--counts[id]===0)delete counts[id];
      if(Object.keys(counts).length===1&&counts[wallet.selected]===1)delete wallet.selectedStack;
      return true;
    }
    case 'swap': {
      const a=wallet.active;
      const next=nextStackWeapon(a);
      if(!next || a.token!==action.token || !action.nextToken)return false;
      if(a.stack.academy)a.loadoutToken??=a.token;
      a.id=next;a.token=action.nextToken;
      return true;
    }
    case 'activate': {
      const choice = wallet.selected,stack=wallet.selectedStack;
      if (wallet.active || !Object.hasOwn(WEAPONS,choice) || !wallet.stock[choice]) return false;
      const counts=loadoutCounts(wallet);
      if(!counts[choice]||Object.entries(counts).some(([id,n])=>!Object.hasOwn(WEAPONS,id)||!Number.isSafeInteger(n)||n<1||
        !sameWeaponClass(choice,id)||(wallet.stock[id]||0)<n))return false;
      const rounds=stackedCapacity(counts);
      for(const [id,n] of Object.entries(counts))wallet.stock[id]-=n;
      wallet.selected = null;
      wallet.active = {id: choice, token: action.token, rounds, startedAt:now, until:weaponDeadline(counts,now), nextAt: 0};
      if(stack){wallet.active.stack=stack;wallet.active.capacity=rounds;delete wallet.selectedStack;}
      if(Object.hasOwn(oldFlightCapacity,choice))wallet.active.capacity=wallet.active.rounds;
      if(counts.spool)wallet.active.spoolShotParity=0;
      return true;
    }
    case 'returnWeapon': {
      if(!wallet.active || wallet.active.token!==action.token)return false;
      const plan=weaponReturnPlan(wallet);
      if(!plan)return false;
      for(const {id,units,remainder} of plan){
        if(units)wallet.stock[id]=(wallet.stock[id]||0)+units;
        if(remainder)(wallet.returnAmmo??={})[id]=remainder;
        else if(wallet.returnAmmo)delete wallet.returnAmmo[id];
      }
      wallet.active=null;
      return plan;
    }
    case 'fire': {
      const a = wallet.active;
      if (!a || a.token !== action.token || a.nextAt > now) return false;
      a.nextAt = now + WEAPONS[a.id].interval;
      a.rounds--;
      if (!a.rounds) wallet.active = null;
      return true;
    }
    case 'spoolShot': {
      const a=wallet.active;
      if(!a || (a.id!=='spool'&&!a.stack?.spool) || a.token!==action.token || a.nextAt>now)return false;
      const spent=a.spoolShotParity??0;
      a.spoolShotParity=1-spent;
      a.rounds-=spent;
      a.nextAt=now+BASIC_SHOT_INTERVAL;
      if(!a.rounds)wallet.active=null;
      return {spent};
    }
    case 'expire': return true;
    default: throw new Error('Unknown armory action');
  }
}
