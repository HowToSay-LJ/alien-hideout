import * as T from './vendor/three.module.js';
import {sceneryKit as kit} from './world.js';
import {createAlien} from './aliens.js';
import {applyPhase} from './hiding.js';
import {addJammers} from './jamming.js';
import {buildPickups} from './pickups.js';
import {CUSTOM_LEVEL,supplySpecs} from './custom-map.js';

export function customObserver(map,floor=0){
 const span=Math.max(map.width,map.depth,30);
 return new T.Vector3(span*.66,span*.66+floor*80+8,span*1.08);
}
function structure(root,type){
 const {box,ball,cylinder,tree,bench,rock,mesh}=kit;
 const block=(x,y,z,w,h,d,c)=>box(root,x,y,z,w,h,d,c);
 const sage=0x8a9b84,wood=0xa77651,cream=0xead9b4,teal=0x577d80;
 switch(type){
  case 'tree':tree(root,0,0,1.25,0x748c62);break;
  case 'bench':bench(root,0,0);break;
  case 'rock':rock(root,0,0,1.6);break;
  case 'platform':block(0,1,0,6,2,5,0xb2a18a);block(0,2.08,0,6.1,.16,5.1,sage);break;
  case 'house':{
   block(0,2,0,6,4,5,cream);
   for(const s of [-1,1]){
    block(0,4.65,s*1.43,6.7,.25,3.35,0xaa6351).rotation.x=s*.42;
    block(s*1.8,2.15,2.53,1.12,1.36,.14,0xf3ead2);
    block(s*1.8,2.15,2.62,.92,1.15,.08,teal);
   }
   const gable=new T.Shape();gable.moveTo(-2.5,0);gable.lineTo(0,1.18);gable.lineTo(2.5,0);gable.closePath();
   mesh(root,new T.ExtrudeGeometry(gable,{depth:6,bevelEnabled:false}),cream,-3,4,0).rotation.y=Math.PI/2;
   block(0,1.12,2.57,1.1,2.24,.18,wood);block(1.7,5.22,-.7,.65,1.48,.64,0x966e5d);
   break;
  }
  case 'ladder':
   for(const s of [-1,1])block(s*.64,2.55,0,.16,5.1,.18,wood);
   for(let i=0;i<10;i++)block(0,.36+i*.47,0,1.35,.13,.15,0xd8b276);break;
  case 'car':
   block(0,.85,0,2.4,.85,4.6,0xcb885c);block(0,1.55,-.22,2.05,.8,2.3,teal);
   block(0,2,-.22,2.12,.13,2.4,0xe6c49a);
   for(const x of [-1.16,1.16])for(const z of [-1.44,1.44])cylinder(root,x,.49,z,.48,.48,.24,0x46514e,10).rotation.z=Math.PI/2;
   for(const s of [-1,1])block(s*.77,.92,2.32,.42,.24,.08,0xffe3a1);break;
  case 'pool':
   block(0,.13,0,7,.26,4.6,0x76adb0);
   for(const s of [-1,1]){block(s*3.6,.23,0,.32,.46,5.1,cream);block(0,.23,s*2.42,7,.46,.3,cream);}
   for(let i=0;i<3;i++)block(i-1,.269,i*.55-.8,1.12,.012,.065,0xb1d8d3);break;
  case 'fence':
   for(const x of [-2.4,0,2.4])block(x,.94,0,.24,1.88,.24,wood);
   for(const y of [.66,1.38])block(0,y,0,5,.23,.16,0xc99b71);break;
 }
}
const alienColors={wood:0x9a785a,sprout:0x85955b,iceblade:0x9ec6ca,machine:0x7b908e,curledleaf:0x94a56d,mineral:0xaba08b};
export function createCustomWorld(map,onlyFloor=null){
 const group=new T.Group(),targets=[],pickups=[],hideSpots=[],roots=new Map(),specs=supplySpecs(map);
 const floors=Array.from({length:map.floors},(_,index)=>{
  const deck=new T.Group(),baseY=index*80;group.add(deck);deck.position.y=baseY;
  return {index,baseY,group:deck,name:'第 '+(index+1)+' 层',observer:customObserver(map,index)};
 });
 const spot=(deck,pos,color,yaw=0)=>{
  const district=new T.Group();district.position.copy(pos);district.name='自定义藏点';deck.group.add(district);
  const s={key:CUSTOM_LEVEL+':'+deck.index+':'+hideSpots.length+':0',level:CUSTOM_LEVEL,floor:deck.index,sourceFloor:deck.index,parent:deck.group,district,slots:[new T.Vector3()],slot:0,color,yaw};
  hideSpots.push(s);return s;
 };
 for(const deck of floors){
  if(onlyFloor!==null&&onlyFloor!==deck.index)continue;
  kit.box(deck.group,0,-.65,0,map.width,1.3,map.depth,0xb4be94);
  kit.box(deck.group,0,-1.5,0,map.width-.18,.4,map.depth-.18,0x958972);
  const objects=map.objects.filter(o=>o.floor===deck.index);
  for(const o of objects.filter(o=>o.group==='prop')){
   const root=new T.Group();root.position.set(o.x,o.y,o.z);root.rotation.y=T.MathUtils.degToRad(o.angle);root.scale.setScalar(o.scale);
   deck.group.add(root);structure(root,o.type);roots.set(o.id,root);
  }
  if(onlyFloor===null){
   for(const [x,z] of [[-.36,-.32],[.35,.34],[-.32,.33],[.33,-.35]])spot(deck,new T.Vector3(x*map.width,0,z*map.depth),0x929779);
   for(const o of objects.filter(o=>o.group==='prop'))spot(deck,new T.Vector3(o.x+o.scale,o.y,o.z+o.scale),0xa29c83);
  }
  for(const o of objects.filter(o=>o.group==='alien')){
   const kind=o.type==='phase'?'mineral':o.type==='jammer'?'machine':o.type;
   const a=createAlien(deck.group,targets,o.x,o.y,o.z,alienColors[kind]??0xa59c83,o.scale,map.special?o.hint:'检查你在本层布置的藏身点。',T.MathUtils.degToRad(o.angle),kind);
   a.floor=deck.index;a.hideSpot=spot(deck,a.group.position,a.color.getHex(),a.group.rotation.y);
   if(o.type==='phase')applyPhase(a);
   if(o.type==='jammer')addJammers({targets:[a]},8);
   roots.set(o.id,a.group);
  }
 }
 const placed=buildPickups(CUSTOM_LEVEL,group,floors,kit,0,specs.filter(p=>onlyFloor===null||p.floor===onlyFloor));
 const byId=new Map(map.objects.map(o=>[o.id,o]));
 for(const p of placed){const o=byId.get(p.id);p.group.rotation.y=T.MathUtils.degToRad(o.angle);p.group.scale.setScalar(o.scale);roots.set(o.id,p.group);pickups.push(p);}
 for(const [id,root] of roots)root.userData.editorId=id;
 group.updateMatrixWorld(true);
 return {group,targets,pickups,hideSpots,roots,observer:customObserver(map),floors:map.floors>1?floors:null,activeFloor:0,config:{name:map.name,width:map.width,depth:map.depth,count:targets.length,sky:0xdbe6de,ground:0xb4be94,maxZoom:10,wide:false,note:map.special?'逐层搜索伪装的访客，补给箱里有扫描和热成像。':'在各处寻找你摆放的访客，点击补给箱领取对应技能。'}};
}
