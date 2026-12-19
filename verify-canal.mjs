import assert from 'node:assert/strict';
import {createPuzzle,trace,hintIndex,rotate,settleCanals,activeLines,interval,lifetime,canalBends,plantsPerPlot,harvestAmount} from './dist/canal-state.js';
import {collectCanals,readDraft,saveDraft,draftKey} from './dist/canal-store.js';
import {WALLET,capture} from './dist/save-store.js';
import {settle} from './dist/forest-store.js';
import {newWallet} from './dist/armory-state.js';

let seed=1987;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let width=1;width<=10;width++){
 for(let plots=3;plots<=12;plots++){
  for(let trial=0;trial<100;trial++){
   const p=createPuzzle(width,plots,rand);
   assert.equal(trace(p).solved,false);
   assert.equal(new Set(p.beds).size,plots);
   let steps=0;
   while(!trace(p).solved){
     const index=hintIndex(p);
     assert(Number.isInteger(index));
     p.tiles[index]=rotate(p.tiles[index]);
     assert(++steps<=width+plots-1);
   }
   assert.equal(trace(p).watered,plots);
   assert.equal(steps,width+plots-1);
  }
 }
 const payout=96*width;
 const start=50000,tree={rate:1,n:2,at:start,paid:false};
 const w={coins:21,saleQuarters:2,fruitFields:[{width,plots:4,start,paid:0}],forestTrees:{old:tree}};
 assert.equal(settleCanals(w,start+49999),0);
 assert.equal(settleCanals(w,start+interval),payout);
 assert.equal(settleCanals(w,start+interval),0);
 assert.equal(settleCanals(w,start),0);
 assert.equal(settleCanals(w,start+lifetime-1),4*payout);
 assert.equal(activeLines(w,start+lifetime-1).length,1);
 assert.equal(activeLines(w,start+lifetime).length,0);
 assert.equal(settleCanals(w,start+lifetime),payout);
 assert.equal(w.fruitFields.length,0);
 assert.equal(settleCanals(w,start+900000),0);
 assert.equal(w.coins,21+6*payout);
 assert.equal(w.saleQuarters,2);
 assert.deepEqual(w.forestTrees.old,{rate:1,n:2,at:start,paid:false});
 assert.equal(settle(w,start+600000),600);
}
const store=globalThis.localStorage={[WALLET]:JSON.stringify({...newWallet(),coins:7}),getItem(k){return this[k]??null},setItem(k,v){this[k]=v}};
let queue=Promise.resolve(),time=1000000;
Date.now=()=>time;
Object.defineProperty(globalThis.navigator,'locks',{value:{request:(key,cb)=>{assert.equal(key,WALLET);return queue=queue.then(cb,cb);}}});
const make=async (id,width)=>{
 const p={...createPuzzle(width,6,rand),id,fruit:'berry',finishedAt:time};
 saveDraft(p);
 await assert.rejects(collectCanals(p));
 p.tiles=p.solution.slice();
 saveDraft(p);
 assert.deepEqual(readDraft(),p);
 assert(capture(store)[draftKey]);
 await Promise.all([collectCanals(p),collectCanals(p)]);
 return p;
};
const wallet=()=>JSON.parse(store.getItem(WALLET));
const first=await make('a',3);
assert.equal(wallet().fruitFields.length,1);
time+=5000;
await make('b',6);
time+=45000;
const payments=await Promise.all([collectCanals(),collectCanals()]);
assert.deepEqual(payments.map(p=>p.due),[432,0]);
time+=5000;
assert.equal((await collectCanals()).due,864);
time=first.finishedAt+lifetime;
assert.equal((await collectCanals()).due,5*432+4*864);
assert.equal(wallet().fruitFields.length,1);
time+=2000000;
assert.equal((await collectCanals()).due,864);
assert.equal((await collectCanals()).due,0);
assert.equal(wallet().coins,7+2592+5184);
assert.deepEqual(wallet().fruitFields,[]);
import {buildFarm} from './dist/canal-world.js';
assert.equal(interval,50000);
assert.equal(lifetime,300000);
const old={coins:30,fruitCanals:[{width:3,plots:6,start:1000,paid:10}]};
assert.equal(settleCanals(old,101000),0);
assert.equal(settleCanals(old,151000),432);
assert.equal(settleCanals(old,301000),1296);
assert.equal(old.coins,30+4*432);
for(const [plots,width] of [[3,1],[6,3],[12,10]]){
 const p=createPuzzle(width,plots,rand);
 p.tiles=p.solution;
 const bends=canalBends(p);
 assert.equal(bends.length,plots+1);
 for(const fruit of ['melon','berry']){
   const scene=buildFarm({plots,width,fruit,bends});
   assert.equal(scene.plants,plantsPerPlot*plots);
   assert.equal(harvestAmount(p),scene.plants*width);
   assert.equal(scene.length,plots*10);
   assert.equal(scene.half,width/2);
   scene.update(20);
   scene.root.traverse(o=>{if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite));});
   scene.dispose();
 }
}
const pair={coins:0,fruitFields:['berry','melon'].map(fruit=>({width:10,plots:12,fruit,start:1000,paid:0}))};
assert.equal(settleCanals(pair,50999),0);
assert.equal(settleCanals(pair,51000),5760);
assert.equal(settleCanals(pair,51000),0);
assert.equal(settleCanals(pair,301000),28800);
assert.equal(pair.coins,34560);
assert.equal(pair.fruitFields.length,0);
console.log('3D plants, both fruits, 50s interval, six payments, legacy migration OK');
console.log('OK: 10,000 solvable puzzles, all widths, independent timers, duplicate protection, offline cap, tree isolation and expiry');
