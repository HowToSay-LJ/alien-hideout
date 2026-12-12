import assert from 'node:assert/strict';
import {applyArmory,newWallet,WEAPONS} from './dist/armory-state.js';
import {spinWheel,WHEELS} from './dist/lottery.js';

const wallet=newWallet();
delete wallet.lotteryCoins;delete wallet.ingots;delete wallet.fragments;
wallet.coins=250;wallet.starCoins=17;
const exchange=amount=>applyArmory(wallet,{type:'exchangeLotteryCoins',amount});
for(const amount of [0,-1,1.2,51,Infinity])assert.equal(exchange(amount),false);
assert.ok(exchange(50));assert.equal(wallet.coins,0);assert.equal(wallet.lotteryCoins,50);assert.equal(wallet.starCoins,17);
assert.equal(spinWheel(wallet,'ingot'),false);assert.equal(spinWheel(wallet,'unknown'),false);
assert.deepEqual(spinWheel(wallet,'star',()=>.99),{index:4});
assert.equal(wallet.ingots,5);assert.equal(wallet.lotteryCoins,0);
assert.equal(spinWheel(wallet,'star'),false);
for(let i=0;i<4;i++)assert.deepEqual(spinWheel(wallet,'ingot',()=>.999),{index:4});
assert.equal(wallet.ingots,1);assert.equal(wallet.fragments,4);
assert.ok(applyArmory(wallet,{type:'redeemFragments'}));
assert.equal(wallet.fragments,0);assert.equal(wallet.coins,200000);
assert.equal(applyArmory(wallet,{type:'redeemFragments'}),false);
const saved=JSON.parse(JSON.stringify(wallet));assert.deepEqual(saved.lastDraws,{star:4,ingot:4});
for(const [id,wheel] of Object.entries(WHEELS)){
  const counts=wheel.prizes.map(()=>0);
  for(let ticket=0;ticket<100;ticket++){
    const bag=newWallet();bag[wheel.currency]=wheel.cost;
    const {index}=spinWheel(bag,id,()=>(ticket+.5)/100);
    counts[index]++;
    const prize=wheel.prizes[index];
    assert.equal(bag[wheel.currency],prize.item===wheel.currency?prize.amount:0);
    if(prize.weapon){assert.ok(WEAPONS[prize.item]);assert.equal(bag.stock[prize.item],1);assert.ok(applyArmory(bag,{type:'select',id:prize.item}));}
    else assert.equal(bag[prize.item],prize.amount);
  }
  assert.deepEqual(counts,wheel.prizes.map(p=>p.chance));
}
console.log('PASS both prize pools, exact odds, legacy exchange, five ingots, inventory, save and four-fragment redemption');
