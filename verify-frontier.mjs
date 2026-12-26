import assert from 'node:assert/strict';
globalThis.location={search:'?map=frontier'};
const {siege}=await import('./dist/siege-state.js');
const {veins,dist,campHit,diplomacy}=await import('./dist/tribe-state.js');
const {navigation,constrain,channels,wide}=await import('./dist/siege-terrain.js');
const {enterVillage,villageStep}=await import('./dist/village-state.js');
assert(wide);
const b=siege(),s=b.s,cs=s.realm.clans;
assert.equal(cs.filter(c=>c.ally).length,25);assert.equal(cs.length,50);assert.equal(veins.length,16);assert.equal(channels.length,3);
assert.equal(s.realm.protect,900);
const routes=navigation();
function check(start,target){
 const u={x:start.x,z:start.z};
 for(let j=0;j<80;j++){
  const v=routes(u,target);
  if(dist(u,v)<.001)break;
  const n=Math.ceil(dist(u,v));
  for(let i=0;i<=n;i++){
    const p={x:u.x+(v.x-u.x)*i/n,z:u.z+(v.z-u.z)*i/n},q={...p};
    constrain(q);assert(dist(p,q)<.001,JSON.stringify({start,target,p,q}));
  }
  u.x=v.x;u.z=v.z;
  if(v===target)break;
 }
 assert(dist(u,target)<.01,JSON.stringify([start.name,target.name,u]));
}
for(const u of [s.hero,...cs])for(const v of [s.base,...cs,...veins])check(u,v);
console.log('Paths OK');
for(const c of cs){
 assert(enterVillage(s,c.id));
 villageStep(s,.1,{x:0,z:0,yaw:0},()=>{},()=>{});
 assert.equal(c.locals.length,c.ally?10:40);
 if(!c.ally){assert.equal(c.hp,200000);assert.equal(c.max,200000);assert.equal(c.reserve,100);}
 delete s.realm.visit;
}
const p={x:498,z:498};constrain(p);assert.equal(p.x,498);assert.equal(p.z,498);
for(let j=0;j<1780;j++)b.step(.1);
assert(!s.enemies.length);
for(let j=0;j<800&&cs.some(c=>!c.miner.trip);j++)b.step(.1);
console.log("All first deliveries by",s.time);
for(const c of cs)assert(c.miner.trip>=1,c.name+JSON.stringify(c.miner));
for(let j=0;j<2100;j++){b.step(.1);if(s.phase==='lost')break;}
console.log('time',s.time,cs.map(c=>[c.name,c.miner.trip,c.hp]));
const a=siege(),r=a.s.realm;
for(const c of r.clans.slice(25)){campHit(a.s,{clan:c.id,hp:0},()=>{});assert.equal(r.won,c.id===49);}
console.log('Victory OK');
