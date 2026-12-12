import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {newForest,widths,puzzleCount,complete,interact,task,layer,score,test,growTime,rewardRange,fullTime} from './dist/forest-state.js';
import {makeForest,makeHiker} from './dist/forest-world.js';
import {WalkScene,Walker} from './dist/walking.js';
import {harvest,settle,amountAt,gardenState,claimTree,claimed,available} from './dist/forest-store.js';
import {WALLET} from './dist/save-store.js';
const fake=new Proxy({},{get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>fake})};
const totals=new Set(),scenes=new Set();let count=0,allPuzzles=0,sample,hard;
function verifyWorld(s,id){
 const w=makeForest(s);
 if(s.depth===0&&(s.room==='grove'||s.room==='cross')){
   const prefix=s.room==='grove'?'stump':'site';
   assert.deepEqual([...w.nodes.keys()].filter(k=>k.startsWith(prefix)).sort(),[prefix+'0',prefix+'1']);
 }
 const a=new Walker(new WalkScene(w.solids));
 assert(a.scene.validPosition([0,0,12.1]),s.room);
 const n=w.nodes.get(id);assert(n,[s.room,id,Array.from(w.nodes.keys())]);
 w.frame(0,2);w.root.updateMatrixWorld(true);
 const start=new T.Vector3(0,1.65,12.1),ray=new T.Raycaster();
 ray.set(start,n.obj.localToWorld(n.focus.clone()).sub(start).normalize());
 assert.equal(w.pick(ray)?.id,id,s.room+' '+id+' blocked by '+w.pick(ray)?.id);
 w.dispose();
}
for(const first of [0,1]){
 const intro=newForest(10,8315,'intro-'+first,4000);
 const here=layer(intro);
 assert(!interact(intro,'stump2').fail);
 assert.equal(here.chosen.length,0);
 assert(interact(intro,'stump'+first).update);
 interact(intro,'stump'+first);
 assert.equal(here.chosen.length,1);assert(!interact(intro,'gate').move);
 assert(interact(intro,'stump'+(1-first)).update);
 assert(interact(intro,'gate').move);
 assert.equal(intro.room,'cross');
 assert(!interact(intro,'site2').wrong);
 for(const i of [first,1-first]){
   assert(interact(intro,'site'+i).move);assert.equal(intro.room,'trial');
   assert(interact(intro,'return').move);
 }
 assert(interact(intro,'back').move);
 assert.equal(task(intro)[2],'gate');assert(!intro.failed);assert.equal(intro.misses,0);
}
for(let n=1;n<=10;n++){
 assert.equal(widths(n).at(-1),n);
 const {min,max}=rewardRange(n);
 assert.equal(min,1+(n-1)*111);assert.equal(max,100+(n-1)*1100);
 assert.equal(score(n,fullTime(n),0),max);
 assert.equal(score(n,100000,40),min);
 assert(score(n,fullTime(n)+1,0)<max);
 assert.equal(score(n,fullTime(n)+25,0),score(n,fullTime(n),1));
 for(let k=0,prev=max;k<=120;k++){
   const rate=score(n,fullTime(n)+5*k,0);
   assert(Number.isInteger(rate)&&min<=rate&&rate<=prev);
   if(n>1)assert(rate>score(n-1,fullTime(n-1)+5*k,0));
   prev=rate;
 }
 for(let k=1;k<=30;k++){
   const s=newForest(n,k*7125,'run-'+n+'-'+k,4000);
   let passes=0;
   assert.equal(s.room,'grove');
   for(let j=0;j<1200&&!s.finishAt;j++){
     const [label,,id]=task(s);assert(id,[label,s.room]);
     if(s.room==='grove'){
       const {stumps,paths,good}=layer(s);
       assert.equal(stumps.length,s.depth===0?2:3);
       assert.equal(stumps.filter(sign=>good.includes(sign)).length,2);
       if(s.depth===0){
         assert.deepEqual([...stumps].sort(),[...good].sort());
         assert.deepEqual([...paths].sort(),[...good].sort());
         assert(!task(s)[1].includes('选错'));
       }else assert(paths.length>2);
       if(!layer(s).chosen.length)assert(!interact(s,'gate').move);
     }
     if(s.room==='trial'&&test(s))totals.add(test(s).kind);
     const key=s.room+'-'+(s.room==='trial'?String(test(s)?.kind):layer(s).branches.length)+'-'+id;
     if(!scenes.has(key)){verifyWorld(s,id);scenes.add(key);}
     const previous=s.room,step=interact(s,id,60000);
     assert(!step.fail&&!step.wrong,[label,id,previous,step.text]);
     if(step.passed)passes++;
     if(s.room==='fork'&&task(s)[2]!=='soil')assert(!interact(s,'soil').plant);
   }
   assert(complete(s),s.room);assert.equal(s.misses,0);assert.equal(passes,puzzleCount(n));count++;allPuzzles+=passes;
   if(n===1&&k<=2)sample=s;
   if(n===10&&k===1)hard=s;
 }
}
assert.equal(totals.size,6);
const bad=newForest(5,123,'bad',0);
while(!bad.depth)interact(bad,task(bad)[2],3000);
const l=layer(bad);
assert(interact(bad,'stump'+l.stumps.findIndex(x=>!l.good.includes(x))).fail);
assert(bad.failed);assert(!complete(bad));assert.throws(()=>harvest(bad));
const fresh=newForest(5,224,'fresh',4000);assert.equal(fresh.depth,0);assert(!fresh.layers.some(l=>l.planted));
console.log(count,'forest runs,',allPuzzles,'riddles,',scenes.size,'3D checks, 6 puzzle types, all routes, restart verified');
const data=new Map([[WALLET,JSON.stringify({coins:45999541,lotteryCoins:7755,rings:{round:6},saleQuarters:2})]]);
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async(k,fn)=>fn()}}});
const read=()=>JSON.parse(data.get(WALLET));
const t=sample.finishAt,coins=read().coins;
const {tree}=await harvest(sample,t);assert.equal(tree.rate,100);
await harvest(sample,t+3000);
assert.equal(read().coins,coins);assert.equal(amountAt(tree,t+999),0);assert.equal(amountAt(tree,t+1000),100);
const other={...sample,id:'low',misses:21,finishAt:t+10000};
assert.equal((await harvest(other,t+10000)).tree.rate,1);
assert.equal((await harvest(null,t+599999)).due,0);assert.equal(read().coins,coins);
const gardenAt=now=>gardenState(read(),sample.n,now);
assert.deepEqual(gardenAt(t+599999).rows.map(a=>a.id),['low',sample.id]);
assert.deepEqual(gardenAt(t+600000).rows.map(a=>a.id),['low']);
assert.equal((await harvest(null,t+600000)).due,60000);
assert.deepEqual(gardenAt(t+600000).rows.map(a=>[a.id,a.number]),[['low',2]]);
assert.equal(gardenAt(t+600000).wins,2);
assert.equal(gardenState(read(),10,t+600000).wins,0);
assert.equal((await harvest(null,t+600001)).due,0);
await harvest(sample,t+600002);
assert.equal((await harvest(null,t+9999999)).due,600);
assert.equal(read().coins,coins+60600);assert.equal(read().rings.round,6);assert.equal(read().lotteryCoins,7755);assert.equal(read().saleQuarters,2);
assert.equal(Object.keys(read().forestTrees).length,2);
assert.deepEqual(gardenAt(t+9999999),{rows:[],wins:2});
assert.deepEqual(gardenAt(t+20000),{rows:[],wins:2});
assert.deepEqual(gardenState({},1,t),{rows:[],wins:0});
console.log('Both trees disappeared at 600s independently. Paid trees stay hidden and wins are preserved.');
assert.equal(score(1,fullTime(1)+7,1),93);
assert.deepEqual(rewardRange(10),{min:1000,max:10000});
assert.throws(()=>rewardRange(0));assert.throws(()=>rewardRange(11));
const h=hard.finishAt,prior=read().coins;
const best=(await harvest(hard,h)).tree;
const floor=(await harvest({...hard,id:'hard-min',misses:30},h)).tree;
assert.equal(best.rate,10000);assert.equal(floor.rate,1000);
assert.equal(amountAt(best,h+599999),5990000);
assert.equal((await harvest(null,h+599999)).due,0);
assert.equal(read().coins,prior);
assert.equal((await harvest(null,h+600000)).due,6600000);
assert.equal(read().coins,prior+6600000);
assert.equal((await harvest(null,h+600001)).due,0);
assert.deepEqual(gardenState(read(),10,h+600001),{rows:[],wins:2});
const oldSave={coins:123,forestTrees:{before:{n:10,rate:83,paid:false,at:h}}};
assert.equal(settle(oldSave,h+600000),49800);assert.equal(oldSave.coins,49923);
assert.equal(settle(oldSave,h+660000),0);
console.log('Rates OK from 1 to 10 branches. 10 branches pay 600,000 to 6,000,000 once. Legacy tree rate preserved.');

