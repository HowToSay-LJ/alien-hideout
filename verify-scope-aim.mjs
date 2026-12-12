import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {screenPoint,directionAtPoint,ScopeTransition} from './dist/scope-aim.js';
function setView(camera,yaw,pitch,fov){camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(camera.position.clone().add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))));camera.updateMatrixWorld();}
function checkAnchor(camera,direction,point){const projected=camera.position.clone().addScaledVector(direction,100).project(camera);assert(Math.abs(projected.x-point.x)<1e-7,'horizontal aim moved');assert(Math.abs(projected.y-point.y)<1e-7,'vertical aim moved');}
let cases=0;
for(const aspect of [16/9,9/16,21/9])for(const baseFov of [46,84])for(const baseZoom of [1,2.5,10])for(const power of [4,8])for(const point of [new T.Vector2(),new T.Vector2(-.65,.5),new T.Vector2(.65,-.5)]){
 const camera=new T.PerspectiveCamera(45,aspect,.1,500);camera.position.set(23,18,37);
 const fov=2*Math.atan(Math.tan(baseFov*Math.PI/360)/baseZoom)*180/Math.PI,scopedFov=2*Math.atan(Math.tan(baseFov*Math.PI/360)/(baseZoom*power))*180/Math.PI;
 let yaw=-.55,pitch=-.32;setView(camera,yaw,pitch,fov);
 const direction=directionAtPoint(camera,point),open=new ScopeTransition(direction,point,new T.Vector2(),fov);
 for(let i=0;i<15;i++){const s=open.step(.016,scopedFov,aspect,yaw);yaw=s.yaw;pitch=s.pitch;setView(camera,yaw,pitch,s.fov);checkAnchor(camera,direction,open.point);}
 checkAnchor(camera,direction,new T.Vector2());
 const close=new ScopeTransition(direction,new T.Vector2(),point,scopedFov);
 for(let i=0;i<15;i++){const s=close.step(.016,fov,aspect,yaw);yaw=s.yaw;pitch=s.pitch;setView(camera,yaw,pitch,s.fov);checkAnchor(camera,direction,close.point);}
 assert(Math.abs(yaw+.55)<1e-7);assert(Math.abs(pitch+.32)<1e-7);assert(camera.position.equals(new T.Vector3(23,18,37)));cases++;
}
// Closing after aiming somewhere else preserves that new target, not the
// original opening direction. Rapid reversal starts at the rendered anchor.
const camera=new T.PerspectiveCamera(6,16/9,.1,500);camera.position.set(23,18,37);setView(camera,.3,-.42,6);
const direction=directionAtPoint(camera,new T.Vector2()),point=screenPoint(940,480,1280,720);
const close=new ScopeTransition(direction,new T.Vector2(),point,6);let s=close.step(.09,46,camera.aspect,.3);
setView(camera,s.yaw,s.pitch,s.fov);checkAnchor(camera,direction,close.point);
const reverse=new ScopeTransition(close.direction,close.point,new T.Vector2(),s.fov);s=reverse.step(.24,6,camera.aspect,s.yaw);
setView(camera,s.yaw,s.pitch,s.fov);checkAnchor(camera,direction,new T.Vector2());
assert.equal(s.done,true);
console.log('PASS: '+cases+' mouse-anchored opening/closing paths, portrait/ultrawide, 4–8x lenses, exact round trips, moved aim and rapid reversal; observer never moves.');
