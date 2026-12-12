import {Line3,Vector3} from './vendor/three.module.js';
import {BEACON_SECONDS, BEACON_PULSE, BEACON_RADIUS} from './beacon-state.js';
import {FIELD_WEAPONS} from './field-weapons.js';

export const SUPER_WEAPONS = {
  trainer: {name:'校星练习镜',price:1000,rounds:72,interval:160,sight:4,color:'#258685',glyph:'⊕',note:'瞄准线靠近访客 4 米，光圈就标出其位置。手动开火可隔墙捕获一位。'},
  retriever: {name:'拾光牵引镜',price:8000,rounds:100,interval:150,sight:6,color:'#935bac',glyph:'◈',note:'6 米穿墙瞄准辅助。命中后收取目标 120 米内最近的两个本层技能箱。'},
  spool: FIELD_WEAPONS.spool,
  rewind: {name:'回溯护航镜',price:30000,rounds:120,interval:140,sight:8,guard:true,color:'#4079ad',glyph:'◷',note:'8 米穿墙瞄准辅助。打偏只耗专属弹药，保护零失误挑战。命中补回 2 秒，最多补到开局时长。'},
  scoutwing: FIELD_WEAPONS.scoutwing,
  towshuttle: FIELD_WEAPONS.towshuttle,
  lightcruiser: FIELD_WEAPONS.lightcruiser,
};

export const FUSION_WEAPONS = {
  academy: {name:'星轨实训台',price:100000,rounds:240,interval:125,sight:10,guard:true,color:'#227c73',glyph:'✥',note:'第一枪找人，第二枪收箱，第三枪多抓人。'},
  cargoprism: FIELD_WEAPONS.cargoprism,
  echoloom: FIELD_WEAPONS.echoloom,
  clockskiff: FIELD_WEAPONS.clockskiff,
  splithopper: FIELD_WEAPONS.splithopper,
  colorrail: {name:'认色穿线枪',price:36000,rounds:100,interval:150,color:'#ac506b',glyph:'⌁',note:'打中一个访客，它就会和 65 米内离它最远的同种伪装连成一条光线。两头的访客都会被抓住，光线旁 3 米内还能顺带抓住最多三位。找不到同类时，只抓你打中的那个。'},
};

export const ELITE_WEAPONS = {
  compass: {name:'猎星罗盘', price:110, rounds:32, interval:200, color:'#877130', glyph:'✥', note:'点一下地形，罗盘就捕获本层离落点最近的 4 位访客，隔墙也能锁定。'},
  skylift: {name:'天梯光柱', price:125, rounds:24, interval:210, color:'#427a7b', glyph:'↟', note:'打在树根或平台下方，半径 24 米的光柱会扫过本层所有高度。'},
  comet: {name:'穿墙彗星炮', price:140, rounds:28, interval:190, color:'#925345', glyph:'☄', note:'从落点沿瞄准方向向前扫 180 米，捕获左右各 16 米内、本层任意高度的访客。'},
  tide: {name:'横潮光幕', price:155, rounds:24, interval:210, color:'#456f91', glyph:'≋', note:'以落点为中心，朝瞄准方向的左右各展开 120 米，扫过前后各 16 米的整排平台。'},
  beacon: {name:'显影信标枪', price:160, rounds:8, interval:240, color:'#398878', glyph:'◈', note:`子弹固定在落点 ${BEACON_SECONDS} 秒，每 ${BEACON_PULSE} 秒显出本层 ${BEACON_RADIUS} 米内的访客。瞄准光印射击可隔墙免费捕获。`},
  twin: {name:'双月猎手', price:170, rounds:22, interval:230, color:'#716393', glyph:'☽', note:'第一轮月光捕获落点 32 米内的访客，第二轮同时在本层离落点最远的访客处捕获 32 米内的同伴。'},
  nebula: {name:'星座织网枪', price:190, rounds:20, interval:200, color:'#77548b', glyph:'✴', note:'从落点 45 米内的第一位访客织网。每位再连接 32 米内最近的两位，一发最多捕获 12 位。'},
  chorus: {name:'拟态共鸣枪', price:210, rounds:20, interval:220, color:'#547c52', glyph:'♬', note:'瞄准一位访客，或打在它 40 米内，捕获本层所有与它同种拟态的访客。'},
  hourglass: {name:'逆时沙漏炮', price:230, rounds:18, interval:220, radius:38, color:'#8b693c', glyph:'⌛', note:'捕获落点 38 米内的访客。每位返还 2 秒关卡时间，每发最多返还 12 秒，最多补到开局时长。'},
  salvage: {name:'寻宝磁轨炮', price:260, rounds:18, interval:210, radius:36, color:'#526790', glyph:'◇', note:'捕获落点 36 米内的访客，同时收取本层 65 米内最近的 3 个补给箱。'},
  atlas: {name:'万象巡星仪', price:300, rounds:16, interval:240, color:'#7e5361', glyph:'✵', note:'沿落点的垂直方向搜索，每个开放楼层各捕获水平距离最近的 4 位。终局最后三层从首次进入后参与。'},
  ...FIELD_WEAPONS,
  ...SUPER_WEAPONS,
  ...FUSION_WEAPONS,
};

