import assert from 'node:assert/strict';
import {applyArmory,newWallet,WEAPONS} from './dist/armory-state.js';
import {drawPyramid,PYRAMIDS,ROW_SIZES,visibleHints} from './dist/pyramids.js';
import {LOTTERY_EXCHANGE_RATE,FRAGMENTS_NEEDED,FRAGMENT_PAYOUT} from './dist/lottery.js';
import {EXCHANGE_RATE} from './dist/supply-edits.js';

const wallet=newWallet();wallet.coins=200;wallet.ingots=7;
const exchange=amount=>applyArmory(wallet,{type:'exchangeExplorerCoins',amount});
assert.equal(exchange(21),false);assert.equal(exchange(-1),false);
assert.ok(exchange(20));assert.equal(wallet.explorerCoins,20);assert.equal(wallet.coins,0);
assert.equal(wallet.lotteryCoins,0);assert.equal(wallet.ingots,7);
assert.deepEqual(ROW_SIZES,[5,4,3,2,1]);
const draw=(id,floor,slot,round=wallet.pyramids?.[id]?.round??1)=>drawPyramid(wallet,{type:'openPyramidChest',tower:id,floor,slot,round},()=>.99);
assert.equal(draw('secondTower',0,4),false);
assert.equal(draw('firstTower',4,0),false);
wallet.towerCoins=150;
for(const [id,tower] of Object.entries(PYRAMIDS)){
  const prices={coins:1,lotteryCoins:LOTTERY_EXCHANGE_RATE,starCoins:EXCHANGE_RATE,fragments:FRAGMENT_PAYOUT/FRAGMENTS_NEEDED};
  let previousValue=0;
  for(const prize of tower.prizes){
    if(prize.item==='towerCoins'){
      // The first summit buys two entries to the second tower.
      assert.equal(prize.amount,2*PYRAMIDS.secondTower.cost);
      continue;
    }
    const value=prize.amount*(prize.weapon?WEAPONS[prize.item].price:prices[prize.item]);
    assert.ok(value>previousValue,id+' must award more valuable treasure on higher floors');
    previousValue=value;
  }
  const entrance=wallet[tower.currency];
  for(let miss=0;miss<4;miss++){
    for(let f=0;f<miss;f++)assert.equal(draw(id,f,ROW_SIZES[f]-1).kind,'key');
    const round=wallet.pyramids?.[id]?.round??1,prize=tower.prizes[miss];
    const inventory=prize.weapon?wallet.stock:wallet,before=inventory[prize.item]??0;
    assert.equal(draw(id,miss,0).kind,'prize');
    assert.equal(inventory[prize.item],before+prize.amount);
    if(prize.weapon)assert.ok(WEAPONS[prize.item]);
    assert.deepEqual(wallet.pyramids[id].picks,[]);
    assert.equal(draw(id,miss,0,round),false);
    assert.equal(draw(id,miss+1,0),false);
  }
  for(let f=0;f<4;f++){
    assert.equal(draw(id,f,ROW_SIZES[f]-1).kind,'key');
    assert.equal(draw(id,f,ROW_SIZES[f]-1),false);
    wallet.pyramids=JSON.parse(JSON.stringify(wallet.pyramids));
  }
  const paid=tower.perChest?14:225;
  assert.equal(wallet[tower.currency],entrance-paid);
  const prize=tower.prizes[4],before=wallet[prize.item]??0;
  assert.equal(draw(id,4,0).kind,'summit');
  assert.equal(draw(id,4,0),false);assert.equal(wallet[prize.item],before+prize.amount);
  assert.equal(wallet[tower.currency],entrance-paid);
  const replay={type:'restartPyramid',tower:id,round:wallet.pyramids[id].round};
  assert.ok(applyArmory(wallet,replay));assert.equal(applyArmory(wallet,replay),false);
  if(!tower.perChest)assert.equal(draw(id,0,4),false);
}
assert.equal(wallet.fragments,20);assert.equal(wallet.ingots,7);
console.log('PASS both pyramid ladders, every floor prize, single pick, reset, fees, save and once-only summits');

