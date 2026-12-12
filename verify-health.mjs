import assert from 'node:assert/strict';
import {freshMission,restoreMission,rifleAmmo,noteThirdHit,finishPrecisionHit,spendRifle,refundRifle,ammoMargin,missionResult,resolveMission,LOADOUTS} from './dist/mission.js';
import {types,visitorHealth,hitVisitor,rifleDamage} from './dist/forge-state.js';
import {FINALE_COUNTS,enterFinaleFloor} from './dist/finale.js';
for(let i=0;i<=12;i++){
 const r=freshMission(i);
 assert.equal(rifleAmmo(i,r,false),LOADOUTS[i].ammo);
 assert.equal(rifleAmmo(i,r,true),LOADOUTS[i].ammo*10);
}
assert.equal(rifleDamage(false),100);
assert.equal(rifleDamage(true),10);
for(const [kind,hp] of Object.entries({sword:68,great:30,spear:88,orbit:82})){
 const r=freshMission(0);
 assert.equal(visitorHealth(r,0),100);
 assert.equal(hitVisitor(r,0,types[kind].power),hp);
 assert.equal(hitVisitor(r,0,10),hp-10);
 assert.equal(visitorHealth(restoreMission(0,8,r),0),hp-10);
 assert.equal(hitVisitor(r,0,100),0);
}
let run=freshMission(0);
for(let i=1;i<=10;i++){
 assert(spendRifle(0,run,true));refundRifle(run,true);assert.equal(rifleAmmo(0,run,true),161-i);
 assert(spendRifle(0,run,true));
 assert.equal(hitVisitor(run,0,10),100-i*10);
 if(i===10)run.found.push(0);
 run=restoreMission(0,8,JSON.parse(JSON.stringify(run)));
 assert.equal(rifleAmmo(0,run,true),160-i);
 assert.equal(rifleAmmo(0,run,false),15);
 assert.equal(visitorHealth(run,0),100-i*10);
 assert.equal(missionResult(0,run,8).shots,i);
}
assert(spendRifle(0,run,true));assert(spendRifle(0,run,false));
assert.equal(rifleAmmo(0,run,true),139);assert.equal(rifleAmmo(0,run,false),13);
assert.equal(missionResult(0,run,8).shots,12);
for(let i=9;i<=11;i++){
 const total=LOADOUTS[i].ammo;
 let r=freshMission(i);
 for(let j=0;j<10;j++)for(let id=0;id<total;id++){
   assert(spendRifle(i,r,true));
   if(hitVisitor(r,id,10)===0){delete r.thirdHits[id];r.found.push(id);}else noteThirdHit(r,id);
   const won=id===total-1&&j===9;
   assert.equal(ammoMargin(i,r,total),0);
   assert.equal(resolveMission(i,r,total),won?'won':'active');
   r=restoreMission(i,total,JSON.parse(JSON.stringify(r)));
   assert.equal(r.status,won?'won':'active');
 }
 assert.equal(rifleAmmo(i,r,true),0);
 assert.equal(missionResult(i,r,total).shots,total*10);
 const miss=freshMission(i);spendRifle(i,miss,true);assert.equal(resolveMission(i,miss,total),'lost');
}
let mixed=freshMission(9);
for(let i=0;i<12;i++){
 spendRifle(9,mixed,true);hitVisitor(mixed,i,10);noteThirdHit(mixed,i);
}
mixed=restoreMission(9,12,JSON.parse(JSON.stringify(mixed)));
assert.equal(ammoMargin(9,mixed,12),0);
assert(spendRifle(9,mixed,false));
finishPrecisionHit(mixed,0);mixed.found.push(0);delete mixed.meleeDamage[0];
assert.equal(rifleAmmo(9,mixed,true),99);
assert.equal(ammoMargin(9,mixed,12),0);
assert.equal(missionResult(9,mixed,12).shots,13);
const cleared=FINALE_COUNTS.slice(0,9).reduce((a,b)=>a+b);
const finale=freshMission(12,Array.from({length:cleared},(_,i)=>i));
spendRifle(12,finale,true);
assert(enterFinaleFloor(finale,9,LOADOUTS[12].ammo));
assert.equal(rifleAmmo(12,finale,true),350);
assert.equal(rifleAmmo(12,finale,false),35);
console.log('HP OK: 100 / 10, four melee types, all 13 maps, switches, storage, refunds, 540 precision hits, finale');
