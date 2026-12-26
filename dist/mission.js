import {restoreRain} from './forge-rain.js';
import {restoreHits} from './forge-state.js';
import {restoreGravityMoves} from './gravity-state.js';
import {advanceTurrets,restoreTurrets,restoreRounds,TURRET_LIMIT} from './turret-state.js';
import {restoreBeacons} from './beacon-state.js';
import {restoreFields} from './field-weapons.js';
import {restoreLesson} from './star-academy.js';
import {advanceMachineTime,MACHINE_SECONDS} from './machine-state.js';
import {restoreNukeBlasts} from './nuke-state.js';
import {advanceBombTime,BOMB_SECONDS} from './bomb-state.js';
import {FINALE,FINALE_MISS_ALLOWANCE,unlockedFloor,enterFinaleFloor,retainedFinaleId} from './finale.js';
import {STAGES} from './stages.js';
import {newLayoutSeed} from './challenge.js';
import {contentsBonus,validEditPlan} from './supply-edits.js';
import {availableSupplyKinds,SUPPLY_VERSION,getSupplies,supplyStock,newSupplySeed,swarmStock,hasMissileSupply,hasDroneSupply,hasBombSupply,hasNukeSupply,hasMachineSupply} from './supplies.js';
import {restoreDrones} from './drone-state.js';
import {restoreSwarmParticles} from './swarm-state.js';
export const LOADOUTS=[
 {seconds:240,ammo:16,hints:2,radar:2,thermal:1},
 {seconds:300,ammo:20,hints:2,radar:2,thermal:1},
 {seconds:360,ammo:24,hints:3,radar:2,thermal:2},
 {seconds:420,ammo:28,hints:3,radar:3,thermal:2},
 {seconds:540,ammo:36,hints:4,radar:3,thermal:2},
 {seconds:660,ammo:48,hints:4,radar:4,thermal:3},
 {seconds:600,ammo:60,hints:2,radar:6,thermal:4},
 {seconds:600,ammo:72,hints:2},
 {seconds:600,ammo:102,hints:2},
 {seconds:120,ammo:12,hints:0},
 {seconds:120,ammo:18,hints:0},
 {seconds:120,ammo:24,hints:0}
];
LOADOUTS[12]={seconds:1800,ammo:276,hints:14};
const integer=(v,max)=>Number.isFinite(Number(v))?Math.min(max,Math.max(0,Math.floor(Number(v)))):0;
export function freshMission(index,found=[],seed,supplySeed){return{...(index===FINALE?{campaignVersion:2,ammoDiscarded:0,precisionStarted:false,finaleTimeLimit:LOADOUTS[index].seconds}:{}),...(index>=9&&index<=11?{swarmAmmoDiscarded:0}:{}),rulesVersion:5,supplyVersion:SUPPLY_VERSION,layoutSeed:index>=6?(seed??newLayoutSeed()):0,supplySeed:index>=6?(supplySeed??newSupplySeed(0,index)):0,found:[...found],shots:0,hints:0,timeLeft:LOADOUTS[index].seconds,items:{radar:0,thermal:0},picked:[],floor:0,status:'active',reason:null,phaseMoves:{},phaseDodges:0,jamLeft:0,swarmUsed:0,swarmParticles:[],missileUsed:0,missilePicked:[],droneUsed:0,dronePicked:[],drones:[],bombUsed:0,bombPicked:[],bombLeft:0,machineUsed:0,machinePicked:[],machineLeft:0,machineShots:0,machineHits:{},machinePrecisionCaptures:0,gravityUsed:0,gravityMoves:{},turretUsed:0,turrets:[],turretRounds:[],nukeUsed:0,nukePicked:[],nukeBlasts:[],destroyedPickups:[]};}
export function missionStarted(index,run){
 return !!(run.armoryRunId||run.found.length||run.shots||run.thirdExtra||run.hints||run.picked.length||run.timeLeft<LOADOUTS[index].seconds);
}
import {restoreCapsules} from './capsule-state.js';
import {restoreFactories} from './factory-state.js';
import {restoreRush} from './rush.js';
export function restoreMission(index,total,stored){
 let s=stored&&typeof stored==='object'?stored:{};const limit=LOADOUTS[index];
 if(index===FINALE&&s.rulesVersion&&s.campaignVersion!==2){
  const oldFound=[...new Set((Array.isArray(s.found)?s.found:[]).filter(id=>Number.isInteger(id)&&id>=0&&id<338))],found=oldFound.map(retainedFinaleId).filter(n=>n!==null);
  const reserveLeft=Math.round(Math.max(0,Math.min(5,460-(s.shots||0)-(s.ammoDiscarded||0)+5-(338-oldFound.length)))*.6);
  const oldLimit=s.finaleTimeLimit===3000?3000:2400;
  s={...s,campaignVersion:2,found,shots:found.length+Math.round(Math.max(0,(s.shots||0)-oldFound.length)*.6),hints:Math.round((s.hints||0)*.6),timeLeft:Number.isFinite(s.timeLeft)?Math.min(1800,Math.max(0,s.timeLeft)*1800/oldLimit):1800,finaleTimeLimit:1800,ammoDiscarded:0,phaseMoves:{},phaseDodges:0};
  if(s.precisionStarted)s.ammoDiscarded=Math.max(0,276-s.shots+3-(202-found.length+reserveLeft));
 }
 const found=Array.isArray(s.found)?[...new Set(s.found.filter(id=>Number.isInteger(id)&&id>=0&&id<total))]:[];
 const validSeed=Number.isInteger(s.layoutSeed)&&s.layoutSeed>=0&&s.layoutSeed<=4294967295;
 const seed=s.rulesVersion>=3&&validSeed?s.layoutSeed:s.rulesVersion?0:undefined;
 const validSupplySeed=Number.isInteger(s.supplySeed)&&s.supplySeed>=0&&s.supplySeed<=4294967295;
 // Existing runs keep their fixed boxes, contents and collected IDs. Only
 // a new challenge rolls supplies, independently of the alien layout.
 const supplySeed=s.rulesVersion>=4&&validSupplySeed?s.supplySeed:s.rulesVersion?0:undefined;
 const run=freshMission(index,found,seed,supplySeed);
 if(s.capsules)run.capsules=restoreCapsules(s.capsules);
 if(s.factories)run.factories=restoreFactories(s.factories,s.floor??0);
 if(s.rushBlades)run.rushBlades=restoreRush(s.rushBlades);
 if(s.meleeDamage)run.meleeDamage=restoreHits(s.meleeDamage,total,found);
 if(s.jiangDefeats&&typeof s.jiangDefeats==='object'){
   run.jiangDefeats=Object.fromEntries(Object.entries(s.jiangDefeats).filter(([id,n])=>
     /^[a-zA-Z0-9-]{1,80}$/.test(id)&&Number.isSafeInteger(n)&&n>0&&n<=found.length));
 }
 for(const [id,d] of Object.entries(s.magnetArmies??{})){
   if(!/^[a-zA-Z0-9-]{1,80}$/.test(id)||!Array.isArray(d?.counts)||d.counts.length!==6||!d.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=512)||!Number.isSafeInteger(d.scrap)||d.scrap<0||!Number.isInteger(d.pick)||d.pick<0||d.pick>5)continue;
   const turrets=Array.isArray(d.turrets)?d.turrets.filter(p=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)).slice(0,d.counts[2]):[];
   (run.magnetArmies??={})[id]={counts:d.counts,pick:d.pick,scrap:d.scrap,auto:!!d.auto,turrets,wind:Math.max(0,Math.min(16,+d.wind||0)),order:Math.max(0,Math.min(18,+d.order||0))};
 }
 if(s.mirrorCrews&&typeof s.mirrorCrews==='object'){
   run.mirrorCrews=Object.fromEntries(Object.entries(s.mirrorCrews).filter(([id,n])=>
     /^[a-zA-Z0-9-]{1,80}$/.test(id)&&Number.isSafeInteger(n)&&n>0&&n<=found.length*102));
   for(const [id,size] of Object.entries(run.mirrorCrews)){
     const swings=s.mirrorSwings?.[id];
     if(Array.isArray(swings)){
       (run.mirrorSwings??={})[id]=swings.slice(0,size).map(n=>Number.isInteger(n)&&n>=0&&n<10?n:0);
     }
   }
 }
 if(s.rains?.length)run.rains=restoreRain(s.rains,STAGES[index].floors||1);
 if(s.thirdHits)for(const [id,n] of Object.entries(s.thirdHits)){
   if(Number.isInteger(n)&&n>0&&n<=9&&run.meleeDamage?.[id]>=10*n)(run.thirdHits??={})[id]=n;
 }
 if(Number.isInteger(s.instrumentUses)&&s.instrumentUses>=1&&s.instrumentUses<=2)run.instrumentUses=s.instrumentUses;
 if(s.timeRescueUsed===true)run.timeRescueUsed=true;
 if(s.missCoverUsed===true)run.missCoverUsed=true;
 if(s.editPending===true)run.editPending=true;
 if(validEditPlan(s.editPlan,index,availableSupplyKinds(index)) && getSupplies(index,run.supplySeed,SUPPLY_VERSION,s.editPlan))run.editPlan=s.editPlan;
 const beacons=restoreBeacons(s.beacons,STAGES[index].floors||1,total);
 if(beacons.length)run.beacons=beacons;
 const fields=restoreFields(s.fields,STAGES[index].floors||1,total);
 if(fields.length)run.fields=fields;
 if(fields.some(f=>f.id==='spool') && typeof s.spoolUseRifleAmmo==='boolean')run.spoolUseRifleAmmo=s.spoolUseRifleAmmo;
 const lesson=restoreLesson(s.starLesson,STAGES[index].floors||1);
 if(lesson)run.starLesson=lesson;
 if(typeof s.armoryRunId==='string' && /^[a-z0-9-]{1,80}$/i.test(s.armoryRunId))run.armoryRunId=s.armoryRunId;
 if(run.armoryRunId && Array.isArray(s.rewardCaptures)){
  const recorded=new Set(s.rewardCaptures);
  run.rewardCaptures=found.filter(id=>recorded.has(id));
 }
 if(s.chartPins && typeof s.chartPins==='object'){
  run.chartPins={};
  for(let floor=0;floor<(STAGES[index].floors||1);floor++){
   const points=s.chartPins[floor];
   if(Array.isArray(points)) run.chartPins[floor]=points.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)).map(({x,z})=>({x,z}));
  }
 }
 const changedSupplies=index>=5;
 const unopened=s.rulesVersion===5&&s.status==='active'&&s.timeLeft===limit.seconds&&
  !s.shots&&!s.thirdExtra&&!s.hints&&!found.length&&!s.picked?.length&&!s.floor&&!s.phaseDodges&&!s.walkViews;
 if(s.rulesVersion&&!(changedSupplies&&unopened)){
  run.supplyVersion=Number.isInteger(s.supplyVersion)&&s.supplyVersion>=1&&s.supplyVersion<=SUPPLY_VERSION?s.supplyVersion:1;
 }
 if(s.walkViews&&typeof s.walkViews==='object'){
  run.walkViews={};for(let floor=0;floor<(STAGES[index].floors||1);floor++){const v=s.walkViews[floor];if(v&&Array.isArray(v.position)&&v.position.length===3&&v.position.every(n=>Number.isFinite(n)&&Math.abs(n)<5000)&&Number.isFinite(v.yaw)&&Math.abs(v.yaw)<10000&&Number.isFinite(v.pitch)&&Math.abs(v.pitch)<=1.5)run.walkViews[floor]={position:[...v.position],yaw:v.yaw,pitch:v.pitch};}
 }
 // Earlier unlimited runs keep discoveries but start the new resource rules
 // with a full allowance. Subsequent reloads never refill a limited run.
 if([1,2,3,4,5].includes(s.rulesVersion)){
  if(s.thirdExtra||s.thirdSpent){
   run.thirdExtra=integer(s.thirdExtra,(limit.ammo+3)*10);
   run.thirdSpent=integer(s.thirdSpent,9);
  }
  run.shots=integer(s.shots,limit.ammo+(index===FINALE?FINALE_MISS_ALLOWANCE:0));run.hints=integer(s.hints,limit.hints);
  // Campaign migration happens once above; reloads never refill the timer.
  const previousSeconds=limit.seconds;
  run.timeLeft=Number.isFinite(s.timeLeft)?Math.min(previousSeconds,Math.max(0,s.timeLeft))+(limit.seconds-previousSeconds):limit.seconds;
  // Previous free tools are replaced by an empty bag; discoveries, time,
  // ammunition and genuine hints remain intact when upgrading to pickups.
  if(s.rulesVersion>=2){
   run.picked=Array.isArray(s.picked)?[...new Set(s.picked.filter(id=>getSupplies(index,run.supplySeed,run.supplyVersion,run.editPlan).some(p=>p.id===id)))]:[];
   const earned=supplyStock(index,run.picked,run.supplySeed,run.supplyVersion,run.editPlan);
   for(const kind of ['radar','thermal'])run.items[kind]=integer(s.items?.[kind],earned[kind]);
   run.floor=Number.isInteger(s.floor)?Math.max(0,Math.min((STAGES[index].floors||1)-1,s.floor)):0;
  }
 }
 if(s.phaseMoves&&typeof s.phaseMoves==='object')for(const [id,m]of Object.entries(s.phaseMoves)){if(/^\d+$/.test(id)&&+id<total&&m&&typeof m.spot==='string'&&/^\d+:\d+:\d+:\d+$/.test(m.spot)&&m.spot.length<40)run.phaseMoves[id]={spot:m.spot,dodged:true};}
 run.phaseDodges=integer(s.phaseDodges,total);
 run.jamLeft=Number.isFinite(s.jamLeft)?Math.max(0,Math.min(60,s.jamLeft)):0;
 run.gravityUsed=integer(s.gravityUsed,gravityCapacity(index,run));
 if(run.gravityUsed>0)run.gravityMoves=restoreGravityMoves(s.gravityMoves,total,run.found,run.gravityUsed);
 run.turretUsed=integer(s.turretUsed,turretCapacity(index,run));
 run.turrets=restoreTurrets(s.turrets,run.turretUsed,STAGES[index].floors||1);
 run.turretRounds=restoreRounds(s.turretRounds,run.turretUsed,STAGES[index].floors||1);
 run.machinePicked=Array.isArray(s.machinePicked)?[...new Set(s.machinePicked.filter(id=>run.picked.includes(id)&&hasMachineSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)))]:[];
 run.machineUsed=integer(s.machineUsed,run.machinePicked.length*(1+contentsBonus(run.editPlan)));
 run.machineLeft=Number.isFinite(s.machineLeft)?Math.max(0,Math.min(run.machineUsed*MACHINE_SECONDS,s.machineLeft)):0;
 run.machineShots=integer(s.machineShots,1000000);
 if(s.armoryShots>0)run.armoryShots=integer(s.armoryShots,1000000);
 if(s.spoolExtraRounds>0)run.spoolExtraRounds=integer(s.spoolExtraRounds,Math.floor(run.shots/2));
 if(s.machineHits&&typeof s.machineHits==='object')for(const [id,hits]of Object.entries(s.machineHits))if(/^\d+$/.test(id)&&+id<total&&!found.includes(+id)&&hits===1)run.machineHits[id]=1;
 run.machinePrecisionCaptures=integer(s.machinePrecisionCaptures,index>=9?found.length:0);
 run.nukePicked=Array.isArray(s.nukePicked)?[...new Set(s.nukePicked.filter(id=>run.picked.includes(id)&&hasNukeSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)))]:[];
 run.nukeUsed=integer(s.nukeUsed,run.nukePicked.length*(1+contentsBonus(run.editPlan)));run.nukeBlasts=restoreNukeBlasts(s.nukeBlasts,run.nukeUsed,STAGES[index].floors||1);
 if(s.novaBlasts)run.novaBlasts=[0,1].map(i=>restoreNukeBlasts(s.novaBlasts[i],2048,STAGES[index].floors||1));
 run.destroyedPickups=run.nukeBlasts.length&&Array.isArray(s.destroyedPickups)?[...new Set(s.destroyedPickups.filter(id=>!run.picked.includes(id)&&getSupplies(index,run.supplySeed,run.supplyVersion,run.editPlan).some(p=>p.id===id)))]:[];
 run.bombPicked=Array.isArray(s.bombPicked)?[...new Set(s.bombPicked.filter(id=>run.picked.includes(id)&&hasBombSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)))]:[];
 run.bombUsed=integer(s.bombUsed,run.bombPicked.length*(1+contentsBonus(run.editPlan)));
 run.bombLeft=Number.isFinite(s.bombLeft)?Math.max(0,Math.min(run.bombUsed*BOMB_SECONDS,s.bombLeft)):0;
 run.dronePicked=Array.isArray(s.dronePicked)?[...new Set(s.dronePicked.filter(id=>run.picked.includes(id)&&hasDroneSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)))]:[];
 run.droneUsed=integer(s.droneUsed,run.dronePicked.length*(1+contentsBonus(run.editPlan)));
 run.drones=restoreDrones(s.drones??(s.drone?[s.drone]:[]),run.droneUsed,STAGES[index].floors||1);
 run.missilePicked=Array.isArray(s.missilePicked)?[...new Set(s.missilePicked.filter(id=>run.picked.includes(id)&&hasMissileSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)))]:[];
 run.missileUsed=integer(s.missileUsed,run.missilePicked.length*(1+contentsBonus(run.editPlan)));
 run.swarmUsed=integer(s.swarmUsed,swarmStock(index,run.picked,run.supplySeed,run.supplyVersion,run.editPlan));
 run.swarmParticles=restoreSwarmParticles(s.swarmParticles,run.swarmUsed,STAGES[index].floors||1);
 if(index>=9&&index<=11)run.swarmAmmoDiscarded=integer(s.swarmAmmoDiscarded,run.found.length);
 if(index===FINALE){
  run.floor=Math.min(run.floor,unlockedFloor(run));
  run.ammoDiscarded=integer(s.ammoDiscarded,limit.ammo);
  run.precisionStarted=!!s.precisionStarted&&unlockedFloor(run)>=9;
  if(run.floor>=9&&!run.precisionStarted)enterFinaleFloor(run,run.floor,limit.ammo);
 }
 resolveMission(index,run,total);return run;
}
export function remaining(index,run){if(run.practice)return{ammo:Infinity,hints:0,radar:run.practiceStock.radar,thermal:run.practiceStock.thermal};const b=LOADOUTS[index],earned=supplyStock(index,run.picked,run.supplySeed,run.supplyVersion,run.editPlan);return{ammo:Math.max(0,b.ammo-run.shots-(index>=9&&index<=11?run.swarmAmmoDiscarded||0:0)-(index===FINALE?run.ammoDiscarded||0:0)+(index===FINALE&&run.precisionStarted?FINALE_MISS_ALLOWANCE:0)),hints:index===FINALE&&run.precisionStarted?0:Math.max(0,b.hints-run.hints),radar:Math.max(0,earned.radar-run.items.radar),thermal:Math.max(0,earned.thermal-run.items.thermal)};}
// A full unit is one first-person round or ten third-person rounds.
// Keep the remainder in the shared run, including while another view is active.
export function rifleAmmo(index,run,third=false){
 const tenths=Math.max(0,remaining(index,run).ammo*10-(run.thirdSpent||0));
 return third?tenths:Math.floor(tenths/10);
}
export function spendRifle(index,run,third=false){
 if(!third)return rifleAmmo(index,run)>0&&spendResource(index,run,'shot');
 if(run.status!=='active'||run.timeLeft<=0||rifleAmmo(index,run,true)<1)return false;
 run.thirdSpent=((run.thirdSpent||0)+1)%10;
 if(run.thirdSpent===0)run.shots++;
 else run.thirdExtra=(run.thirdExtra||0)+1;
 return true;
}
export function refundRifle(run,third=false){
 if(!third){run.shots--;return;}
 if(run.thirdSpent===0)run.shots--;
 else run.thirdExtra--;
 run.thirdSpent=(run.thirdSpent+9)%10;
}
export function noteThirdHit(run,id){
 const paid=run.thirdHits??={};
 paid[id]=(paid[id]||0)+1;
}
// Precision stages charge one full unit for a free capture or a full-strength
// finishing hit. Count earlier chips on that visitor toward the same unit.
export function finishPrecisionHit(run,id){
 const n=run.thirdHits?.[id]||0;
 if(!n)return;
 delete run.thirdHits[id];
 for(let i=0;i<n;i++)refundRifle(run,true);
 run.armoryShots=(run.armoryShots||0)+n;
}
export function ammoMargin(index,run,total){
 const needed=total-run.found.length;
 const full=remaining(index,run).ammo-(run.machinePrecisionCaptures||0);
 if(!run.thirdExtra&&!run.thirdSpent)return (full-needed)*10;
 let units=(full-needed)*10-(run.thirdSpent||0);
 // Several partially damaged visitors can share one full unit of ammo.
 for(const [id,damage] of Object.entries(run.meleeDamage||{})){
   if(!run.found.includes(+id))units+=((index>=9&&index<12)||run.precisionStarted)?(run.thirdHits?.[id]??Math.floor(damage/10)):Math.floor(damage/10);
 }
 return units;
}
export function recordSwarmCapture(index,run,id){
 if(run.found.includes(id))return false;run.found.push(id);
 // Free captures must not turn zero-error stages into spare-ammo stages.
 if(index>=9&&index<=11)run.swarmAmmoDiscarded=(run.swarmAmmoDiscarded||0)+1;
 if(index===FINALE&&run.precisionStarted)run.ammoDiscarded++;
 return true;
}
export function collectSupply(index,run,id,floor=run.floor){
 const p=getSupplies(index,run.supplySeed,run.supplyVersion,run.editPlan).find(p=>p.id===id);
 if(!p||run.status!=='active'||run.timeLeft<=0||run.picked.includes(id)||(run.destroyedPickups||[]).includes(id)||p.floor!==floor)return false;
 run.picked.push(id);if(hasMachineSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)){run.machinePicked??=[];run.machinePicked.push(id);}if(hasNukeSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)){run.nukePicked??=[];run.nukePicked.push(id);}if(hasBombSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)){run.bombPicked??=[];run.bombPicked.push(id);}if(hasDroneSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)){run.dronePicked??=[];run.dronePicked.push(id);}if(hasMissileSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)){run.missilePicked??=[];run.missilePicked.push(id);}return true;
}
export function advanceTime(run,seconds,clockCredit=0){if(run.status==='active'&&Number.isFinite(seconds)&&seconds>0){advanceBombTime(run,seconds);advanceMachineTime(run,seconds);advanceTurrets(run,seconds);if(run.practice)run.elapsed+=seconds;else run.timeLeft=Math.max(0,run.timeLeft-(seconds-clockCredit));run.jamLeft=Math.max(0,(run.jamLeft||0)-seconds);if(run.jamLeft<1e-8)run.jamLeft=0;}}
function gravityCapacity(index,run){
 if(index<5||run.supplyVersion<10)return 0;
 return getSupplies(index,run.supplySeed,run.supplyVersion,run.editPlan).filter(box=>box.gravity&&run.picked.includes(box.id)).length*(1+contentsBonus(run.editPlan));
}
export function gravityRemaining(index,run){
 return run.practice?run.practiceStock.gravity:Math.max(0,gravityCapacity(index,run)-run.gravityUsed);
}
function turretCapacity(index,run){
 if(run.supplyVersion<7||index<6)return 0;
 return (2+contentsBonus(run.editPlan))*getSupplies(index,run.supplySeed,run.supplyVersion,run.editPlan).filter(p=>p.turret&&run.picked.includes(p.id)).length;
}
export function turretRemaining(index,run){
 return run.practice?run.practiceStock.turret:Math.max(0,turretCapacity(index,run)-run.turretUsed);
}
export function spendResource(index,run,kind){
 if(kind==='gravity'){
  if(run.status!=='active'||run.timeLeft<=0||gravityRemaining(index,run)<1)return false;
  if(run.practice)run.practiceStock.gravity--;
  run.gravityUsed++;return true;
 }
 if(kind==='turret'){
  if(run.status!=='active'||run.timeLeft<=0||run.turrets.length>=TURRET_LIMIT||turretRemaining(index,run)<1)return false;
  if(run.practice)run.practiceStock.turret--;
  run.turretUsed++;return true;
 }
 if(run.practice){
  if(run.status!=='active')return false;if(kind==='shot'){run.shots++;return true;}
  if(kind==='machine'){if((run.practiceStock.machine||0)<=0)return false;run.practiceStock.machine--;run.machineUsed=(run.machineUsed||0)+1;return true;}
  if(kind==='nuke'){if((run.practiceStock.nuke||0)<=0)return false;run.practiceStock.nuke--;run.nukeUsed=(run.nukeUsed||0)+1;return true;}
  if(kind==='bomb'){if((run.practiceStock.bomb||0)<=0)return false;run.practiceStock.bomb--;run.bombUsed=(run.bombUsed||0)+1;return true;}
  if(kind==='drone'){if((run.practiceStock.drone||0)<=0)return false;run.practiceStock.drone--;run.droneUsed=(run.droneUsed||0)+1;return true;}
  if(kind==='missile'){if((run.practiceStock.missile||0)<=0)return false;run.practiceStock.missile--;run.missileUsed=(run.missileUsed||0)+1;return true;}
  if(!['radar','thermal','swarm'].includes(kind)||run.practiceStock[kind]<=0||(kind!=='swarm'&&run.jamLeft>0))return false;
  run.practiceStock[kind]--;if(kind==='swarm')run.swarmUsed++;else run.items[kind]++;return true;
 }
 if(kind==='machine'){if(run.status!=='active'||run.timeLeft<=0||machineRemaining(index,run)<=0)return false;run.machineUsed=(run.machineUsed||0)+1;return true;}
 if(kind==='nuke'){if(run.status!=='active'||run.timeLeft<=0||nukeRemaining(index,run)<=0)return false;run.nukeUsed=(run.nukeUsed||0)+1;return true;}
 if(kind==='bomb'){if(run.status!=='active'||run.timeLeft<=0||bombRemaining(index,run)<=0)return false;run.bombUsed=(run.bombUsed||0)+1;return true;}
 if(kind==='drone'){if(run.status!=='active'||run.timeLeft<=0||droneRemaining(index,run)<=0)return false;run.droneUsed=(run.droneUsed||0)+1;return true;}
 if(kind==='missile'){if(run.status!=='active'||run.timeLeft<=0||missileRemaining(index,run)<=0)return false;run.missileUsed=(run.missileUsed||0)+1;return true;}
 if(kind==='swarm'){if(run.status!=='active'||run.timeLeft<=0||swarmRemaining(index,run)<=0)return false;run.swarmUsed=(run.swarmUsed||0)+1;return true;}
 if(!['shot','hint','radar','thermal'].includes(kind)||run.status!=='active'||run.timeLeft<=0)return false;
 if(kind!=='shot'&&run.jamLeft>0)return false;
 const key=kind==='shot'?'ammo':kind==='hint'?'hints':kind;
 if(!['ammo','hints','radar','thermal'].includes(key)||remaining(index,run)[key]<=0)return false;
 if(kind==='shot')run.shots++;else if(kind==='hint')run.hints++;else run.items[kind]++;
 return true;
}
export function spendThreadShot(index,run,ordinaryRounds){
 if(run.status!=='active' || (!run.practice && run.timeLeft<=0))return false;
 if(ordinaryRounds===0){run.armoryShots=(run.armoryShots||0)+1;return true;}
 if(ordinaryRounds!==2 || rifleAmmo(index,run)<2)return false;
 run.shots+=2;run.spoolExtraRounds=(run.spoolExtraRounds||0)+1;return true;
}
export function machineRemaining(index,run){if(run.practice)return run.practiceStock.machine||0;return Math.max(0,(run.machinePicked||[]).filter(id=>hasMachineSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)).length*(1+contentsBonus(run.editPlan))-(run.machineUsed||0));}
export function recordMachineCapture(index,run,id){
 if(run.found.includes(id))return false;run.found.push(id);delete run.machineHits?.[id];
 // Keep ordinary ammunition untouched; retain the original precision-stage miss allowance separately.
 if(!run.practice&&((index>=9&&index<=11)||(index===FINALE&&run.precisionStarted)))run.machinePrecisionCaptures=(run.machinePrecisionCaptures||0)+1;
 return true;
}
export function nukeRemaining(index,run){if(run.practice)return run.practiceStock.nuke||0;return Math.max(0,(run.nukePicked||[]).filter(id=>hasNukeSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)).length*(1+contentsBonus(run.editPlan))-(run.nukeUsed||0));}
export function bombRemaining(index,run){if(run.practice)return run.practiceStock.bomb||0;return Math.max(0,(run.bombPicked||[]).filter(id=>hasBombSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)).length*(1+contentsBonus(run.editPlan))-(run.bombUsed||0));}
// One paid round covers the first blast capture. Extra captures keep precision-stage ammo aligned.
export function recordBombCaptures(index,run,ids){let count=0;for(const id of new Set(ids)){if(run.found.includes(id))continue;if(count++===0)run.found.push(id);else recordSwarmCapture(index,run,id);}return count;}
export function droneRemaining(index,run){if(run.practice)return run.practiceStock.drone||0;return Math.max(0,(run.dronePicked||[]).filter(id=>hasDroneSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)).length*(1+contentsBonus(run.editPlan))-(run.droneUsed||0));}
export function missileRemaining(index,run){if(run.practice)return run.practiceStock.missile||0;return Math.max(0,(run.missilePicked||[]).filter(id=>hasMissileSupply(index,id,run.supplySeed,run.supplyVersion,run.editPlan)).length*(1+contentsBonus(run.editPlan))-(run.missileUsed||0));}
export function swarmRemaining(index,run){if(run.practice)return run.practiceStock.swarm;return Math.max(0,swarmStock(index,run.picked,run.supplySeed,run.supplyVersion,run.editPlan)-(run.swarmUsed||0));}
export function resolveMission(index,run,total){
 if(run.practice){run.status=run.found.length>=total?'won':'active';run.reason=null;return run.status;}
 // Evaluate after hit registration: a final target hit by the final round wins.
 if(run.found.length>=total){run.status='won';run.reason=null;}
 else if(run.timeLeft<=0){run.status='lost';run.reason='time';}
 // One round is needed per remaining visitor, across all floors. Equality
 // is still winnable; a miss that takes ammunition below this ends the run.
 else if(ammoMargin(index,run,total)<0){run.status='lost';run.reason='ammo';}
 return run.status;
}
export function missionResult(index,run,total){const b=LOADOUTS[index],left=remaining(index,run);return{found:run.found.length,total,shots:run.shots+(run.thirdExtra||0)-(run.spoolExtraRounds||0)+(run.phaseDodges||0)+(run.machineShots||0)+(run.armoryShots||0),hints:run.hints,toolsUsed:run.items.radar+run.items.thermal+(run.swarmUsed||0)+(run.missileUsed||0)+(run.droneUsed||0)+(run.bombUsed||0)+(run.nukeUsed||0)+(run.machineUsed||0)+(run.turretUsed||0)+(run.gravityUsed||0),gravityUsed:run.gravityUsed||0,turretUsed:run.turretUsed||0,machineUsed:run.machineUsed||0,nukeUsed:run.nukeUsed||0,bombUsed:run.bombUsed||0,droneUsed:run.droneUsed||0,missileUsed:run.missileUsed||0,swarmUsed:run.swarmUsed||0,radarUsed:run.items.radar,thermalUsed:run.items.thermal,ammoLeft:left.ammo,secondsUsed:run.practice?run.elapsed:Math.max(0,b.seconds-run.timeLeft),status:run.status,reason:run.reason};}
export function formatTime(seconds){if(seconds===Infinity)return'不限';const n=Math.max(0,Math.ceil(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
