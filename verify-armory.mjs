import assert from 'node:assert/strict';
import {applyArmory, armed, newWallet, WEAPONS, BASIC_SHOT_INTERVAL, CHARGE_MS, chargeRadius} from './dist/armory-state.js';
import {armoryTargets, nearestVisitor} from './dist/armory-targets.js';
import {ELITE_WEAPONS, SUPER_WEAPONS, FUSION_WEAPONS, eliteShot, recoveredTime, salvageCrates} from './dist/elite-weapons.js';
import {advanceLesson,activeLesson,LESSONS} from './dist/star-academy.js';
import {directCruisers} from './dist/mobile-fields.js';
import {weaponReturnPlan} from './dist/armory-state.js';
import {FIELD_WEAPONS,advanceFields,clockFieldLeft,deployField,fireMirrors,refundsMiss,restoreFields,lensTarget,starThreadLines,starThreadVictims} from './dist/field-weapons.js';
import {hopperPosition} from './dist/split-hoppers.js';
import {SERVICE_USES} from './dist/star-market.js';

{
 const wallet=newWallet(),all=Object.keys(SERVICE_USES);
 wallet.marketServices=Object.fromEntries(all.map(id=>[id,true]));
 assert.ok(applyArmory(wallet,{type:'upgradeWallet'}));
 assert.deepEqual(wallet.marketServices,SERVICE_USES);
 for(let i=1;i<=4;i++){
  const runId='mission-'+i,enter={type:'startMarketServices',runId,official:true};
  assert.equal(!!applyArmory(wallet,enter),i<=3);
  assert.equal(applyArmory(wallet,enter),false);
  assert.deepEqual(wallet.marketRuns[runId]??[],all.filter(id=>SERVICE_USES[id]>=i));
  for(const id of all)assert.equal(wallet.marketServices[id]??0,Math.max(0,SERVICE_USES[id]-i));
 }
 wallet.marketCoins={flare:12};
 assert.ok(applyArmory(wallet,{type:'marketBuy',shop:'flare',id:'rescue'}));
 assert.equal(applyArmory(wallet,{type:'startMarketServices',runId:'mission-1'}),false);
 assert.equal(wallet.marketServices.rescue,1);
 assert.ok(applyArmory(wallet,{type:'startMarketServices',runId:'mission-5'}));
 assert.deepEqual(wallet.marketRuns['mission-5'],['rescue']);
}
import {tryJammerPulse} from './dist/jamming.js';
{
 const old=newWallet();old.marketCoins={climbing:5};old.marketServices={wallGrip:1,fastClimb:2};
 assert.ok(applyArmory(old,{type:'upgradeWallet'}));assert.equal(old.marketCoins.climbing,8);
 assert.equal(applyArmory(old,{type:'upgradeWallet'}),false);
 assert.deepEqual(old.marketServices,{fastClimb:2});
 assert.equal(applyArmory(old,{type:'marketBuy',shop:'climbing',id:'wallGrip'}),false);
}
{
 const bag=newWallet();bag.coins=2;
 assert.ok(applyArmory(bag,{type:'marketExchange',shop:'bounty',amount:1}));
 assert.ok(applyArmory(bag,{type:'marketBuy',shop:'bounty',id:'firstPay'}));
 for(let i=0;i<3;i++){
  const runId='first-'+i;
  assert.ok(applyArmory(bag,{type:'startMarketServices',runId}));
  assert.equal(applyArmory(bag,{type:'captures',runId,ids:[0]}).coins,2);
  assert.equal(applyArmory(bag,{type:'captures',runId,ids:[0]}),null);
 }
 assert.equal(bag.coins,6);assert.equal(bag.marketCoins.bounty,0);
 for(const assigned of [0,2,3,5,6]){
  const old=newWallet();delete old.firstPayPrice;
  old.marketCoins={bounty:3};old.marketServices={firstPay:(3-assigned%3)%3||(!assigned?3:0)};
  old.marketRuns=Object.fromEntries(Array.from({length:assigned},(_,i)=>['old-'+i,['firstPay']]));
  const expected=3+Math.max(1,Math.ceil(assigned/3));
  assert.ok(applyArmory(old,{type:'upgradeWallet'}));assert.equal(old.marketCoins.bounty,expected);
  assert.equal(applyArmory(old,{type:'upgradeWallet'}),false);assert.equal(old.marketCoins.bounty,expected);
 }
}
{
 const bag=newWallet();bag.marketRuns={contract:['bountyPay']};
 const claim=(runId,ids)=>applyArmory(bag,{type:'captures',runId,ids});
 assert.equal(claim('contract',[0,1,2,3]).coins,0);
 assert.equal(claim('contract',[0,1,2,3,4]).coins,1);
 assert.equal(claim('contract',[0,1,2,3,4]),null);
 assert.equal(claim('other',[0,1,2,3,4]).coins,1);
 assert.equal(claim('contract',[5,6,7,8,9]).coins,1);
 bag.marketRuns.newJob=['firstPay','clearPay'];
 assert.equal(claim('newJob',[0]).coins,2);
 assert.equal(claim('newJob',[0]),null);
 const win={type:'win',level:0,runId:'newJob'};
 assert.equal(applyArmory(bag,win).coins,8);
 const balance=bag.coins;applyArmory(bag,win);assert.equal(bag.coins,balance);
}
import {tryPhaseDodge} from './dist/hiding.js';
import {Vector3, Group, PerspectiveCamera, Ray} from './dist/vendor/three.module.js';
import {advanceBeacons, aimedMark, placeBeacon, projectMarks, restoreBeacons} from './dist/beacon-state.js';
import {freshMission, restoreMission, spendThreadShot, remaining, missionResult} from './dist/mission.js';
const wallet=newWallet();
const win=(level,n)=>applyArmory(wallet,{type:'win',level,runId:level+'-'+n},0);
for(const [level,expected] of [[0,[0,0,1,0,0,1]],[1,[0,1,0,1]],[2,[1,1]],[3,[10]],[4,[10]],[5,[10]],[6,[2]],[7,[2]],[8,[30]],[9,[40,40]],[10,[40,40]],[11,[40,40]],[12,[1500,1500]]]){
 for(const [n,coins] of expected.entries()){
  const before=wallet.coins;
  const receipt=win(level,n);
  assert.equal(receipt.coins,coins);
  assert.deepEqual(win(level,n),receipt);
  assert.equal(wallet.coins,before+coins);
 }
}
const bonusWallet=newWallet();
delete bonusWallet.captureClaims;
delete bonusWallet.captureRemainder;
const capture=(runId,ids)=>applyArmory(bonusWallet,{type:'captures',runId,ids});
const firstNine=Array.from({length:9},(_,i)=>i);
assert.equal(capture('first',firstNine).coins,0);
assert.equal(capture('first',[3,3]),null);
assert.equal(capture('second',[0]).coins,1);
assert.equal(capture('second',Array.from({length:23},(_,i)=>i)).coins,2);
assert.equal(bonusWallet.captureRemainder,2);
assert.equal(bonusWallet.coins,3);
const priorRun=freshMission(0,[0,1,2]);
priorRun.armoryRunId='restored-run';
assert.equal(restoreMission(0,8,priorRun).rewardCaptures,undefined);
priorRun.rewardCaptures=[2,2,7];
assert.deepEqual(restoreMission(0,8,priorRun).rewardCaptures,[2]);
assert.equal(WEAPONS.rocket.price,50);
assert.equal(WEAPONS.stargate.price,80);
assert.ok(WEAPONS.stargate.price>WEAPONS.rocket.price);
const originals=Object.keys(ELITE_WEAPONS).filter(id=>!SUPER_WEAPONS[id]&&!FUSION_WEAPONS[id]);
assert.equal(originals.length,21);
assert.deepEqual(LESSONS.flatMap(step=>step.parts).sort(),originals.sort());
assert.deepEqual(Object.values(SUPER_WEAPONS).map(w=>w.price),[1000,8000,18000,30000,48000,76000,100000]);
assert.deepEqual(Object.keys(FUSION_WEAPONS),['academy','cargoprism','echoloom','clockskiff','splithopper','colorrail']);
assert.ok(Object.keys(FUSION_WEAPONS).every(id=>!Object.hasOwn(SUPER_WEAPONS,id)));
const legacy=newWallet();legacy.coins=100000;
legacy.stock={archive:2,academy:1};legacy.selected='archive';
legacy.active={id:'archive',rounds:6,until:60000,token:'old',nextAt:0};
assert.equal(armed(legacy,1),null);
assert.ok(applyArmory(legacy,{type:'upgradeWallet'},1));
assert.equal(applyArmory(legacy,{type:'upgradeWallet'},1),false);
assert.deepEqual(legacy.stock,{academy:1});assert.equal(legacy.selected,null);assert.equal(legacy.active,null);
for(const [id,oldCapacity,capacity] of [['scoutwing',6,12],['towshuttle',5,10]]){
 const saved=newWallet();saved.active={id,rounds:oldCapacity-2,until:60000,token:'air',nextAt:0};
 assert.ok(applyArmory(saved,{type:'upgradeWallet'},1));
 assert.equal(saved.active.rounds,capacity-2);
 assert.equal(applyArmory(saved,{type:'upgradeWallet'},2),false);
 assert.equal(saved.active.rounds,capacity-2);
}
for(const type of ['buy','select','activate','fire'])assert.equal(applyArmory(legacy,{type,id:'archive',token:'old'},1),false);
assert.equal(legacy.coins,100000);
assert.equal(Object.keys(FIELD_WEAPONS).length,18);
const visitor=(x,floor=0,found=false)=>({floor,found,focus:new Vector3(x,0,0),group:new Group()});
const near=visitor(.5), middle=visitor(2.5), far=visitor(9), outside=visitor(11), otherFloor=visitor(0,1), captured=visitor(0,0,true);
const targets=[middle,far,otherFloor,outside,captured,near];
const impact=alien=>({point:new Vector3(),object:{userData:{alien}}});
for(const [id,w] of Object.entries(WEAPONS)){
 assert.ok(w.interval<=BASIC_SHOT_INTERVAL,id+' must fire at least as quickly as the unassisted starting gun');
 if(Object.hasOwn(ELITE_WEAPONS,id))assert.ok(w.price>100);
 else if(id!=='stargate')assert.ok(w.price<WEAPONS.stargate.price);
 assert.equal(armoryTargets(id,impact(outside),targets,0).includes(outside),id!=='splithopper',id+' direct hit on placement');
 assert.deepEqual(armoryTargets(id,null,targets,0),[]);
 const bag=newWallet();
 const doAction=(type,more={},now=0)=>applyArmory(bag,{type,id,...more},now);
 assert.equal(doAction('buy'),false);
 bag.coins=w.price*2;
 assert.ok(doAction('buy'));assert.ok(doAction('buy'));assert.equal(bag.coins,0);
 assert.ok(doAction('select'));assert.equal(bag.stock[id],2);
 assert.ok(doAction('activate',{token:'one'},80000));assert.equal(bag.stock[id],1);
 assert.ok(!doAction('activate',{token:'two'},80001));assert.ok(!doAction('select',{},80001));
 assert.ok(!doAction('fire',{token:'stale'},80002));
 for(let n=0;n<w.rounds;n++){
  const time=80002+n*w.interval;
  assert.ok(doAction('fire',{token:'one'},time));
  assert.ok(!doAction('fire',{token:'one'},time));
 }
 assert.equal(armed(bag,101000),null);
 assert.ok(doAction('select',{},110000));
 assert.ok(doAction('activate',{token:'two'},112345));
 bag.active=JSON.parse(JSON.stringify(bag.active));
 if(id==='beacon'||Object.hasOwn(FIELD_WEAPONS,id)){
  assert.equal(bag.active.until,null);
  assert.equal(armed(bag,112345+365*86400000).id,id);
  assert.ok(doAction('fire',{token:'two'},112345+365*86400000));
 }else{
  const ends=112345+(w.rounds>=100?180000:60000);
  assert.equal(bag.active.until,ends);
  assert.ok(doAction('fire',{token:'two'},ends-1));
  assert.equal(armed(bag,ends),null);
  assert.ok(!doAction('fire',{token:'two'},ends));
  assert.equal(bag.active,null);
 }
 assert.equal(bag.stock[id],0);
}
for(const [id,deadline] of [['lightcruiser',null],['beacon',null],['retriever',181000],['pulse',61000]]){
 const old=newWallet();
 old.active={id,rounds:1,token:'old-timer',until:61000,nextAt:0};
 assert.ok(applyArmory(old,{type:'upgradeWallet'},40000));
 assert.equal(old.active.until,deadline);assert.equal(old.active.rounds,1);
 assert.equal(applyArmory(old,{type:'upgradeWallet'},45000),false);
}
const expired=newWallet();expired.active={id:'beacon',rounds:1,until:60000,nextAt:0,token:'expired'};
applyArmory(expired,{type:'upgradeWallet'},60001);assert.equal(armed(expired,60001),null);
const lastingIds=['beacon',...Object.keys(FIELD_WEAPONS)];
for(const first of Object.keys(WEAPONS))for(const second of Object.keys(WEAPONS)){
 const bag=newWallet(),act=(type,props={},now=500)=>applyArmory(bag,{type,...props},now);
 bag.stock[first]=1;bag.stock[second]=(bag.stock[second]||0)+1;
 assert.ok(act('select',{id:first}));
 if(lastingIds.includes(first)!==lastingIds.includes(second)){
  assert.equal(act('stack',{first,id:second}),false);
  bag.selectedStack={[first]:1,[second]:1};
  assert.equal(act('activate',{token:'mixed'}),false);assert.equal(bag.stock[first],1);assert.equal(bag.stock[second],1);
  continue;
 }
 assert.ok(act('stack',{first,id:second}));assert.equal(act('stack',{first,id:second}),false);
 assert.ok(act('unstack',{first,id:second}));assert.ok(act('stack',{first,id:second}));
 assert.ok(act('activate',{token:'pair'}));
 assert.equal(bag.stock[first],0);assert.equal(bag.stock[second],0);
 const total=Math.round((WEAPONS[first].rounds+WEAPONS[second].rounds)*1.4);
 const ends=lastingIds.includes(first)?null:500+[first,second].reduce((ms,id)=>ms+(WEAPONS[id].rounds>=100?180000:60000),0);
 assert.equal(bag.active.capacity,total);assert.equal(bag.active.rounds,total);assert.equal(bag.active.until,ends);
 assert.ok(act('fire',{token:'pair'}));assert.equal(bag.active.rounds,total-1);
 if(first!==second){
  assert.ok(act('swap',{token:'pair',nextToken:'other'}));
  assert.equal(bag.active.id,second);assert.deepEqual(bag.active.stack,{[first]:1,[second]:1});
  assert.equal(act('fire',{token:'pair'},1000),false);
 }
 bag.active=JSON.parse(JSON.stringify(bag.active));act('upgradeWallet');
 assert.equal(armed(bag,ends===null?1e9:ends-1).rounds,total-1);assert.equal(bag.active.until,ends);
 if(ends!==null)assert.equal(armed(bag,ends),null);
 const token=bag.active.token;
 for(let n=1;n<total;n++)assert.ok(act('fire',{token},1000+300*n));
 assert.equal(bag.active,null);
}
const inUse=newWallet(),actInUse=(type,props={})=>applyArmory(inUse,{type,...props},1000);
const timed=newWallet();timed.stock={rocket:2,retriever:1,spool:1};
const timedAction=(type,props,now)=>applyArmory(timed,{type,...props},now);
assert.ok(timedAction('select',{id:'rocket'},0));assert.ok(timedAction('activate',{token:'main'},0));
assert.ok(timedAction('fire',{token:'main'},500));assert.equal(timed.active.rounds,9);
assert.equal(timedAction('stack',{first:'rocket',id:'spool',token:'main'},30000),false);
assert.ok(timedAction('stack',{first:'rocket',id:'retriever',token:'main'},30000));
assert.equal(timed.active.until,240000);assert.equal(timed.active.rounds,153);
assert.ok(timedAction('swap',{token:'main',nextToken:'alternate'},119999));
assert.ok(timedAction('stack',{first:'retriever',id:'rocket',token:'alternate'},120000));
assert.equal(timed.active.until,300000);assert.equal(timed.active.rounds,167);
assert.ok(timedAction('fire',{token:'alternate'},299999));assert.equal(timedAction('fire',{token:'alternate'},300000),false);
assert.equal(timed.active,null);assert.equal(timed.stock.spool,1);
const lessonBag=newWallet();lessonBag.stock={academy:1,rocket:1};
applyArmory(lessonBag,{type:'select',id:'academy'},0);applyArmory(lessonBag,{type:'stack',first:'academy',id:'rocket'},0);
applyArmory(lessonBag,{type:'activate',token:'lesson'},0);
const lessonRun={floor:0,starLesson:{token:'lesson',floor:0}};
applyArmory(lessonBag,{type:'swap',token:'lesson',nextToken:'rocket'},1);assert.equal(activeLesson(lessonRun,lessonBag.active),null);
applyArmory(lessonBag,{type:'swap',token:'rocket',nextToken:'academy'},2);assert.equal(activeLesson(lessonRun,lessonBag.active),lessonRun.starLesson);
inUse.stock={spool:1,lightcruiser:1,rocket:1};
assert.ok(actInUse('select',{id:'lightcruiser'}));
assert.equal(actInUse('stack',{first:'lightcruiser',id:'lightcruiser'}),false);
assert.equal(actInUse('stack',{first:'lightcruiser',id:'rocket'}),false);
assert.ok(actInUse('activate',{token:'ship'}));assert.ok(actInUse('fire',{token:'ship'}));
assert.equal(actInUse('stack',{first:'lightcruiser',id:'spool',token:'stale'}),false);
assert.ok(actInUse('stack',{first:'lightcruiser',id:'spool',token:'ship'}));
assert.equal(inUse.active.capacity,28);assert.equal(inUse.active.rounds,27);
assert.deepEqual(applyArmory(inUse,{type:'spoolShot',token:'ship'},1300),{spent:0});
assert.ok(actInUse('swap',{token:'ship',nextToken:'spool'}));
assert.deepEqual(applyArmory(inUse,{type:'spoolShot',token:'spool'},1600),{spent:1});
assert.equal(inUse.active.rounds,26);
const bulk=newWallet();bulk.stock.spool=150;bulk.stock.beacon=3;bulk.stock.scoutwing=1;
const bulkAction=(type,props={})=>applyArmory(bulk,{type,...props},2000);
assert.ok(bulkAction('select',{id:'spool'}));
for(let i=1;i<150;i++)assert.ok(bulkAction('stack',{id:'spool',first:'spool'}));
assert.equal(bulkAction('stack',{id:'spool',first:'spool'}),false);
for(let i=0;i<2;i++)assert.ok(bulkAction('stack',{id:'beacon',first:'spool'}));
assert.ok(bulkAction('stack',{id:'scoutwing',first:'spool'}));
assert.ok(bulkAction('unstack',{id:'beacon',first:'spool'}));
assert.ok(bulkAction('activate',{token:'bulk'}));assert.deepEqual(bulk.active.stack,{spool:150,beacon:1,scoutwing:1});
assert.equal(bulk.active.rounds,2128);assert.ok(bulkAction('fire',{token:'bulk'}));
assert.ok(bulkAction('stack',{first:'spool',id:'beacon',token:'bulk'}));
assert.ok(bulkAction('stack',{first:'spool',id:'beacon',token:'bulk'}));
assert.equal(bulk.active.capacity,2150);assert.equal(bulk.active.rounds,2149);
let swapToken='bulk';for(const id of ['beacon','scoutwing','spool']){
 assert.ok(bulkAction('swap',{token:swapToken,nextToken:id}));assert.equal(bulk.active.id,id);swapToken=id;
}
assert.equal(bulk.stock.spool,0);assert.equal(bulk.stock.beacon,0);
for(const id of lastingIds){
 const bag=newWallet(),size=WEAPONS[id].rounds;
 bag.active={id,token:'refund',until:null,rounds:10*size,stack:{[id]:10}};
 const plan=weaponReturnPlan(bag);assert.deepEqual(plan,[{id,rounds:10*size,units:10,remainder:0}]);
 assert.equal(applyArmory(bag,{type:'returnWeapon',token:'stale'}),false);
 assert.deepEqual(applyArmory(bag,{type:'returnWeapon',token:'refund'}),plan);
 assert.equal(bag.stock[id],10);assert.equal(bag.active,null);
 assert.equal(applyArmory(bag,{type:'returnWeapon',token:'refund'}),false);
}
const refunds=newWallet();
refunds.active={id:'spool',token:'first',until:null,rounds:23,stack:{spool:2}};
applyArmory(refunds,{type:'returnWeapon',token:'first'});assert.equal(refunds.stock.spool,2);assert.equal(refunds.returnAmmo.spool,3);
refunds.active={id:'spool',token:'next',until:null,rounds:7};
applyArmory(refunds,{type:'returnWeapon',token:'next'});assert.equal(refunds.stock.spool,3);assert.equal(refunds.returnAmmo.spool,undefined);
refunds.active={id:'spool',token:'mix',until:null,rounds:23,stack:{spool:2,scoutwing:1}};
refunds.returnAmmo.scoutwing=3;
const mixPlan=weaponReturnPlan(refunds);
assert.deepEqual(mixPlan,[{id:'scoutwing',rounds:9,units:1,remainder:0},{id:'spool',rounds:14,units:1,remainder:4}]);
assert.ok(applyArmory(refunds,{type:'swap',token:'mix',nextToken:'switched'}));
assert.deepEqual(weaponReturnPlan(refunds),mixPlan);
applyArmory(refunds,{type:'returnWeapon',token:'switched'});
assert.deepEqual(refunds.stock,{spool:4,scoutwing:1});assert.deepEqual(refunds.returnAmmo,{spool:4});
refunds.active={id:'rocket',token:'timed',until:90000,rounds:9};
assert.equal(weaponReturnPlan(refunds),null);
assert.equal(applyArmory(refunds,{type:'returnWeapon',token:'timed'},10000),false);assert.equal(refunds.active.rounds,9);
assert.deepEqual(armoryTargets('pulse',impact(),targets,0),[near]);
assert.deepEqual(armoryTargets('echo',impact(),targets,0),[middle,near]);
assert.deepEqual(armoryTargets('arc',impact(middle),targets,0),[middle,near]);
assert.deepEqual(armoryTargets('arc',impact(),targets,0),[]);
assert.deepEqual(armoryTargets('sniper',impact(),targets,0),[near]);
assert.deepEqual(armoryTargets('machine',impact(near),targets,0),[near]);
assert.deepEqual(armoryTargets('rocket',impact(),targets,0),[middle,far,outside,near]);
const gateStart=new Vector3(-200,0,0);
const center=visitor(-100),edge=visitor(-100),tooWide=visitor(-100),beforeStart=visitor(-246),beyondEnd=visitor(46);
edge.focus.y=45;tooWide.focus.z=45.01;
const gateField=[center,edge,tooWide,beforeStart,beyondEnd,otherFloor,captured];
assert.deepEqual(armoryTargets('stargate',impact(),gateField,0),[]);
for(const boosted of [false,true]){
 assert.deepEqual(armoryTargets('stargate',impact(),gateField,0,boosted,0,gateStart),[center,edge]);
}
assert.deepEqual(armoryTargets('stargate',impact(),[near,beyondEnd],0,false,0,new Vector3()),[near]);
const rocketEdge=visitor(30), beyondRocket=visitor(30.01);
for(const boosted of [false,true]){
 assert.deepEqual(armoryTargets('rocket',impact(),[rocketEdge,beyondRocket,otherFloor,captured],0,boosted),[rocketEdge]);
}
assert.deepEqual(armoryTargets('firefly',impact(),targets,0),[]);
assert.deepEqual(armoryTargets('firefly',impact(near),targets,0),[near]);
assert.equal(nearestVisitor(targets, new Vector3(), 0, 12, [near,middle]),far);
assert.equal(nearestVisitor([captured,otherFloor,outside],new Vector3(),0,10),null);
const vineTop=visitor(2);vineTop.focus.y=16;
const tooHigh=visitor(0);tooHigh.focus.y=16.01;
const below=visitor(0);below.focus.y=-.1;
const offAxis=visitor(1.5);offAxis.focus.z=1.5;
assert.deepEqual(armoryTargets('vine',impact(),[otherFloor,captured,vineTop,tooHigh,below,offAxis],0),[vineTop]);
const chain=[4,11,18,25].map(x=>visitor(x));
assert.deepEqual(armoryTargets('skipstar',impact(),[otherFloor,captured,...chain].reverse(),0),chain.slice(0,3));
assert.deepEqual(armoryTargets('skipstar',impact(),chain.slice(1),0),[]);
assert.deepEqual(armoryTargets('skipstar',impact(chain[3]),chain,0),[chain[3],chain[2],chain[1]]);
assert.deepEqual(armoryTargets('skipstar',impact(),[chain[0],chain[2]],0),[chain[0]]);
assert.deepEqual(armoryTargets('vine',impact(),[vineTop,middle],0,true),[vineTop,middle]);
assert.equal(WEAPONS.charge.price,30);assert.equal(WEAPONS.charge.rounds,10);assert.equal(CHARGE_MS,3000);
assert.deepEqual([0,750,1500,2250,3000,5500].map(chargeRadius),[5,10,15,20,25,25]);
const radii=[5,5.1,15,15.1,25,25.1], ring=radii.map(x=>visitor(x));
for(const [ms,count] of [[0,1],[1500,3],[3000,5],[5500,5]]){
 assert.deepEqual(armoryTargets('charge',impact(),ring,0,false,ms),ring.slice(0,count));
}
const mission=freshMission(0);mission.armoryRunId=crypto.randomUUID();
const fieldRun=freshMission(0),zero=new Vector3(),caught=a=>{a.found=true;};
const woven=freshMission(0),end=new Vector3(20,0,0);
const anchors=[zero,new Vector3(0,0,20),new Vector3(0,0,-20),new Vector3(-20,0,0)];
for(const anchor of anchors)deployField(woven,'spool',anchor,0);
woven.floor=1;deployField(woven,'spool',new Vector3(10,0,10),0);woven.floor=0;
const origins=anchors.map(a=>a.toArray());
const lines=starThreadLines(woven,end,()=>.5);
assert.deepEqual(lines.map(l=>l.start.toArray()),origins);
assert.ok(lines.every(l=>l.end.equals(end)&&!l.copy));
const lineTargets=[visitor(4),visitor(8),visitor(12),visitor(16),visitor(1),visitor(2),visitor(1,1),visitor(1,0,true)];
lineTargets[1].focus.z=4;lineTargets[4].focus.y=4.01;
advanceFields(woven,32,lineTargets,[],caught,()=>false);
assert.equal(lineTargets.filter(a=>a.found).length,1);
assert.deepEqual(starThreadVictims([lines[0]],lineTargets,0,lineTargets[5]),lineTargets.slice(0,3));
assert.deepEqual(starThreadVictims(lines,lineTargets,0,lineTargets[5]),lineTargets.slice(0,4));
woven.fields=restoreFields(JSON.parse(JSON.stringify(woven.fields)),2);
const roll=[.49,.25,.5],nextImpact=new Vector3(6,0,0);
const nextLines=starThreadLines(woven,nextImpact,()=>roll.shift());
assert.deepEqual(nextLines.slice(0,4).map(l=>l.start.toArray()),origins);
assert.ok(nextLines.slice(0,4).every(l=>l.end.equals(nextImpact)));
assert.equal(nextLines.length,5);assert.equal(nextLines[4].copy,true);
assert.equal(nextLines[4].spool,woven.fields[0]);
assert.ok(nextLines[4].end.distanceTo(new Vector3(0,0,6))<1e-6);
const copyTarget=visitor(0);copyTarget.focus.z=6;
assert.deepEqual(starThreadVictims([nextLines[4]],[copyTarget],0),[copyTarget]);
assert.deepEqual(woven.fields.slice(0,4).map(f=>f.point),origins);
woven.floor=1;assert.equal(starThreadLines(woven,end,()=>1).length,1);
woven.floor=0;advanceFields(woven,18,lineTargets,[],caught,()=>false);assert.deepEqual(starThreadLines(woven,end),[]);
const spoolBag=newWallet(),spoolToken='thread-test';
spoolBag.stock.spool=1;spoolBag.selected='spool';
assert.ok(applyArmory(spoolBag,{type:'activate',token:spoolToken},0));
assert.equal(spoolBag.active.rounds,10);
const spoolAction=(type,time,token=spoolToken)=>applyArmory(spoolBag,{type,token},time);
for(let i=0;i<4;i++)assert.ok(spoolAction('fire',i*300));
assert.equal(spoolBag.active.rounds,6);
assert.equal(spoolAction('spoolShot',1200,'wrong'),false);
assert.deepEqual(spoolAction('spoolShot',1200),{spent:0});
assert.equal(spoolAction('spoolShot',1201),false);
assert.equal(spoolBag.active.rounds,6);
spoolBag.active=JSON.parse(JSON.stringify(spoolBag.active));
assert.deepEqual(spoolAction('spoolShot',1500),{spent:1});
assert.equal(spoolBag.active.rounds,5);
assert.deepEqual(spoolAction('spoolShot',1800),{spent:0});
assert.ok(spoolAction('fire',2100));
assert.deepEqual(spoolAction('spoolShot',2400),{spent:1});
assert.equal(spoolBag.active.rounds,3);
for(let i=0;i<6;i++)assert.deepEqual(spoolAction('spoolShot',2700+300*i),{spent:i%2});
assert.equal(spoolBag.active,null);assert.equal(spoolAction('spoolShot',5000),false);
spoolBag.active={id:'spool',rounds:2,until:60000,token:spoolToken,nextAt:0};
assert.ok(applyArmory(spoolBag,{type:'upgradeWallet'},10));assert.equal(spoolBag.active.rounds,8);
assert.equal(applyArmory(spoolBag,{type:'upgradeWallet'},10),false);
assert.deepEqual(spoolAction('spoolShot',60000),{spent:0});
const rifleAmmo=freshMission(0),startingAmmo=remaining(0,rifleAmmo).ammo;
assert.ok(spendThreadShot(0,rifleAmmo,0));assert.equal(remaining(0,rifleAmmo).ammo,startingAmmo);
assert.ok(spendThreadShot(0,rifleAmmo,2));assert.equal(remaining(0,rifleAmmo).ammo,startingAmmo-2);
assert.equal(missionResult(0,rifleAmmo,8).shots,2);
deployField(rifleAmmo,'spool',zero,0);rifleAmmo.spoolUntil=Date.now()+60000;rifleAmmo.spoolUseRifleAmmo=true;
const restoredRifle=restoreMission(0,8,JSON.parse(JSON.stringify(rifleAmmo)));
assert.equal(restoredRifle.spoolUseRifleAmmo,true);
assert.equal(missionResult(0,restoredRifle,8).shots,2);
rifleAmmo.shots=startingAmmo-1;assert.equal(spendThreadShot(0,rifleAmmo,2),false);
assert.equal(remaining(0,rifleAmmo).ammo,1);
const disk=deployField(fieldRun,'sundial',zero,0);
const passengers=[{...visitor(12),id:0},{...visitor(30),id:1},{...visitor(84),id:2},{...visitor(2,1),id:3}];
for(const a of passengers)a.focus.y=2;
const airspace=freshMission(0);
const wing=deployField(airspace,'scoutwing',zero,0,passengers);
assert.deepEqual(wing.marked,[0,1]);assert.equal(wing.legAt,0);
const initialLeg=new Vector3().fromArray(wing.turn);
advanceFields(airspace,4,passengers,[],caught,()=>false);
assert.ok(Math.abs(wing.point[0]-60)<.1);assert.deepEqual(wing.marked,[1,2]);assert.ok(passengers.every(a=>!a.found));
advanceFields(airspace,1,passengers,[],caught,()=>false);
assert.equal(wing.legAt,5);assert.deepEqual(wing.point,initialLeg.toArray());
advanceFields(airspace,3,passengers,[],caught,()=>false);
assert.equal(wing.point[0],initialLeg.x);assert.ok(Math.abs(wing.point[2])>4);
const resumedPatrol={floor:0,fields:restoreFields(JSON.parse(JSON.stringify(airspace.fields)),1,4)};
advanceFields(resumedPatrol,28,passengers,[],caught,()=>false);
let previousDirection=new Vector3().fromArray(wing.turn).sub(new Vector3().fromArray(wing.legFrom)).setY(0).normalize();
for(let i=0;i<112;i++){
 const leg=wing.legAt;
 advanceFields(airspace,.25,passengers,[],caught,()=>false);
 if(wing.legAt!==leg){
  assert.equal(wing.legAt,leg+5);
  const direction=new Vector3().fromArray(wing.turn).sub(new Vector3().fromArray(wing.legFrom)).setY(0).normalize();
  assert.ok(Math.abs(direction.dot(previousDirection))<.82,'successive patrol legs must visibly change heading');
  previousDirection=direction;
 }
}
assert.deepEqual(resumedPatrol.fields,airspace.fields);
assert.deepEqual(restoreMission(0,4,airspace).fields,airspace.fields);
const oldWing={id:'scoutwing',floor:0,point:[24,2,0],home:[0,2,0],turn:[84,4,0],marked:[1],heading:0,age:7,lastEcho:-1};
const migrated={floor:0,fields:restoreFields([oldWing],1,4)};
advanceFields(migrated,.01,passengers,[],caught,()=>false);
assert.deepEqual(migrated.fields[0].legFrom,oldWing.point);
assert.ok(new Vector3().fromArray(migrated.fields[0].point).distanceTo(new Vector3(...oldWing.point))<=.151);
advanceFields(migrated,3,passengers,[],caught,()=>false);assert.equal(migrated.fields[0].legAt,10);
advanceFields(airspace,18,passengers,[],caught,()=>false);assert.equal(airspace.fields.length,0);
const towRun=freshMission(0);
const cruiseRun=freshMission(0),ship=deployField(cruiseRun,'lightcruiser',zero,0);
const routeTargets=[[24,0,8],[72,0,0],[30,0,32],[24,1,0],[18,0,9]].map(([x,floor,z],id)=>{
 const a=visitor(x,floor);a.id=id;a.focus.set(x,2,z);return a;
});
const routeBoxes=[[30,0,10],[30,1,0],[30,0,11]].map(([x,floor,z])=>{
 const group=new Group();group.position.set(x,2,z);return {floor,picked:false,group};
});
const stepCruise=dt=>advanceFields(cruiseRun,dt,routeTargets,routeBoxes,caught,box=>{box.picked=true;return true;});
cruiseRun.floor=1;assert.equal(directCruisers(cruiseRun,new Vector3(100,0,0)),0);
cruiseRun.floor=0;assert.equal(directCruisers(cruiseRun,new Vector3(120,0,0)),1);
stepCruise(.5);assert.deepEqual(ship.point,[12,2,0]);assert.ok(routeTargets.every(a=>!a.found));
stepCruise(.75);assert.deepEqual(routeTargets.map(a=>a.found),[true,false,false,false,false]);
assert.deepEqual(routeBoxes.map(b=>b.picked),[true,false,false]);
const savedShip=restoreFields(JSON.parse(JSON.stringify(cruiseRun.fields)),2,5);
assert.deepEqual(savedShip,cruiseRun.fields);cruiseRun.fields=savedShip;
directCruisers(cruiseRun,new Vector3(30,0,48));stepCruise(2);
assert.deepEqual(savedShip[0].point,[30,2,48]);
assert.deepEqual(routeTargets.map(a=>a.found),[true,false,true,false,false]);
stepCruise(31);assert.notDeepEqual(savedShip[0].point,[30,2,48]);
assert.deepEqual(restoreFields(savedShip,2,5),savedShip);
directCruisers(cruiseRun,new Vector3(3000,0,48));stepCruise(500);
assert.equal(cruiseRun.fields.length,0);assert.equal(directCruisers(cruiseRun,zero),0);
const shuttle=deployField(towRun,'towshuttle',zero,0,passengers);
advanceFields(towRun,1.5,passengers,[],caught,()=>false);
assert.deepEqual(shuttle.cargo,[0,1]);assert.ok(shuttle.returning);assert.equal(shuttle.point[0],24);
assert.ok(passengers.every(a=>!a.found));
towRun.fields=restoreMission(0,4,towRun).fields;assert.deepEqual(towRun.fields,[shuttle]);
advanceFields(towRun,1,passengers,[],caught,()=>false);assert.deepEqual(passengers.map(a=>a.found),[true,true,false,false]);
advanceFields(towRun,7,passengers,[],caught,()=>false);assert.deepEqual(passengers.map(a=>a.found),[true,true,true,false]);
advanceFields(towRun,50,passengers,[],caught,()=>false);assert.equal(towRun.fields.length,0);
const convoy=freshMission(0);
const distantPassengers=[{...visitor(1390),id:0},{...visitor(1590),id:1}];
const convoyShips=[0,1].map(()=>deployField(convoy,'towshuttle',zero,0,distantPassengers));
advanceFields(convoy,1,distantPassengers,[],caught,()=>false);
assert.deepEqual(convoyShips.map(f=>f.targetId),[0,1]);
advanceFields(convoy,52,distantPassengers,[],caught,()=>false);
assert.equal(convoy.fields.length,0);assert.ok(distantPassengers.every(a=>!a.found));
const firstStop=visitor(50),secondStop=visitor(140),otherDeck=visitor(0,1);
const diskTargets=[otherDeck,firstStop,secondStop];
const tickDisk=(dt)=>advanceFields(fieldRun,dt,diskTargets,[],caught,()=>false);
tickDisk(1);assert.ok(Math.abs(disk.point[0]-8)<1e-6);
assert.ok(!firstStop.found);
const resumed=restoreFields(JSON.parse(JSON.stringify(fieldRun.fields)),2);
assert.deepEqual(resumed,fieldRun.fields);fieldRun.fields=resumed;
tickDisk(6);assert.ok(firstStop.found);assert.ok(!secondStop.found);
const afterFirst=fieldRun.fields[0].point[0];tickDisk(1);assert.ok(fieldRun.fields[0].point[0]>afterFirst);
tickDisk(12);assert.ok(secondStop.found);assert.ok(!otherDeck.found);assert.equal(fieldRun.fields.length,0);
const distant=visitor(1000);deployField(fieldRun,'sundial',zero,0);
advanceFields(fieldRun,40,[distant],[],caught,()=>false);assert.equal(fieldRun.fields[0].age,40);
advanceFields(fieldRun,8,[distant],[],caught,()=>false);assert.ok(!distant.found);assert.equal(fieldRun.fields.length,0);
deployField(fieldRun,'relay',zero,0);const mirrorTargets=[visitor(10),visitor(20),visitor(40)];
assert.equal(fireMirrors(fieldRun,mirrorTargets,caught),1);assert.ok(mirrorTargets[0].found);
assert.equal(fireMirrors(fieldRun,mirrorTargets,caught),0);tickDisk(1);
assert.equal(fireMirrors(fieldRun,mirrorTargets,caught),1);assert.ok(mirrorTargets[1].found);
deployField(fieldRun,'cushion',zero,0);assert.ok(refundsMiss(fieldRun,new Vector3(45,0,0)));assert.ok(!refundsMiss(fieldRun,new Vector3(46,0,0)));
deployField(fieldRun,'dock',zero,0);
const boxes=[40,10,90].map(x=>{const group=new Group();group.position.x=x;return {group,floor:0};});
fieldRun.floor=1;
advanceFields(fieldRun,5.9,[],boxes,caught,p=>{p.picked=true;return true;});assert.ok(!boxes[1].picked);
advanceFields(fieldRun,6.2,[],boxes,caught,p=>{p.picked=true;return true;});assert.ok(boxes[0].picked&&boxes[1].picked&&!boxes[2].picked);
assert.ok(!refundsMiss(fieldRun,zero));
const clock=deployField(fieldRun,'clockwell',zero,0);assert.equal(clockFieldLeft(fieldRun),46);
clock.age=44;assert.equal(clockFieldLeft(fieldRun),2);fieldRun.floor=0;assert.equal(clockFieldLeft(fieldRun),0);
const beaconTargets=[visitor(0),visitor(32),visitor(32.1),visitor(0,1)];
beaconTargets.forEach((a,i)=>a.id=i);
placeBeacon(mission,new Vector3(),beaconTargets);
assert.deepEqual(mission.beacons[0].marked,[0,1]);
beaconTargets[2].focus.x=3;advanceBeacons(mission,4.99,beaconTargets);
assert.deepEqual(mission.beacons[0].marked,[0,1]);
advanceBeacons(mission,.02,beaconTargets);assert.deepEqual(mission.beacons[0].marked,[0,1,2]);
advanceBeacons(mission,31,beaconTargets);
assert.ok(beaconTargets.every(a=>!a.found));
assert.deepEqual(restoreMission(0,8,mission).beacons,mission.beacons);
const camera=new PerspectiveCamera(60,1,.1,100);camera.position.z=15;camera.updateMatrixWorld();
const marks=projectMarks(mission.beacons,beaconTargets,0,camera,600,600);
assert.equal(aimedMark(marks,310,300),beaconTargets[0]);assert.equal(aimedMark(marks,316,300),null);
assert.deepEqual(projectMarks(mission.beacons,beaconTargets,1,camera,600,600),[]);
advanceBeacons(mission,8.98,beaconTargets);assert.equal(mission.beacons.length,1);
advanceBeacons(mission,.02,beaconTargets);assert.deepEqual(mission.beacons,[]);
assert.deepEqual(restoreBeacons([{floor:0,point:[0,0,0],age:45,marked:[0]}],1,8),[]);
const at=(x,y,z,floor=0,type='bird')=>({...visitor(x,floor),focus:new Vector3(x,y,z),type});
{
 const run=freshMission(0),crowd=Array.from({length:1400},(_,id)=>({...at((id+1)/1000,0,0),id}));
 const otherFloor={...at(0,0,0,1),id:1400};crowd.unshift(otherFloor);
 deployField(run,'splithopper',zero,0,crowd);run.floor=1;
 const tick=seconds=>advanceFields(run,seconds,crowd,[],caught,()=>false);
 assert.equal(run.fields[0].hoppers[0].targetId,0);
 tick(1.5);assert.equal(crowd.filter(a=>a.found).length,0);
 for(const [elapsed,size,hits] of [[.5,4,1],[5,16,5],[8,64,21],[11,256,85],[4,256,85],[10,1024,341],[17,4096,1365]]){
   tick(elapsed);assert.equal(run.fields[0].hoppers.length,size);
   assert.equal(crowd.filter(a=>a.found).length,hits);
   const saved=JSON.parse(JSON.stringify(run.fields));
   run.fields=restoreFields(saved,2,crowd.length);assert.deepEqual(run.fields,saved);
 }
 tick(2.5);assert.equal(run.fields.length,1);
 tick(.5);assert.equal(run.fields.length,0);assert.equal(crowd.filter(a=>a.found).length,1365);assert.ok(!otherFloor.found);
}
const newFields=['spore','chime','aurora','duet','lens','cargoprism','echoloom'];
{
 const pose=new Vector3();
 for(const [generation,speed] of [[0,16],[1,8],[2,4],[3,2],[4,1]]){
   hopperPosition({from:[0,0,0],to:[32,0,0],generation,start:0},1,pose);
   assert.equal(pose.x,speed);
 }
 const run=freshMission(0),pair=[at(2,0,0),at(93,0,0)];
 pair.forEach((a,i)=>a.id=i);
 deployField(run,'splithopper',zero,0,pair);
 const tick=seconds=>advanceFields(run,seconds,pair,[],caught,()=>false);
 tick(7);assert.ok(pair[0].found&&!pair[1].found);
 assert.equal(run.fields[0].hoppers.find(h=>h.targetId===1).from[0],42);
 run.fields=restoreFields(run.fields,1,2);
 tick(5);assert.ok(!pair[1].found);
 tick(5);assert.ok(pair[1].found);
}
for(const id of newFields){
 const run=freshMission(0);deployField(run,id,zero,.73);
 advanceFields(run,31,[],[],caught,()=>false);
 assert.deepEqual(restoreMission(0,8,run).fields,run.fields,id+' must survive reload past 30 seconds');
 advanceFields(run,100,[],[],caught,()=>false);
 assert.equal(run.fields.length,0);
}
const hops=freshMission(0),colony=[visitor(25),visitor(52),visitor(83),visitor(1,1)];
deployField(hops,'spore',zero,0);hops.floor=1;
advanceFields(hops,5,colony,[],caught,()=>false);
assert.deepEqual(hops.fields[0].point,[25,0,0]);
hops.fields=restoreFields(hops.fields,2);
advanceFields(hops,40,colony,[],caught,()=>false);
assert.deepEqual(colony.map(a=>a.found),[true,true,false,false]);
const music=freshMission(0),notes=[at(-12,40,-80),at(-4,2,-30),at(0,-4,-3),at(16,0,0),at(3,0,-81),at(-10,0,1),at(-10,0,-5,1)];
deployField(music,'aurora',zero,0);
advanceFields(music,3.9,notes,[],caught,()=>false);assert.ok(notes.every(a=>!a.found));
advanceFields(music,.2,notes,[],caught,()=>false);assert.deepEqual(notes.filter(a=>a.found),notes.slice(0,1));
advanceFields(music,12,notes,[],caught,()=>false);assert.deepEqual(notes.filter(a=>a.found),notes.slice(0,4));
const tuning=freshMission(0),voices=[at(2,0,0,0,'wood'),at(42,0,0),at(5,0,0),at(43,0,0,0,'wood'),at(0,0,0,1,'wood')];
deployField(tuning,'duet',zero,0);advanceFields(tuning,48,voices,[],caught,()=>false);
assert.deepEqual(voices.filter(a=>a.found),voices.slice(1,3));
const shield=freshMission(0);shield.jamLeft=60;deployField(shield,'chime',zero,0);
assert.equal(shield.jamLeft,0);
const jammer={jammer:true,floor:0},dodger={phase:true,floor:0};
assert.equal(tryJammerPulse(shield,jammer,()=>0),false);
assert.equal(tryPhaseDodge({},shield,dodger,()=>0),false);
assert.equal(tryJammerPulse(shield,{...jammer,floor:1},()=>0),true);
advanceFields(shield,50,[],[],caught,()=>false);
assert.equal(tryJammerPulse(shield,jammer,()=>0),true);
const optics=freshMission(0),ray=new Ray(zero,new Vector3(0,0,-1));
const lining=[at(0,0,1),at(2.51,0,-2),at(0,0,-1,1),at(0,0,-50),at(2.5,0,-10)];
deployField(optics,'lens',zero,0);assert.equal(lensTarget(optics,lining,ray),lining[4]);
lining[4].found=true;assert.equal(lensTarget(optics,lining,ray),lining[3]);
optics.floor=1;assert.equal(lensTarget(optics,lining,ray),null);
const plan=(id,field,view={},direct)=>eliteShot(id,impact(direct),field,0,view).victims;
{
 const run=freshMission(0),box={floor:0,group:new Group()},far=at(75,0,0),nearTower=at(5,0,0);
 box.group.position.x=50;
 const tower=deployField(run,'cargoprism',zero,0);
 run.floor=1;
 advanceFields(run,6,[far,nearTower],[box],caught,()=>false);
 assert.ok(!far.found&&!nearTower.found);
 advanceFields(run,6,[far,nearTower],[box],(a,f,source)=>{assert.equal(source.x,50);caught(a);},p=>{p.picked=true;return true;});
 assert.ok(far.found&&!nearTower.found);assert.deepEqual(tower.point,zero.toArray());
 advanceFields(run,6,[nearTower],[box],caught,()=>true);assert.ok(!nearTower.found);
}
{
 const run=freshMission(0),birds=[1,10,20,30,50].map(x=>at(x,0,0)),other=at(0,0,0,1),wood=at(2,0,0,0,'wood');
 const voices=[...birds,other,wood];deployField(run,'echoloom',zero,0);
 advanceFields(run,3,voices,[],caught,()=>false);
 assert.ok(voices.every(a=>!a.found));assert.equal(run.fields[0].sampleType,'bird');
 run.fields=restoreFields(JSON.parse(JSON.stringify(run.fields)),2);run.floor=1;
 advanceFields(run,3,voices,[],caught,()=>false);
 assert.deepEqual(voices.filter(a=>a.found),birds.slice(0,3));
 advanceFields(run,6,voices,[],caught,()=>false);assert.ok(wood.found);assert.ok(!other.found);
}
{
 const run=freshMission(0),first=at(45,2,0),second=at(65,2,0),upper=at(5,2,0,1);
 const targets=[first,second,upper];targets.forEach((a,i)=>a.id=i);
 deployField(run,'clockskiff',zero,0);run.floor=1;
 let seconds=0;const tick=dt=>advanceFields(run,dt,targets,[],caught,()=>false,n=>{seconds+=n;});
 tick(1);assert.deepEqual(run.fields[0].point,[18,2,0]);assert.ok(!first.found);assert.equal(seconds,0);
 run.fields=restoreFields(JSON.parse(JSON.stringify(run.fields)),2,3);
 tick(1.5);assert.equal(seconds,4);assert.ok(first.found);
 tick(3);assert.ok(!second.found);assert.deepEqual(run.fields[0].point,[45,2,0]);
 tick(2);assert.equal(seconds,6);assert.ok(second.found&&!upper.found);
}
{
 const first=at(1,0,0),last=at(62,0,0),beyond=at(70,0,0),offRail=at(22,4,0,0,'wood');
 const crossing=[15,25,35,45].map(x=>at(x,1,0,0,'wood')),upper=at(20,0,0,1);
 const group=[first,last,beyond,offRail,...crossing,upper];
 assert.deepEqual(plan('colorrail',group,{},first),[first,last,...crossing.slice(0,3)]);
 assert.deepEqual(plan('colorrail',group),[]);assert.deepEqual(plan('colorrail',[first,beyond],{},first),[first]);
}
const spots=[3,1,2,5,4].map(x=>at(x,0,0));
assert.deepEqual(plan('compass',spots),[spots[1],spots[2],spots[0],spots[4]]);
assert.equal(plan('compass',spots,{},spots[3]).length,4);
const upper=at(24,500,0),wide=at(24.01,0,0);
assert.deepEqual(plan('skylift',[upper,wide,otherFloor,captured]),[upper]);
const forward=at(16,90,-180),side=at(120,-20,16),behind=at(0,0,20),cam={origin:new Vector3(0,80,10)};
assert.deepEqual(plan('comet',[forward,side,behind],cam),[forward]);
assert.deepEqual(plan('tide',[forward,side,behind],cam),[side]);
const twins=[0,32,80,168,200].map(x=>at(x,0,0));
assert.deepEqual(plan('twin',twins),[twins[0],twins[1],twins[3],twins[4]]);
const network=Array.from({length:14},(_,i)=>at(i*30,0,0));
assert.equal(plan('nebula',network).length,12);
assert.deepEqual(plan('nebula',[at(46,0,0)]),[]);
const mimic=at(300,0,0),seed=at(12,0,0),unrelated=at(20,0,0,0,'shell');
assert.deepEqual(plan('chorus',[mimic,unrelated,seed,otherFloor]),[mimic,seed]);
assert.deepEqual(plan('hourglass',[at(39,0,0),seed]),[seed]);
assert.deepEqual([recoveredTime(1,20,90),recoveredTime(10,0,90),recoveredTime(9,89,90),recoveredTime(0,60,90)],[2,12,1,0]);
assert.deepEqual(plan('salvage',[at(37,0,0),seed]),[seed]);
const crates=[65,2,70,5,20,1,3,4].map(x=>{const group=new Group();group.position.x=x;return {group,floor:0};});
crates[5].picked=true;crates[6].destroyed=true;crates[7].floor=1;
assert.deepEqual(salvageCrates(crates,new Vector3(),0),[crates[1],crates[3],crates[4]]);
const decks=[1,2].flatMap(floor=>[4,1,3,2,5].map(x=>at(x,80*floor,0,floor)));
const sweep=plan('atlas',[...spots,...decks],{floorOpen:i=>i<=1});
const crowd=Array.from({length:500},(_,i)=>at(i,80*(i%5),i%7,i%5));
assert.deepEqual(armoryTargets('archive',impact(crowd[0]),crowd,0,true),[]);
assert.deepEqual(plan('academy',crowd,{floorOpen:()=>true}),[]);
const comboRun=freshMission(0),gun={id:'academy',token:'test'},loose=at(1,0,4),beyond=at(300,0,300);
const visitors=[...spots,loose,beyond],chest={group:new Group(),floor:0};
const hooks={collect:p=>{p.picked=true;return true;},trace:()=>{},floorOpen:i=>i===0};
const use=(a,boxes=[])=>advanceLesson(comboRun,gun,a,a.focus,visitors,boxes,hooks);
comboRun.jamLeft=45;
assert.equal(use(spots[0]).extra.length,0);assert.equal(comboRun.jamLeft,0);spots[0].found=true;
assert.equal(activeLesson(comboRun,{id:'academy',token:'other'}),null);
assert.equal(use(spots[1],[chest]).extra.length,0);spots[1].found=true;assert.ok(chest.picked);
assert.equal(activeLesson(comboRun,gun).charge,1);
assert.deepEqual(restoreMission(0,8,comboRun).starLesson,comboRun.starLesson);
const chorus=use(spots[2]);
assert.ok(chorus.extra.includes(loose));assert.ok(!chorus.extra.includes(beyond));
assert.ok(chorus.extra.length<=4);assert.ok(chorus.seconds>0);assert.equal(activeLesson(comboRun,gun),null);
console.log('PASS retired weapon removed, 21 sources in linked manual combo, skill boxes and saved rail.');
assert.equal(sweep.length,8);assert.ok(sweep.every(a=>a.floor<=1 && a.focus.x<=4));
for(const id of Object.keys(ELITE_WEAPONS)){
 assert.deepEqual(plan(id,[]),[]);
 assert.ok(plan(id,[captured,otherFloor]).length===0);
}
assert.equal(restoreMission(0,8,mission).armoryRunId,mission.armoryRunId);
console.log('PASS all 13 reward schedules, duplicate wins, all prices, inventory, cadence, exhaustion, expiry, and saved mission identity.');
