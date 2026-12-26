import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {expedition, campHit} from './dist/tribe-state.js';
const first=siege(null,true).s;
first.realm.clans[2].reserve=11;
expedition(first,2);
const b=siege(JSON.parse(JSON.stringify(first)),true),s=b.s,c=s.realm.clans[2];
const guards=()=>s.enemies.filter(u=>u.guard&&u.hp>0);
const check=(n,k)=>assert.deepEqual([guards().length,c.reserve],[n,k]);
check(6,5);
guards().slice(1).forEach(u=>u.hp=0);
b.step(.1); check(1,5);
for(const [n,k] of [[3,2],[2,0],[0,0]]){
 guards().forEach(u=>u.hp=0);
 b.step(.1);check(n,k);
}
c.reserve=5;expedition(s,-1);b.step(.1);check(0,5);
s.realm.clans[0].sortie={target:2,engaged:true,until:50};
s.friends.push({kind:'raider',ally:1,hp:200,max:200,x:5,z:4,raidTarget:2,cool:2});
b.step(.1);check(3,2);
campHit(s,{clan:2,hp:0},()=>{});guards().forEach(u=>u.hp=0);
b.step(.1);check(0,2);
console.log('guards passed');
