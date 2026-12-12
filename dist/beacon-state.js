import {Vector3} from './vendor/three.module.js';

export const BEACON_SECONDS = 45;
export const BEACON_PULSE = 5;
export const BEACON_RADIUS = 32;

function scan(beacon, targets) {
  const center = new Vector3().fromArray(beacon.point);
  beacon.marked = targets.filter(a => a.floor === beacon.floor && !a.found &&
    a.group.localToWorld(a.focus.clone()).distanceToSquared(center) <= BEACON_RADIUS ** 2).map(a => a.id);
}

export function placeBeacon(run, point, targets) {
  const beacon = {floor:run.floor, point:point.toArray(), age:0, marked:[]};
  scan(beacon, targets);
  (run.beacons ??= []).push(beacon);
}

export function advanceBeacons(run, seconds, targets) {
  if (!run.beacons?.length || !(seconds > 0) || !Number.isFinite(seconds)) return;
  for (const b of run.beacons) {
    const lastPulse = Math.floor(b.age / BEACON_PULSE);
    b.age += seconds;
    if (b.age < BEACON_SECONDS && Math.floor(b.age / BEACON_PULSE) > lastPulse) scan(b, targets);
  }
  if (run.beacons.some(b => b.age >= BEACON_SECONDS)) run.beacons = run.beacons.filter(b => b.age < BEACON_SECONDS);
}

export function restoreBeacons(saved, floors, count) {
  if (!Array.isArray(saved)) return [];
  return saved.filter(b => b && Number.isInteger(b.floor) && b.floor >= 0 && b.floor < floors &&
    Number.isFinite(b.age) && b.age >= 0 && b.age < BEACON_SECONDS && Array.isArray(b.point) &&
    b.point.length === 3 && b.point.every(n => Number.isFinite(n) && Math.abs(n) < 5000))
    .map(b => ({floor:b.floor, point:[...b.point], age:b.age,
      marked:[...new Set((Array.isArray(b.marked) ? b.marked : []).filter(i => Number.isInteger(i) && i >= 0 && i < count))]}));
}

export function markSources(beacons,fields){
  const patrols=fields?.filter(f=>f.id==='scoutwing');
  return patrols?.length?[...(beacons||[]),...patrols]:beacons||[];
}

export function projectMarks(beacons, targets, floor, camera, width, height) {
  const ids = new Set(beacons.filter(b => b.floor === floor).flatMap(b => b.marked));
  const projected = [];
  for (const a of targets) {
    if (!ids.has(a.id) || a.found || a.floor !== floor) continue;
    const p = a.group.localToWorld(a.focus.clone()).project(camera);
    if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue;
    projected.push({a,x:(1+p.x)*width/2,y:(1-p.y)*height/2});
  }
  return projected;
}

export function aimedMark(marks,x,y) {
  let best = 14**2, selected = null;
  for (const m of marks) {
    const distance = (x-m.x)**2 + (y-m.y)**2;
    if (distance <= best) { best = distance; selected = m.a; }
  }
  return selected;
}
