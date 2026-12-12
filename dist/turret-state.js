export const TURRET_LIFETIME = 200;
export const TURRET_RELOAD = 10;
export const TURRET_RADIUS = 30;
export const TURRET_LIMIT = 2;

export function turretShells(turret) {
  return Math.max(0, Math.floor((turret.age + 1e-8) / TURRET_RELOAD) - turret.fired);
}

export function addTurret(run, point) {
  if (run.turrets.length >= TURRET_LIMIT || run.status !== 'active') return null;
  const turret = {id: run.turretUsed, floor: run.floor, point: [...point], age: 0, fired: 0};
  run.turrets.push(turret);
  return turret;
}

export function advanceTurrets(run, seconds) {
  if (!run.turrets?.length || !Number.isFinite(seconds) || seconds <= 0) return;
  for (const turret of run.turrets) turret.age += seconds;
  if (run.turrets.some(t => t.age >= TURRET_LIFETIME - 1e-8)) {
    run.turrets = run.turrets.filter(t => t.age < TURRET_LIFETIME - 1e-8);
  }
}

export function spendTurretShell(run, turret) {
  if (run.status !== 'active' || !run.turrets.includes(turret) ||
      turret.floor !== run.floor || turretShells(turret) < 1) return false;
  turret.fired++;
  return true;
}

const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<5000);

function flight(start,end){
  const dx=end[0]-start[0],dy=end[1]-start[1],dz=end[2]-start[2];
  const distance=Math.hypot(dx,dy,dz);
  return {duration:Math.min(2.8,1.2+distance*.012),rise:Math.min(24,5+Math.hypot(dx,dz)*.17)+Math.abs(dy)*.55};
}

export function launchTurretRound(run,turret,start,end){
  if(!validPoint(start)||!validPoint(end)||!spendTurretShell(run,turret))return null;
  const round={turret:turret.id,shot:turret.fired,floor:turret.floor,start:[...start],end:[...end],age:0,...flight(start,end)};
  run.turretRounds.push(round);
  return round;
}

// A short authored arc keeps both the climb and the drop readable at every map scale.
export function sampleRound(round,progress,position){
  const t=Math.max(0,Math.min(1,progress)),a=round.start,b=round.end;
  return position.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+Math.sin(Math.PI*t)*round.rise,a[2]+(b[2]-a[2])*t);
}

export function advanceRounds(run,seconds,onImpact){
  if(run.status!=='active'||!run.turretRounds?.length||!(seconds>0)||!Number.isFinite(seconds))return;
  const landed=[];
  run.turretRounds=run.turretRounds.filter(r=>{
    r.age=Math.min(r.duration,r.age+seconds);
    if(r.age+1e-8<r.duration)return true;
    landed.push(r);return false;
  });
  for(const r of landed)onImpact(r);
}

export function restoreRounds(saved,deployments,floors){
  const rounds=[],ids=new Set();
  if(!Array.isArray(saved))return rounds;
  for(const r of saved){
    if(!r||!Number.isInteger(r.turret)||r.turret<1||r.turret>deployments||!Number.isInteger(r.shot)||
      r.shot<1||r.shot>=TURRET_LIFETIME/TURRET_RELOAD||!Number.isInteger(r.floor)||r.floor<0||r.floor>=floors||
      !validPoint(r.start)||!validPoint(r.end)||!Number.isFinite(r.age)||r.age<0)continue;
    const path=flight(r.start,r.end),key=r.turret+'-'+r.shot;
    if(r.age>=path.duration||ids.has(key))continue;
    ids.add(key);rounds.push({turret:r.turret,shot:r.shot,floor:r.floor,start:[...r.start],end:[...r.end],age:r.age,...path});
  }
  return rounds;
}

export function restoreTurrets(saved, deployments, floors) {
  if (!Array.isArray(saved)) return [];
  const restored = [];
  for (const t of saved) {
    if (!t || !Number.isInteger(t.id) || t.id < 1 || t.id > deployments ||
        restored.some(entry => entry.id === t.id) ||
        !Number.isInteger(t.floor) || t.floor < 0 || t.floor >= floors ||
        !Number.isFinite(t.age) || t.age < 0 || t.age >= TURRET_LIFETIME ||
        !Array.isArray(t.point) || t.point.length !== 3 ||
        !t.point.every(n => Number.isFinite(n) && Math.abs(n) < 5000)) continue;
    const capacity = Math.floor((t.age + 1e-8) / TURRET_RELOAD);
    restored.push({id:t.id, floor:t.floor, point:[...t.point], age:t.age,
      fired:Number.isInteger(t.fired) ? Math.max(0, Math.min(t.fired, capacity)) : capacity});
    if (restored.length === TURRET_LIMIT) break;
  }
  return restored;
}
