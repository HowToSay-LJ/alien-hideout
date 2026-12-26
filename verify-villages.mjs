import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {diplomacy,expedition} from './dist/tribe-state.js';
import {enterVillage,villageStep} from './dist/village-state.js';
for(const id of [0,1]){
 let {s,d}=siege(null,true);
 diplomacy(s,d,0,'coop');diplomacy(s,d,1,'coop');
 assert(enterVillage(s,id));assert(!enterVillage(s,1-id));
 const tick=input=>villageStep(s,.05,{x:0,z:0,yaw:0,...input},()=>{},()=>{});
 const people=s.realm.clans[id].locals,initial=structuredClone(people);
 tick({fire:true});
 for(let i=0;i<60;i++)tick({});
 assert(people.every((u,i)=>u.x!==initial[i].x||u.z!==initial[i].z));
 assert(s.realm.clans[id].ally);
 ({s,d}=siege(JSON.parse(JSON.stringify(s)),true));
 assert.equal(s.realm.visit.id,id);
 assert.equal(s.realm.clans[id].friendlyHits??0,0);
 for(let n=1;n<=2;n++){
  tick({auto:true});
  assert.equal(s.realm.clans[id].friendlyHits,n);
  assert(s.realm.clans[id].ally&&!s.realm.visit.fighting);
  assert.equal(s.hero.hp,s.hero.max);
  assert.equal(s.friends.filter(u=>u.ally===2).length,3);
  assert(s.realm.contract>0);
  delete s.realm.visit;
  ({s,d}=siege(JSON.parse(JSON.stringify(s)),true));
  assert.equal(s.realm.clans[1-id].friendlyHits??0,0);
  assert(enterVillage(s,id));
 }
 tick({auto:true});
 assert(s.realm.visit.fighting);
 assert(!s.realm.clans[id].ally&&s.realm.clans[1-id].ally);
 assert.equal(s.friends.filter(u=>u.ally===2).length,id?0:3);
 if(id)assert.equal(s.enemies.filter(u=>u.clan===1).length,3);
 else assert.equal(s.realm.contract,0);
 delete s.realm.visit;
 ({s,d}=siege(JSON.parse(JSON.stringify(s)),true));
 assert.equal(diplomacy(s,d,id,'gift'),'不是盟友');
 expedition(s,id);assert.equal(s.realm.target,id);
 console.log(s.realm.clans[id].name,'OK');
}
for(const id of [0,1]){
 const {s,d}=siege(null,true),c=s.realm.clans[id];
 diplomacy(s,d,id,'coop');
 for(let j=0;j<10;j++){
  c.bank=100;
  const msg=diplomacy(s,d,id,'gift');
  assert.equal(c.trust,Math.max(0,55-(j+1)*6));
  assert.equal(c.ally,j<9);
  if(j===9)assert.match(msg,/信任归零/);
  else {diplomacy(s,d,id,'gift');assert.equal(c.trust,55-(j+1)*6);}
  s.time+=90;
 }
 assert(s.realm.clans[1-id].ally);
 assert(!s.realm.contract);
 assert(!s.friends.some(u=>u.ally===id+1));
 assert(!siege(JSON.parse(JSON.stringify(s)),true).s.realm.clans[id].ally);
}
console.log('PASS trust');
