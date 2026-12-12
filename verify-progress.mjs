import assert from 'node:assert/strict';
import {restoreProgress} from './dist/progress.js';
import {LEVELS} from './dist/world.js';
import {LOADOUTS,freshMission} from './dist/mission.js';
import {SUPPLIES,getSupplies} from './dist/supplies.js';
const old=[{found:[0,2],shots:7,hints:1},{found:[1],shots:2,hints:0},{found:[0,1,2,3,4,5,6,7],shots:12,hints:3}];
const migrated=restoreProgress(LEVELS,old);
assert.equal(migrated.length,13);
for(let i=0;i<3;i++){assert.deepEqual(migrated[i].found,old[i].found);assert.equal(migrated[i].timeLeft,LOADOUTS[i].seconds);assert.equal(migrated[i].shots,0);assert.equal(migrated[i].hints,0);}
assert.deepEqual(migrated.slice(3),[3,4,5,6,7,8,9,10,11,12].map(i=>freshMission(i,[],migrated[i].layoutSeed,migrated[i].supplySeed)));
Object.assign(migrated[3],{found:[0,4,7],shots:9,hints:2,timeLeft:117.25,items:{radar:2,thermal:1}});
Object.assign(migrated[5],{found:[1,6],shots:4,hints:1,timeLeft:50,items:{radar:1,thermal:3}});
for(const i of [3,5])migrated[i].picked=SUPPLIES[i].map(p=>p.id);
const deckBoxes=getSupplies(6,0);
migrated[0].chartPins={0:[{x:4,z:-7.5}]};
migrated[6].chartPins={0:[{x:8,z:-15}],1:[{x:-31,z:42}]};
const deckIds=[0,1].map(floor=>deckBoxes.find(p=>p.floor===floor&&p.kind===(floor?'thermal':'radar')).id);
Object.assign(migrated[6],{supplySeed:0,found:[0,24,25],shots:4,timeLeft:501.25,floor:1,picked:deckIds,items:{radar:1,thermal:0}});
assert.deepEqual(restoreProgress(LEVELS,JSON.parse(JSON.stringify(migrated))),migrated,'New map progress must survive reload');
// Completed saves from the eight-target maps stay intact, with new target IDs
// available rather than falsely marking the expanded maps completed.
const previous=restoreProgress(LEVELS,Array.from({length:6},(_,i)=>({found:Array.from({length:[6,7,8,8,8,8][i]},(_,id)=>id),shots:12,hints:1})));
assert.equal(previous[5].found.length,8);assert(previous[5].found.length<LEVELS[5].count);assert.equal(previous[0].found.length,6);assert(previous[0].found.length<LEVELS[0].count);
const bad=restoreProgress(LEVELS,[null,{found:[-1,1,1,50,'2'],shots:-2,hints:'oops'}]);
assert.deepEqual(bad[1],freshMission(1,[1]));assert.equal(restoreProgress(LEVELS,null).length,13);
const failed=restoreProgress(LEVELS,[{...freshMission(0,[2]),shots:16}]);
assert.equal(failed[0].status,'lost');assert.equal(failed[0].reason,'ammo');
assert.deepEqual(restoreProgress(LEVELS,JSON.parse(JSON.stringify(failed))),failed);
const completed=restoreProgress(LEVELS,[{found:[0,1,2,3,4,5,6,7]}]);assert.equal(completed[0].status,'won');
assert.equal(LEVELS.slice(0,12).reduce((n,l)=>n+l.count,0),338);
const v1=restoreProgress(LEVELS,[{rulesVersion:1,found:[0,2],shots:5,hints:1,timeLeft:92.4,items:{radar:1,thermal:1}}])[0];
assert.deepEqual(v1.found,[0,2]);assert.equal(v1.shots,5);assert.equal(v1.hints,1);assert.equal(v1.timeLeft,92.4);assert.deepEqual(v1.picked,[]);assert.deepEqual(v1.items,{radar:0,thermal:0});
console.log('PASS: Legacy progress/resources preserved; pickup inventory and both floors survive reload; seven maps save independently.');
