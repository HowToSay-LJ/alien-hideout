import {Vector2,Vector3,MathUtils} from './vendor/three.module.js';

export function screenPoint(x,y,width,height){return new Vector2(x/width*2-1,1-y/height*2);}
export function directionAtPoint(camera,point){return new Vector3(point.x,point.y,.5).unproject(camera).sub(camera.position).normalize();}

// Solve the camera orientation that places a fixed world ray at an exact
// screen point. Using perspective rays matters at the edges and at high zoom.
export function aimAtPoint(direction,point,fov,aspect,referenceYaw=0){
 const tangent=Math.tan(MathUtils.degToRad(fov)/2);
 const local=new Vector3(point.x*tangent*aspect,point.y*tangent,1).normalize();
 const vertical=Math.hypot(local.y,local.z),alpha=Math.atan2(local.y,local.z);
 const pitch=Math.asin(MathUtils.clamp(direction.y/vertical,-1,1))-alpha;
 const forward=local.z*Math.cos(pitch)-local.y*Math.sin(pitch);
 const angle=Math.atan2(direction.x,-direction.z)-Math.atan2(local.x,forward);
 const yaw=referenceYaw+Math.atan2(Math.sin(angle-referenceYaw),Math.cos(angle-referenceYaw));
 return {yaw,pitch};
}

export class ScopeTransition{
 constructor(direction,from,to,fov,duration=.24){this.direction=direction.clone();this.from=from.clone();this.to=to.clone();this.point=from.clone();this.startFov=fov;this.duration=duration;this.age=0;}
 step(dt,targetFov,aspect,yaw){
  this.age+=Math.max(0,dt);const t=Math.min(1,this.age/this.duration),ease=t*t*(3-2*t);
  const fov=this.startFov+(targetFov-this.startFov)*ease;this.point.lerpVectors(this.from,this.to,ease);
  return {...aimAtPoint(this.direction,this.point,fov,aspect,yaw),fov,done:t===1};
 }
}
