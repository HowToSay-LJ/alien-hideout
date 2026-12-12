import assert from 'node:assert/strict';
import {getSupplies,availableSupplyKinds,hasSwarmSupply,hasMissileSupply,hasDroneSupply,swarmSupplyLimit} from './dist/supplies.js';
import {freshMission,restoreMission,collectSupply,spendResource,remaining,swarmRemaining,missileRemaining,droneRemaining} from './dist/mission.js';
import {STAGES} from './dist/stages.js';
for(let level=0;level<13;level++){
 const aggregate=Object.fromEntries(availableSupplyKinds(level).map(k=>[k,0]));
 const expanded=(level>=6&&level<=8)||level===12,sizes=new Set();
 for(let n=0;n<500;n++){
  const seed=Math.imul(n,15485863)>>>0,boxes=getSupplies(level,seed),legacy=getSupplies(level,seed,1),kinds=availableSupplyKinds(level),counts=kinds.filter(k=>k!=='nuke'&&k!=='turret').map(k=>boxes.filter(p=>p.primary===k).length);
  assert(Math.max(...counts)-Math.min(...counts)<=1,'Every map balances its uncapped primary box types');assert(boxes.filter(p=>p.nuke).length<=1,'Only one nuke box across all floors of a map');
  if(expanded){
   const [min,max]=level===12?[20,30]:[15,20];
   assert(boxes.length>=min&&boxes.length<=max);
   sizes.add(boxes.length);
   const perFloor=Array.from({length:STAGES[level].floors},(_,f)=>boxes.filter(p=>p.floor===f).length);
   assert(Math.min(...perFloor)>=1);
   if(level!==12)assert(Math.max(...perFloor)-Math.min(...perFloor)<=1);
   // Merged finale decks can have the same local coordinates in different source sectors.
   assert.equal(new Set(boxes.map(p=>[p.floor,p.sourceFloor,p.position].join(':'))).size,boxes.length,'Distinct placements on each floor');
   if(level!==12)for(const f of new Set(boxes.map(p=>p.floor))){
    assert.equal(new Set(boxes.filter(p=>p.floor===f).map(p=>p.kind)).size,2,'Scan and thermal on each ultimate deck');
   }
  }else if(level>=9&&legacy.length===2&&boxes.filter(p=>p.turret).length===3){
   assert.equal(boxes.length,3);assert.equal(new Set(boxes.map(p=>p.id)).size,3);
   assert(boxes.every(p=>p.floor===0));
  }else assert.deepEqual(boxes.map(p=>[p.id,p.floor,p.position]),legacy.map(p=>[p.id,p.floor,p.position]));
  for(const p of boxes){assert(kinds.includes(p.primary));assert(['radar','thermal'].includes(p.kind));assert.equal(Number(p.swarm)+Number(p.missile)+Number(p.drone)+Number(p.bomb)+Number(p.nuke)+Number(p.machine)+Number(p.turret)+Number(p.gravity),['radar','thermal'].includes(p.primary)?0:1);aggregate[p.primary]++;
   assert.equal(hasSwarmSupply(level,p.id,seed),p.swarm);assert.equal(hasMissileSupply(level,p.id,seed),p.missile);assert.equal(hasDroneSupply(level,p.id,seed),p.drone);
  }
  assert(boxes.filter(p=>p.swarm).length<=swarmSupplyLimit(level));
  assert(Math.abs(boxes.filter(p=>p.kind==='radar').length-boxes.filter(p=>p.kind==='thermal').length)<=1,'Scan/heat bonuses are also balanced');
  assert.deepEqual(getSupplies(level,seed),boxes,'Reload does not reroll contents');
 }
 // With nine categories but only 2–5 boxes, 500 runs legitimately show
 // more sampling variance. Test uniformity rather than a fixed max/min ratio.
 if(level>=6){const values=Object.entries(aggregate).filter(([kind])=>kind!=='nuke'&&kind!=='turret').map(([,count])=>count),expected=values.reduce((a,b)=>a+b,0)/values.length,chiSquared=values.reduce((n,v)=>n+(v-expected)**2/expected,0);assert(chiSquared<24,'No tool is systematically favored over many runs');}
 // An already-running challenge keeps the exact previous distribution and
 // earned inventory; it upgrades only when the player begins a new run.
 const old=freshMission(level,[],7331,491);old.supplyVersion=1;
 for(const p of getSupplies(level,old.supplySeed,1)){old.floor=p.floor;assert(collectSupply(level,old,p.id));}
 for(const kind of ['radar','thermal','swarm','missile','drone'])spendResource(level,old,kind);
 const before=[remaining(level,old),swarmRemaining(level,old),missileRemaining(level,old),droneRemaining(level,old)];
 delete old.supplyVersion;const resumed=restoreMission(level,STAGES[level].count,structuredClone(old));
 assert.equal(resumed.supplyVersion,1);assert.deepEqual([remaining(level,resumed),swarmRemaining(level,resumed),missileRemaining(level,resumed),droneRemaining(level,resumed)],before);
 assert.equal(freshMission(level).supplyVersion,10);
 if(expanded){
  assert.equal(sizes.size,level===12?11:6,'Every allowed total can appear');
  const untouched=freshMission(level,[],55,127);
  untouched.supplyVersion=7;
  assert.equal(restoreMission(level,STAGES[level].count,untouched).supplyVersion,10);
  const picked=getSupplies(level,127,7)[0];
  untouched.floor=picked.floor;assert(collectSupply(level,untouched,picked.id));untouched.timeLeft--;
  assert.deepEqual(restoreMission(level,STAGES[level].count,untouched),untouched,'An active v7 save retains its inventory and layout');
 }
}
console.log('PASS: 6,500 seeded layouts, unlocked primary box counts differ by at most one, balanced bonus loot, caps and positions preserved, fair scarcity, legacy inventory preserved, new-run upgrade.');
