import {BOMB_RADIUS, bombTargets} from './bomb-state.js';
import {WEAPONS, chargeRadius} from './armory-state.js';
import {ELITE_WEAPONS, eliteShot} from './elite-weapons.js';

export function nearestVisitor(targets, point, floor, radius, skip = []) {
  let nearest = null, best = Infinity;
  for (const a of targets) {
    if (a.found || a.floor !== floor || skip.includes(a)) continue;
    const d = a.group.localToWorld(a.focus.clone()).distanceToSquared(point);
    if (d <= radius * radius && d < best) { nearest = a; best = d; }
  }
  return nearest;
}

function starTargets(targets, point, floor, direct) {
  const w = WEAPONS.skipstar, path = [];
  let next = direct || nearestVisitor(targets, point, floor, w.radius);
  while (next) {
    path.push(next);
    if (path.length === w.limit) break;
    next = nearestVisitor(targets, next.group.localToWorld(next.focus.clone()), floor, w.hopRadius, path);
  }
  return path;
}

export function armoryTargets(weapon, hit, targets, floor, boosted = false, heldMs = 0, gateStart = null, view = {}) {
  if (!hit || !Object.hasOwn(WEAPONS,weapon)) return [];
  if (Object.hasOwn(ELITE_WEAPONS, weapon)) {
    const shot = eliteShot(weapon, hit, targets, floor, view);
    if (view.trace) shot.paths.forEach(view.trace);
    if (boosted && !WEAPONS[weapon].sight) {
      for (const a of bombTargets(targets, hit.point, floor)) if (!shot.victims.includes(a)) shot.victims.push(a);
    }
    return shot.victims;
  }
  const alien = hit.object.userData.alien;
  const direct = alien && !alien.found && alien.floor === floor ? alien : null;
  if (weapon === 'stargate') {
    if (!gateStart) return direct ? [direct] : [];
    const axis = hit.point.clone().sub(gateStart), lengthSq = axis.lengthSq();
    return targets.filter(a => {
      if (a.found || a.floor !== floor) return false;
      if (a === direct) return true;
      const offset = a.group.localToWorld(a.focus.clone()).sub(gateStart);
      const t = lengthSq ? Math.min(1, Math.max(0, offset.dot(axis) / lengthSq)) : 0;
      return offset.addScaledVector(axis, -t).lengthSq() <= WEAPONS.stargate.radius ** 2;
    });
  }
  if (weapon === 'vine' || weapon === 'skipstar' || weapon === 'firefly') {
    let victims = direct ? [direct] : [];
    if (weapon === 'skipstar') victims = starTargets(targets, hit.point, floor, direct);
    if (weapon === 'vine') {
      const {radius, height} = WEAPONS.vine;
      for (const a of targets) {
        if (a === direct || a.found || a.floor !== floor) continue;
        const p = a.group.localToWorld(a.focus.clone()).sub(hit.point);
        if (p.y >= 0 && p.y <= height && p.x*p.x + p.z*p.z <= radius*radius) victims.push(a);
      }
    }
    if (boosted) for (const a of bombTargets(targets, hit.point, floor, 10)) if (!victims.includes(a)) victims.push(a);
    return victims;
  }
  if (!boosted && weapon === 'machine') return direct ? [direct] : [];
  const radius = weapon === 'charge' ? chargeRadius(heldMs) : Math.max(WEAPONS[weapon].radius, boosted ? BOMB_RADIUS : 0);
  if (!boosted && (weapon === 'arc' || weapon === 'sniper')) {
    if (weapon === 'arc' && !direct) return [];
    if (weapon === 'sniper' && direct) return [direct];
    const closest = nearestVisitor(targets, hit.point, floor, radius, [direct]);
    return [direct, closest].filter(Boolean);
  }
  const nearby = bombTargets(targets, hit.point, floor, radius);
  if (direct && !nearby.includes(direct)) nearby.push(direct);
  return nearby;
}
