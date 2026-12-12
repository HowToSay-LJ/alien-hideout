import assert from 'node:assert/strict';
import {LOADOUTS,freshMission,restoreMission,remaining,advanceTime,spendResource,resolveMission,missionResult,formatTime,collectSupply} from './dist/mission.js';
import {SUPPLIES,getSupplies} from './dist/supplies.js';
const counts=[8,10,12,14,18,24,48,60,90,12,18,24];
for(let i=0;i<counts.length;i++){
 const b=LOADOUTS[i],r=freshMission(i);assert.equal(b.ammo,i>=9?counts[i]:i>=6?counts[i]+12:counts[i]*2);
 assert.equal(remaining(i,r).radar,0);assert.equal(remaining(i,r).thermal,0);
 assert(!spendResource(i,r,'radar'));assert(!spendResource(i,r,'thermal'));
 const supplies=getSupplies(i,r.supplySeed),stock={radar:supplies.filter(p=>p.kind==='radar').length,thermal:supplies.filter(p=>p.kind==='thermal').length};
 for(const p of supplies){r.floor=p.floor;assert(collectSupply(i,r,p.id));assert(!collectSupply(i,r,p.id),'A box can only be collected once');}
 assert.equal(r.shots,0);assert.equal(r.hints,0,'Collecting supplies never consumes ammo or hints');
 // Exhausting each search tool never consumes a hint or ammunition.
 for(const kind of ['radar','thermal']){for(let j=0;j<stock[kind];j++)assert(spendResource(i,r,kind));assert(!spendResource(i,r,kind));}
 assert.equal(r.hints,0);assert.equal(r.shots,0);
 for(let j=0;j<b.hints;j++)assert(spendResource(i,r,'hint'));
 assert(!spendResource(i,r,'hint'));assert.equal(r.hints,b.hints);
 const result=missionResult(i,r,counts[i]);assert.equal(result.hints,b.hints);assert.equal(result.toolsUsed,stock.radar+stock.thermal);assert.equal(result.radarUsed,stock.radar);assert.equal(result.thermalUsed,stock.thermal);
 // Resource state survives a page reload, including fractional elapsed time.
 advanceTime(r,32.75);assert(spendResource(i,r,'shot'));r.found=[1];
 const saved=restoreMission(i,counts[i],JSON.parse(JSON.stringify(r)));assert.deepEqual(saved,r);assert.equal(remaining(i,saved).ammo,b.ammo-1);
 // Time limit resolves to a loss and freezes all further spending/time.
 const timed=freshMission(i);advanceTime(timed,b.seconds+.01);assert.equal(timed.timeLeft,0);assert.equal(resolveMission(i,timed,counts[i]),'lost');assert.equal(timed.reason,'time');
 const ended=structuredClone(timed);for(const kind of ['shot','hint','radar','thermal'])assert(!spendResource(i,timed,kind));advanceTime(timed,5);assert.deepEqual(timed,ended);
 // Shooting the final target with the final round succeeds.
 const last=freshMission(i,Array.from({length:counts[i]-1},(_,id)=>id));last.shots=b.ammo-1;
 assert(spendResource(i,last,'shot'));last.found.push(counts[i]-1);assert.equal(resolveMission(i,last,counts[i]),'won');assert(!spendResource(i,last,'shot'));
 // Exact ammunition remains playable. The next miss makes victory
 // impossible, even when ammunition, hints and supplies are still left.
 const empty=freshMission(i);empty.shots=b.ammo-counts[i];
 assert.equal(resolveMission(i,empty,counts[i]),'active');
 assert(spendResource(i,empty,'shot'));resolveMission(i,empty,counts[i]);
 assert.equal(empty.status,'lost');assert.equal(empty.reason,'ammo');assert.equal(remaining(i,empty).ammo,counts[i]-1);
 for(const kind of ['shot','hint','radar','thermal'])assert(!spendResource(i,empty,kind));
 const endedAmmo=structuredClone(empty);advanceTime(empty,10);assert.deepEqual(empty,endedAmmo);
 assert(!collectSupply(i,empty,getSupplies(i,empty.supplySeed)[0].id));
 assert.deepEqual(restoreMission(i,counts[i],endedAmmo),endedAmmo);
 // A successful shot reduces both counts, keeping an exact-ammo run alive.
 const exact=freshMission(i);exact.shots=b.ammo-counts[i];
 assert(spendResource(i,exact,'shot'));exact.found.push(0);
 assert.equal(resolveMission(i,exact,counts[i]),'active');
 // Existing saves that became unwinnable under the new rule also end.
 const legacy={...freshMission(i),shots:b.ammo-counts[i]+1};
 assert.equal(restoreMission(i,counts[i],legacy).status,'lost');
 assert.deepEqual(freshMission(i,[],12345,6789),{...(i>=9&&i<=11?{swarmAmmoDiscarded:0}:{}),rulesVersion:5,supplyVersion:10,layoutSeed:i>=6?12345:0,supplySeed:i>=6?6789:0,found:[],shots:0,hints:0,timeLeft:b.seconds,items:{radar:0,thermal:0},picked:[],floor:0,status:'active',reason:null,phaseMoves:{},phaseDodges:0,jamLeft:0,swarmUsed:0,swarmParticles:[],droneUsed:0,dronePicked:[],drones:[],bombUsed:0,bombPicked:[],bombLeft:0,machineUsed:0,machinePicked:[],machineLeft:0,machineShots:0,machineHits:{},machinePrecisionCaptures:0,gravityUsed:0,gravityMoves:{},turretUsed:0,turrets:[],turretRounds:[],nukeUsed:0,nukePicked:[],nukeBlasts:[],destroyedPickups:[],missileUsed:0,missilePicked:[]});
}
const invalid=restoreMission(0,8,{rulesVersion:2,found:[-1,0,0,8,'1'],shots:-20,hints:99,timeLeft:Infinity,picked:['0-1','0-1','6-1','fake'],items:{radar:-1,thermal:99}});
assert.deepEqual(invalid.found,[0]);assert.equal(invalid.shots,0);assert.equal(invalid.hints,2);assert.equal(invalid.timeLeft,240);assert.deepEqual(invalid.items,{radar:0,thermal:1});assert(!spendResource(0,invalid,'ammo'));
assert.equal(formatTime(61.01),'01:02');assert.equal(formatTime(0),'00:00');assert.equal(formatTime(-1),'00:00');
const tower=freshMission(6,Array.from({length:24},(_,i)=>i),123,0);
tower.supplyVersion=1;assert.equal(resolveMission(6,tower,48),'active','Clearing one floor must not finish both');
const crossFloor=freshMission(6,[0,1,2]);crossFloor.floor=0;crossFloor.shots=LOADOUTS[6].ammo-44;
assert.equal(resolveMission(6,crossFloor,48),'lost','The ammo rule counts unvisited floors too');
assert(!collectSupply(6,tower,'6-5'),'No remote pickup from an inactive floor');assert(collectSupply(6,tower,'6-0'));assert(spendResource(6,tower,'radar'));assert.equal(tower.hints,0);
tower.floor=1;assert(collectSupply(6,tower,'6-5'));assert.equal(remaining(6,tower).radar,1);assert.equal(tower.timeLeft,600);assert.equal(remaining(6,tower).ammo,60);
const loaded=restoreMission(6,48,structuredClone(tower));assert.equal(loaded.floor,1);assert(!collectSupply(6,loaded,'6-5'));assert.equal(remaining(6,loaded).radar,1);
console.log('PASS: Seven budgets; zero starting tools; finite pickup inventory; duplicate and cross-floor pickup guards; hints excluded; two-floor resume; time/ammo loss and final-round win.');
