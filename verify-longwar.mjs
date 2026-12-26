import assert from 'node:assert/strict';
globalThis.location={search:'?map=frontier'};
const {siege}=await import('./dist/siege-state.js');
const {expedition}=await import('./dist/tribe-state.js');
const {s,step}=siege();
const enemies=s.realm.clans.slice(25);
assert.equal(new Set(s.realm.clans.map(c=>c.name)).size,50);
for(let i=0;i<4499;i++){
 step(.2);
 assert(!s.enemies.some(u=>!u.guard&&!u.duel&&!u.retreat));
 assert(!enemies.some(c=>c.raid));
}
assert.equal(s.base.hp,1800);
for(let i=0;i<1200;i++){
 step(.2);
 assert(new Set(s.enemies.filter(u=>!u.guard&&!u.retreat&&!u.duel).map(u=>u.clan)).size<=3);
}
console.log('time',s.time,'base',s.base.hp);
const b=siege(),t=b.s;
expedition(t,49);
for(const c of t.realm.clans)c.next=10000;
assert.equal(t.enemies.filter(u=>u.guard).length,100);
assert.equal(new Set(t.enemies.filter(u=>u.guard).map(u=>u.post.slot)).size,100);
let sent=0;
for(let j=0;j<34;j++){
 for(const u of t.enemies)if(u.guard&&u.hp){sent++;u.hp=0;}
 b.step(.1);
}
assert.equal(sent,100);
assert.equal(t.realm.clans[49].reserve,0);
assert.equal(siege(JSON.parse(JSON.stringify(t))).s.realm.target,49);
console.log('100 guards and reload passed');
