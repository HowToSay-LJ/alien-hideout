export const LOTTERY_EXCHANGE_RATE=5, FRAGMENTS_NEEDED=4, FRAGMENT_PAYOUT=200_000;
export const EXPLORER_EXCHANGE_RATE=10;
export const LOTTERY_CURRENCIES={coins:'金币',lotteryCoins:'星彩币',starCoins:'星铸币',ingots:'金元宝',fragments:'碎片',towerCoins:'塔印币',explorerCoins:'探宝币'};

// Percentages also determine the visible width and landing angle of each sector.
export const WHEELS={
  star:{name:'星彩转盘',currency:'lotteryCoins',cost:50,prizes:[
    {item:'coins',amount:60,chance:25,glyph:'●'},
    {item:'lotteryCoins',amount:10,chance:30,glyph:'✦'},
    {item:'starCoins',amount:12,chance:15,glyph:'⬡'},
    {item:'rocket',amount:1,chance:15,glyph:'➶',weapon:true},
    {item:'ingots',amount:5,chance:15,glyph:'◆'},
  ]},
  ingot:{name:'元宝转盘',currency:'ingots',cost:1,prizes:[
    {item:'coins',amount:200,chance:21,glyph:'●'},
    {item:'lotteryCoins',amount:40,chance:30,glyph:'✦'},
    {item:'starCoins',amount:20,chance:20,glyph:'⬡'},
    {item:'lens',amount:1,chance:14,glyph:'◎',weapon:true},
    {item:'fragments',amount:1,chance:15,glyph:'◇'},
  ]},
};

export function exchangeLotteryCoins(wallet,amount,explorer=false){
  const currency=explorer?'explorerCoins':'lotteryCoins';
  const cost=amount*(explorer?EXPLORER_EXCHANGE_RATE:LOTTERY_EXCHANGE_RATE),next=(wallet[currency]??0)+amount;
  if(!Number.isSafeInteger(amount)||amount<1||!Number.isSafeInteger(cost)||wallet.coins<cost||!Number.isSafeInteger(next))return false;
  wallet.coins-=cost;wallet[currency]=next;return true;
}

export function spinWheel(wallet,id,random=Math.random){
  if(!Object.hasOwn(WHEELS,id))return false;
  const wheel=WHEELS[id],balance=wallet[wheel.currency]??0;
  if(balance<wheel.cost)return false;
  let roll=Math.floor(random()*100);
  const index=wheel.prizes.findIndex(prize=>{
    if(roll<prize.chance)return true;
    roll-=prize.chance;return false;
  });
  const prize=wheel.prizes[index];
  const inventory=prize.weapon?wallet.stock:wallet;
  const previous=inventory[prize.item]??0;
  const next=previous+prize.amount-(prize.item===wheel.currency?wheel.cost:0);
  if(!Number.isSafeInteger(next))return false;
  wallet[wheel.currency]=balance-wheel.cost;
  inventory[prize.item]=next;
  (wallet.lastDraws??={})[id]=index;
  return {index};
}

export function redeemFragments(wallet){
  if((wallet.fragments??0)<FRAGMENTS_NEEDED||!Number.isSafeInteger(wallet.coins+FRAGMENT_PAYOUT))return false;
  wallet.fragments-=FRAGMENTS_NEEDED;wallet.coins+=FRAGMENT_PAYOUT;return true;
}
