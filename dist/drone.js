import * as T from './vendor/three.module.js';
import {WalkScene} from './walking.js';
import {DRONE_SPEED,DRONE_SECONDS,DRONE_RANGE,DRONE_RADIUS as R,DRONE_TURN_SECONDS} from './drone-state.js';
const up=new T.Vector3(0,1,0);

function glowTexture(){
 const size=64,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2)),i=(y*size+x)*4;
  data[i]=r<.3?255:100;data[i+1]=255;data[i+2]=255;data[i+3]=Math.round(255*Math.max(0,1-r)**1.5);
 }
 const texture=new T.DataTexture(data,size,size);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}

// The same swept clearance check is used for pursuit and wandering. A
// visitor behind a wall is detected, but reaching it still requires flight.
export function clearFlight(area,start,direction,distance){
 const side=new T.Vector3().crossVectors(direction,up);if(side.lengthSq()<.001)side.set(1,0,0);else side.normalize();
 const vertical=new T.Vector3().crossVectors(side,direction).normalize(),objects=area.near(start.x,start.z,distance+R).map(e=>e.object);
 for(const offset of [new T.Vector3(),side.clone().multiplyScalar(R),side.clone().multiplyScalar(-R),vertical.clone().multiplyScalar(R),vertical.clone().multiplyScalar(-R)]){
  area.ray.set(start.clone().add(offset),direction);area.ray.near=.001;area.ray.far=distance+R;
  if(area.ray.intersectObjects(objects,false).length)return false;
 }
 return true;
}
export function nearbyDroneTarget(position,targets,floor){
 let closest=null,best=DRONE_RANGE;
 for(const alien of targets){
  if(alien.found||alien.floor!==floor||!alien.group.visible)continue;
  const point=alien.group.localToWorld(alien.focus.clone()),distance=position.distanceTo(point);
  if(distance<=best){best=distance;closest={alien,point};}
 }return closest;
}
export function facesMapInterior(position,direction,bounds,margin=.6){
 const toward=bounds.getCenter(new T.Vector3()).sub(position).setY(0).normalize();
 if(direction.dot(toward)<=.05)return false;
 return !(position.x<=bounds.min.x+margin&&direction.x<=.05||position.x>=bounds.max.x-margin&&direction.x>=-.05||position.z<=bounds.min.z+margin&&direction.z<=.05||position.z>=bounds.max.z-margin&&direction.z>=-.05);
}
function steerFlight(area,position,desired,step){
 const b=area.bounds;
 const allowed=d=>{const next=position.clone().addScaledVector(d,step);return next.x>=b.min.x+R&&next.x<=b.max.x-R&&next.z>=b.min.z+R&&next.z<=b.max.z-R&&next.y>=area.baseY+R&&clearFlight(area,position,d,step);};
 if(allowed(desired))return desired;
 const next=position.clone().addScaledVector(desired,step);
 if(next.x<b.min.x+R||next.x>b.max.x-R||next.z<b.min.z+R||next.z>b.max.z-R){
  const angle=Math.random()*Math.PI*2;
  for(let i=0;i<32;i++){const direction=new T.Vector3(Math.sin(angle+i*Math.PI/16),0,Math.cos(angle+i*Math.PI/16));if(facesMapInterior(position,direction,b,step+R+.1)&&allowed(direction))return direction;}
  return new T.Vector3();
 }
 // Rise over a wall, skirt overhangs, then return toward the patrol height.
 const flat=desired.clone().setY(0);if(flat.lengthSq()<.001)flat.set(1,0,0);flat.normalize();
 const candidates=[flat.clone().addScaledVector(up,1.5).normalize(),up.clone()];
 for(const angle of [.6,-.6,1.2,-1.2,Math.PI])candidates.push(flat.clone().applyAxisAngle(up,angle));
 candidates.push(up.clone().negate());
 return candidates.find(allowed)||new T.Vector3();
}
function flightHit(area,position,direction,distance){
 area.ray.set(position,direction);area.ray.near=.001;area.ray.far=distance;
 return area.ray.intersectObjects(area.near(position.x,position.z,distance+R).map(e=>e.object),false)[0];
}
function wallFlight(area,position,desired,state,step){
 if(!state.climb){
  const flat=desired.clone().setY(0).normalize(),wall=flat.lengthSq()>.01?flightHit(area,position,flat,step+R+.1):null;
  const normal=wall?.face?.normal.clone().transformDirection(wall.object.matrixWorld);
  if(normal&&Math.abs(normal.y)<.65){
   normal.setY(0).normalize();state.climb={normal:normal.toArray(),heading:normal.clone().negate().toArray(),top:new T.Box3().setFromObject(wall.object).max.y+R+.12,crestLeft:.8};
  }
 }
 if(!state.climb)return steerFlight(area,position,desired,step);
 const climb=state.climb,outward=new T.Vector3(...climb.normal),forward=new T.Vector3(...climb.heading);
 if(position.y<climb.top){
  const overhead=flightHit(area,position,up,step+R+.03);
  if(overhead){climb.top=Math.max(climb.top,new T.Box3().setFromObject(overhead.object).max.y+R+.12);return steerFlight(area,position,outward,step);}
  return steerFlight(area,position,up.clone(),step);
 }
 const direction=steerFlight(area,position,forward,step);climb.crestLeft-=step*Math.max(0,direction.dot(forward));
 if(climb.crestLeft<=0){state.heading=[...climb.heading];state.turnLeft=DRONE_TURN_SECONDS;state.climb=null;}
 return direction;
}
class DroneFlight{
 constructor(world,run,onCapture,areas){
  this.world=world;this.run=run;this.onCapture=onCapture;this.areas=areas;this.mesh=null;this.materials=[];this.geometries=[];this.target=null;
  if(this.active)this.addMesh();
 }
 get active(){return !!this.run.drone?.active&&this.run.drone.left>0;}
 area(floor){if(!this.areas.has(floor)){const f=this.world.floors?.[floor];this.areas.set(floor,new WalkScene(f?.group||this.world.group,f?.baseY||0));}return this.areas.get(floor);}
 launch(point,normal,floor){
  if(this.active)return false;
  this.removeMesh();const angle=Math.random()*Math.PI*2;
  const position=point.clone().addScaledVector(normal,R+.12),bounds=this.area(floor).bounds;
  position.x=T.MathUtils.clamp(position.x,bounds.min.x+R+.02,bounds.max.x-R-.02);position.z=T.MathUtils.clamp(position.z,bounds.min.z+R+.02,bounds.max.z-R-.02);
  this.run.drone={floor,position:position.toArray(),heading:[Math.cos(angle),0,Math.sin(angle)],left:DRONE_SECONDS,turnLeft:DRONE_TURN_SECONDS,active:true};
  this.addMesh();return true;
 }
 addMesh(){
  const group=new T.Group();group.userData.drone=true;group.userData.walkDecoration=true;
  (this.world.floors?.[this.run.drone.floor]?.group||this.world.group).add(group);this.mesh=group;
  const white=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),blue=new T.MeshBasicMaterial({color:0x6cf4ff,toneMapped:false});this.materials.push(white,blue);
  const add=(geometry,material,x=0,y=0,z=0)=>{const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);this.geometries.push(geometry);return mesh;};
  add(new T.IcosahedronGeometry(.23,1),white);
  add(new T.BoxGeometry(.95,.055,.065),blue);add(new T.BoxGeometry(.065,.055,.95),blue);
  this.rotors=[];
  for(const [x,z]of [[.45,0],[-.45,0],[0,.45],[0,-.45]]){
   const ring=add(new T.TorusGeometry(.15,.025,4,12),blue,x,.025,z);ring.rotation.x=Math.PI/2;
   this.rotors.push(add(new T.BoxGeometry(.32,.025,.04),white,x,.055,z));
  }
  this.texture=glowTexture();const glow=new T.SpriteMaterial({map:this.texture,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});this.materials.push(glow);
  const halo=new T.Sprite(glow);halo.scale.set(2.5,2.5,1);group.add(halo);this.sync();
 }
 sync(){
  if(!this.mesh)return;const state=this.run.drone;
  this.mesh.position.copy(this.mesh.parent.worldToLocal(new T.Vector3(...state.position)));
  this.mesh.rotation.y=Math.atan2(state.heading[0],state.heading[2]);for(const rotor of this.rotors)rotor.rotation.y=(DRONE_SECONDS-state.left)*35;
 }
 step(seconds){
  if(!this.active||!Number.isFinite(seconds)||seconds<=0)return 0;
  const s=this.run.drone,area=this.area(s.floor);let remaining=Math.min(seconds,s.left),captures=0;
  while(remaining>1e-8){
   const dt=Math.min(remaining,.025);remaining-=dt;s.left=Math.max(0,s.left-dt);s.turnLeft-=dt;
   const p=new T.Vector3(...s.position),nearby=nearbyDroneTarget(p,this.world.targets,s.floor);this.target=nearby?.alien||null;
   let desired;
   if(nearby)desired=nearby.point.clone().sub(p).normalize();
   else{
    if(s.turnLeft<=1e-8&&!s.climb){const angle=Math.atan2(s.heading[0],s.heading[2])+(Math.random()<.5?-1:1)*(Math.PI/4+Math.random()*Math.PI);s.heading=[Math.sin(angle),0,Math.cos(angle)];s.turnLeft=DRONE_TURN_SECONDS;}
    const ground=area.ground(p.x,p.z,p.y+.3)??area.baseY,hover=ground+1.1;
    desired=new T.Vector3(...s.heading).setY(T.MathUtils.clamp((hover-p.y)*1.5,-.7,.7)).normalize();
   }
   const distance=nearby&&!s.climb?Math.min(DRONE_SPEED*dt,p.distanceTo(nearby.point)):DRONE_SPEED*dt,direction=wallFlight(area,p,desired,s,distance),next=p.clone().addScaledVector(direction,distance);
   if(!nearby&&direction.x*direction.x+direction.z*direction.z>.01){const heading=direction.clone().setY(0).normalize();if(heading.dot(new T.Vector3(...s.heading))<.995)s.turnLeft=DRONE_TURN_SECONDS;s.heading=heading.toArray();}
   s.position=next.toArray();
   // Contact is evaluated on the traveled segment, not a remote radius kill.
   if(nearby){const segment=new T.Line3(p,next),contact=segment.closestPointToPoint(nearby.point,true,new T.Vector3());
    if(contact.distanceTo(nearby.point)<=R+.13&&clearFlight(area,contact,nearby.point.clone().sub(contact).normalize(),contact.distanceTo(nearby.point))){this.onCapture(nearby.alien,nearby.point);captures++;this.target=null;}
   }
  }
  if(s.left<1e-8){s.left=0;s.active=false;this.target=null;this.removeMesh();}else this.sync();
  return captures;
 }
 removeMesh(){this.mesh?.removeFromParent();this.mesh=null;for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();this.texture?.dispose();this.texture=null;this.geometries=[];this.materials=[];}
 dispose(){this.removeMesh();}
}
export class DroneSystem{
 constructor(world,run,onCapture){
  this.world=world;this.run=run;this.onCapture=onCapture;this.areas=new Map();
  run.drones??=[];this.flights=run.drones.map(drone=>new DroneFlight(world,{drone},onCapture,this.areas));
 }
 get active(){return this.flights.some(f=>f.active);}
 get activeCount(){return this.flights.filter(f=>f.active).length;}
 get trackingCount(){return this.flights.filter(f=>f.active&&f.target).length;}
 get climbingCount(){return this.flights.filter(f=>f.active&&f.run.drone.climb).length;}
 launch(point,normal,floor){
  const flight=new DroneFlight(this.world,{drone:null},this.onCapture,this.areas);
  flight.launch(point,normal,floor);this.flights.push(flight);this.run.drones.push(flight.run.drone);return true;
 }
 step(seconds){
  let captures=0;for(const flight of this.flights)captures+=flight.step(seconds);
  this.flights=this.flights.filter(f=>f.active);this.run.drones=this.flights.map(f=>f.run.drone);return captures;
 }
 dispose(){for(const flight of this.flights)flight.dispose();this.flights=[];this.areas.clear();}
}
