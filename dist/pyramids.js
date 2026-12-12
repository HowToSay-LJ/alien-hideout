export const ROW_SIZES=[5,4,3,2,1];
const SUMMIT=ROW_SIZES.length-1;
export const GLASSES_CHANCE=0.7;
const SIGHT_FLOORS=2;
export const PYRAMIDS={
  firstTower:{name:'第一金字塔',currency:'explorerCoins',cost:1,perChest:true,prizes:[
    {item:'coins',amount:80},{item:'lotteryCoins',amount:30},{item:'starCoins',amount:25},
    {item:'spore',amount:2,weapon:true},{item:'towerCoins',amount:100},
  ]},
  secondTower:{name:'第二金字塔',currency:'towerCoins',cost:50,firstFloorRefund:25,perChest:false,prizes:[
    {item:'coins',amount:500},{item:'lotteryCoins',amount:150},{item:'starCoins',amount:100},
    {item:'lens',amount:5,weapon:true},{item:'fragments',amount:20},
  ]},
};

export function chestCost(tower,run){
  if((run?.picks.length??0)>=4)return 0;
  if(tower.perChest)return tower.cost;
  return run?.picks.length ? 0 : tower.cost;
}

function rollChests(keys,random,firstFloor=0){
  const glasses=[],treasures=[];
  for(const [floor,size] of ROW_SIZES.entries()){
    const rewards=Array.from({length:size},(_,slot)=>slot).filter(slot=>slot!==keys[floor]);
    const hasGlasses=floor>=firstFloor&&random()<GLASSES_CHANCE;
    const special=hasGlasses?rewards[Math.floor(random()*rewards.length)]:-1;
    glasses.push(special);
    // The glasses are a bonus inside a reward chest, even on the two-chest floor.
    const candidates=rewards.length>1?rewards.filter(slot=>slot!==special):rewards;
    treasures.push(candidates[Math.floor(random()*candidates.length)]);
  }
  return {glasses,treasures};
}

function newClimb(round,random,sightLeft=0){
  const keys=ROW_SIZES.slice(0,SUMMIT).map(size=>Math.floor(random()*size));
  return {round,picks:[],keys,layout:rollChests(keys,random),sightLeft};
}

export function visibleHints(run,floor){
  const current=run?.picks.length??0;
  if(!run?.sightLeft||floor<current||floor>=current+run.sightLeft||floor>=SUMMIT)return null;
  return {key:run.keys[floor],treasure:run.layout.treasures[floor]};
}

export function drawPyramid(wallet,action,random=Math.random){
  const {tower:id,round,floor,slot}=action;
  if(!Object.hasOwn(PYRAMIDS,id))return false;
  const tower=PYRAMIDS[id],saved=wallet.pyramids?.[id];
  if(round!==(saved?.round??1))return false;
  if(action.type==='restartPyramid'){
    if(saved?.picks.length!==ROW_SIZES.length)return false;
    wallet.pyramids[id]=newClimb(round+1,random,saved.sightLeft??0);
    return {kind:'restart'};
  }
  if(action.type!=='openPyramidChest'||floor!==(saved?.picks.length??0)||floor>=ROW_SIZES.length||
     !Number.isInteger(slot)||slot<0||slot>=ROW_SIZES[floor])return false;
  const cost=chestCost(tower,saved),balance=wallet[tower.currency]??0;
  if(balance<cost)return false;
  const run=saved??newClimb(round,random),summit=floor===SUMMIT,key=!summit&&slot===run.keys[floor];
  const prize=tower.prizes[floor],inventory=prize.weapon?wallet.stock:wallet;
  const next=(inventory[prize.item]??0)+prize.amount;
  if(!key&&!Number.isSafeInteger(next))return false;
  run.layout??=rollChests(run.keys,random,floor);
  const glasses=slot===run.layout.glasses[floor];
  const refund=floor===0&&!key&&!glasses?(tower.firstFloorRefund??0):0;
  wallet[tower.currency]=balance-cost+refund;
  if(!key)inventory[prize.item]=next;
  // The summit has no hidden key, so collecting it does not spend a floor of sight.
  run.sightLeft=glasses?SIGHT_FLOORS:Math.max(0,(run.sightLeft??0)-(summit?0:1));
  let result;
  if(summit)result={kind:'summit',prize,glasses};
  else if(glasses)result={kind:'glasses',floor:floor+1,prize};
  else if(key)result={kind:'key',floor:floor+1};
  else result={kind:'prize',prize};
  if(refund)result.entryRefund=refund;
  let nextRun=run;
  if(key||glasses||summit)run.picks.push(slot);
  else nextRun=newClimb(round+1,random,run.sightLeft);
  nextRun.last=result;
  (wallet.pyramids??={})[id]=nextRun;
  return result;
}
