import assert from 'node:assert/strict';
import {applyArmory,newWallet} from './dist/armory-state.js';
import {getSupplies,SUPPLY_VERSION} from './dist/supplies.js';
import {freshMission,restoreMission,collectSupply,remaining,nukeRemaining,gravityRemaining,turretRemaining,swarmRemaining,machineRemaining,missileRemaining,bombRemaining,droneRemaining,spendResource} from './dist/mission.js';
import {STAGES} from './dist/stages.js';

const wallet=newWallet(),act=action=>applyArmory(wallet,action);
wallet.coins=2009;
assert.equal(act({type:'exchange',amount:201}),false);
assert.equal(act({type:'exchange',amount:-1}),false);
assert.equal(act({type:'exchange',amount:200}),true);
assert.equal(wallet.coins,9);
const level=8,seed=685;
const base=getSupplies(level,seed),floor=2;
const edit=(step,delta=1)=>act({type:'supplyEdit',level,seed,step,delta});
const draft=()=>wallet.editDrafts[level];
const boxes=()=>getSupplies(level,seed,SUPPLY_VERSION,draft());
const purchase={type:'buyEditBundle',level,seed};
assert.equal(edit({op:'contents'}),false);
assert.ok(act(purchase));assert.equal(wallet.starCoins,0);
assert.equal(act(purchase),false);
assert.equal(act({...purchase,level:0}),false);
assert.equal(act({type:'takeSupplyEdits',level,runId:'empty',style:'walk'}),null);
assert.ok(draft().bundlePaid);
assert.equal(edit({floor,op:'swap',from:'gravity',kind:'nuke'}),false);
assert.equal(edit({op:'contents'},-1),false);
assert.ok(edit({floor,op:'add'}));assert.ok(edit({op:'contents'}));
assert.ok(edit({floor:1,op:'add'}));
const otherBox=boxes().find(b=>b.extra&&b.floor===1);
assert.ok(edit({floor,op:'add'},-1));
assert.deepEqual(boxes().find(b=>b.extra),otherBox);
assert.equal(draft().steps.length,2);assert.equal(wallet.starCoins,0);
assert.ok(edit({op:'contents'}));
for(let i=3;i<15;i++)assert.ok(edit({floor:1,op:'add'}));
assert.equal(edit({floor:0,op:'add'}),false);
assert.equal(wallet.starCoins,0);
assert.ok(boxes().every(b=>b.contentsBonus===2));
assert.deepEqual(boxes().slice(0,base.length).map(b=>b.primary),base.map(b=>b.primary));
assert.deepEqual(boxes().slice(0,base.length).map(b=>b.position),base.map(b=>b.position));
assert.equal(boxes().length,base.length+13);
const plan=draft(),take={type:'takeSupplyEdits',level,runId:'test-run',style:'walk'};
assert.deepEqual(act(take),plan);
assert.deepEqual(act(take),plan);
assert.equal(act({...take,runId:'second-run'}),null);
const run=freshMission(level,[],125,seed);run.editPlan=plan;run.floor=floor;
const local=getSupplies(level,seed,SUPPLY_VERSION,plan);
for(const b of local)assert.ok(collectSupply(level,run,b.id,b.floor));
assert.equal(remaining(level,run).radar,3*local.filter(b=>b.kind==='radar').length);
assert.equal(remaining(level,run).thermal,3*local.filter(b=>b.kind==='thermal').length);
const stocks={nuke:nukeRemaining,swarm:swarmRemaining,turret:turretRemaining,gravity:gravityRemaining,machine:machineRemaining,missile:missileRemaining,bomb:bombRemaining,drone:droneRemaining};
for(const [k,stock] of Object.entries(stocks)){
 const n=(k==='turret'?4:3)*local.filter(b=>b[k]).length;
 assert.equal(stock(level,run),n);
 if(n){assert.ok(spendResource(level,run,k));assert.ok(spendResource(level,run,k));}
}
const saved=restoreMission(level,STAGES[level].count,JSON.parse(JSON.stringify(run)));
assert.deepEqual(saved.picked,run.picked);
assert.deepEqual(remaining(level,saved),remaining(level,run));
for(const stock of Object.values(stocks))assert.equal(stock(level,saved),stock(level,run));
assert.deepEqual(getSupplies(level,seed,SUPPLY_VERSION,saved.editPlan),getSupplies(level,seed,SUPPLY_VERSION,plan));
assert.ok(!freshMission(level).editPlan);
for(const [i,stage] of STAGES.entries()){
 for(let f=0;f<(stage.floors||1);f++){
  const steps=Array.from({length:15},()=>({floor:f,op:'add'}));
  const layout=getSupplies(i,i<6?0:seed,SUPPLY_VERSION,{version:2,level:i,seed,steps});
  assert.equal(layout.filter(b=>b.extra&&b.floor===f).length,15);
  assert.equal(new Set(layout.map(b=>b.id)).size,layout.length);
  for(const b of layout.filter(b=>b.extra)){
   assert.ok(layout.every(o=>o===b||o.floor!==b.floor||o.sourceFloor!==b.sourceFloor||
    Math.hypot(o.position[0]-b.position[0],o.position[2]-b.position[2])>=3.2));
  }
 }
}
const old=newWallet();
old.editDrafts={8:{level,seed,steps:[{op:'swap',floor,from:'swarm',kind:'nuke'},{op:'scanBonus',floor},{op:'add',floor,kind:'gravity'}]}};
old.editReceipts={'walk-8':{runId:'finished',plan:{level,seed,version:2,steps:[{op:'add',floor},{op:'contents'}]}}};
assert.ok(applyArmory(old,{type:'upgradeEdits'}));assert.equal(old.starCoins,600);
assert.equal(applyArmory(old,{type:'upgradeEdits'}),false);assert.equal(old.starCoins,600);
assert.deepEqual(old.editDrafts[8].steps.map(s=>s.op),['contents','add']);
for(const step of old.editDrafts[8].steps.slice())assert.ok(applyArmory(old,{type:'supplyEdit',level,seed,delta:-1,step:{op:step.op,floor}}));
assert.equal(old.starCoins,600);assert.equal(old.editDrafts[level].steps.length,0);
assert.equal(applyArmory(old,purchase),false);assert.equal(old.starCoins,600);
assert.ok(applyArmory(old,{type:'supplyEdit',level,delta:1,step:{op:'contents'}}));
assert.equal(old.starCoins,600);
console.log('PASS one bundle buys 15 edits, free step changes, old-plan refunds, all crate contents, all 13 levels and single-run expiry');
