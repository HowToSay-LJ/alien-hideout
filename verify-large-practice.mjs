import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {LARGE_PRACTICE_CONFIG,createLargePracticeWorld,PRACTICE_REGIONS} from './dist/large-practice-world.js';
import {PRACTICE_CONFIG,createPracticeWorld} from './dist/practice-world.js';
import {WalkScene,Walker} from './dist/walking.js';
import {freshPractice,refillPractice,refreshPracticeTargets} from './dist/practice-state.js';
import {remaining,spendResource,advanceTime,resolveMission} from './dist/mission.js';
import {createWorld,LEVELS,disposeWorld} from './dist/world.js';
import {getSupplies} from './dist/supplies.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){}};}};}};
assert.equal(LEVELS.length,13);assert.equal(LARGE_PRACTICE_CONFIG.width*LARGE_PRACTICE_CONFIG.depth/(PRACTICE_CONFIG.width*PRACTICE_CONFIG.depth),14.4);
const large=createLargePracticeWorld(91),again=createLargePracticeWorld(91),different=createLargePracticeWorld(92),small=createPracticeWorld(91);
const points=w=>w.targets.map(a=>a.group.position.toArray());assert.equal(large.targets.length,72);assert.equal(small.targets.length,16);assert.deepEqual(points(large),points(again));assert.notDeepEqual(points(large),points(different));
assert.equal(new Set(large.targets.map(a=>a.type)).size,12);assert.equal(new Set(large.targets.map(a=>a.id)).size,72);
for(const [i,region]of PRACTICE_REGIONS.entries()){
 const visitors=large.targets.filter(a=>a.practiceRegion===i);assert.equal(visitors.length,12);assert(visitors.some(a=>a.group.position.y>3));assert(visitors.some(a=>a.group.position.y<2));
 assert(visitors.every(a=>Math.abs(a.group.position.x-region.x)<36&&Math.abs(a.group.position.z-region.z)<34));
}
const area=new WalkScene(large.group),walker=new Walker(area);assert(walker.grounded);const start=walker.position.clone();for(let i=0;i<90;i++)walker.step(1/60,1,0,0);assert(walker.position.distanceTo(start)>8);assert(walker.jump());for(let i=0;i<120;i++)walker.step(1/60,0,0,0);assert(walker.grounded);
const run=freshPractice(1,'large');for(const kind of ['radar','thermal','swarm','missile','drone','bomb','nuke','machine','turret','gravity']){for(let i=0;i<20;i++)assert(spendResource(0,run,kind));assert(!spendResource(0,run,kind));}assert(refillPractice(run));assert(Object.values(run.practiceStock).every(n=>n===20));run.found=[0,1];assert(refreshPracticeTargets(run));assert.equal(run.found.length,0);advanceTime(run,999999);assert.equal(run.timeLeft,Infinity);assert.equal(remaining(0,run).ammo,Infinity);assert.equal(resolveMission(0,run,72),'active');run.found=Array.from({length:72},(_,i)=>i);assert.equal(resolveMission(0,run,72),'won');
for(const w of [large,again,different,small])disposeWorld(w);
// Check the rendering path also uses the correct inventory layout, including
// the finale where multiple original levels are folded into one map.
for(const level of [0,6,12])for(const supplyVersion of [1,2,3,4,5,6,7,8,9,10]){
 const w=createWorld(level,0,127,undefined,{supplyVersion}),specs=getSupplies(level,127,supplyVersion);
 assert.equal(w.pickups.length,specs.length);for(const p of w.pickups){const spec=specs.find(s=>s.id===p.id);assert(spec);assert.equal(p.kind,spec.kind);if(supplyVersion>=2){assert.equal(p.primary,spec.primary);for(const key of ['swarm','missile','drone','bomb','nuke','machine','turret','gravity'])assert.equal(!!p[key],!!spec[key]);}}
 disposeWorld(w);
}
console.log('PASS: independent 14.4× arena, 6 distinct populated regions, 72 seeded visitors/12 species, rooftop and ground targets, walking/jumping, 10×20 skills/refill/refresh, unlimited time/ammo and unchanged 13 campaign maps; rendered pickups match both legacy and balanced inventories.');
