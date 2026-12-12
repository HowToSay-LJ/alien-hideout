import assert from 'node:assert/strict';
import {createWorld,disposeWorld} from './dist/world.js';
import {tryJammerPulse,JAM_CHANCE,JAM_SECONDS} from './dist/jamming.js';
import {freshMission,restoreMission,spendResource,advanceTime,remaining,collectSupply,resolveMission} from './dist/mission.js';
import {getSupplies} from './dist/supplies.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
assert.equal(JAM_CHANCE,.4);assert.equal(JAM_SECONDS,60);
for(let level=0;level<13;level++){
 const w=createWorld(level,123,456),aliens=w.targets.filter(a=>a.jammer);
 if(level<8)assert.equal(aliens.length,0);else if(level<12)assert.equal(aliens.length,3);else{assert(aliens.length>3);assert(aliens.every(a=>a.floor>=8));}
 for(const a of aliens){assert(!a.phase);assert(a.signalStar.position.y>a.height);assert(a.signalStar.material.emissiveIntensity>0);assert(a.signalStar.userData.alien===a);assert(a.parts.filter(p=>!p.userData.signalStar).every(p=>p.material===a.skin));}
 console.log(JSON.stringify({level:level+1,jammers:aliens.length}));disposeWorld(w);
}
const a={jammer:true,found:false},run=freshMission(8,[],123,456);run.floor=0;
for(const p of getSupplies(8,456).filter(p=>p.floor===0)){assert(collectSupply(8,run,p.id));}
const before=remaining(8,run);assert(before.hints>0&&before.radar>0&&before.thermal>0);
assert(!tryJammerPulse(run,a,()=>.4));assert.equal(run.jamLeft,0);assert(tryJammerPulse(run,a,()=>.399999));assert.equal(run.jamLeft,60);
for(const kind of ['hint','radar','thermal'])assert(!spendResource(8,run,kind));assert.deepEqual(remaining(8,run),before);assert(spendResource(8,run,'shot'));
advanceTime(run,17.25);assert.equal(run.jamLeft,42.75);run.floor=1;assert.deepEqual(restoreMission(8,90,structuredClone(run)),run);
const box=getSupplies(8,456).find(p=>p.floor===1);assert(collectSupply(8,run,box.id));assert.equal(run.jamLeft,42.75);
assert(!tryJammerPulse(run,{...a,found:true},()=>0));assert(!tryJammerPulse(run,{jammer:false},()=>0));assert(tryJammerPulse(run,a,()=>0));assert.equal(run.jamLeft,60,'Refresh instead of stacking');
advanceTime(run,59.9);assert(run.jamLeft>0);assert(!spendResource(8,run,'thermal'));advanceTime(run,.1);assert.equal(run.jamLeft,0);for(const kind of ['hint','radar','thermal'])assert(spendResource(8,run,kind));
assert.equal(run.hints,1);assert.equal(run.items.radar,1);assert.equal(run.items.thermal,1);
const lost={...run,status:'lost',jamLeft:38};advanceTime(lost,10);assert.equal(lost.jamLeft,38);assert(!tryJammerPulse(lost,a,()=>0));
const exact=freshMission(9,Array.from({length:11},(_,i)=>i));exact.shots=11;assert(spendResource(9,exact,'shot'));assert(tryJammerPulse(exact,a,()=>0));exact.found.push(11);assert.equal(resolveMission(9,exact,12),'won');
for(const value of [undefined,NaN,Infinity,-5,200]){const s=restoreMission(8,90,{...freshMission(8),jamLeft:value});assert(s.jamLeft>=0&&s.jamLeft<=60);}
console.log('PASS: after-map-8 spawn gate, max 3 except finale, glowing stars, exact 40% boundary, all three resource gates, 60-second release, save/travel, refresh without stacking, pickups/shots and last-round victory.');