function circle(point, radius) {
  return Array.from({length:49}, (_, i) => {
    const a = i * Math.PI / 24;
    return new Vector3(point.x + radius*Math.cos(a), point.y + .3, point.z + radius*Math.sin(a));
  });
}

// All positions and lines are in world space so the same shot works from either camera mode.
export function eliteShot(id, hit, targets, floor, {origin, heading, floorOpen = i => i === floor} = {}) {
  const victims = new Set(), paths = [];
  if (!hit || !Object.hasOwn(ELITE_WEAPONS,id)) return {victims:[], paths};
  const point = hit.point, direct = hit.object.userData.alien;
  if(id==='splithopper')return {victims:[],paths};
  if (id==='beacon' || ELITE_WEAPONS[id].sight || Object.hasOwn(FIELD_WEAPONS,id)) return {victims:direct && !direct.found && direct.floor===floor ? [direct] : [], paths};
  const entries = [];
  for (const a of targets) {
    if (a.found || (a.floor !== floor && (id !== 'atlas' || !floorOpen(a.floor)))) continue;
    const pos = a.group.localToWorld(a.focus.clone()), delta = pos.clone().sub(point);
    entries.push({a, pos, delta, d:delta.lengthSq(), flat:delta.x**2 + delta.z**2});
  }
  const local = entries.filter(e => e.a.floor === floor);
  const aimed = local.find(e => e.a === direct);
  const add = e => victims.add(e);
  const nearest = (a,b) => a.d - b.d;
  const link = e => { add(e); paths.push([point,e.pos]); };
  if (aimed) add(aimed);

  switch (id) {
    case 'colorrail': {
      if(!aimed)break;
      let partner=null, farthest=-1;
      for(const e of local){
        if(e===aimed || e.a.type!==aimed.a.type)continue;
        const d=aimed.pos.distanceToSquared(e.pos);
        if(d<=65**2 && d>farthest){partner=e;farthest=d;}
      }
      if(!partner)break;
      add(partner);
      paths.push([aimed.pos,partner.pos]);
      const rail=new Line3(aimed.pos,partner.pos),closest=new Vector3();
      const byRail=local.filter(e=>!victims.has(e) && (farthest===0 ? aimed.pos : rail.closestPointToPoint(e.pos,true,closest)).distanceToSquared(e.pos)<=3**2);
      byRail.sort((a,b)=>a.pos.distanceToSquared(aimed.pos)-b.pos.distanceToSquared(aimed.pos)).slice(0,3).forEach(add);
      break;
    }
    case 'compass':
      local.sort(nearest);
      for (const e of aimed ? [aimed,...local.filter(e=>e!==aimed)].slice(0,4) : local.slice(0,4)) link(e);
      break;
    case 'skylift': {
      const caught = local.filter(e => e.flat <= 24**2);
      caught.forEach(add);
      const top = point.clone(), bottom = point.clone();
      top.y = Math.max(point.y + 25, ...caught.map(e=>e.pos.y));
      bottom.y = Math.min(point.y, ...caught.map(e=>e.pos.y));
      paths.push(circle(bottom,24), circle(top,24), [bottom,top]);
      break;
    }
    case 'comet':
    case 'tide': {
      const forward = origin ? point.clone().sub(origin) : new Vector3(0,0,-1);
      forward.y = 0;
      if (forward.lengthSq() < 1e-8) forward.set(Math.sin(heading || 0),0,-Math.cos(heading || 0));
      forward.normalize();
      const side = new Vector3(-forward.z,0,forward.x);
      const along = id === 'comet' ? forward : side, across = id === 'comet' ? side : forward;
      const start = id === 'comet' ? 0 : -120, end = id === 'comet' ? 180 : 120;
      for (const e of local) {
        const length = e.delta.dot(along);
        if (length >= start && length <= end && Math.abs(e.delta.dot(across)) <= 16) add(e);
      }
      const corner = (s,w) => point.clone().addScaledVector(along,s).addScaledVector(across,w);
      paths.push([corner(start,-16),corner(end,-16),corner(end,16),corner(start,16),corner(start,-16)], [corner(start,0),corner(end,0)]);
      break;
    }
    case 'twin': {
      const second = local.reduce((far,e) => !far || e.d > far.d ? e : far, null);
      local.filter(e => e.d <= 32**2 || e.pos.distanceToSquared(second.pos) <= 32**2).forEach(add);
      paths.push(circle(point,32));
      if (second) paths.push([point,second.pos], circle(second.pos,32));
      break;
    }
    case 'nebula': {
      const first = aimed || local.filter(e => e.d <= 45**2).sort(nearest)[0];
      if (!first) break;
      link(first);
      const queue = [first];
      for (let i=0; i<queue.length && victims.size<12; i++) {
        const from = queue[i];
        const peers = local.filter(e=>!victims.has(e)).map(e=>({e,d:e.pos.distanceToSquared(from.pos)}))
          .filter(peer=>peer.d <= 32**2).sort((a,b)=>a.d-b.d).slice(0, Math.min(2,12-victims.size));
        for (const {e} of peers) { add(e); queue.push(e); paths.push([from.pos,e.pos]); }
      }
      break;
    }
    case 'chorus': {
      const first = aimed || local.filter(e=>e.d<=40**2).sort(nearest)[0];
      if (first) for (const e of local) if(e.a.type===first.a.type) { add(e); if(paths.length<16) paths.push([first.pos,e.pos]); }
      break;
    }
    case 'hourglass':
    case 'salvage': {
      const radius = ELITE_WEAPONS[id].radius;
      local.filter(e=>e.d<=radius**2).forEach(add);
      paths.push(circle(point,radius));
      break;
    }
    case 'atlas': {
      const byFloor = new Map();
      for (const e of entries) {
        if (!byFloor.has(e.a.floor)) byFloor.set(e.a.floor,[]);
        byFloor.get(e.a.floor).push(e);
      }
      for (const group of byFloor.values()) {
        group.sort((a,b)=>Number(b===aimed)-Number(a===aimed) || a.flat-b.flat);
        for (const e of group.slice(0,4)) { add(e); if (e.a.floor===floor) paths.push([point,e.pos]); }
      }
      break;
    }
  }
  return {victims:Array.from(victims,e=>e.a), paths};
}

export function salvageCrates(pickups, point, floor, radius=65, limit=3) {
  return pickups.filter(p => p.floor === floor && !p.picked && !p.destroyed)
    .map(p => ({p, d:p.group.getWorldPosition(new Vector3()).distanceToSquared(point)}))
    .filter(item => item.d <= radius**2).sort((a,b)=>a.d-b.d).slice(0,limit).map(item=>item.p);
}

export function recoveredTime(captures, remaining, limit) {
  return Math.max(0, Math.min(captures * 2, 12, limit - remaining));
}
