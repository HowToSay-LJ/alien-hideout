import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {STAGES,CAMERA_POSITION,observerPosition,LOOK_AT,CENTER_YAW,PAN_LIMIT,viewFov,mapFootprint} from './dist/stages.js';
import {createWorld,disposeWorld,LEVELS} from './dist/world.js';
globalThis.document={createElement(){return{width:0,height:0,getContext(){return{fillRect(){},fillText(){}};}};}};
assert.deepEqual(LEVELS.slice(0,12).map(l=>l.count),[8,10,12,14,18,24,48,60,90,12,18,24]);
for(let i=1;i<9;i++){assert(STAGES[i].width*STAGES[i].depth>STAGES[i-1].width*STAGES[i-1].depth);assert(LEVELS[i].count>LEVELS[i-1].count);}
for(const aspect of [16/9,21/9,1,9/16]){
 let previousArea=0;
 for(let i=0;i<3;i++){
  assert(observerPosition(i).equals(observerPosition(0)),'The first three maps need the same observation distance');
  assert.equal(viewFov(i,aspect),viewFov(0,aspect),'Do not normalize each map to the same apparent size');
  const c=new T.PerspectiveCamera(viewFov(i,aspect),aspect,.1,350);c.position.copy(observerPosition(i));c.lookAt(LOOK_AT);c.updateMatrixWorld();
  const p=mapFootprint(i).map(v=>v.project(c));let area=0;for(let n=0;n<4;n++){const a=p[n],b=p[(n+1)%4];area+=a.x*b.y-a.y*b.x;}area=Math.abs(area)/2;
  if(previousArea)assert(area>previousArea*1.4,'Visible footprint must get meaningfully larger at 1x');previousArea=area;
 }
}
for(let index=0;index<12;index++){
 const observer=observerPosition(index);const w=createWorld(index);w.group.updateMatrixWorld(true);const stage=STAGES[index],results=[];
 if(index<3){
  const edges={west:p=>p.x<-stage.width*.36,east:p=>p.x>stage.width*.36,north:p=>p.z<-stage.depth*.36,south:p=>p.z>stage.depth*.36};
  const props=[];w.group.traverse(m=>{if(!m.isMesh||m.userData.background||m.userData.alien)return;const b=new T.Box3().setFromObject(m),size=b.getSize(new T.Vector3());if(Math.max(size.x,size.z)>12||b.max.y<.1)return;props.push(b.getCenter(new T.Vector3()));});
  for(const [side,contains]of Object.entries(edges)){
   assert(w.targets.some(a=>contains(a.group.position)),`${w.config.name}: ${side} edge needs a real hidden target`);
   assert(props.filter(contains).length>=12,`${w.config.name}: ${side} edge needs scenery, not only a stretched ground plane`);
  }
  assert(w.group.userData.districts.length>=4,'Each compact map needs distinct perimeter search districts');
 }
 for(const a of w.targets){const direction=a.group.localToWorld(a.focus.clone()).sub(observerPosition(index,a.floor)).normalize(),yaw=Math.atan2(direction.x,-direction.z),pitch=Math.asin(direction.y);assert(Math.abs(yaw-CENTER_YAW)<=PAN_LIMIT,'A target is outside camera rotation range');assert(pitch>=-1.15&&pitch<=.12,'A target is outside camera pitch range');}
 for(const aspect of [16/9,21/9,1,9/16]){
  const fov=viewFov(index,aspect),camera=new T.PerspectiveCamera(fov,aspect,.1,350);camera.position.copy(observer);camera.lookAt(LOOK_AT);camera.updateMatrixWorld();
  if(!stage.wide){
   let maxX=0,maxY=0;
   w.group.traverse(m=>{if(!m.isMesh||m.userData.background)return;const attr=m.geometry.attributes.position;for(let n=0;n<attr.count;n++){const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attr,n)).project(camera);maxX=Math.max(maxX,Math.abs(p.x));maxY=Math.max(maxY,Math.abs(p.y));assert(p.z<1&&p.z>-1,'Scene clipped in depth');}});
   assert(maxX<=1&&maxY<=1,`${LEVELS[index].name} must fit completely at 1x, aspect ${aspect}: ${maxX}, ${maxY}`);
   results.push({aspect:Number(aspect.toFixed(2)),fov:Math.round(fov),fit:true});
  }else{
   const directions=mapFootprint(index).map(p=>p.sub(observer).normalize());let diameter=0;
   for(const a of directions)for(const b of directions)diameter=Math.max(diameter,a.angleTo(b));
   const diagonalFov=2*Math.atan(Math.tan(T.MathUtils.degToRad(fov)/2)*Math.sqrt(1+aspect*aspect));
   assert(diameter>diagonalFov,'Wide map could fit inside one view');
   const outside=w.targets.filter(a=>{const p=a.group.localToWorld(a.focus.clone()).project(camera);return Math.abs(p.x)>1||Math.abs(p.y)>1;}).length;
   assert(outside>=2,'Wide map needs actual targets outside the initial view');
   results.push({aspect:Number(aspect.toFixed(2)),offscreenTargets:outside,wholeMapFits:false});
  }
 }
 console.log(JSON.stringify({map:LEVELS[index].name,count:w.targets.length,area:stage.width*stage.depth,views:results}));disposeWorld(w);
}
console.log('PASS: Counts and land area rise each level; maps 1–3 fully fit at 1x; maps 4–6 cannot fit at 1x; all targets can be aimed at.');
