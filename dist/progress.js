import {restoreMission} from './mission.js';
// Older discoveries survive; the new limited resource state resumes exactly.
export function restoreProgress(levels,stored){
 return levels.map((level,i)=>restoreMission(i,level.count,Array.isArray(stored)?stored[i]:null));
}
