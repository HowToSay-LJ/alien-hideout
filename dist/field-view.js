import * as T from './vendor/three.module.js';
import {MAX_HOPPERS,hopperPosition} from './split-hoppers.js';
import {FIELD_WEAPONS,armAngle,auroraLaneCenter} from './field-weapons.js';

const modeKey='alien-hideout-field-rifle';
function mesh(shape,color){
  return new T.Mesh(shape,new T.MeshBasicMaterial({color,toneMapped:false}));
}

function makeModel(f){
  const w=FIELD_WEAPONS[f.id],group=new T.Group();
  group.position.fromArray(f.point);
  const base=mesh(new T.CylinderGeometry(.9,1.2,.28,12),w.color);
  group.add(base);
  let body;
  switch(f.id){
    case 'splithopper': {
      base.visible=false;
      body=new T.InstancedMesh(new T.OctahedronGeometry(.9),new T.MeshBasicMaterial({color:0xffa7ce}),MAX_HOPPERS);
      body.frustumCulled=false;body.userData.pose=new T.Object3D();body.count=0;
      break;
    }
    case 'clockskiff': {
      base.visible=false;body=new T.Group();
      const hull=mesh(new T.SphereGeometry(1,12,8),0xab713d);
      hull.scale.set(1.3,.35,2);body.add(hull);
      const glass=mesh(new T.TorusGeometry(.98,.13,8,24),0xffdc84);
      glass.position.y=.64;body.add(glass);
      for(const sign of [-1,1]){
        const bulb=mesh(new T.ConeGeometry(.53,.64,10),0xffcb76);
        bulb.position.y=-sign*.32;bulb.rotation.z=sign===1?0:Math.PI;glass.add(bulb);
      }
      body.userData.glass=glass;
      break;
    }
    case 'cargoprism': {
      body=mesh(new T.BoxGeometry(1.5,1.3,1.5),0x63bcaa);body.position.y=.83;
      const prism=mesh(new T.OctahedronGeometry(.85),0xebfff1);prism.position.y=1.54;body.add(prism);
      const ring=mesh(new T.TorusGeometry(1.18,.11,8,24),0xffcf81);
      ring.rotation.x=Math.PI/2;ring.position.y=1.05;body.add(ring);
      break;
    }
    case 'echoloom': {
      body=new T.Group();body.position.y=1.55;
      for(const side of [-1,1]){
        const hoop=mesh(new T.TorusGeometry(1.18,.15,8,24),side<0?0xe9b1f7:0x9cebea);
        hoop.position.x=side*.55;hoop.rotation.y=side*.65;body.add(hoop);
      }
      const bobbin=mesh(new T.OctahedronGeometry(.55),0xffdc82);body.add(bobbin);
      break;
    }
    case 'lightcruiser': {
      base.visible=false;body=new T.Group();
      const hull=mesh(new T.OctahedronGeometry(1.6),0xd4c5ff);
      hull.scale.set(.82,.48,2);body.add(hull);
      for(const side of [-1,1]){
        const fin=mesh(new T.BoxGeometry(2.8,.16,.96),0x8376c2);
        fin.position.set(side*1.8,0,.4);fin.rotation.y=-side*.43;body.add(fin);
        const engine=mesh(new T.CapsuleGeometry(.29,1,4,8),0x84f2eb);
        engine.rotation.x=Math.PI/2;engine.position.set(side*2.6,0,1.1);body.add(engine);
      }
      const net=mesh(new T.SphereGeometry(w.radius,16,6,0,Math.PI*2,0,Math.PI/2),0xcdb9ff);
      net.scale.y=.25;net.rotation.x=-Math.PI/2;
      net.material.wireframe=true;net.material.transparent=true;net.material.opacity=.42;net.material.depthWrite=false;
      net.visible=false;body.userData.net=net;body.add(net);
      break;
    }
    case 'scoutwing': {
      base.visible=false;body=new T.Group();
      const hull=mesh(new T.OctahedronGeometry(1.35),0xc0f7e9);hull.scale.set(.72,.46,1.8);body.add(hull);
      for(const side of [-1,1]){
        const wing=mesh(new T.BoxGeometry(2.15,.14,.85),0x278699);
        wing.position.set(side*1.25,0,.35);wing.rotation.y=-side*.32;body.add(wing);
      }
      const lamp=mesh(new T.ConeGeometry(2.8,3.5,24,1,true),0x72ffdf);
      lamp.material.transparent=true;lamp.material.opacity=.23;lamp.material.depthWrite=false;
      lamp.position.y=-1.75;lamp.material.side=T.DoubleSide;body.add(lamp);
      break;
    }
    case 'towshuttle': {
      base.visible=false;body=new T.Group();
      const hull=mesh(new T.CapsuleGeometry(.66,1.6,4,10),0xdf9963);hull.rotation.x=Math.PI/2;body.add(hull);
      for(const side of [-1,1]){
        const claw=mesh(new T.TorusGeometry(.72,.16,8,18,Math.PI*1.55),0xffce71);
        claw.position.set(side*1.05,0,.4);claw.rotation.y=side*.45;body.add(claw);
        const cable=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),
          new T.LineBasicMaterial({color:0xffce71,depthTest:false,transparent:true,opacity:.85}));
        cable.visible=false;cable.frustumCulled=false;base.add(cable);
      }
      // The cables stay in world axes while the hull turns.
      base.visible=true;base.material.visible=false;
      break;
    }
    case 'spool': {
      body=mesh(new T.CylinderGeometry(.72,.72,1.4,16),0x7cedd9);body.position.y=1.1;
      for(const y of [-.72,.72]){
        const rim=mesh(new T.CylinderGeometry(1.13,1.13,.18,16),0xffcc78);
        rim.position.y=y;body.add(rim);
      }
      const thread=mesh(new T.TorusGeometry(.74,.1,6,24),0xfff0ab);
      thread.rotation.x=Math.PI/2.6;body.add(thread);
      break;
    }
    case 'sundial':
      {const rim=mesh(new T.TorusGeometry(1.8,.2,6,24),0xffa64b);
       rim.rotation.x=Math.PI/2;rim.position.y=.28;group.add(rim);}
      body=mesh(new T.BoxGeometry(.55,.35,w.radius),0xffca65);
      body.position.set(0,.3,-w.radius/2);
      {const tip=mesh(new T.OctahedronGeometry(.8),0xffe99a);
       tip.position.z=-w.radius/2;body.add(tip);}
      break;
    case 'relay':
      body=mesh(new T.OctahedronGeometry(1.25),0xd8b7ff);body.scale.set(.8,1.2,.35);body.position.y=1.45;
      break;
    case 'dock':
      body=mesh(new T.TorusGeometry(1.3,.25,6,12),0x7bdfd3);body.rotation.x=Math.PI/2;body.position.y=1;
      break;
    case 'clockwell':
      body=mesh(new T.TorusGeometry(1.25,.18,8,24),0xffdf95);body.position.y=1.65;
      {const hand=mesh(new T.BoxGeometry(.12,1,.12),0xffe8a6);hand.position.y=.5;body.add(hand);}
      break;
    case 'cushion':
      body=mesh(new T.IcosahedronGeometry(w.radius,1),0x85d7ff);
      body.material.wireframe=true;body.material.transparent=true;body.material.opacity=.18;body.material.depthWrite=false;
      break;
    case 'spore': {
      body=mesh(new T.CylinderGeometry(.34,.55,1.45,9),0xffe3b5);
      const cap=mesh(new T.SphereGeometry(1.3,12,6,0,2*Math.PI,0,Math.PI/2),0xff817d);
      cap.scale.y=.7;cap.position.y=.55;body.add(cap);
      for(let i=0;i<3;i++){
        const spot=mesh(new T.SphereGeometry(.16,6,4),0xffedb5);
        spot.position.set(.68*Math.cos(i*2.1),1.3,.68*Math.sin(i*2.1));body.add(spot);
      }
      break;
    }
    case 'chime': {
      body=mesh(new T.ConeGeometry(1.25,.85,8),0x9fe4dc);body.position.y=2.8;
      for(let i=0;i<4;i++){
        const tube=mesh(new T.CylinderGeometry(.13,.18,1.15+i*.13,8),i%2?0x7dcfd5:0xffe4af);
        tube.position.set(.75*Math.cos(i*Math.PI/2),-1.05,.75*Math.sin(i*Math.PI/2));body.add(tube);
      }
      break;
    }
    case 'aurora': {
      body=new T.Group();group.rotation.y=-f.heading;
      const colors=[0x65d9e5,0x8ae4b4,0xfae398,0xe4a9f6];
      for(let i=0;i<4;i++){
        const key=mesh(new T.BoxGeometry(w.laneWidth,.22,w.length),colors[i]);
        key.material.transparent=true;key.material.depthWrite=false;
        key.position.set(auroraLaneCenter(i),.22,-w.length/2);body.add(key);
        const pipe=mesh(new T.CylinderGeometry(.28,.32,1.2+.6*i,8),colors[i]);
        pipe.position.set((i-1.5)*.62,.7+.3*i,0);base.add(pipe);
      }
      break;
    }
    case 'duet': {
      body=mesh(new T.CylinderGeometry(.23,.36,1.4,8),0xebc1e1);body.position.y=1;
      for(const sign of [-1,1]){
        const prong=mesh(new T.BoxGeometry(.24,1.8,.28),sign>0?0xffaedf:0xc8afff);
        prong.position.set(sign*.48,1.4,0);body.add(prong);
      }
      const bridge=mesh(new T.BoxGeometry(1.18,.23,.28),0xebc1e1);bridge.position.y=.54;body.add(bridge);
      break;
    }
    case 'lens': {
      body=mesh(new T.TorusGeometry(1.24,.17,8,24),0xc7cbff);body.position.y=1.6;
      const glass=mesh(new T.SphereGeometry(1.14,16,8),0x95dcff);
      glass.scale.z=.22;glass.material.transparent=true;glass.material.opacity=.44;glass.material.depthWrite=false;body.add(glass);
      const orbit=mesh(new T.TorusGeometry(1.45,.07,6,24),0xffe1a3);orbit.rotation.y=.95;body.add(orbit);
      break;
    }
  }
  group.add(body);return group;
}

