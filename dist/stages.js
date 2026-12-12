import * as T from './vendor/three.module.js';

export const CAMERA_POSITION=new T.Vector3(23,18,37);
export const LOOK_AT=new T.Vector3(0,2.4,0);
export const CENTER_YAW=Math.atan2(-23,-(-37));
export const PAN_LIMIT=1.43;
export const FLOOR_HEIGHT=32;
export function observerPosition(index,floor=0){if(index===12)return observerPosition(floor);return CAMERA_POSITION.clone().multiplyScalar(index<3?2.2:1).add(new T.Vector3(0,index>=6?floor*FLOOR_HEIGHT:0,0));}
export const STAGES=[
 {count:8,width:44,depth:32,height:10,wide:false,label:'小型 · 全景',maxZoom:4},
 {count:10,width:60,depth:42,height:16,wide:false,label:'中型 · 全景',maxZoom:4},
 {count:12,width:78,depth:52,height:11,wide:false,label:'大型 · 全景',maxZoom:4},
 {count:14,width:94,depth:66,height:12,wide:true,label:'广域 · 雪原',maxZoom:6},
 {count:18,width:124,depth:78,height:12,wide:true,label:'广域 · 湿地',maxZoom:6},
 {count:24,width:160,depth:92,height:12,wide:true,label:'超广域 · 矿区',maxZoom:6},
 {count:48,width:190,depth:112,height:48,wide:true,label:'终极 I · 双层',maxZoom:10,floors:2},
 {count:60,width:240,depth:140,height:48,wide:true,label:'终极 II · 双层',maxZoom:10,floors:2},
 {count:90,width:290,depth:170,height:80,wide:true,label:'终极 III · 三层',maxZoom:10,floors:3},
 {count:12,width:72,depth:48,height:12,wide:true,label:'零失误 I · 靶场',maxZoom:10,precision:true},
 {count:18,width:110,depth:70,height:12,wide:true,label:'零失误 II · 断层',maxZoom:10,precision:true},
 {count:24,width:148,depth:94,height:12,wide:true,label:'零失误 III · 雾港',maxZoom:10,precision:true},
 {count:202,width:870,depth:850,height:12,wide:true,label:'最终级 · 十二层',maxZoom:10,floors:12,finale:true}
];
const angle=Math.atan2(23,37),right=new T.Vector3(Math.cos(angle),0,-Math.sin(angle)),away=new T.Vector3(-Math.sin(angle),0,-Math.cos(angle));
// Broad maps grow sideways and into the distance, keeping the observer outside
// the front edge and preserving the original landmark/target positions.
export function surveyPoint(u,v,y=0){return right.clone().multiplyScalar(u).addScaledVector(away,v).setY(y);}
export function mapFootprint(index){
 const s=STAGES[index];
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>s.wide?surveyPoint(x*s.width/2,z<0?-25:s.depth-25):new T.Vector3(x*s.width/2,0,z*s.depth/2));
}
export function foundation(index){const s=STAGES[index];return {center:s.wide?surveyPoint(0,(s.depth-50)/2):new T.Vector3(),rotation:s.wide?angle:0};}
export function viewFov(index,aspect){
 if(STAGES[index].wide){
  // Keep a bounded angular window even on an ultrawide display. No 1x view
  // can reveal the entire broad map; panning is part of the search.
  return T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(48)/2)*Math.min(1,(16/9)/aspect)));
 }
 const camera=new T.PerspectiveCamera();camera.position.copy(observerPosition(index));camera.lookAt(LOOK_AT);camera.updateMatrixWorld();
 // A common lens and observer for the first three levels make their actual
 // footprint growth visible, instead of reframing every map to the same size.
 const points=[0,1,2].flatMap(i=>mapFootprint(i).flatMap(p=>[p.clone(),p.clone().setY(-1.7)]));
 points.push(new T.Vector3(0,16,-8));
 let tangent=0;
 for(const point of points){const p=point.applyMatrix4(camera.matrixWorldInverse),distance=-p.z;tangent=Math.max(tangent,Math.abs(p.x)/(distance*aspect*.9),Math.abs(p.y)/(distance*.7));}
 return T.MathUtils.radToDeg(2*Math.atan(tangent));
}
