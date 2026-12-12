import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {makePuzzle,mission,goal,act,prize,slotId,rooms,gridSolution,flip,random,solved} from './dist/puzzle-state.js';
import {makeRoom} from './dist/puzzle-world.js';
import {WalkScene,Walker} from './dist/walking.js';
import {stats,awardPuzzle} from './dist/puzzle-store.js';
import {WALLET} from './dist/save-store.js';

const r=random(43809),seed=()=>Math.floor(r()*4294967296);
const camera=new T.PerspectiveCamera(40,1.5,.075,150);
camera.position.set(Math.sin(.13)*Math.cos(.72)*33,.44+Math.sin(.72)*33,Math.cos(.13)*Math.cos(.72)*33);
camera.lookAt(0,.44,0);camera.updateMatrixWorld();
const ray=new T.Raycaster();
const visited=new Set(),clicks=new Map(),misses=new Map(),habitats=new Set();
let count=0,models=0;
function geometry(s,id){
 const w=makeRoom(s);models++;
 assert.equal(w.targets.has('visitor'),s.waiting);
 if(s.waiting){
   habitats.add(s.room);
   assert(!w.targets.has('next'));
   assert.equal(w.nodes.filter(n=>n.id==='visitor').length,1);
 }
 const walk=new Walker(new WalkScene(w.solids));
 assert(walk.eye.y>1);assert(walk.eye.z>3);
 w.frame(0,3,false);w.group.updateMatrixWorld(true);
 const n=w.targets.get(id);
 assert(n,[s.room,goal(s),id]);
 const point=n.obj.localToWorld(n.focus.clone()).project(camera);
 assert(Math.abs(point.x)<1&&Math.abs(point.y)<1);
 ray.setFromCamera(point,camera);
 const found=w.hit(ray);
 clicks.set(id,(clicks.get(id)||0)+1);
 if(found?.id!==id){misses.set(id,(misses.get(id)||0)+1);if(misses.get(id)===1)console.log('miss',id,found?.id,s.room,s.seed);}
 if(id==='visitor'){
   if(s.room==='vault')walk.position.set(0,0,3.65);
   const pos=n.obj.localToWorld(n.focus.clone());
   ray.set(walk.eye,pos.clone().sub(walk.eye).normalize());
   assert.equal(w.hit(ray)?.id,id,s.room+' first person '+s.seed);
 }
 w.dispose();
}
function play(c,len,show){
 const s=makePuzzle(c,len,seed());
 s.runId='run-'+count;
 assert.equal(s.plan.length,len);assert.equal(s.solved,0);
 assert.equal(new Set(s.plan).size,len);
 const seen=new Set(),timeline=[];
 assert(!act(s,'visitor').caught);
 for(let i=0;i<650&&!s.completed;i++){
   const id=mission(s)[2],g=goal(s);
   if(!s.waiting)visited.add(g);
   if(id==='visitor'){
     assert(!s.completed);assert.equal(s.waiting,true);timeline.push(s.solved);
     const snapshot=JSON.stringify(s);
     for(const bad of ['gate','next','study','back','clue','lever1','target','crystal','listen','lamp0']){
       const ignored=act(s,bad,g);assert(!ignored.pass&&!ignored.finish&&!ignored.move);
     }
     assert.equal(JSON.stringify(s),snapshot);
     assert.throws(()=>awardPuzzle(s));
   }
   const action=(s.branch?.room||s.room)+'-'+g+'-'+id+'-'+s.caught;
   if(show&&!seen.has(action)){geometry(s,id);seen.add(action);}
   const prev=s.solved;
   if(id==='target'){
     assert(!act(s,id).pass);
     assert(!act(s,id,g==='sun'?'moon':'sun').pass);
   }
   if(id==='clue'&&s.room==='hall'){
     assert(!act(s,'dial0').pass);assert(!act(s,'target','moon').pass);
   }
   if(id==='rune'+s.runeCode[0]&&!s.runeStep&&!s.branch&&s.visits.rune?.filter(b=>b?.completed).length===3){
     assert(act(s,'rune'+s.runeCode[1]).wrong); assert.equal(s.runeStep,0);
   }
   const result=act(s,id,g);
   assert(!result.wrong);
   assert.equal(s.solved,prev+(result.pass?1:0));
   if(result.pass)assert(solved(s,g));
   if(result.caught){
     assert.equal(id,'visitor');assert(!s.waiting);
     assert(!act(s,'visitor').caught);
     assert.equal(result.finish,s.solved===len);
   }
   if((result.move&&g!=='switch')||result.clue||result.play)assert(!result.pass);
 }
 assert(s.completed,s.room+' '+s.branch?.room+' '+s.solved+' '+mission(s)[0]);assert.equal(s.solved,len);
 assert(!act(s,'next').pass);count++;
 assert.deepEqual(timeline,[3,6,9].filter(i=>i<len).concat(len));
 assert.equal(s.caught,timeline.length);
 for(const t of s.plan)if(t!=='find')assert.equal(s.visits[t]?.filter(b=>b?.completed).length,3,t);else assert.equal(s.keys.filter(Boolean).length,3);
 return s;
}
let last;
for(let n=3;n<=10;n++){
 assert(prize(n)>prize(n-1));
 for(let c=0;c<3;c++){
   for(let k=0;k<80;k++)last=play(c,n,k===0);
 }
}
assert.equal(visited.size,12);
for(let trial=0;trial<40;trial++){
 const s=makePuzzle(0,3,seed()),world=makeRoom(s);
 const levers=world.nodes.filter(n=>n.id.startsWith('lever'));
 assert.equal(levers.length,3);
 for(const a of levers)for(const b of levers)if(a!==b)assert(Math.hypot(a.x-b.x,a.z-b.z)>8.8);
 world.dispose();
}
for(let mask=0;mask<512;mask++)assert.equal(gridSolution(mask).reduce(flip,mask),511);
const fresh=makePuzzle(0,6,seed());
assert(!act(fresh,'next').move);
assert(!act(fresh,'crystal').pass);
assert(!act(fresh,'target','sun').pass);
function until(s,stop){
 for(let j=0;j<140&&!stop();j++){
   const id=mission(s)[2];const result=act(s,id,goal(s));
   assert(!result.wrong,s.room+' '+s.branch?.room+' '+id+' '+result.text);
 }
 assert(stop());
}
assert(act(fresh,'lever1').move);assert(fresh.branch);
assert(act(fresh,'return').move);assert.equal(fresh.switches,0);
until(fresh,()=>fresh.solved===1);
assert.equal(fresh.solved,1);
assert.equal(fresh.switches,7);
assert(act(fresh,'next').move);assert(!act(fresh,'target','sun').pass);
assert(!act(fresh,'crystal').pass);
assert(!act(fresh,'seal').move);
for(const i of [2,0,1]){
 assert(act(fresh,'door'+i).move);
 assert(!act(fresh,'crystal').pass);
 for(let j=0;j<35&&!fresh.keys[i];j++)act(fresh,mission(fresh)[2]);
 assert(fresh.keys[i]);
 assert.equal(fresh.solved,1);
 assert(act(fresh,'return').move);
 if(i!==1)assert(!act(fresh,'seal').move);
}
assert(act(fresh,'seal').move);
assert(!act(fresh,'crystal').pass);
assert(act(fresh,'case'+((fresh.answer+1)%5)).wrong);
assert(act(fresh,'case'+fresh.answer).changed);
assert(act(fresh,'crystal').pass);assert.equal(fresh.solved,2);
assert(!act(fresh,'target','sun').pass);
assert(act(fresh,'return').move);
assert(!act(fresh,'target','sun').pass);
until(fresh,()=>fresh.visits.sun?.filter(b=>b?.completed).length===3&&!fresh.branch);
assert(act(fresh,'target','sun').pass);assert.equal(fresh.solved,3);
assert(fresh.waiting);assert(act(fresh,'visitor').caught);assert.equal(fresh.solved,3);
act(fresh,'next');act(fresh,'clue');act(fresh,'study');act(fresh,'clue');
until(fresh,()=>fresh.visits.rune?.filter(b=>b?.completed).length===3&&!fresh.branch);
act(fresh,'rune'+fresh.runeCode[0]);act(fresh,'back');act(fresh,'study');
assert.equal(fresh.runeStep,1);assert.equal(fresh.clues.length,2);
const repeat=makePuzzle(0,6,seed());
assert.equal(repeat.room,'yard');assert.equal(repeat.items.length,0);assert.equal(repeat.clues.length,0);
assert.equal(repeat.solved,0);assert.equal(repeat.switches,0);
assert.notEqual(fresh.seed,repeat.seed);
assert(!repeat.waiting&&repeat.caught===0);
for(const room of Object.keys(rooms).filter(name=>!['spire','trail','rings','pairs','mosaic','relay'].includes(name))){
  for(let k=0;k<14;k++){
   const s=makePuzzle(0,10,seed());s.room=room;s.waiting=true;s.solved=3;
   if(room==='vault')s.items.push('sun');
   geometry(s,'visitor');
  }
}
console.log(habitats.size,'rooms, tested visitor timing and locks,',clicks.get('visitor'),'visitor scenes');
assert.equal(misses.size,0);
console.log(count,'runs, 24 presets, all 12 tasks, 512 light states,',models,'interactive scenes');
console.log('Center ray misses',Object.fromEntries([...misses].map(([key,n])=>[key,n+'/'+clicks.get(key)])));
const data=new Map([[WALLET,JSON.stringify({coins:45678901,saleQuarters:3,custom:{ring:7},otherCurrency:7413})]]);
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async(k,fn)=>fn()}}});
const prev=stats().balance;
assert.throws(()=>awardPuzzle(fresh));
assert.throws(()=>awardPuzzle({...last,caught:0}));
assert.equal(stats().balance,prev);
await Promise.all([awardPuzzle(last),awardPuzzle(last)]);
assert.equal(stats().balance,prev+4500);
assert.equal(stats().records[slotId(2,10)],1);
assert.deepEqual(JSON.parse(data.get(WALLET)).custom,{ring:7});
assert.equal(JSON.parse(data.get(WALLET)).otherCurrency,7413);
await awardPuzzle(play(0,3,false));assert.equal(stats().balance,prev+4800);
console.log('Wallet checks passed, including incomplete runs, duplicate rewards and other saved data.');
