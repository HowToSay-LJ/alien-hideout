export const MACHINE_SECONDS=5,MACHINE_INTERVAL=.01,MACHINE_SHOT_COST=.01;
export function addMachineTime(run){run.machineLeft=Math.max(0,run.machineLeft||0)+MACHINE_SECONDS;}
export function advanceMachineTime(run,seconds){if(Number.isFinite(seconds)&&seconds>0){run.machineLeft=Math.max(0,(run.machineLeft||0)-seconds);if(run.machineLeft<1e-8)run.machineLeft=0;}}
export function consumeMachineShot(run){if(run.status!=='active'||!(run.machineLeft>0)||run.timeLeft<=0)return false;advanceMachineTime(run,MACHINE_SHOT_COST);run.machineShots=(run.machineShots||0)+1;return true;}
export function machineHit(run,id){if(run.found.includes(id))return 0;run.machineHits??={};const hits=(run.machineHits[id]||0)+1;if(hits>=2){delete run.machineHits[id];return 2;}run.machineHits[id]=1;return 1;}
// Simulate elapsed time between rounds so low frame rates neither fire faster
// nor extend a buff. Releasing/repressing cannot bypass the 10 ms cadence.
export class MachineTrigger{
 constructor(){this.reset();}
 reset(){this.held=false;this.cooldown=0;}
 release(){this.held=false;}
 press(run,fire){if(!(run.machineLeft>0)||run.status!=='active')return false;this.held=true;if(this.cooldown<=1e-8){fire();this.cooldown=MACHINE_INTERVAL;}return true;}
 step(run,seconds,advance,fire){
  let left=Math.max(0,seconds);
  while(left>1e-8){
   if(!this.held||!(run.machineLeft>0)||run.status!=='active'){if(!(run.machineLeft>0)||run.status!=='active')this.release();this.cooldown=Math.max(0,this.cooldown-left);advance(left);return;}
   const dt=Math.min(left,this.cooldown,run.machineLeft,run.timeLeft);advance(dt);left-=dt;this.cooldown=Math.max(0,this.cooldown-dt);
   if(!(run.machineLeft>0)||run.status!=='active'){this.release();continue;}
   if(this.cooldown<=1e-8){fire();this.cooldown=MACHINE_INTERVAL;}
   if(dt===0&&run.timeLeft<=0){this.release();advance(left);return;}
  }
 }
}
