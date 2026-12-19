import assert from 'node:assert/strict';
import {modeRules,lootRules,options,setMode,hitPower} from './dist/game-settings.js';
import {drops,rollPrism} from './dist/forge-materials.js';
import {performanceScore} from './dist/forge-state.js';
import {createPuzzle,trace} from './dist/canal-state.js';
import {makePuzzle} from './dist/puzzle-state.js';
import {trial} from './dist/forest-trials.js';
const store=new Map();
globalThis.localStorage=store;
store.setItem=(k,v)=>store.set(k,v);
store.getItem=k=>store.get(k)??null;
assert.deepEqual(options,{game:'normal',loot:'normal'});
for(const [i,game] of ['easy','normal','hard'].entries()){
 setMode('game',game);
 for(const [j,loot] of ['easy','normal','hard'].entries()){
   setMode('loot',loot);
   assert.deepEqual(options,{game,loot});
   assert.equal(modeRules().clock,[.7,1,1.35][i]);
   assert.equal(hitPower(10),[15,10,8][i]);
   assert.equal(performanceScore(6000,0,'dragon').points,[500,460,420][i]);
   assert.equal(drops().filter(k=>k==='steel').length,[3,2,1][j]);
   assert.equal(lootRules().radius,[3.2,1.6,1][j]);
   assert.equal(rollPrism(12,()=>.25),j<2);
   assert.equal(makePuzzle(0,4,152).melody.length,[3,4,5][i]);
   assert.equal(trial(0,Math.random,0).song.length,[2,3,4][i]);
   for(let width=1;width<=10;width++){
     const p=createPuzzle(width,5);
     assert(!trace(p).solved);
   }
 }
}
assert.deepEqual((await import('./dist/game-settings.js?reload')).options,options);
console.log('9 combinations and reload OK');