import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {veins,conflict} from './dist/tribe-state.js';
const rng=Math.random;
for(const mine of [6,4,5,2,0,1,3,7]){
 let b=siege(null,true),s=b.s;s.time=190;
 for(const c of s.realm.clans)c.next=1000;
 for(const c of s.realm.clans.slice(2)){
 c.reserve=9;
 c.miner={x:veins[mine].x,z:veins[mine].z,phase:'dig',trip:1,mine,load:0,left:6};
 }
 Math.random=()=>.2;b.step(.1);Math.random=rng;
 assert.equal(s.enemies.length,4);
 assert(conflict(s,s.realm.clans[2]));
 b=siege(JSON.parse(JSON.stringify(s)),true);s=b.s;
 let hurt=false;
 for(let i=0;i<420&&s.realm.contest;i++){
 b.step(.1);if(s.enemies.some(u=>u.hp<u.max))hurt=true;
 }
 assert(hurt,veins[mine].name);
 assert(!s.realm.contest);
 assert.equal(s.kills,0);
 assert.equal(s.hero.hp,s.hero.max);
 assert.equal(s.base.hp,s.base.max);
 console.log(mine,s.realm.log[0]);
}
let counts=[];
for(let i=0;i<6;i++){
 const b=siege(null,true),s=b.s;
 for(const c of s.realm.clans){c.next=10000;c.reserve=18;}
 let n=0;
 for(let j=0;j<9000;j++){
 const prev=s.realm.contest;b.step(.1);if(!prev&&s.realm.contest)n++;
 b.events.length=0;
 }
 counts.push(n);
}
console.log('15 min',counts);
