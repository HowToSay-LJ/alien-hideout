import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {newForest,widths,puzzleCount,complete,interact,task,layer,score,test,growTime} from './dist/forest-state.js';
import {makeForest,makeHiker} from './dist/forest-world.js';
import {WalkScene,Walker} from './dist/walking.js';
import {harvest,settle,amountAt} from './dist/forest-store.js';
import {WALLET} from './dist/save-store.js';
const fake=new Proxy({},{get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>fake})};
const totals=new Set(),scenes=new Set();let count=0,allPuzzles=0,sample;
function verifyWorld(s,id){
 const w=makeForest(s);
 const a=new Walker(new WalkScene(w.solids));
 assert(a.scene.validPosition([0,0,12.1]),s.room);
 const n=w.nodes.get(id);assert(n,[s.room,id,Array.from(w.nodes.keys())]);
 w.frame(0,2);w.root.updateMatrixWorld(true);
 const start=new T.Vector3(0,1.65,12.1),ray=new T.Raycaster();
 ray.set(start,n.obj.localToWorld(n.focus.clone()).sub(start).normalize());
 assert.equal(w.pick(ray)?.id,id,s.room+' '+id+' blocked by '+w.pick(ray)?.id);
 w.dispose();
}
for(let n=1;n<=10;n++){
 assert.equal(widths(n).at(-1),n);
 assert.equal(score(n,10,0),100);assert.equal(score(n,100000,40),1);
 for(let k=1;k<=30;k++){
   const s=newForest(n,k*7125,'run-'+n+'-'+k,4000);
   let passes=0;
   assert.equal(s.room,'grove');
   for(let j=0;j<1200&&!s.finishAt;j++){
     const [label,,id]=task(s);assert(id,[label,s.room]);
     if(s.room==='grove'){
       assert.equal(layer(s).stumps.length,3);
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
assert.equal((await harvest(null,t+600000)).due,60000);
assert.equal((await harvest(null,t+600001)).due,0);
await harvest(sample,t+600002);
assert.equal((await harvest(null,t+9999999)).due,600);
assert.equal(read().coins,coins+60600);assert.equal(read().rings.round,6);assert.equal(read().lotteryCoins,7755);assert.equal(read().saleQuarters,2);
assert.equal(Object.keys(read().forestTrees).length,2);
console.log('Timed wallet OK. Tested 1 and 100 per second, no early coins, multiple trees, offline return and duplicate payout.');
