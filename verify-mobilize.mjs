import assert from 'node:assert/strict';
globalThis.location={search:'?map=frontier'};
const {siege}=await import('./dist/siege-state.js');
const {expedition}=await import('./dist/tribe-state.js');
for(let id=25;id<50;id++){
 const b=siege(),s=b.s,c=s.realm.clans[id];
 c.reserve=150;expedition(s,id);
 const guards=s.enemies.filter(u=>u.guard);
 assert.equal(guards.length,150);assert.equal(c.reserve,0);
 assert.equal(new Set(guards.map(u=>u.post.slot)).size,150);
 b.step(.1);assert.equal(s.enemies.filter(u=>u.guard).length,150);
}
const b=siege(),{s}=b,c=s.realm.clans[25],ally=s.realm.clans[0];
ally.sortie={target:25,until:300};
s.friends.push({kind:'raider',ally:1,raidTarget:25,hp:200,max:200,x:c.x,z:c.z+12,cool:10});
b.step(.1);
assert.equal(s.enemies.filter(u=>u.guard).length,100);
assert.equal(c.reserve,0);
expedition(s,25);
assert.equal(s.enemies.filter(u=>u.guard).length,100);
console.log('PASS: 25 camps x 150, ally attack x 100, no duplicates');
