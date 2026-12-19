import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {WalkScene} from './dist/walking.js';
import {activeSkills,battlePower,countDefeats,starter,kitStats,kitCost,skills,validKit,canCast,manaLeft,slots,moveSpeed,skillPage} from './dist/jiang-kit.js';
import {chooseAttack,walkGround,planAttack,targetsNear,stepCompanion,companionWalker} from './dist/jiang-combat.js';
import {currentItem,stats,performanceScore,beginTest,press} from './dist/forge-state.js';
import {finishForge,readForgeWallet,useJiang} from './dist/forge-store.js';
import {WALLET} from './dist/save-store.js';
import {freshMission,restoreMission} from './dist/mission.js';
import {jiangView} from './dist/jiang-view.js';
import {createJiang} from './dist/forge-jiang.js';

const p={...starter(),power:15,mana:15,skills:['shot0','blast5','wave5'],control:true};
assert.equal(kitCost(p),100);
assert(validKit(p,100));
assert(!validKit(p,99));
for(const bad of [{life:1},{control:42},{skills:['bad']},{skills:['shot0','shot0']},{skills:['blast0','wave0','shot0','invalid']}]){
 assert(!validKit({...p,...bad},100));
}
assert.equal(stats('jiang',starter()).life,1000);
for(const k of slots)for(const n of [5,15,30]){
 const v={...starter(),[k]:n};
 assert(validKit(v,n));assert.notEqual(kitStats(v)[k],kitStats(starter())[k]);
}
globalThis.localStorage={ [WALLET]:JSON.stringify({coins:42,forgeMaterials:{prism:1}}),getItem(k){return this[k]??null},setItem(k,v){this[k]=String(v)} };
Object.defineProperty(globalThis.navigator,'locks',{value:{request:async(k,fn)=>fn()}});
const draft={id:'test',kind:'jiang',points:p,ms:3800,errors:0};
const test=beginTest('jiang',0);
for(const answer of test.targets.slice(0,9))press(test,answer,3000);
assert.equal(press(test,test.targets[9],4000).result.points,500);
assert.equal(performanceScore(4501,1,'jiang').points,493);
assert.equal(performanceScore(4000,100,'jiang').points,100);
assert.equal(performanceScore(250000,0,'jiang').points,100);
const top={...starter(),...Object.fromEntries(slots.map(k=>[k,30])),control:true,skills:['blast5','shot5','wave5']};
assert.equal(kitCost(top),275);
assert(validKit(top,performanceScore(5000,1,'jiang').points));
await assert.rejects(finishForge(draft),/材料不足/);
const save=readForgeWallet();save.forgeMaterials.prism=2;localStorage.setItem(WALLET,JSON.stringify(save));
await assert.rejects(finishForge({...draft,errors:100,points:{...p,life:5}}),/预算/);
assert.equal(readForgeWallet().forgeMaterials.prism,2);
const item=await finishForge(draft);
assert.equal(item.budget,500);
assert.equal(item.durability,1000);assert.equal(readForgeWallet().forgeMaterials.prism,0);
assert.equal(readForgeWallet().coins,42);
const origin=new T.Vector3();
const targets=Array.from({length:25},(_,id)=>{
 const group=new T.Group();group.position.z=-(id+1);
 return {group,id,floor:id===24?1:0,focus:new T.Vector3(),found:id===23,phaseUntil:id===22?1:0};
});
const choices=targetsNear({targets},0,origin);
assert.equal(choices.length,22);
const scene=new T.Scene(),view=jiangView(scene);
assert.equal(Object.keys(skills).length,40);
for(const s of Object.values(skills)){
 const cast=planAttack(item,origin,choices,s.id);
 if(s.passive){assert.equal(cast,null);continue;}
 if(s.duration){assert(cast.buff);view.pulse(cast,origin);continue;}
 if(s.id==='ruin'){
   assert.equal(cast.hits.length,choices.length);
   view.pulse(cast,origin);view.pose(origin,0,3,true,.1,false);
   assert.equal(scene.children[0].children.find(o=>o.isLineSegments).geometry.drawRange.count,44);
   continue;
 }
 assert(cast.hits.length>0&&cast.hits.length<=s.limit);
 assert(cast.hits.every(h=>h.damage===Math.round(item.power*s.power/100)));
 assert.equal(new Set(cast.hits.map(x=>x.a.id)).size,cast.hits.length);
 if(s.type!=='shot')assert(cast.hits.length>1);
 view.pulse(cast,origin);view.pose(origin,0,3,true,.1,false);
}
view.hide();
assert.equal(chooseAttack(item,origin,choices,()=>false,true).type,'basic');
assert.equal(chooseAttack(item,origin,[],()=>true,true,()=>0),null);
const hidden=choices.map(t=>({...t,hidden:true}));
const blind=chooseAttack(item,origin,hidden,()=>true,true,()=>.39);
assert(blind.blind);assert.equal(blind.id,'blast5');assert.equal(blind.hits.length,16);
assert.equal(chooseAttack(item,origin,hidden,()=>true,true,()=>.4),null);
assert.equal(chooseAttack(item,origin,hidden,()=>false,true,()=>0),null);
assert.equal(chooseAttack(item,origin,hidden,()=>true,false,()=>0),null);
for(const skill of ['wave2','swarm2','blast1']){
 const configured={...item,points:{...item.points,skills:[skill]}};
 const probe=chooseAttack(configured,origin,hidden,()=>true,true,()=>0);
 assert(probe.blind&&probe.id===skill&&probe.hits.length>1);
}
const allIds=Object.keys(skills),multi={...starter(),skills:allIds.slice(0,24),control:true};
assert(validKit(multi,500));
assert(!validKit(multi,kitCost(multi)-1));
assert(validKit({...starter(),skills:allIds},1000));
const activeIds=activeSkills({skills:allIds});
assert.equal(activeIds.length,39);
const groups=Array.from({length:13},(_,n)=>skillPage(activeIds,n).list);
assert.deepEqual(groups.flat(),activeIds);
assert.equal(skillPage(activeIds,-1).page,12);
assert.equal(skillPage(activeIds,13).page,0);
assert.deepEqual(skillPage(allIds.slice(0,4),1).list,[allIds[3]]);
assert.equal(chooseAttack({...item,points:multi},origin,choices,()=>true,false,()=>0,3).id,multi.skills[3]);
assert.equal(chooseAttack({...item,points:multi},origin,choices,k=>k===multi.skills[16],false).id,multi.skills[16]);
assert.equal(moveSpeed(starter()),3);
assert.equal(moveSpeed({...p,stride:30}),4.5);
const root=new T.Group(),flat=new T.Mesh(new T.BoxGeometry(80,2,80));flat.position.y=-1;root.add(flat);
for(const wall of [false,true]){
 if(wall){const o=new T.Mesh(new T.BoxGeometry(6,6,.3));o.position.set(0,2,-4);root.add(o);}
 const area=new WalkScene(root);
 for(const fps of [20,30,60,120]){
   const pos=origin.clone();
   for(let i=0;i<fps*3;i++){
     const d=walkGround(area,pos,0,3/fps,true);
     assert(Math.abs(d-3/fps)<1e-6);
     assert(pos.y===0&&area.clear(pos.x,pos.z,pos.y));
     if(!wall)assert(Math.abs(pos.z+3*(i+1)/fps)<1e-6);
   }
   if(wall)assert(pos.z< -4);
 }
}
const yes=()=>true;
const real=Date.now;let now=10000;Date.now=()=>now;
assert.equal(await useJiang('test','blast5',()=>false),null);
assert.equal(await useJiang('test','chain3',yes),null);
const controlled=await useJiang('test','control',yes);
assert.equal(controlled.durability,1000);
assert.equal(manaLeft(controlled),190);
const cast=await useJiang('test','blast5',yes);
assert.equal(cast.durability,999);assert.equal(manaLeft(cast),152);
assert.equal(await useJiang('test','blast5',yes),null);
now+=1000;
assert.equal(manaLeft(cast),157);assert(!canCast(cast,'blast5'));
const normal=await useJiang('test',null,yes);assert.equal(normal.durability,998);assert.equal(manaLeft(normal),157);
now+=10000;assert.equal(manaLeft(normal),200);
const saved=readForgeWallet(),last=currentItem(saved);
last.durability=1;last.energy=0;last.manaAt=now;
localStorage.setItem(WALLET,JSON.stringify(saved));
assert.equal(await useJiang('test','blast5',yes),null);
assert.equal(await useJiang('test','control',yes),null);
const final=await useJiang('test',null,yes);assert(final.broken);
assert.equal(currentItem(readForgeWallet()),null);
assert.equal(readForgeWallet().forge.items.length,0);
Date.now=real;
const wallet=readForgeWallet();
wallet.forgeMaterials.prism=2;
localStorage.setItem(WALLET,JSON.stringify(wallet));
const companion=await finishForge({...draft,id:'many',points:multi});
assert.deepEqual(currentItem(readForgeWallet()).points.skills,multi.skills);
const lastSkill=multi.skills.at(-1);
assert.equal((await useJiang(companion.id,lastSkill,yes)).durability,999);
const hud={},stage=new T.Scene(),camera=new T.PerspectiveCamera();
globalThis.document={createElement:()=>hud,getElementById:()=>({append(){}})};
const terrain=new T.Group();terrain.add(flat.clone());
const player={scene:new WalkScene(terrain),position:origin.clone()};
const state={player,mission:{},world:{targets:[]},yaw:0,keys:new Set(),floor:0,ok:true,playing:true};
let impacts=0;
const actor=createJiang(stage,camera,()=>({...state,item:currentItem(readForgeWallet())}),()=>{},()=>impacts++,()=>{},()=>{});
const key=code=>actor.key({code,target:{},preventDefault(){},stopImmediatePropagation(){}});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
Date.now=()=>now+10000000000000;
actor.toggle();key('KeyU');await flush();
assert(actor.controlled());
const hero=stage.children[0].children[0],start=hero.position.clone();
state.keys.add('w');
for(let n=0;n<60;n++)actor.frame(1/60);
assert(Math.abs(hero.position.distanceTo(start)-3)<1e-6);
state.keys.clear();
const stopped=hero.position.clone();
actor.frame(1/30);assert(hero.position.equals(stopped));
const beforeJump=currentItem(readForgeWallet());
key('Space');
let apex=0;
for(let i=0;i<60;i++){
 if(i===16)key('Space');
 actor.frame(1/60);apex=Math.max(apex,hero.position.y-stopped.y);
}
assert(apex>1.1&&apex<1.3);
assert(hero.position.distanceTo(stopped)<1e-6);
assert.deepEqual(currentItem(readForgeWallet()),beforeJump);
assert(player.position.equals(origin));
state.keys.add('w');key('Space');
for(let i=0;i<60;i++)actor.frame(1/60);
state.keys.clear();
assert(Math.abs(hero.position.z-stopped.z+3)<1e-6);
assert.equal(hero.position.y,0);
stopped.copy(hero.position);
key('BracketRight');actor.frame(.01);
assert(hud.textContent.includes('2 / 8')&&hud.textContent.includes(skills[multi.skills[3]].name));
const enemy=new T.Group();enemy.position.copy(stopped).add(new T.Vector3(0,1,-8));
state.world.targets.push({group:enemy,focus:new T.Vector3(),id:1,floor:0});
key('KeyZ');await flush();
assert.equal(impacts,1);assert(currentItem(readForgeWallet()).cooldowns[multi.skills[3]]>Date.now());
key('BracketLeft');actor.frame(.01);assert(hud.textContent.includes('1 / 8'));
key('KeyU');await flush();
assert(!actor.controlled());actor.frame(.05);
assert(Math.abs(hero.position.distanceTo(stopped)-.15)<1e-6);
actor.clear();Date.now=real;
for(const height of [.85,3]){
 const course=new T.Group();
 course.add(flat.clone());
 const obstacle=new T.Mesh(new T.BoxGeometry(20,height,.9));
 obstacle.position.set(0,height/2,-2);course.add(obstacle);
 const area=new WalkScene(course);
 const jumper=companionWalker({position:origin,scene:area},0,3);
 jumper.position.copy(origin);
 let top=0;
 for(let i=0;i<120;i++){
   stepCompanion(jumper,0,1/60,true);
   top=Math.max(top,jumper.position.y);
   if(height===3)assert(jumper.position.z>=-1.251);
 }
 assert(jumper.grounded);
 if(height<1){assert(top>1.1);assert(jumper.position.z< -5.9);assert.equal(jumper.position.y,0);}
 else{assert.equal(top,0);assert(jumper.position.z> -1.55);}
}
console.log('PASS standing jump, no mid-air jumps, moving jump, automatic vault, tall wall and landing');
console.log('PASS unlimited skills, save, live paging and casting, continuous 3 m/s, stop and auto pursuit, 40 skills, blind fire, control, mana and cap');
const exclusive={...starter(),skills:['valor','ruin','copies','surge']};
assert.equal(kitCost(exclusive),100);assert(validKit(exclusive,100));
assert.deepEqual(activeSkills(exclusive),['ruin','copies','surge']);
const trial=readForgeWallet();trial.forgeMaterials.prism=2;localStorage.setItem(WALLET,JSON.stringify(trial));
const star=await finishForge({...draft,id:'unique1',points:exclusive,errors:100});
const wide=Array.from({length:103},(_,i)=>({a:{id:i},point:new T.Vector3(0,0,i+1),d:i+1,hidden:true}));
const field=planAttack(star,origin,wide,'ruin');
assert.equal(field.hits.length,100);
assert(field.hits.every(h=>h.damage===80&&h.a.id<100));
view.pulse(field,origin);
const run=freshMission(0);run.found=[1,2,3];countDefeats(run,star,3);
assert.equal(battlePower(star,run),46);
assert.equal(battlePower(star,restoreMission(0,8,JSON.parse(JSON.stringify(run)))),46);
assert.equal(battlePower(star,freshMission(0)),40);
assert.equal(battlePower(item,run),item.power);
now=100000;Date.now=()=>now;
const current=()=>currentItem(readForgeWallet());
const auto=()=>chooseAttack(current(),origin,choices,k=>canCast(current(),k),false).id;
assert.equal(auto(),'surge');
assert.equal(await useJiang(star.id,'valor',yes),null);
const charged=await useJiang(star.id,'surge',yes);
assert.equal(charged.freeUntil,now+10000);assert.equal(charged.energy,80);
assert.equal(auto(),'copies');
const multiplied=await useJiang(star.id,'copies',yes);
assert.equal(multiplied.copiesUntil,now+20000);
assert.equal(multiplied.durability,1000);
assert.equal(multiplied.energy,80);
assert.equal(auto(),'ruin');
assert.equal((await useJiang(star.id,'ruin',yes)).durability,999);
assert.equal(current().energy,80);
assert.equal(await useJiang(star.id,'ruin',yes),null);
const duplicateScene=new T.Scene();
let volleys=[];
const copiesTest=createJiang(duplicateScene,camera,()=>({...state,item:current()}),()=>{},(it,hits)=>volleys.push(hits),()=>{},()=>{});
copiesTest.toggle();copiesTest.frame(.01);
assert.equal(duplicateScene.children.filter(g=>g.visible).length,6);
assert.equal(volleys.length,1);assert.equal(volleys[0][0].damage,5*star.power);
copiesTest.frame(.01);assert.equal(volleys.length,1);
now+=20001;copiesTest.frame(.01);
assert.equal(duplicateScene.children.filter(g=>g.visible).length,1);
copiesTest.clear();
assert.equal((await useJiang(star.id,'ruin',yes)).energy,40);
assert.equal(current().durability,998);
Date.now=real;
console.log('PASS five copies, 10s free casting, 100m domain, cooldown, stacking, restore and restart');
