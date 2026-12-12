import * as T from './vendor/three.module.js';
import {turretShells,sampleRound} from './turret-state.js';

function buildTurret(state) {
  const root = new T.Group();
  root.position.fromArray(state.point);
  const shell = new T.MeshStandardMaterial({color:0x397b70, roughness:.72});
  const metal = new T.MeshStandardMaterial({color:0x334843, roughness:.8});
  const brass = new T.MeshStandardMaterial({color:0xeebf6a, roughness:.58});
  function part(parent, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.userData.turret = state;
    parent.add(mesh);
    return mesh;
  }
  part(root, new T.CylinderGeometry(1.05,1.55,.65,8), metal,0,.33,0);
  for (let i=0;i<3;i++) {
    const angle=i*Math.PI*2/3;
    const leg=part(root,new T.BoxGeometry(.65,.4,1.65),shell,Math.sin(angle)*1.1,.2,Math.cos(angle)*1.1);
    leg.rotation.y=angle;
  }
  const pivot = new T.Group();
  root.add(pivot);
  part(pivot,new T.CylinderGeometry(.87,1,.7,8),shell,0,1.02,0);
  part(pivot,new T.BoxGeometry(1.45,.75,1.45),metal,0,1.6,0);
  const gun=new T.Group();gun.position.set(0,1.7,.15);gun.rotation.x=-.55;pivot.add(gun);
  const barrel=part(gun,new T.CylinderGeometry(.32,.41,2.25,8),shell,0,0,1.15);
  barrel.rotation.x=Math.PI/2;
  const muzzle=part(gun,new T.CylinderGeometry(.48,.48,.42,8),brass,0,0,2.19);
  muzzle.rotation.x=barrel.rotation.x;
  const lamp=part(pivot,new T.IcosahedronGeometry(.27),brass,.52,2.02,-.22);
  return {root,pivot,gun,lamp,state};
}

function dispose(object) {
  object.removeFromParent();
  const materials=new Set();
  object.traverse(o=>{if(o.isMesh||o.isLine){o.geometry.dispose();materials.add(o.material);}});
  for(const material of materials) material.dispose();
}

function buildRound(){
  const root=new T.Group(),shell=new T.Group();
  const brass=new T.MeshStandardMaterial({color:0xf8bc55,emissive:0xa04f11,emissiveIntensity:.45});
  const band=new T.MeshStandardMaterial({color:0x3e514e});
  const body=new T.Mesh(new T.CylinderGeometry(.32,.32,1,8),brass);
  const tip=new T.Mesh(new T.ConeGeometry(.32,.58,8),brass);tip.position.y=.78;
  const base=new T.Mesh(new T.CylinderGeometry(.35,.35,.19,8),band);base.position.y=-.42;
  shell.add(body,tip,base);root.add(shell);
  const tail=[];
  for(let i=0;i<7;i++){
    const ember=new T.Mesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({
      color:i<3?0xffc25d:0xffecd2,transparent:true,opacity:.88-i*.11,depthWrite:false,toneMapped:false
    }));
    root.add(ember);tail.push(ember);
  }
  return {root,shell,tail};
}
const up=new T.Vector3(0,1,0),ahead=new T.Vector3(),behind=new T.Vector3();

export class TurretModels {
  constructor(scene) { this.scene=scene; this.models=new Map(); this.rounds=new Map(); }
  sync(states, floor) {
    for(const [state,model] of this.models) {
      if(!states.includes(state)){dispose(model.root);this.models.delete(state);}
    }
    for(const state of states){
      if(!this.models.has(state)){
        const model=buildTurret(state);
        this.scene.add(model.root);
        model.root.updateMatrixWorld(true);
        this.models.set(state,model);
      }
      const model=this.models.get(state);
      model.root.visible=state.floor===floor;
      model.lamp.material.emissive.setHex(turretShells(state)>0?0x806426:0x201c0a);
    }
  }
  pick(ray, floor, sceneryHit) {
    if(!this.models.size) return null;
    const roots=[...this.models.values()].filter(m=>m.state.floor===floor).map(m=>m.root);
    const hit=ray.intersectObjects(roots,true)[0];
    return hit && (!sceneryHit || hit.distance<=sceneryHit.distance) ? hit.object.userData.turret : null;
  }
  muzzlePosition(state,destination){
    const model=this.models.get(state);
    if(!model)return null;
    model.pivot.rotation.y=Math.atan2(destination.x-state.point[0],destination.z-state.point[2]);
    return model.gun.localToWorld(new T.Vector3(0,0,2.55));
  }
  drawRounds(rounds,floor,camera){
    for(const [round,visual] of this.rounds){
      if(!rounds.includes(round)){dispose(visual.root);this.rounds.delete(round);}
    }
    for(const round of rounds){
      if(round.floor!==floor){const v=this.rounds.get(round);if(v)v.root.visible=false;continue;}
      if(!this.rounds.has(round)){
        const v=buildRound();this.scene.add(v.root);this.rounds.set(round,v);
      }
      const v=this.rounds.get(round),t=round.age/round.duration;
      v.root.visible=true;sampleRound(round,t,v.shell.position);
      const size=Math.max(.85,camera.position.distanceTo(v.shell.position)*Math.tan(camera.fov*Math.PI/360)*.021);
      v.shell.scale.setScalar(size);
      sampleRound(round,t+.004,ahead);sampleRound(round,t-.004,behind);
      v.shell.quaternion.setFromUnitVectors(up,ahead.sub(behind).normalize());
      v.tail.forEach((ember,i)=>{
        const offset=(i+1)*.018;
        ember.visible=t>offset;
        if(ember.visible){sampleRound(round,t-offset,ember.position);ember.scale.setScalar(size*(.34-i*.035));}
      });
    }
  }
  clear(){
    this.sync([],0);for(const v of this.rounds.values())dispose(v.root);this.rounds.clear();
  }
}
