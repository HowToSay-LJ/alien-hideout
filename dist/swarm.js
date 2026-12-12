import * as T from './vendor/three.module.js';
import {WalkScene} from './walking.js';
import {SWARM_COUNT,SWARM_SPEED,SWARM_RADIUS as R} from './swarm-state.js';
const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
function glowTexture(){
 const size=64,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const radius=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2)),i=(y*size+x)*4;
  const color=radius<.2?[255,255,245]:radius<.42?[30,235,255]:[0,125,235];
  data[i]=color[0];data[i+1]=color[1];data[i+2]=color[2];data[i+3]=Math.round(255*(radius<.42?.95:Math.max(0,1-radius)**1.4*1.1));
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}
export function createSwarmParticles(point,normal,floor){
 const n=normal.clone().normalize();
 return Array.from({length:SWARM_COUNT},(_,i)=>{const angle=i*Math.PI*2/SWARM_COUNT,h=new T.Vector3(Math.cos(angle),0,Math.sin(angle));return{floor,position:point.clone().addScaledVector(n,R+.015).toArray(),heading:h.toArray(),normal:n.toArray(),mode:n.y>.5?'ground':'climb',edgeTop:0,active:true};});
}
export function surfaceCast(area,origin,direction,distance){
 const ray=area.ray;ray.set(origin,direction);ray.near=.002;ray.far=distance;
 return ray.intersectObjects(area.near(origin.x,origin.z,distance+.1).map(e=>e.object),false)[0];
}
export function stepPhoton(record,area,dt){
 if(!record.active)return;
 const p=new T.Vector3(...record.position),h=new T.Vector3(...record.heading).normalize(),n=new T.Vector3(...record.normal).normalize(),step=SWARM_SPEED*dt,start=p.clone();
 if(record.mode==='climb'||record.mode==='edge'){
  const ceiling=surfaceCast(area,p,up,step+R+.01);
  if(ceiling&&ceiling.face.normal.clone().transformDirection(ceiling.object.matrixWorld).y<-.3){record.mode='edge';record.edgeTop=new T.Box3().setFromObject(ceiling.object).max.y+R+.02;p.addScaledVector(n,step);}
  else if(record.mode==='edge'&&p.y<record.edgeTop){p.y+=step;}
  else{record.mode='climb';const next=p.clone().addScaledVector(up,step),wall=surfaceCast(area,next,n.clone().negate(),R*2+.1);
   if(wall&&Math.abs(wall.face.normal.clone().transformDirection(wall.object.matrixWorld).y)<.65)p.copy(next);
   else{record.mode='crest';p.addScaledVector(h,step);}
  }
 }else if(record.mode==='fall'){
  const floor=surfaceCast(area,p,down,step+R);if(floor){p.copy(floor.point).addScaledVector(up,R);record.mode='ground';n.copy(up);}else p.y-=step;
 }else{
  const wall=surfaceCast(area,p,h,step+R+.01),wn=wall?.face?.normal.clone().transformDirection(wall.object.matrixWorld);
  if(wall&&wn.y<.65){record.mode='climb';n.copy(wn).setY(0).normalize();p.addScaledVector(up,step);}
  else{p.addScaledVector(h,step);const floor=surfaceCast(area,p.clone().addScaledVector(up,.16),down,.16+R+.15);
   if(floor){p.y=floor.point.y+R;n.copy(up);record.mode='ground';}
   else if(record.mode!=='crest')record.mode='fall';
  }
 }
 // A crest transition can snap down only a few centimetres. Bound movement
 // so one second of crawling never jumps across a wall or a visitor.
 const delta=p.clone().sub(start);if(delta.length()>step*1.05+.001)p.copy(start).addScaledVector(delta.normalize(),step);
 record.position=p.toArray();record.normal=n.toArray();
 if(p.y<area.baseY-2||p.x<area.bounds.min.x-.5||p.x>area.bounds.max.x+.5||p.z<area.bounds.min.z-.5||p.z>area.bounds.max.z+.5)record.active=false;
 return [start,p];
}
export class SwarmSystem{
 constructor(world,run,onCapture){this.world=world;this.run=run;this.onCapture=onCapture;this.areas=new Map();this.meshes=new Map();this.targetBounds=new Map();this.geometry=new T.IcosahedronGeometry(R,1);this.material=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});this.glowTexture=glowTexture();this.haloMaterial=new T.SpriteMaterial({map:this.glowTexture,transparent:true,opacity:1,depthWrite:false,toneMapped:false});this.groups=new Map();this.accumulator=0;for(const record of run.swarmParticles)this.addMesh(record);}
 group(floor){if(!this.groups.has(floor)){const group=new T.Group();group.userData.swarm=true;group.userData.walkDecoration=true;(this.world.floors?.[floor]?.group||this.world.group).add(group);this.groups.set(floor,group);}return this.groups.get(floor);}
 area(floor){if(!this.areas.has(floor)){const f=this.world.floors?.[floor];this.areas.set(floor,new WalkScene(f?.group||this.world.group,f?.baseY||0));}return this.areas.get(floor);}
 addMesh(record){const mesh=new T.Mesh(this.geometry,this.material),halo=new T.Sprite(this.haloMaterial);halo.scale.set(1.4,1.4,1);mesh.add(halo);this.group(record.floor).add(mesh);this.meshes.set(record,mesh);this.sync(record);}
 sync(record){const mesh=this.meshes.get(record);mesh.visible=record.active;mesh.position.copy(mesh.parent.worldToLocal(new T.Vector3(...record.position)));}
 launch(point,normal,floor){const records=createSwarmParticles(point,normal,floor);this.run.swarmParticles.push(...records);for(const p of records)this.addMesh(p);return records;}
 step(seconds){
  this.accumulator+=seconds;let captures=0;
  while(this.accumulator>=.05){this.accumulator-=.05;
   const targets=this.world.targets.filter(a=>!a.found&&a.group.visible);
   for(const a of targets){a.group.updateWorldMatrix(true,true);const signature=a.group.matrixWorld.elements.join(',');if(this.targetBounds.get(a)?.signature!==signature)this.targetBounds.set(a,{signature,box:new T.Box3().setFromObject(a.group).expandByScalar(R)});}
   for(const record of this.run.swarmParticles){if(!record.active)continue;const segment=stepPhoton(record,this.area(record.floor),.05);if(segment){const [start,end]=segment,direction=end.clone().sub(start),length=direction.length(),ray=new T.Ray(start,direction.normalize());
     for(const a of targets){if(a.found||a.floor!==record.floor)continue;const box=this.targetBounds.get(a).box,intersection=ray.intersectBox(box,new T.Vector3());if(box.containsPoint(start)||(intersection&&intersection.distanceTo(start)<=length+.001)){this.onCapture(a,end);captures++;}}
    }this.sync(record);
   }
  }return captures;
 }
 dispose(){for(const g of this.groups.values())g.removeFromParent();this.geometry.dispose();this.material.dispose();this.haloMaterial.dispose();this.glowTexture.dispose();this.meshes.clear();}
}
