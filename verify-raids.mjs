import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {intel,expedition,betray} from './dist/tribe-state.js';
function attack(id){
 const b=siege(null,true),{s}=b;
 for(const c of s.realm.clans)c.next=500;
 const home=s.realm.clans[id];
 home.next=0;home.reserve=10;
 s.time=181;
 const random=Math.random;
 try{Math.random=()=>0;b.step(.1);}finally{Math.random=random;}
 assert.equal(home.sortie.target,id+2);
 assert.equal(home.reserve,8);home.next=500;
 assert.match(intel(s,home)[0],/袭击/);
 assert.equal(s.realm.target,-1);
 return b;
}
for(const id of [0,1]){
 const initial=attack(id);
 const b=siege(JSON.parse(JSON.stringify(initial.s)),true),s=b.s;
 const home=s.realm.clans[id],target=s.realm.clans[id+2];
 target.reserve=0;
 for(let i=0;i<210;i++)b.step(.1);
 console.log(home.name, target.hp, intel(s,home));
 assert(target.hp<target.max);
 for(let i=0;i<300;i++)b.step(.1);
 assert(!home.sortie);
 assert.equal(home.reserve,11);
 assert.equal(s.friends.length,0);
 const side=attack(id),a=side.s;
 a.realm.clans[id+2].hp=22;a.realm.clans[id+2].reserve=0;
 expedition(a,3-id);
 for(let i=0;i<180;i++)side.step(.1);
 assert.equal(a.realm.target,3-id);
 assert.equal(a.realm.clans[id+2].hp,0);
 const guard=attack(id);
 for(let i=0;i<75;i++)guard.step(.1);
 assert(guard.s.realm.clans[id].sortie.engaged);
 assert(guard.s.realm.clans[id+2].reserve<=97);
 betray(guard.s,id);assert(!guard.s.realm.clans[id].sortie);
 assert(!guard.s.friends.some(u=>u.ally===id+1));
}
console.log('PASS raids');
