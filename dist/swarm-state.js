export const SWARM_COUNT=20,SWARM_SPEED=2,SWARM_RADIUS=.14;
export function restoreSwarmParticles(value,used,floors){
 if(!Array.isArray(value))return[];
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<5000);
 return value.slice(0,used*SWARM_COUNT).filter(p=>p&&Number.isInteger(p.floor)&&p.floor>=0&&p.floor<floors&&vector(p.position)&&vector(p.heading)&&vector(p.normal)&&['ground','climb','edge','crest','fall'].includes(p.mode)&&Number.isFinite(p.edgeTop??0)).map(p=>({floor:p.floor,position:[...p.position],heading:[...p.heading],normal:[...p.normal],mode:p.mode,edgeTop:p.edgeTop||0,active:p.active!==false}));
}
