import * as T from './vendor/three.module.js';
import {BOMB_RADIUS} from './bomb-state.js';
export class BombEffects{
 constructor(scene){this.scene=scene;this.effects=[];this.trails=[];}
 trace(points,color){
  if(points.length<2)return;
  const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,depthWrite:false,toneMapped:false}));
  this.scene.add(line);this.trails.push(line);
 }
 explode(point,radius=BOMB_RADIUS){
  const group=new T.Group();group.position.copy(point);this.scene.add(group);
  const material=new T.MeshBasicMaterial({color:0xffb448,transparent:true,opacity:.22,depthWrite:false,toneMapped:false});
  const sphere=new T.Mesh(new T.IcosahedronGeometry(1,2),material);group.add(sphere);
  const ring=new T.Mesh(new T.TorusGeometry(1,.018,5,64),new T.MeshBasicMaterial({color:0xffe4a2,transparent:true,opacity:.95,depthWrite:false,toneMapped:false}));ring.rotation.x=Math.PI/2;group.add(ring);
  this.effects.push({group,sphere,ring,radius,age:0});
 }
 step(dt){
  this.trails=this.trails.filter(line=>{
   line.material.opacity-=dt*1.8;
   if(line.material.opacity>0)return true;
   this.removeTrail(line);return false;
  });
  this.effects=this.effects.filter(e=>{e.age+=dt;const t=Math.min(1,e.age/.25),radius=e.radius*(1-(1-t)**3);e.sphere.scale.setScalar(radius);e.ring.scale.setScalar(radius);const fade=Math.max(0,1-e.age/.9);e.sphere.material.opacity=.22*fade;e.ring.material.opacity=.95*fade;if(e.age>=.9){this.remove(e);return false;}return true;});
 }
 remove(e){e.group.removeFromParent();for(const m of [e.sphere,e.ring]){m.geometry.dispose();m.material.dispose();}}
 removeTrail(line){line.removeFromParent();line.geometry.dispose();line.material.dispose();}
 clear(){for(const e of this.effects)this.remove(e);this.effects=[];for(const line of this.trails)this.removeTrail(line);this.trails=[];}
}
