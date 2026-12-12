import {Vector3} from './vendor/three.module.js';

// Project only scenery. The deck itself can be translated, turned, or one
// of several adjoining decks on the same floor of the finale.
function outline(points) {
  points.sort((a, b) => a.x - b.x || a.z - b.z);
  const half = ordered => {
    const chain = [];
    for (const p of ordered) {
      while (chain.length >= 2) {
        const a = chain[chain.length - 2], b = chain[chain.length - 1];
        if ((b.x - a.x) * (p.z - a.z) > (b.z - a.z) * (p.x - a.x)) break;
        chain.pop();
      }
      chain.push(p);
    }
    chain.pop();
    return chain;
  };
  const lower = half(points);
  return lower.concat(half(points.reverse()));
}

export function campaignFloorPlan(world, floor) {
  const deck = world.floors?.[floor];
  const root = deck?.group ?? world.group;
  const groundY = deck?.baseY ?? 0;
  root.updateWorldMatrix(true, true);
  const shapes = [], foundations = [];
  const point = new Vector3();
  const excluded = new Set([...world.targets, ...world.pickups].map(o => o.group));
  function visit(object) {
    const data = object.userData;
    if (!object.visible || excluded.has(object) || object.isSprite || data.background ||
        data.nukeDestroyed || data.nukeEffect || data.alien || data.pickup || data.swarm || data.drone) return;
    for (const child of object.children) visit(child);
    if (!object.isMesh || object.material.map || !object.geometry.attributes.position) return;
    const geometry = object.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const box = geometry.boundingBox, matrix = object.matrixWorld;
    const bounds = box.clone().applyMatrix4(matrix);
    const w = bounds.max.x - bounds.min.x, d = bounds.max.z - bounds.min.z;
    if (w * d < 0.12 || bounds.max.y < groundY - 0.1) return;
    const points = [];
    const project = () => {
      point.applyMatrix4(matrix);
      points.push({x: point.x, z: point.z});
    };
    if (geometry.type === 'BoxGeometry') {
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) { point.set(x, y, z); project(); }
      }
    } else {
      const pos = geometry.attributes.position;
      const step = Math.max(1, Math.floor(pos.count / 96));
      for (let i = 0; i < pos.count; i += step) { point.fromBufferAttribute(pos, i); project(); }
    }
    const hull = outline(points);
    if (hull.length < 3) return;
    const colors = geometry.attributes.color;
    let color = object.material.color?.getStyle() ?? '#8e9d80';
    if (object.material.vertexColors && colors) {
      color = object.material.color.clone().fromBufferAttribute(colors, 0).getStyle();
    }
    shapes.push({hull, color, height: bounds.max.y});
    if (geometry.type === 'BoxGeometry' && w > 10 && d > 10 &&
        Math.abs(bounds.max.y - groundY) < 0.05 && bounds.min.y < groundY - 0.95) {
      foundations.push(bounds);
    }
  }
  // Inactive floor roots are hidden from the 3D camera only.
  for (const child of root.children) visit(child);
  const config = deck?.config ?? world.config;
  const bounds = foundations.length ? {
    xMin: Math.min(...foundations.map(b => b.min.x)), xMax: Math.max(...foundations.map(b => b.max.x)),
    zMin: Math.min(...foundations.map(b => b.min.z)), zMax: Math.max(...foundations.map(b => b.max.z)),
  } : {xMin: -config.width / 2, xMax: config.width / 2, zMin: -config.depth / 2, zMax: config.depth / 2};
  return {...bounds, shapes: shapes.sort((a, b) => a.height - b.height)};
}
