import {campaignFloorPlan} from './campaign-chart.js';

const footprints = {
  house: [6.7, 6, '#bd8164'], platform: [6.1, 5.1, '#a7b29a'],
  pool: [7.52, 5.14, '#86b9bb'], tree: [5.9, 4.9, '#839b6d'],
  rock: [3.2, 2.9, '#b2a68d'], car: [2.5, 4.6, '#cc9d78'],
  fence: [5, 0.26, '#927656'], bench: [3.2, 0.95, '#b29777'],
  ladder: [1.45, 0.25, '#b18a53'],
};

function drawProp(ctx, object, unit) {
  const style = footprints[object.type];
  if (!style) return;
  const [w, h, color] = style;
  ctx.save();
  ctx.translate(object.x, object.z);
  ctx.rotate(-object.angle * Math.PI / 180);
  ctx.scale(object.scale, object.scale);
  ctx.lineWidth = 0.8 / (unit * object.scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#455340';
  ctx.beginPath();
  if (object.type === 'tree' || object.type === 'rock') {
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else {
    ctx.rect(-w / 2, -h / 2, w, h);
  }
  ctx.fill();
  ctx.stroke();
  if (object.type === 'house' || object.type === 'platform') {
    ctx.beginPath();
    ctx.moveTo(-w / 2, object.type === 'house' ? 0 : h / 2 - 0.4);
    ctx.lineTo(w / 2, object.type === 'house' ? 0 : h / 2 - 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

export function createFloorChart(map, getScene, toggle, savePins) {
  const trigger = document.createElement('button');
  trigger.id = 'floorChartBtn';
  trigger.className = 'map-menu chart-trigger';
  trigger.textContent = '楼层地图';
  trigger.title = '查看楼层地图和路标（M）';
  trigger.setAttribute('aria-keyshortcuts', 'M');
  trigger.setAttribute('aria-haspopup', 'dialog');
  document.querySelector('.header-actions').prepend(trigger);
  trigger.onclick = toggle;

  const panel = document.createElement('section');
  panel.id = 'chartModal';
  panel.className = 'modal floor-chart';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'chartTitle');
  panel.innerHTML = `
    <button class="modal-close" data-chart="close" aria-label="关闭楼层地图">×</button>
    <p class="chart-map-name"></p><h2 id="chartTitle">楼层地图</h2>
    <div class="chart-toolbar">
      <div class="chart-switch"><button data-chart="prev" aria-label="查看上一层">‹</button>
      <strong data-chart="floor"></strong><button data-chart="next" aria-label="查看下一层">›</button></div>
      <span data-chart="progress"></span>
    </div>
    <div class="chart-paper"><canvas tabindex="0" aria-label="俯视图。点击放路标，或使用方向键选择位置并按回车放置。"></canvas></div>
    <div class="chart-legend">${map ? '<span><i class="chart-roof"></i>屋顶</span><span><i class="chart-tree"></i>树冠</span><span><i class="chart-water"></i>水池</span>' : '<span data-chart="grid"></span>'}
      <span data-chart="you"><i class="chart-arrow"></i>你的位置</span><span data-chart="density" hidden>九格数字是各区剩余访客数</span></div>
    <div class="chart-footer"><p data-chart="status" role="status"></p>
      <button data-chart="here">标记脚下</button><button data-chart="undo">撤回路标</button></div>
    <section data-chart="reports" hidden><h3>本关外勤报告</h3><dl></dl></section>`;
  document.getElementById('modalBackdrop').append(panel);
  const el = key => panel.querySelector('[data-chart="' + key + '"]');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  let floor = 0;
  let keyboardPoint = null;
  let unit = 1, cx = 0, cy = 0;
  let plan, density;
  const atFloor = () => {
    const {run} = getScene();
    run.chartPins ??= {};
    return run.chartPins[floor] ??= [];
  };
  const position = () => {
    const scene = getScene();
    return scene.run.floor === floor ? scene.player : null;
  };

  function draw() {
    if (panel.hidden) return;
    const scene = getScene(), pins = atFloor(), player = position();
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const {xMin, xMax, zMin, zMax} = plan;
    const spanX = xMax - xMin, spanZ = zMax - zMin;
    unit = Math.min((width - 32) / spanX, (height - 32) / spanZ);
    cx = (width - (xMin + xMax) * unit) / 2;
    cy = (height - (zMin + zMax) * unit) / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(unit, unit);
    ctx.fillStyle = '#e8ebd9';
    ctx.fillRect(xMin, zMin, spanX, spanZ);
    ctx.strokeStyle = '#84927c';
    ctx.lineWidth = 1 / unit;
    ctx.strokeRect(xMin, zMin, spanX, spanZ);
    ctx.beginPath();
    ctx.rect(xMin, zMin, spanX, spanZ);
    ctx.clip();
    if (!map) {
      for (const {hull, color} of plan.shapes) {
        ctx.beginPath();
        ctx.moveTo(hull[0].x, hull[0].z);
        for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i].x, hull[i].z);
        ctx.closePath(); ctx.fillStyle = color; ctx.fill();
      }
    }
    ctx.beginPath();
    const grid = unit > 3 ? 5 : 10;
    for (let x = Math.ceil(xMin / grid) * grid; x < xMax; x += grid) {
      ctx.moveTo(x, zMin); ctx.lineTo(x, zMax);
    }
    for (let z = Math.ceil(zMin / grid) * grid; z < zMax; z += grid) {
      ctx.moveTo(xMin, z); ctx.lineTo(xMax, z);
    }
    ctx.strokeStyle = map ? '#c8d1bb' : '#3449342b';
    ctx.stroke();
    for (const prop of props?.[floor] ?? []) {
      if (scene.destroyed(prop)) continue;
      drawProp(ctx, prop, unit);
    }
    ctx.restore();
    if(density){
      const w=spanX*unit/3,h=spanZ*unit/3;
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 13px sans-serif';
      density.forEach((n,i)=>{
        const x=cx+xMin*unit+(i%3)*w,y=cy+zMin*unit+Math.floor(i/3)*h;
        ctx.strokeStyle='#344f47';ctx.setLineDash([4,3]);ctx.strokeRect(x,y,w,h);
        const mx=x+w/2,my=y+h/2;
        ctx.fillStyle=n?'#23564c':'#eff3e7';ctx.fillRect(mx-12,my-9,24,18);
        ctx.fillStyle=n?'#fff':'#51645a';ctx.fillText(String(n),mx,my);
      });
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px sans-serif';
    pins.forEach(({x, z}, index) => {
      const px = cx + x * unit, py = cy + z * unit;
      ctx.strokeStyle = '#58452c'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py - 11, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffcd70'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#48371f'; ctx.fillText(String(index + 1), px, py - 7.3);
    });
    if (player) {
      ctx.save(); ctx.translate(cx + player.x * unit, cy + player.z * unit);
      ctx.rotate(scene.yaw);
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6.5, 6); ctx.lineTo(0, 3);
      ctx.lineTo(-6.5, 6); ctx.closePath(); ctx.fillStyle = '#164e47'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
    }
    if (keyboardPoint) {
      const x = cx + keyboardPoint.x * unit, y = cy + keyboardPoint.z * unit;
      ctx.strokeStyle = '#763e22'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6); ctx.stroke();
    }
    const floors = scene.world.floors?.length ?? 1;
    const targets = scene.world.targets.filter(target => (target.floor ?? 0) === floor);
    el('floor').textContent = '第 ' + (floor + 1) + ' / ' + floors + ' 层';
    el('progress').textContent = '已发现 ' + targets.filter(t => t.found).length + ' / ' + targets.length;
    el('prev').hidden = el('next').hidden = floors === 1;
    el('prev').disabled = floor === 0; el('next').disabled = floor >= scene.lastFloor;
    if (!map) el('grid').textContent = '每格 ' + grid + ' 米';
    el('here').hidden = !player; el('you').hidden = !player; el('undo').disabled = !pins.length;
    el('status').textContent = pins.length ? '本层路标 ' + pins.length + ' 个' : '点地图，记下想再看的地点。';
  }
  const props = map && Array.from({length: map.floors}, (_, i) =>
    map.objects.filter(o => o.group === 'prop' && o.floor === i).sort((a, b) => a.y - b.y));
  function open(index) {
    const {world, lastFloor} = getScene();
    floor = Math.max(0, Math.min(index, lastFloor));
    plan = map ? {xMin: -map.width / 2, xMax: map.width / 2, zMin: -map.depth / 2, zMax: map.depth / 2}
      : campaignFloorPlan(world, floor);
    panel.querySelector('.chart-map-name').textContent = world.config.name;
    const reports=getScene().fieldReports?.(floor,plan)??[];
    density=reports.find(([, ,cells])=>cells)?.[2];
    el('density').hidden=!density;
    keyboardPoint = null; draw();
    const section=el('reports'),list=section.querySelector('dl');
    section.hidden=!reports.length;list.replaceChildren();
    for(const [name,message] of reports){
      const title=document.createElement('dt'),body=document.createElement('dd');
      title.textContent=name;body.textContent=message;list.append(title,body);
    }
  }
  function add(x, z) {
    if (x < plan.xMin || x > plan.xMax || z < plan.zMin || z > plan.zMax) return;
    atFloor().push({x, z}); savePins(); draw();
  }
  el('prev').onclick = () => open(floor - 1);
  el('next').onclick = () => open(floor + 1);
  el('here').onclick = () => { const p = position(); if (p) add(p.x, p.z); };
  el('undo').onclick = () => { atFloor().pop(); savePins(); draw(); };
  el('close').onclick = toggle;
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault(); event.stopPropagation(); toggle(); return;
    }
    if (event.key !== 'Tab') return;
    const controls = [...panel.querySelectorAll('button:not(:disabled):not([hidden]), canvas')];
    const index = controls.indexOf(document.activeElement);
    event.preventDefault(); event.stopPropagation();
    controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
  });
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    keyboardPoint = null;
    add((event.clientX - rect.left - cx) / unit, (event.clientY - rect.top - cy) / unit);
  };
  canvas.onkeydown = event => {
    const offsets = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
    if (!offsets[event.key] && event.key !== 'Enter') return;
    event.preventDefault(); event.stopPropagation();
    keyboardPoint ??= {x: position()?.x ?? (plan.xMin + plan.xMax) / 2, z: position()?.z ?? (plan.zMin + plan.zMax) / 2};
    if (event.key === 'Enter') { add(keyboardPoint.x, keyboardPoint.z); return; }
    const [dx, dz] = offsets[event.key];
    const step = event.shiftKey ? 5 : 1;
    keyboardPoint.x = Math.max(plan.xMin, Math.min(plan.xMax, keyboardPoint.x + dx * step));
    keyboardPoint.z = Math.max(plan.zMin, Math.min(plan.zMax, keyboardPoint.z + dz * step));
    draw();
  };
  new ResizeObserver(draw).observe(canvas);
  return {open, panel, trigger};
}
