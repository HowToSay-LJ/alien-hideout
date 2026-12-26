import * as T from './vendor/three.module.js';
import {NUKE_RADIUS,NUKE_DROP_SECONDS} from './nuke-state.js';
export class NukeSystem{
 constructor(scene,onImpact){this.scene=scene;this.onImpact=onImpact;this.drops=[];this.effects=[];}
 launch(point,floor,origin=null){
  const group=new T.Group(),shell=new T.MeshStandardMaterial({color:0xdab063,roughness:.7}),dark=new T.MeshStandardMaterial({color:0x38463e,roughness:.8});
  const body=new T.Mesh(new T.CylinderGeometry(1,1,4,8),shell);group.add(body);
  const nose=new T.Mesh(new T.ConeGeometry(1,1.8,8),dark);nose.rotation.z=Math.PI;nose.position.y=-2.8;group.add(nose);
  for(const turn of [0,Math.PI/2]){const fin=new T.Mesh(new T.BoxGeometry(3.6,1.3,.18),dark);fin.position.y=1.4;fin.rotation.y=turn;group.add(fin);}
  if(origin){
    group.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),point.clone().sub(origin).normalize());
    const band=new T.Mesh(new T.TorusGeometry(1.04,.09,8,32),new T.MeshBasicMaterial({color:0xffdb70}));
    band.rotation.x=Math.PI/2;group.add(band);
  }
  group.position.copy(origin??point.clone().add(new T.Vector3(0,65,0)));this.scene.add(group);this.drops.push({group,point:point.clone(),origin:group.position.clone(),floor,age:0});
 }
 step(seconds){
  const pending=[];for(const drop of this.drops){drop.age+=seconds;const t=Math.min(1,drop.age/NUKE_DROP_SECONDS);drop.group.position.lerpVectors(drop.origin,drop.point,t*t);if(t===1){this.disposeGroup(drop.group);this.explode(drop.point);this.onImpact(drop.point,drop.floor);}else pending.push(drop);}this.drops=pending;
 }
 explode(point){
  const group=new T.Group();group.position.copy(point);this.scene.add(group);
  const hot=new T.MeshBasicMaterial({color:0xffc258,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}),smoke=new T.MeshBasicMaterial({color:0x96856e,transparent:true,opacity:.6,depthWrite:false});
  const ring=new T.Mesh(new T.TorusGeometry(1,.025,5,80),hot.clone());ring.rotation.x=Math.PI/2;group.add(ring);
  const stem=new T.Mesh(new T.CylinderGeometry(4,7,1,8),smoke.clone());group.add(stem);
  const cap=new T.Group();group.add(cap);for(let i=0;i<9;i++){const angle=i*Math.PI*2/9,m=new T.Mesh(new T.IcosahedronGeometry(6,1),i%2?smoke.clone():hot.clone());m.position.set(Math.cos(angle)*7,0,Math.sin(angle)*7);cap.add(m);}
  const core=new T.Mesh(new T.IcosahedronGeometry(8,1),hot.clone());cap.add(core);hot.dispose();smoke.dispose();this.effects.push({group,ring,stem,cap,age:0});
 }
 animate(dt){this.effects=this.effects.filter(e=>{e.age+=dt;if(e.frame){if(e.frame(e.age))return true;this.disposeGroup(e.group);return false;}const t=Math.min(1,e.age/.6),height=5+Math.min(1,e.age/1.2)*24;e.ring.scale.setScalar(NUKE_RADIUS*t);e.stem.scale.y=height;e.stem.position.y=height/2;e.cap.position.y=height;e.cap.scale.setScalar(.45+Math.min(1,e.age/.8)*.85);e.group.traverse(o=>{if(o.isMesh)o.material.opacity=Math.max(0,1-e.age/2.8)*(o===e.ring?.75:.55);});if(e.age>=2.8){this.disposeGroup(e.group);return false;}return true;});}
 disposeGroup(group){const materials=new Set();group.traverse(o=>{if(o.isMesh){if(o.isInstancedMesh)o.dispose();o.geometry.dispose();materials.add(o.material);}});for(const m of materials)m.dispose();group.removeFromParent();}
 clear(){for(const d of this.drops)this.disposeGroup(d.group);for(const e of this.effects)this.disposeGroup(e.group);this.drops=[];this.effects=[];}
}
