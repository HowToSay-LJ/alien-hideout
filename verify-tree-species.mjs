import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {trees,weapons,yieldSize} from './dist/tree-species.js';
import {newForest,puzzleCount,task,interact,complete,growTime} from './dist/forest-state.js';
import {makeForest} from './dist/forest-world.js';
import {claimTree,harvest,spendTreeSkill,treeTotal,gardenState,amountAt,nextFruitAt} from './dist/forest-store.js';
import {newWallet,WEAPONS} from './dist/armory-state.js';
import {WALLET} from './dist/save-store.js';
import {freshMission,spendResource,remaining} from './dist/mission.js';
const ctx=new Proxy({},{get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
globalThis.localStorage={[WALLET]:JSON.stringify({...newWallet(),coins:142,starCoins:4,saleQuarters:2,stock:{vine:3}}),getItem(k){return this[k]??null},setItem(k,v){this[k]=v}};
let queue=Promise.resolve();
Object.defineProperty(globalThis.navigator,'locks',{value:{request:(key,fn)=>{assert.equal(key,WALLET);queue=queue.then(fn,fn);return queue;}}});
const read=()=>JSON.parse(localStorage.getItem(WALLET));
const now=1000000;
function solve(species,n,seed){
 const run=newForest(n,seed,species+'-'+seed,now-12000,species);
 let passed=0;
 assert.equal(run.layers[0].stumps.length,2);
 assert.equal(run.layers[0].paths.length,2);
 for(let i=0;i<2400&&!run.finishAt;i++){
   const id=task(run)[2];assert(id);
   const result=interact(run,id,now);
   assert(!result.fail&&!result.wrong);
   if(result.passed)passed++;
 }
 assert(complete(run));
 assert.equal(passed,puzzleCount(n,species));
 return run;
}
const expected={};
for(const [id,spec] of Object.entries(trees)){
 for(let n=1;n<=10;n++)for(let i=1;i<=10;i++){
   const run=solve(id,n,n*100+i);
   if(i===1&&n===10){
     const world=makeForest(run);world.frame(2,2);world.dispose();
     assert.equal(run.layers.length,5);
   }
 }
 if(id==='watch')continue;
 const run=solve(id,6,521);
 const {tree}=await harvest(run,now);
 assert.equal(tree.batch,yieldSize(id,6,1));
 assert.equal(treeTotal(tree),tree.batch*5);
 const first=nextFruitAt(tree,now);
 assert(first>now&&first<=now+60000);
 assert.equal(amountAt(tree,first-1),0);
 assert.equal(await claimTree(run.id,first-1),0);
 assert.deepEqual(await Promise.all([claimTree(run.id,first),claimTree(run.id,first)]),[1,0]);
 const second=nextFruitAt(tree,first);
 assert.equal(await claimTree(run.id,second-1),0);
 assert.equal(await claimTree(run.id,second),1);
 assert.equal(await claimTree(run.id,now+360000),3*tree.batch-2);
 assert.equal(amountAt(tree,now+growTime-1),treeTotal(tree));
 assert.equal(nextFruitAt(tree,now+growTime-1),null);
 assert.equal((await harvest(run,now+360000)).tree.claimed,tree.batch*3);
 assert.equal(gardenState(read(),6,now+360000,id).wins,1);
 expected[id]=treeTotal(tree);
}
assert.equal(gardenState(read(),6,now+360000).rows.length,6);
const {receipts}=await harvest(null,now+growTime);
assert.equal(receipts.length,6);
assert.equal((await harvest(null,now+growTime)).due,0);
const w=read();
assert.equal(gardenState(w,6,now+growTime).rows.length,0);
assert.equal(w.gold.beans,expected.bean);
assert.equal(w.starCoins,4+expected.forge);
assert.equal(w.lotteryCoins,expected.rainbow);
assert.equal(w.ingots,expected.ingot);
assert.equal(w.coins,142);assert.equal(w.saleQuarters,2);
assert.equal(w.stock.vine,3);
assert.equal(w.stock.charge,expected.weapon);
for(const [k,v] of Object.entries(weapons))assert.equal(WEAPONS[k].name,v);
assert.deepEqual(w.forestSkills,{radar:expected.skill,thermal:expected.skill});
assert.equal(await spendTreeSkill('radar',()=>false),false);
const src=readFileSync('dist/game.js','utf8');
const block=src.slice(src.indexOf('async function useTool('),src.indexOf('function updateScan('));
const noop=()=>{}, state={run:freshMission(0),ringStage:null,modal:null,mode:'play',level:0,radarLeft:0,thermalLeft:0,
 treeSkills:w.forestSkills,treeCastPending:false,spendTreeSkill,remaining,spendResource,isWalking:()=>false,
 tickMission:noop,toast:noop,updateResources:noop,persist:noop,hasMarketService:()=>false,giveMarketHeat:n=>state.thermalLeft=n};
const use=vm.runInNewContext(block+';useTool',state);
await Promise.all([use('radar'),use('radar')]);assert.equal(state.radarLeft,8);
await use('thermal');assert.equal(state.thermalLeft,5);
assert.deepEqual(read().forestSkills,{radar:expected.skill-1,thermal:expected.skill-1});
state.radarLeft=0;state.run.jamLeft=4;await use('radar');
state.run.jamLeft=0;state.ringStage={};await use('radar');
assert.equal(read().forestSkills.radar,expected.skill-1);
const early=solve('weapon',1,996);
early.finishAt=now+growTime+10;
const {tree:small}=await harvest(early,early.finishAt);
assert.equal(treeTotal(small),5);
for(let i=0;i<5;i++){
 const when=small.at+60000+120000*i;
 assert.equal(await claimTree(early.id,when-1),0);
 assert.equal(await claimTree(early.id,when),1);
}
assert.equal(gardenState(read(),1,small.at+599999,'weapon').rows.length,1);
assert.equal((await harvest(null,small.at+600000)).due,0);
assert.equal(gardenState(read(),1,small.at+600000,'weapon').rows.length,0);
console.log('OK: single units at 1, 3, 5, 7, 9 minutes without resetting the clock');
console.log('OK: 700 solved runs, 7 grown models, 6 reward kinds, partial claims, lock races, actual skill activation and restrictions');