export class FieldView{
  constructor(scene,panel){
    this.scene=scene;this.models=new Map();
    this.status=document.createElement('div');this.status.className='field-status';this.status.hidden=true;
    this.button=document.createElement('button');this.button.className='field-mode';this.button.hidden=true;
    panel.append(this.status,this.button);
    this.rifle=null;
    try{this.rifle=sessionStorage.getItem(modeKey);}catch{}
  }
  setRifle(token){
    this.rifle=token;
    try{if(token)sessionStorage.setItem(modeKey,token);else sessionStorage.removeItem(modeKey);}catch{}
  }
  render(fields,floor,gun,backup=null,targets=[]){
    const canSwitch=backup!==null || (gun && (Object.hasOwn(FIELD_WEAPONS,gun.id)||(gun.id==='beacon'&&gun.stack)));
    this.button.hidden=!canSwitch;
    if(canSwitch){
      const text=backup!==null?(backup?'连线开 · 每枪 2 发普通弹 · V 关闭':'连线关 · 每枪 1 发普通弹 · V 开启'):
        this.rifle===gun.token?'再次部署 · V':'切回普通枪 · V';
      if(this.button.textContent!==text)this.button.textContent=text;
    }
    if(!fields?.length && !this.models.size && this.status.hidden)return;
    const local=(fields||[]).filter(f=>f.floor===floor);
    for(const [f,root] of this.models)if(!local.includes(f)){
      root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isMesh||o.isLine){o.geometry.dispose();o.material.dispose();}});
      this.models.delete(f);
    }
    const times=new Map();
    let spoolCount=0,hopperCount=0;
    for(const f of local){
      let model=this.models.get(f);
      if(!model){model=makeModel(f);this.models.set(f,model);this.scene.add(model);}
      if(f.id==='scoutwing'||f.id==='towshuttle'||f.id==='lightcruiser'||f.id==='clockskiff'){
        const dx=f.point[0]-model.position.x,dz=f.point[2]-model.position.z;
        if(dx*dx+dz*dz>1e-8)model.children[1].rotation.y=Math.atan2(-dx,-dz);
        model.position.fromArray(f.point);
        if(f.id==='clockskiff'){
          const glass=model.children[1].userData.glass;
          glass.rotation.z=f.age<f.readyAt?(f.readyAt-f.age)*Math.PI/3:0;
          glass.scale.setScalar(1+f.travelled/80);
        }else if(f.id==='lightcruiser')model.children[1].userData.net.visible=f.orbitAt===null;
        else if(f.id==='scoutwing')model.children[1].children[3].material.opacity=.13+.22*(1-f.age%2/2);
        else model.children[0].children.forEach((cable,i)=>{
          const id=f.cargo[i],a=id==null?null:targets.find(a=>a.id===id&&!a.found&&a.floor===floor);
          cable.visible=!!a;
          if(a){
            const end=a.group.localToWorld(a.focus.clone()).sub(model.position);
            const vertices=cable.geometry.attributes.position;
            vertices.setXYZ(1,end.x,end.y,end.z);vertices.needsUpdate=true;
          }
        });
      }else if(f.id==='splithopper'){
        const stars=model.children[1],pose=stars.userData.pose;
        stars.count=f.hoppers.length;hopperCount+=stars.count;
        for(const [i,h] of f.hoppers.entries()){
          const t=hopperPosition(h,f.age,pose.position);
          pose.position.sub(model.position);
          pose.position.y+=.65;
          pose.position.x+=Math.cos(i*2.4)*.75*Math.min(h.generation,1);
          pose.position.z+=Math.sin(i*2.4)*.75*Math.min(h.generation,1);
          pose.rotation.y=t*Math.PI;pose.scale.setScalar(1/(1+.14*h.generation));pose.updateMatrix();
          stars.setMatrixAt(i,pose.matrix);
        }
        stars.instanceMatrix.needsUpdate=true;
      }else if(f.id==='sundial'){model.position.fromArray(f.point);model.rotation.y=-armAngle(f);}
      else if(f.id==='cargoprism')model.children[1].children[0].rotation.y=f.age*1.5;
      else if(f.id==='echoloom'){
        model.children[1].rotation.y=f.age*.6;
        model.children[1].children[2].scale.setScalar(f.sampleType===null?.7:1.3+.22*Math.sin(f.age*7));
      }else if(f.id==='spool'){spoolCount++;model.children[1].rotation.y=f.age*2;}
      else if(f.id==='clockwell')model.children[1].rotation.z=-f.age*Math.PI/6;
      else if(f.id==='relay')model.children[1].rotation.y=f.age;
      else if(f.id==='dock')model.children[1].position.y=.9+.25*Math.sin(f.age*2);
      else if(f.id==='spore'){
        model.position.fromArray(f.point);model.children[1].position.y=.92+.4*Math.max(0,1-(f.age%FIELD_WEAPONS.spore.period)*2);
      }else if(f.id==='chime')model.children[1].rotation.z=.12*Math.sin(f.age*3);
      else if(f.id==='lens')model.children[1].rotation.y=f.age*.9;
      else if(f.id==='duet')model.children[1].rotation.z=.08*Math.sin(f.age*15);
      else if(f.id==='aurora'){
        const phase=f.age/FIELD_WEAPONS.aurora.period,armedLane=Math.floor(phase)%4;
        model.children[1].children.forEach((key,i)=>{key.material.opacity=i===armedLane ? .18+.32*(phase%1) : .06;});
      }
      const remaining=Math.ceil(FIELD_WEAPONS[f.id].duration-f.age);
      times.set(f.id,Math.max(remaining,times.get(f.id)||0));
    }
    const text=Array.from(times,([id,time])=>FIELD_WEAPONS[id].name+(id==='spool'?' ×'+spoolCount:id==='splithopper'?' ×'+hopperCount:'')+' '+time+' 秒').join(' · ');
    if(this.status.textContent!==text)this.status.textContent=text;
    this.status.hidden=!times.size;
  }
}
