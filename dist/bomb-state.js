export const BOMB_SECONDS=3,BOMB_SHOT_COST=.5,BOMB_RADIUS=10;
export function addBombTime(run){run.bombLeft=Math.max(0,run.bombLeft||0)+BOMB_SECONDS;}
export function advanceBombTime(run,seconds){if(Number.isFinite(seconds)&&seconds>0){run.bombLeft=Math.max(0,(run.bombLeft||0)-seconds);if(run.bombLeft<1e-8)run.bombLeft=0;}}
// A shot fired before expiry is explosive even if its extra cost exhausts the buff.
export function consumeBombShot(run){if(!(run.bombLeft>0))return false;advanceBombTime(run,BOMB_SHOT_COST);return true;}
export function bombTargets(targets,point,floor,radius=BOMB_RADIUS){
 return targets.filter(a=>!a.found&&a.floor===floor&&a.group.localToWorld(a.focus.clone()).distanceToSquared(point)<=radius*radius+1e-8);
}
