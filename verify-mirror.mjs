import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {emptyPoints,stats,addPoints,tunable,currentItem,hitVisitor,visitorHealth,types} from './dist/forge-state.js';
import {finishForge,readForgeWallet,useMirror,equipItem} from './dist/forge-store.js';
import {planMirrors,crewSize,splitMirrors,mirrorView} from './dist/forge-mirror.js';
import {makeRelic,visitorsInReach} from './dist/forge-play.js';
import {WALLET} from './dist/save-store.js';
import {newWallet} from './dist/armory-state.js';
import {freshMission,restoreMission,recordSwarmCapture} from './dist/mission.js';
import {createWorld,disposeWorld,LEVELS} from './dist/world.js';
import {setWorldFloor} from './dist/citadel.js';
import {readFileSync} from 'node:fs';
const points=emptyPoints('mirror');
assert.deepEqual(stats('mirror',points),{power:2,speed:1,life:150,copies:2});
assert.deepEqual(tunable('mirror'),['power','speed','life','copies']);
for(const k of tunable('mirror'))assert.equal(addPoints(points,k,25,100),25);
assert.deepEqual(stats('mirror',points),{power:27,speed:1.25,life:375,copies:27});
globalThis.localStorage={[WALLET]:JSON.stringify({...newWallet(),coins:123456,forgeMaterials:{wood:80,iron:160,steel:48,prism:16}}),getItem(k){return this[k]??null},setItem(k,v){this[k]=v}};
Object.defineProperty(globalThis.navigator,'locks',{value:{request:async(k,fn)=>fn()}});
const item=await finishForge({id:'m1',kind:'mirror',ms:4000,errors:0,points:{...emptyPoints('mirror'),life:100}});
assert.equal(item.durability,1050);
const run=freshMission(0),eye=new T.Vector3(),scene=new T.Scene(),cam=new T.PerspectiveCamera();
const targets=Array.from({length:7},(_,id)=>{
 const group=new T.Group();group.position.set(0,0,1+id);
 return {id,group,focus:new T.Vector3(),floor:id===6?1:0};
});
targets[5].phaseUntil=99;targets[4].group.visible=false;
const plan=live=>planMirrors(live,targets,run,eye);
assert.deepEqual(visitorsInReach({targets},{eye},cam,0,item),[]);
assert(makeRelic('mirror').children.length>=4);
assert.equal(await useMirror(item.id,()=>false,plan),null);
assert.equal(currentItem(readForgeWallet()).durability,1050);
assert.equal(plan(item).count,1);
assert.equal(types.mirror.name,'镜像剑');
const mirrors=mirrorView(scene,makeRelic('mirror'));
async function step(n){
 const {item:live,hits}=await useMirror(item.id,()=>true,plan);
 assert.equal(hits.reduce((v,h)=>v+h.attacks,0),n);
 mirrors.pulse(hits,eye);mirrors.frame(.1,1,eye,crewSize(run,item));
 assert.equal(scene.children[0].children[0].count,crewSize(run,item));
 assert(scene.children[0].children.length>20);
 let captures=0;
 for(const {a,damage} of hits){
   if(!hitVisitor(run,a.id,damage)){
     assert(recordSwarmCapture(0,run,a.id));a.found=true;captures++;
   }
 }
 splitMirrors(run,live,captures);
 return live;
}
for(let i=0;i<49;i++)await step(1);
assert.equal(crewSize(run,item),0);assert.equal(visitorHealth(run,0),2);
await step(1);
assert.equal(crewSize(run,item),2);
hitVisitor(run,2,98);
await step(3);
assert.equal(crewSize(run,item),4);
assert.equal(visitorHealth(run,1),98);
assert.equal(currentItem(readForgeWallet()).durability,999);
const restored=restoreMission(0,targets.length,JSON.parse(JSON.stringify(run)));
assert.equal(crewSize(restored,item),4);assert.equal(crewSize(restored,{id:'other'}),0);
assert.deepEqual(restored.mirrorSwings[item.id],[1,1]);
await step(5);
assert.equal(visitorHealth(run,1),92);
assert.equal(visitorHealth(run,3),94);
hitVisitor(run,1,90);hitVisitor(run,3,92);
await step(2);
assert.equal(crewSize(run,item),8);
assert.equal(plan(item).count,0);
assert.equal(await useMirror(item.id,()=>true,plan),null);
assert.equal(currentItem(readForgeWallet()).durability,997);
assert.deepEqual(run.mirrorSwings[item.id],[3,2,1,1]);
// Two copies hit independently. Ten combined swings must not cost a point.
let trial=freshMission(0,[0]);
splitMirrors(trial,item,1);
const training=targets.slice(1,2).map(a=>({...a,found:false}));
const attack=()=>useMirror(item.id,()=>true,live=>planMirrors(live,training,trial,eye));
for(let i=1;i<=9;i++){
 const result=await attack();
 assert.equal(result.hits[0].attacks,3);
 assert.equal(result.item.durability,997-i);
}
trial=restoreMission(0,targets.length,JSON.parse(JSON.stringify(trial)));
assert.deepEqual(trial.mirrorSwings[item.id],[9,9]);
assert.equal((await attack()).item.durability,985);
assert.deepEqual(trial.mirrorSwings[item.id],[0,0]);
assert.equal((await attack()).item.durability,984);
// Stagger the two counters by letting only one copy swing.
hitVisitor(trial,1,96);
assert.equal((await attack()).hits[0].attacks,2);
assert.deepEqual(trial.mirrorSwings[item.id],[2,1]);
delete trial.meleeDamage[1];
for(let i=0;i<7;i++)await attack();
assert.deepEqual(trial.mirrorSwings[item.id],[9,8]);
assert.equal((await attack()).item.durability,974);
assert.deepEqual(trial.mirrorSwings[item.id],[0,9]);
assert.equal((await attack()).item.durability,972);
assert.deepEqual(trial.mirrorSwings[item.id],[1,0]);
run.floor=1;
const w=readForgeWallet();currentItem(w).durability=2;localStorage.setItem(WALLET,JSON.stringify(w));
assert.equal(plan(currentItem(w)).count,9);
run.mirrorSwings[item.id][0]=9;
assert((await step(2)).broken);
assert.equal(run.mirrorSwings[item.id],undefined);
assert.equal(visitorHealth(run,6),96);assert.equal(crewSize(run,item),0);
assert.equal(currentItem(readForgeWallet()),null);assert.equal(readForgeWallet().coins,123456);
mirrors.clear();assert(!scene.children[0].visible);
const ctx=new Proxy({},{get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
let floors=0;
for(let level=0;level<LEVELS.length;level++){
 const world=createWorld(level,1234,5678);
 for(let floor=0;floor<(world.floors?.length||1);floor++){
   if(world.floors)setWorldFloor(world,floor);
   const {hits}=planMirrors(item,world.targets,{floor},eye);
   if(world.targets.some(a=>a.floor===floor))assert(hits.length===1,'no target '+level+'/'+floor);
   floors++;
 }
 disposeWorld(world);
}
console.log('Mirror OK: upgrades, automatic hits, chained splits, wear, no overkill, save, final hit, '+floors+' floors');
import vm from 'node:vm';
const source=readFileSync('./dist/game.js','utf8');
const take=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const noop=()=>{},fail=msg=>{if(msg.includes('未完成'))throw Error(msg)};
const state=freshMission(0),enemies=targets.slice(0,4);
for(const a of enemies)a.found=false;
const necklace=await finishForge({id:'m2',kind:'mirror',ms:4000,errors:0,points:{power:48,life:52,copies:0,speed:0}});
const context={dragonFX:null,hitPower:v=>v,level:0,walker:{eye},world:{targets:enemies},run:state,carriedBlade:necklace,
 mode:'play',exploring:()=>true,usingBlade:true,scoped:false,controlledTurret:false,placingTurret:false,
 placingGravity:false,placingNuke:false,placingDrone:false,placingSwarm:false,missileSystem:{active:false},
 modal:null,walkPaused:false,document:{hidden:false},shopShotPending:false,stopMachineFire:noop,setScope:noop,
 mirrors,explorer:{swing:noop},yaw:0,performance,armory:{activate:noop},updateResources:noop,toast:fail,types,planMirrors,useMirror,splitMirrors,crewSize,
 hasMarketService:()=>false,tryPhaseDodge:()=>false,hitVisitor,visitorHealth,recordSwarmCapture,
 jammerPulse:()=>false,found:a=>a.found=true,burst:noop,gameAudio:{hit:noop},showHealth:noop,
 updateProgress:noop,resolveMission:noop,persist:noop};
const {seekMirrors:seek,forgeKeys:keys}=vm.runInNewContext(
 take('function usingForgeWeapon','let healthTimeout')+take('function damageRow','const ammoScale')+
 take('function attackAllowed','function stepBlade')+take('function resolveForgeHits','function updateRain')+
 '({seekMirrors,forgeKeys})',context);
const toggle=()=>keys({code:'KeyJ',target:{}});
await seek(.01);assert.equal(visitorHealth(state,0),50);
toggle();await seek(5);assert.equal(visitorHealth(state,0),50);
toggle();await seek(.5);assert.equal(visitorHealth(state,0),50);
await seek(.5);assert.equal(crewSize(state,necklace),2);
context.walkPaused=true;await seek(4);assert.equal(visitorHealth(state,1),100);
context.walkPaused=false;await seek(1);assert.equal(visitorHealth(state,1),50);
await seek(1);assert.equal(crewSize(state,necklace),8);
assert.equal(currentItem(readForgeWallet()).durability,necklace.life-4);
console.log('Automatic exploration, J pause/resume, cooldown, shared durability and 2→8 splits OK');