// Each claim reads the latest wallet, including a partial receipt left by another tab.
const base=read().coins;
const live=(id)=>read().forestTrees[id];
const gardenBefore=read(),start=h+900000;
gardenBefore.forestTrees.legacy={at:start,n:2,rate:10,paid:false};
gardenBefore.forestTrees.oldPaid={at:start,n:10,rate:10,paid:true};
data.set(WALLET,JSON.stringify(gardenBefore));
const added={...hard,id:'fresh',started:start-10000,finishAt:start};
await harvest(added,start);
assert.equal(await claimTree('missing',start),0);
assert.equal(await claimTree('oldPaid',start+200000),0);
assert.equal(await claimTree('fresh',start+999),0);
assert.equal(await claimTree('fresh',start+120999),1200000);
assert.equal(available(live('fresh'),start+120999),0);
assert.equal(live('fresh').at,start);
assert.equal(claimed(live('legacy')),0);
assert.equal(gardenState(read(),10,start+120999).rows.length,2);
assert.equal(available(live('fresh'),start+121000),10000);
assert.equal(await claimTree('fresh',start+100000),0);
const double=await Promise.all([claimTree('fresh',start+200000),claimTree('fresh',start+200000)]);
assert.equal(double[0]+double[1],800000);
assert.equal(read().coins,base+2000000);
assert.equal(await claimTree('legacy',start+300000),3000);
assert.equal(claimed(live('legacy')),3000);
assert.equal(live('legacy').paid,true); // prevents legacy tabs from issuing a second full payout
assert.equal((await harvest(null,start+599999)).due,0);
assert.equal((await harvest(null,start+600000)).due,4003000);
assert.equal(await claimTree('fresh',start+600001),0);
assert.equal((await harvest(null,start+600001)).due,0);
assert.equal(read().coins,base+6006000);
assert.equal(gardenState(read(),10,start+600001).rows.length,0);
assert.equal(read().saleQuarters,2);
await harvest({...added,id:'last-second'},start);
assert.equal(await claimTree('last-second',start+599999),5990000);
assert.equal(await claimTree('last-second',start+600000),10000);
assert.equal((await harvest(null,start+600000)).due,0);
assert.equal(read().coins,base+12006000);
const broken=localStorage.setItem;
localStorage.setItem=()=>{throw Error('no space');};
await assert.rejects(harvest({...added,id:'failed'},start),/no space/);
localStorage.setItem=broken;
assert(!live('failed'));
console.log('Partial claims OK: overlap, reload, expiry races, original 10 min deadline, old and new trees, duplicate protection.');
