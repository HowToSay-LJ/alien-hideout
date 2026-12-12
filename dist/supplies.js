import {editedBoxes,contentsBonus} from './supply-edits.js';
import {layoutRandom,newLayoutSeed} from './challenge.js';
import {precisionSupplySites} from './precision-layout.js';
import {ULTIMATE_PLANS,ultimateSupplySites} from './ultimate-layouts.js';
export const SUPPLY_VERSION=10;
// Authored placements: [kind, horizontal coordinate, height, depth, floor].
// The first three maps use x/z; larger maps use survey u/v coordinates.
const layouts=[
 [['radar',0,.12,6],['thermal',13,.08,2],['radar',-15,.08,12]],
 [['radar',2,.12,9],['thermal',-24,.12,5],['radar',24,.12,12]],
 [['radar',1,.12,6],['thermal',-27,.12,13],['radar',29,.12,-14],['thermal',3,.12,-19]],
 [['radar',0,.12,-15],['thermal',-29,.12,-13],['radar',29,.12,8],['thermal',-22,.12,24],['radar',12,.12,33]],
 [['radar',0,.12,-15],['thermal',-35,.12,-12],['radar',32,.12,-5],['thermal',-20,.12,40],['radar',37,.12,37]],
 [['radar',0,.12,-15],['thermal',-44,.12,-16],['radar',49,.12,4],['thermal',-48,.12,31],['radar',-15,.12,53],['thermal',31,.12,56],['radar',65,.12,40]],
 [['radar',0,.12,-15,0],['thermal',-71,.12,-21,0],['radar',65,.12,20,0],['thermal',-43,.12,62,0],['radar',49,.12,74,0],
  ['radar',0,.12,-15,1],['thermal',-62,.12,-18,1],['radar',61,.12,20,1],['thermal',-43,.12,62,1],['radar',40,.12,78,1]]
];
for(const level of [7,8])layouts[level]=ULTIMATE_PLANS[level].names.flatMap((_,floor)=>ultimateSupplySites(level,floor).filter((_,i)=>[0,3,5,7,9].includes(i)).map(([x,z],i)=>[i%2?'thermal':'radar',x,.12,z,floor]));
for(const level of [9,10,11])layouts[level]=[0,3,5,7].map((slot,i)=>[i%2?'thermal':'radar',precisionSupplySites(level)[slot][0],.12,precisionSupplySites(level)[slot][1],0]);
export const SUPPLIES=layouts.map((list,level)=>list.map(([kind,x,y,z,floor=0],i)=>({id:`${level}-${i}`,kind,position:[x,y,z],floor,survey:level>=3})));
// The first three sites on each deck are approach paths. A run gets one
// approach box and two to four boxes spread around the outer districts.
export const CITADEL_SUPPLY_SITES=[
 [[0,-15],[-8,-17],[12,-19],[-71,-21],[-84,18],[-43,62],[-60,45],[65,20],[49,74],[72,-21],[18,61],[24,61]],
 [[0,-15],[-8,-17],[12,-19],[-62,-18],[-78,16],[-43,62],[-62,46],[61,20],[40,78],[76,-21],[16,62],[24,62]]
];
function shuffle(list,random){for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
const cache=new Map();
function cacheLayout(key,boxes){
 if(cache.size>=32)cache.delete(cache.keys().next().value);
 cache.set(key,boxes);
 return boxes;
}
function ultimateSupplies(level,seed){
 const key='ultimate:'+level+':'+seed;
 if(cache.has(key))return cache.get(key);
 const random=layoutRandom((seed^Math.imul(level+1,0x7e49a531))>>>0);
 const total=15+Math.floor(random()*6);
 const floors=level===6?CITADEL_SUPPLY_SITES.length:ULTIMATE_PLANS[level].names.length;
 const order=shuffle(Array.from({length:floors},(_,i)=>i),random);
 const boxes=[];
 for(const [i,floor] of order.entries()){
  const count=Math.floor(total/floors)+(i<total%floors?1:0);
  const sites=level===6?CITADEL_SUPPLY_SITES[floor]:ultimateSupplySites(level,floor);
  const outer=shuffle(Array.from({length:sites.length-3},(_,j)=>j+3),random);
  for(const slot of [Math.floor(random()*3),...outer.slice(0,count-1)]){
   const [x,z]=sites[slot];
   boxes.push({id:`${level}-r-${floor}-${slot}`,position:[x,.12,z],floor,survey:true});
  }
 }
 return cacheLayout(key,boxes);
}
const authoredLayouts=new Map();
export function registerSupplyLayout(level,boxes){authoredLayouts.set(level,boxes);}
export function getSupplies(level,seed=0,version=SUPPLY_VERSION,plan){if(plan)return editedBoxes(getSupplies(level,seed,version),plan);if(authoredLayouts.has(level))return authoredLayouts.get(level);return version===1?legacySupplies(level,seed):balancedSupplies(level,seed,version);}
function legacySupplies(level,seed=0,minimum=0){
 if(level===12)return finaleSupplies(seed);
 if(level<6||!seed)return SUPPLIES[level];
 const key=level+':'+seed+(minimum?':min'+minimum:'');if(cache.has(key))return cache.get(key);
 const random=layoutRandom((seed^0x7e49a531)>>>0),result=[];
 for(let floor=0;floor<(level>=9?1:level===6?2:ULTIMATE_PLANS[level].names.length);floor++){
  const count=level>=9?Math.max(minimum,2+Math.floor(random()*4)):3+Math.floor(random()*3),sites=level>=9?precisionSupplySites(level):level===6?CITADEL_SUPPLY_SITES[floor]:ultimateSupplySites(level,floor);
  const selected=[Math.floor(random()*3),...shuffle(Array.from({length:sites.length-3},(_,i)=>i+3),random).slice(0,count-1)];
  const kinds=shuffle(['radar','thermal',...Array.from({length:count-2},()=>random()<.5?'radar':'thermal')],random);
  selected.forEach((slot,i)=>{const [x,z]=sites[slot];result.push({id:`${level}-r-${floor}-${slot}`,kind:kinds[i],position:[x,.12,z],floor,survey:true});});
 }
 if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
}
function turretBoxCount(level,seed){
 if(level<6)return 0;
 const mixed=Math.imul(seed^(seed>>>16),0x85ebca6b)^Math.imul(level+1,0x45d9f3b);
 const roll=layoutRandom(mixed)();
 if(roll<.15)return 1;
 if(roll<.90)return 2;
 return 3;
}
export function newSupplySeed(previous=0,level=6){
 const oldCount=getSupplies(level,previous).length;
 let seed=newLayoutSeed(previous);
 // Changing the total for a replay must not reroll the turret-box prize.
 const turrets=turretBoxCount(level,seed);
 while(getSupplies(level,seed).length===oldCount){
  do{seed=newLayoutSeed(previous);}while(turretBoxCount(level,seed)!==turrets);
 }
 return seed;
}
export function supplyStock(level,picked,seed=0,version=SUPPLY_VERSION,plan){
 const stock={radar:0,thermal:0};
 for(const p of getSupplies(level,seed,version,plan))if(picked.includes(p.id)){
  stock[p.kind]+=1+(p.contentsBonus||0);stock.radar+=p.scanBonus||0;stock.thermal+=p.heatBonus||0;
 }
 return stock;
}
export function swarmSupplyLimit(level){return level<3?0:level<6?5:level<9?7:level<12?5:Infinity;}
const swarmSelections=new WeakMap();
export function hasSwarmSupply(level,id,seed=0,version=SUPPLY_VERSION,plan){
 if(version!==1)return !!getSupplies(level,seed,version,plan).find(p=>p.id===id)?.swarm;
 const cap=swarmSupplyLimit(level);if(!cap)return false;
 const supplies=legacySupplies(level,seed);let selected=swarmSelections.get(supplies);
 if(!selected){
  // Use one shared allowance across the whole map. Preserve each floor's
  // original swarm box so existing collected inventory never disappears.
  const floors=new Set(),required=supplies.filter(p=>{if(floors.has(p.floor))return false;floors.add(p.floor);return true;});
  const random=layoutRandom(((level<6?0:seed)^Math.imul(level+1,0x45d9f3b)^0x6ab73429)>>>0),maximum=Math.min(cap,supplies.length);
  const count=required.length+Math.floor(random()*(maximum-required.length+1));
  selected=new Set(required.map(p=>p.id));
  for(const p of shuffle(supplies.filter(p=>!selected.has(p.id)),random).slice(0,count-required.length))selected.add(p.id);
  swarmSelections.set(supplies,selected);
 }
 return selected.has(id);
}
export function swarmStock(level,picked,seed=0,version=SUPPLY_VERSION,plan){return getSupplies(level,seed,version,plan).filter(p=>picked.includes(p.id)&&hasSwarmSupply(level,p.id,seed,version,plan)).length*(1+contentsBonus(plan));}

// Keep established box counts and bonus contents. About half the boxes on
// each eligible floor now carry a missile, rounded up.
const missileSelections=new WeakMap();
export function hasMissileSupply(level,id,seed=0,version=SUPPLY_VERSION,plan){
 if(version!==1)return !!getSupplies(level,seed,version,plan).find(p=>p.id===id)?.missile;
 if(level<6)return false;
 const supplies=legacySupplies(level,seed);let selected=missileSelections.get(supplies);
 if(!selected){
  selected=new Set();const random=layoutRandom((seed^Math.imul(level+1,0x21f0aaad))>>>0);
  for(const floor of new Set(supplies.map(p=>p.floor))){
   // The combined finale also respects the original map-7 unlock boundary.
   if(level===12&&floor<6)continue;
   const list=supplies.filter(p=>p.floor===floor),plain=list.filter(p=>!hasSwarmSupply(level,p.id,seed,1));
   const pool=[...shuffle(plain,random),...shuffle(list.filter(p=>hasSwarmSupply(level,p.id,seed,1)),random)];
   for(const p of pool.slice(0,Math.ceil(list.length/2)))selected.add(p.id);
  }
  missileSelections.set(supplies,selected);
 }
 return selected.has(id);
}

// Reserve one of the original map's placements for every finale floor.
function finaleSupplies(seed,expanded=false){
 const key=(expanded?'finale-expanded:':'finale:')+seed;if(cache.has(key))return cache.get(key);
 const random=layoutRandom((seed^0xb17e9031)>>>0),count=20+Math.floor(random()*(expanded?11:6));
 const pools=SUPPLIES.slice(0,12).map(list=>shuffle([...list],random)),chosen=pools.map(list=>list.shift());
 chosen.push(...shuffle(pools.flat(),random).slice(0,count-12));
 const result=chosen.map((p,i)=>({...p,id:'12-'+p.id,sourceFloor:p.floor,floor:Number(p.id.split('-')[0]),kind:i===0?'radar':i===1?'thermal':random()<.5?'radar':'thermal'}));
 if(expanded)return cacheLayout(key,result);
 // Reconstruct the previous pool deterministically before retaining 60%.
 // Retained boxes keep their original positions, contents and IDs.
 const bonusRandom=layoutRandom((seed^0x42ca97b1)>>>0),selected=new Set(chosen.map(p=>p.id));
 const bonus=shuffle(SUPPLIES.slice(0,12).flat().filter(p=>!selected.has(p.id)),bonusRandom).slice(0,5);
 result.push(...bonus.map(p=>({...p,id:'12-'+p.id,sourceFloor:p.floor,floor:Number(p.id.split('-')[0]),kind:bonusRandom()<.5?'radar':'thermal'})));
 const reducedCount=Math.round(result.length*.6),kept=[];
 for(let floor=0;floor<12;floor++)kept.push(result.find(p=>p.floor===floor));
 kept.push(...result.filter(p=>!kept.includes(p)).slice(0,reducedCount-12));
 if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(key,kept);return kept;
}
SUPPLIES[12]=finaleSupplies(0);

// One drone bonus on each advanced-map floor. Prefer a non-missile box so
// the established red/yellow missile markings remain easy to recognize.
const droneSelections=new WeakMap();
export function hasDroneSupply(level,id,seed=0,version=SUPPLY_VERSION,plan){
 if(version!==1)return !!getSupplies(level,seed,version,plan).find(p=>p.id===id)?.drone;
 if(level<6)return false;
 const supplies=legacySupplies(level,seed);let selected=droneSelections.get(supplies);
 if(!selected){
  selected=new Set();const random=layoutRandom((seed^Math.imul(level+1,0x58a7f12b))>>>0);
  for(const floor of new Set(supplies.map(p=>p.floor))){
   if(level===12&&floor<6)continue;
   const list=supplies.filter(p=>p.floor===floor),plain=list.filter(p=>!hasMissileSupply(level,p.id,seed,1)),pool=plain.length?plain:list;
   selected.add(pool[Math.floor(random()*pool.length)].id);
  }
  droneSelections.set(supplies,selected);
 }return selected.has(id);
}

const balancedCache=new WeakMap(),bombBalancedCache=new WeakMap(),nukeBalancedCache=new WeakMap(),cappedNukeCache=new WeakMap(),machineBalancedCache=new WeakMap(),turretBalancedCache=new WeakMap();
const weightedTurretCache=new WeakMap(),gravityCache=new WeakMap();
export function hasMachineSupply(level,id,seed=0,version=SUPPLY_VERSION,plan){return version>=6&&!!getSupplies(level,seed,version,plan).find(p=>p.id===id)?.machine;}
export function hasNukeSupply(level,id,seed=0,version=SUPPLY_VERSION,plan){return version>=4&&!!getSupplies(level,seed,version,plan).find(p=>p.id===id)?.nuke;}
export function hasBombSupply(level,id,seed=0,version=SUPPLY_VERSION,plan){return version>=3&&!!getSupplies(level,seed,version,plan).find(p=>p.id===id)?.bomb;}
export function availableSupplyKinds(level,version=SUPPLY_VERSION){const kinds=level<3?['radar','thermal']:level<6?['radar','thermal','swarm']:['radar','thermal','swarm','missile','drone'];if(version>=3&&level>=4)kinds.push('bomb');if(version>=4&&level>=6)kinds.push('nuke');if(version>=6&&level>=4)kinds.push('machine');if(version>=7&&level>=6)kinds.push('turret');if(version>=10&&level>=5)kinds.push('gravity');return kinds;}
function balancedSupplies(level,seed,version){
 const selectedCache=version>=10?gravityCache:version>=9?weightedTurretCache:version>=7?turretBalancedCache:version>=6?machineBalancedCache:version>=5?cappedNukeCache:version>=4?nukeBalancedCache:version>=3?bombBalancedCache:balancedCache;
 const turrets=version>=9?turretBoxCount(level,seed):0;
 let original;
 if(version>=8&&level>=6&&level<=8)original=ultimateSupplies(level,seed);
 else if(version>=8&&level===12)original=finaleSupplies(seed,true);
 else original=legacySupplies(level,seed,turrets===3?3:0);
 if(selectedCache.has(original))return selectedCache.get(original);
 const random=layoutRandom((seed^Math.imul(level+1,0x62c8a3d7))>>>0),kinds=availableSupplyKinds(level,version),counts=Object.fromEntries(kinds.map(k=>[k,0])),assigned=new Map();
 const otherKinds=turrets?kinds.filter(kind=>kind!=='turret'):kinds;
 if(turrets){
  for(const box of shuffle([...original],random).slice(0,turrets))assigned.set(box.id,'turret');
 }
 // Share one allowance across the map; use floor counts to break ties so
 // small decks also get variety. Only primary box types take a slot.
 for(const floor of shuffle([...new Set(original.map(p=>p.floor))],random)){
  const local=Object.fromEntries(kinds.map(k=>[k,0]));
  for(const p of shuffle(original.filter(p=>p.floor===floor),random)){
   if(assigned.has(p.id))continue;
   const eligible=otherKinds.filter(k=>(version<5||k!=='nuke'||counts.nuke<1)&&(k!=='turret'||counts.turret<1)),minimum=Math.min(...eligible.map(k=>counts[k])),pool=eligible.filter(k=>counts[k]===minimum),floorMinimum=Math.min(...pool.map(k=>local[k])),choices=pool.filter(k=>local[k]===floorMinimum),kind=choices[Math.floor(random()*choices.length)];
   assigned.set(p.id,kind);counts[kind]++;local[kind]++;
  }
 }
 const result=original.map(p=>{const primary=assigned.get(p.id);return{...p,primary,kind:primary==='radar'||primary==='thermal'?primary:null,swarm:primary==='swarm',missile:primary==='missile',drone:primary==='drone',...(version>=3?{bomb:primary==='bomb'}:{}),...(version>=4?{nuke:primary==='nuke'}:{}),...(version>=6?{machine:primary==='machine'}:{}),...(version>=7?{turret:primary==='turret'}:{}),...(version>=10?{gravity:primary==='gravity'}:{})};});
 // Advanced boxes keep a scan/heat bonus. Balance those bonus contents as
 // well, independently of the five visible primary box categories.
 const bonus={radar:result.filter(p=>p.kind==='radar').length,thermal:result.filter(p=>p.kind==='thermal').length};
 if(version>=8&&level>=6&&level<=8){
  for(const floor of new Set(result.map(p=>p.floor))){
   const deck=result.filter(p=>p.floor===floor);
   const extras=shuffle(deck.filter(p=>!p.kind),random);
   for(const kind of ['radar','thermal']){
    if(!deck.some(p=>p.kind===kind)){
     extras.pop().kind=kind;
     bonus[kind]++;
    }
   }
  }
 }
 for(const p of shuffle(result.filter(p=>!p.kind),random)){p.kind=bonus.radar===bonus.thermal?(random()<.5?'radar':'thermal'):bonus.radar<bonus.thermal?'radar':'thermal';bonus[p.kind]++;}
 selectedCache.set(original,result);return result;
}
