// One original map per campaign floor, including every deck of maps 7–9.
export const FINALE=12;
export const FINALE_MISS_ALLOWANCE=3;
export const ORIGINAL_COUNTS=[8,10,12,14,18,24,48,60,90,12,18,24];
export const FINALE_COUNTS=ORIGINAL_COUNTS.map(n=>Math.round(n*.6));
export const FINALE_SELECTION=ORIGINAL_COUNTS.map((n,f)=>Array.from({length:FINALE_COUNTS[f]},(_,i)=>Math.floor((i+.5)*n/FINALE_COUNTS[f])));
export function retainedFinaleId(oldId){let offset=0;for(let floor=0;floor<12;floor++){if(oldId<offset+ORIGINAL_COUNTS[floor]){const i=FINALE_SELECTION[floor].indexOf(oldId-offset);return i<0?null:FINALE_OFFSETS[floor]+i;}offset+=ORIGINAL_COUNTS[floor];}return null;}
export const FINALE_OFFSETS=FINALE_COUNTS.map((_,i)=>FINALE_COUNTS.slice(0,i).reduce((a,b)=>a+b,0));
export const FINALE_TOTAL=FINALE_COUNTS.reduce((a,b)=>a+b,0);
export function finaleMissesLeft(run,ammo){return Math.max(0,Math.min(FINALE_MISS_ALLOWANCE,ammo-(run.machinePrecisionCaptures||0)-(FINALE_TOTAL-run.found.length)));}
export function floorCleared(run,floor){const found=new Set(run.found),start=FINALE_OFFSETS[floor];return Array.from({length:FINALE_COUNTS[floor]},(_,i)=>start+i).every(id=>found.has(id));}
// The first nine floors form one freely searchable area. Clearing every
// target there opens all three final floors together, in any order.
export function unlockedFloor(run){return FINALE_COUNTS.slice(0,9).every((_,i)=>floorCleared(run,i))?11:8;}
export function adjacentFinaleFloor(run,direction){const count=unlockedFloor(run)+1;return (run.floor+direction+count)%count;}
export function canEnterFinaleFloor(run,floor){return Number.isInteger(floor)&&floor>=0&&floor<12&&floor<=unlockedFloor(run);}
export function enterFinaleFloor(run,floor,ammoBudget){
 if(run.status!=='active'||run.timeLeft<=0||!canEnterFinaleFloor(run,floor))return false;
 run.floor=floor;
 if(floor>=9&&!run.precisionStarted){
  // Keep the exact-target base pool; remaining() adds a single three-round
  // reserve while this flag is set, including for existing saved campaigns.
  run.ammoDiscarded=Math.max(0,ammoBudget-run.shots-(FINALE_TOTAL-run.found.length));
  if(run.thirdSpent)run.thirdSpent=0;
  run.precisionStarted=true;
 }
 return true;
}
export const FINALE_LEVEL={name:'万象终局',en:'THE FINAL COMBINATION',art:'finale',finale:true,sky:0xdfe6d6,ground:0xa5b47c,backdrop:0xd3ddc2,
 note:'每层目标减少约 40%，十二层共 202 位，30 分钟、276 发、14 次提示。<br>前 9 层自由切换；清空后解锁最后 3 层，共 32 位目标、35 发、3 次失误机会、零提示。'};
