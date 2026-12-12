import * as T from './vendor/three.module.js';
import {createMissileAim,addMissileAim,consumeMissileAim,missileRect,chooseMissileTarget,advanceMissileAim} from './missile-state.js';

// Stacked charges share one movable frame and one running clock. Only one
// projectile flies at a time; a hit leaves the frame ready for another lock.
export class TargetingMissile{
 constructor(scene,overlay,frame,onHit,onEnd){
  Object.assign(this,{scene,overlay,frame,onHit,onEnd});this.state=null;this.flight=null;this.drag=null;
  frame.addEventListener('pointerdown',e=>{
   if(!this.state||e.button!==0)return;e.preventDefault();e.stopPropagation();
   const r=this.rect();this.drag={id:e.pointerId,dx:e.clientX-r.x,dy:e.clientY-r.y};frame.setPointerCapture(e.pointerId);
  });
  frame.addEventListener('pointermove',e=>{
   if(!this.state||this.drag?.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();
   this.move(e.clientX-this.drag.dx,e.clientY-this.drag.dy);
  });
  const end=e=>{if(this.drag?.id===e.pointerId){this.drag=null;e.stopPropagation();}};
  frame.addEventListener('pointerup',end);frame.addEventListener('pointercancel',end);
  frame.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});
  frame.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();});
  frame.addEventListener('keydown',e=>{
   const shifts={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]};
   if(!this.state||!shifts[e.key])return;e.preventDefault();e.stopPropagation();
   const r=this.rect(),d=shifts[e.key];this.move(r.x+d[0],r.y+d[1]);
  });
 }
 get active(){return!!(this.state||this.flight);}
 rect(){return missileRect(innerWidth,innerHeight,this.state?.x,this.state?.y);}
 move(x,y){if(!this.state)return;const r=missileRect(innerWidth,innerHeight,x/innerWidth,y/innerHeight);this.state.x=r.x/innerWidth;this.state.y=r.y/innerHeight;this.paint();}
 start(){this.cancel();this.state=createMissileAim();this.overlay.hidden=false;this.paint();}
 add(){if(!addMissileAim(this.state))return false;this.paint();return true;}
 end(reason){this.cancel();this.onEnd(reason);}
 paint(){
  this.overlay.hidden=!this.state;if(!this.state)return;
  const r=this.rect();Object.assign(this.frame.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  this.frame.classList.toggle('locking',this.state.target!==null&&!this.flight);
  this.frame.querySelector('b').textContent=this.state.missiles+' 枚';
  this.overlay.querySelector('[data-missile-seconds]').textContent=Math.ceil(this.state.left);
  this.frame.querySelector('small').textContent=this.flight?'导弹飞行中 · 可继续拖动':this.state.target===null?'拖动搜索 · 按 4 追加':'正在锁定';
  this.frame.setAttribute('aria-label','框选导弹搜索框，可拖动，框内 '+this.state.missiles+' 枚，剩余 '+Math.ceil(this.state.left)+' 秒');
 }
 step(seconds,camera,floor,targets){
  if(!this.state||!Number.isFinite(seconds)||seconds<=0)return;
  // Small slices keep flight impacts and expiry in chronological order even
  // after a slow frame. Flying never pauses the shared countdown.
  let remaining=seconds;
  while(this.state&&remaining>1e-8){
   const dt=Math.min(.05,remaining,this.state.left);remaining-=dt;
   if(this.flight){
    if(advanceMissileAim(this.state,dt,null)==='expired'){this.end('expired');break;}
    this.stepFlight(dt);continue;
   }
   this.stepSearch(dt,camera,floor,targets);
  }
  this.paint();
 }
 stepSearch(seconds,camera,floor,targets){
  const projected=[];
  for(const a of targets){
   if(a.found||a.floor!==floor||!a.group.visible)continue;
   const position=a.group.localToWorld(a.focus.clone()),p=position.clone().project(camera);
   projected.push({id:a.id,floor:a.floor,found:a.found,x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,z:p.z,alien:a,position});
  }
  const candidate=chooseMissileTarget(projected,this.rect(),floor),result=advanceMissileAim(this.state,seconds,candidate);
  if(result==='expired'){this.end('expired');return;}
  if(result==='locked'){this.launch(candidate,camera);return;}
  this.paint();
 }
 launch(candidate,camera){
  this.state.target=null;this.state.lock=0;
  const group=new T.Group(),body=new T.MeshStandardMaterial({color:0xc94f39,emissive:0x461b0b,roughness:.65}),yellow=new T.MeshBasicMaterial({color:0xffdf65});
  const tube=new T.Mesh(new T.CylinderGeometry(.1,.12,.7,6),body),nose=new T.Mesh(new T.ConeGeometry(.12,.27,6),yellow),tail=new T.Mesh(new T.ConeGeometry(.1,.45,6),yellow);
  nose.position.y=.485;tail.position.y=-.55;tail.rotation.z=Math.PI;group.add(tube,nose,tail);
  const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),start=camera.position.clone().addScaledVector(camera.getWorldDirection(new T.Vector3()),2).addScaledVector(right,.7);start.y-=.55;
  group.position.copy(start);this.scene.add(group);
  this.flight={group,start,target:candidate.position.clone(),alien:candidate.alien,time:0,duration:.75};
  this.paint();
 }
 stepFlight(seconds){
  const f=this.flight;if(!f)return;f.time+=seconds;const t=Math.min(1,f.time/f.duration),next=f.start.clone().lerp(f.target,t);next.y+=Math.sin(t*Math.PI)*Math.min(7,f.start.distanceTo(f.target)*.08);
  const direction=next.clone().sub(f.group.position).normalize();if(direction.lengthSq())f.group.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
  f.group.position.copy(next);
  if(t<1)return;
  this.flight=null;this.disposeProjectile(f.group);
  // Another skill can remove the locked visitor in flight. In that case the
  // unspent charge stays in the frame; no duplicate hit or 20-second penalty.
  if(!f.alien.found){consumeMissileAim(this.state);this.onHit(f.alien,f.target);}
  if(!this.state)return;
  if(this.state.missiles<=0)this.end('empty');
  else if(this.state.left<=0)this.end('expired');
 }
 disposeProjectile(group){this.scene.remove(group);const materials=new Set();group.traverse(m=>{m.geometry?.dispose();if(m.material)materials.add(m.material);});materials.forEach(m=>m.dispose());}
 cancel(){this.state=null;this.drag=null;this.overlay.hidden=true;if(this.flight)this.disposeProjectile(this.flight.group);this.flight=null;}
}
