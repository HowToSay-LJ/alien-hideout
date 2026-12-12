import {SPECIES} from './aliens.js';
import {makeWaterworks,waterworksId} from './echo-waterworks.js';

export const CUSTOM_LEVEL=13;
export const scenery={tree:'树',house:'房子',ladder:'梯子',bench:'长椅',car:'汽车',pool:'水池',fence:'围栏',rock:'岩石',platform:'平台'};
export const species={...Object.fromEntries(Object.entries(SPECIES).map(([k,v])=>[k,v.name])),phase:'跃迁访客',jammer:'干扰访客'};
export const skills={radar:'区域扫描',thermal:'热成像',swarm:'巡光蜂群',missile:'框选导弹',drone:'辉光无人机',bomb:'子弹变炸弹',nuke:'原子弹',machine:'机关枪',turret:'固定炮台',gravity:'引力'};
export const catalogs={prop:scenery,alien:species,box:skills};
const prefix='alien-hideout:workshop:';
export function item(group,type,x,z,y=0,floor=0,angle=0,scale=1){
 return {id:crypto.randomUUID(),group,type,x,z,y,floor,angle,scale};
}
export function newMap(demo=false){
 const map={id:crypto.randomUUID(),name:demo?'林间小院':'我的新地图',width:48,depth:38,floors:1,ammo:18,seconds:180,hints:2,boxLimit:24,
  limits:Object.fromEntries(Object.keys(skills).map(k=>[k,12])),objects:[]};
 if(demo){
  const prop=(t,x,z,angle=0,s=1)=>item('prop',t,x,z,0,0,angle,s);
  map.objects=[prop('house',-5,-3,0,1.25),prop('tree',-13,1,20,1.3),prop('tree',-12,-9,0,1.1),prop('tree',8,-9,0,1.3),
   prop('fence',1,-11),prop('fence',6,-11),prop('pool',8,4),prop('bench',4,9,20),prop('car',-9,8,-25),
   item('alien','wood',-12.3,1.5),item('alien','mineral',6,5),item('box','thermal',0,6)];
 }
 return map;
}
export function loadMap(id,storage=localStorage){
 if(!id)return null;
 try{
  const saved=storage.getItem(prefix+id);
  if(saved===null&&id===waterworksId){
   const map=makeWaterworks(newMap,item);
   saveMap(map,storage);
   return map;
  }
  const m=JSON.parse(saved);
  return m?.id===id&&Array.isArray(m.objects)&&m.limits?m:null;
 }catch{return null;}
}
export function listMaps(storage=localStorage){
 return Object.keys(storage).filter(k=>k.startsWith(prefix)).map(k=>loadMap(k.slice(prefix.length),storage)).filter(Boolean);
}
export function saveMap(map,storage=localStorage){storage.setItem(prefix+map.id,JSON.stringify(map));}
export const boxesOf=(map,type)=>map.objects.filter(o=>o.group==='box'&&(!type||o.type===type));
export function roomForBox(map,type){return Math.min(map.boxLimit-boxesOf(map).length,map.limits[type]-boxesOf(map,type).length);}
export function checkMap(map){
 if(!map.objects.some(o=>o.group==='alien'))return '先在地图上放置至少一位访客。';
 if(map.ammo<map.objects.filter(o=>o.group==='alien').length)return '开局弹药少于访客数，会立即判负。请增加弹药或减少访客。';
 if(boxesOf(map).length>map.boxLimit||Object.keys(skills).some(k=>boxesOf(map,k).length>map.limits[k]))return '已放置的箱子超过上限，请调整数量。';
 return '';
}
export function supplySpecs(map){
 return boxesOf(map).map(o=>({id:o.id,primary:o.type,kind:o.type==='thermal'||['bomb','nuke','machine'].includes(o.type)?'thermal':'radar',
  ...Object.fromEntries(Object.keys(skills).filter(k=>k!=='radar'&&k!=='thermal').map(k=>[k,k===o.type])),
  position:[o.x,o.y,o.z],floor:o.floor,survey:false}));
}