// A legacy save at the bottom may still contain the old paid-retry flag.
const retry=newWallet();
retry.towerCoins=49;
retry.pyramids={secondTower:{round:2,entered:true,picks:[],keys:[0,0,0,0]}};
const retryDraw=(floor,slot,round)=>drawPyramid(retry,{type:'openPyramidChest',tower:'secondTower',floor,slot,round},()=>.99);
const beforeRetry=structuredClone(retry);
assert.equal(retryDraw(0,0,2),false);assert.deepEqual(retry,beforeRetry);
retry.towerCoins=50;
assert.equal(retryDraw(0,0,2).kind,'key');assert.equal(retry.towerCoins,0);
assert.equal(retryDraw(1,1,2).kind,'prize');assert.equal(retry.lotteryCoins,150);
assert.equal(retry.towerCoins,0);assert.deepEqual(retry.pyramids.secondTower.picks,[]);
assert.equal(retryDraw(0,0,3),false);
retry.towerCoins=50;
const firstFloorMiss=retryDraw(0,0,3);
assert.equal(firstFloorMiss.kind,'prize');assert.equal(firstFloorMiss.entryRefund,25);
assert.equal(retry.towerCoins,25);
assert.equal(retry.coins,500);assert.equal(retryDraw(0,0,3),false);
assert.equal(retry.towerCoins,25);

for(const [id,tower] of Object.entries(PYRAMIDS)){
  const bag=newWallet();bag[tower.currency]=1000;
  const run=()=>bag.pyramids?.[id];
  const open=(floor,slot,rng=()=>0)=>drawPyramid(bag,{type:'openPyramidChest',tower:id,round:run()?.round??1,floor,slot},rng);
  const startAgain=(rng)=>drawPyramid(bag,{type:'restartPyramid',tower:id,round:run().round},rng);
  const found=open(0,1);
  assert.equal(bag[tower.currency],1000-tower.cost);
  assert.equal(found.kind,'glasses');assert.equal(bag.coins,tower.prizes[0].amount);
  assert.equal(run().round,1);assert.deepEqual(run().picks,[1]);assert.equal(run().sightLeft,2);
  assert.deepEqual(run().layout.glasses,[1,1,1,1,0]);
  assert.deepEqual(visibleHints(run(),1),{key:0,treasure:2});
  assert.deepEqual(visibleHints(run(),2),{key:0,treasure:2});
  assert.equal(visibleHints(run(),0),null);assert.equal(visibleHints(run(),3),null);
  assert.equal(open(0,1),false);assert.equal(run().sightLeft,2);
  bag.pyramids=JSON.parse(JSON.stringify(bag.pyramids));
  assert.equal(open(1,0).kind,'key');assert.equal(run().sightLeft,1);
  assert.deepEqual(visibleHints(run(),2),{key:0,treasure:2});
  assert.equal(open(2,0).kind,'key');assert.equal(run().sightLeft,0);
  assert.equal(visibleHints(run(),3),null);
  assert.equal(open(3,1).kind,'glasses');assert.equal(run().sightLeft,2);
  assert.equal(visibleHints(run(),4),null);
  assert.equal(open(4,0).glasses,true);assert.equal(run().sightLeft,2);
  assert.equal(startAgain(()=>.70).kind,'restart');
  assert.deepEqual(run().layout.glasses,[-1,-1,-1,-1,-1]);
  assert.equal(run().sightLeft,2);assert.ok(visibleHints(run(),0));
  assert.equal(open(0,run().layout.treasures[0],()=>.699999).kind,'prize');
  assert.equal(run().round,3);assert.equal(run().sightLeft,1);
  assert.ok(run().layout.glasses.every(slot=>slot>=0));assert.ok(visibleHints(run(),0));
  assert.equal(visibleHints(run(),1),null);
  assert.equal(open(0,run().keys[0]).kind,'key');assert.equal(run().sightLeft,0);
  assert.equal(run().layout.glasses[0]===run().keys[0],false);
}

const old=newWallet();old.explorerCoins=3;
old.pyramids={firstTower:{round:7,entered:true,picks:[2],keys:[2,0,1,1]}};
assert.equal(drawPyramid(old,{type:'openPyramidChest',tower:'firstTower',round:7,floor:1,slot:1},()=>0).kind,'glasses');
assert.deepEqual(old.pyramids.firstTower.picks,[2,1]);assert.equal(old.pyramids.firstTower.layout.glasses[0],-1);
assert.equal(old.pyramids.firstTower.round,7);assert.equal(old.explorerCoins,2);
console.log('PASS glasses in both towers, 70% boundary, old saves, hints, expiration and summit carry');
