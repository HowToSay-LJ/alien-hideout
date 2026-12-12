import * as T from './vendor/three.module.js';
import {SUPPLY_VERSION,getSupplies,hasSwarmSupply,hasMissileSupply,hasDroneSupply,hasBombSupply,hasNukeSupply,hasMachineSupply} from './supplies.js';
import {surveyPoint,observerPosition} from './stages.js';

export function buildPickups(index,group,floors,k,supplySeed=0,customSupplies,supplyVersion=SUPPLY_VERSION){
 const {box,cylinder,mesh,label}=k;
 return (customSupplies??getSupplies(index,supplySeed,supplyVersion)).map(spec=>{
  const g=new T.Group(),[x,y,z]=spec.position;
  g.position.copy(spec.survey?surveyPoint(x,z,y):new T.Vector3(x,y,z));
  (floors?.[spec.floor]?.group||group).add(g);
  const observer=observerPosition(index),radar=spec.kind==='radar',machine=spec.machine??hasMachineSupply(index,spec.id,supplySeed,supplyVersion),nuke=spec.nuke??hasNukeSupply(index,spec.id,supplySeed,supplyVersion),bomb=spec.bomb??hasBombSupply(index,spec.id,supplySeed,supplyVersion),drone=spec.drone??hasDroneSupply(index,spec.id,supplySeed,supplyVersion),missile=spec.missile??hasMissileSupply(index,spec.id,supplySeed,supplyVersion),swarm=spec.swarm??hasSwarmSupply(index,spec.id,supplySeed,supplyVersion),gravity=!!spec.gravity,turret=!!spec.turret,color=gravity?0x45549c:turret?0x397b70:machine?0x516d85:nuke?0x394438:bomb?0xe18b36:missile?0xc94f39:drone?0x53bed5:swarm?0x8761bd:radar?0x548f92:0xc69b55;
  g.rotation.y=Math.atan2(observer.x-g.position.x,observer.z-g.position.z);
  box(g,0,.55,0,2,1.1,1.45,color);box(g,0,1.16,0,2.12,.18,1.56,nuke?0xf2d363:bomb?0x303631:missile?0xffd45b:drone?0xe8ffff:swarm?0xb69cdb:0xd0d8bc);
  for(const side of [-1,1]){box(g,side*.73,.55,.75,.12,1,.07,nuke?0xf2d363:bomb?0x303631:missile?0xffd45b:drone?0xe8ffff:swarm?0xdcd0f1:0xe2e2c6);box(g,side*.73,.55,-.75,.12,1,.07,nuke?0xf2d363:bomb?0x303631:missile?0xffd45b:drone?0xe8ffff:swarm?0xdcd0f1:0xe2e2c6);}
  const handle=missile?0x71372e:swarm?0x594479:0x4c6259;box(g,0,1.42,0,.7,.12,.12,handle);box(g,-.3,1.32,0,.1,.2,.12,handle);box(g,.3,1.32,0,.1,.2,.12,handle);
  const light=new T.MeshStandardMaterial({color:missile?0xffe174:swarm?0xe5d1ff:radar?0xb9f0d6:0xffdc9a,emissive:missile?0xcc5629:swarm?0x884dd3:radar?0x398a69:0xb27735,emissiveIntensity:.45,roughness:.5});
  const badge=new T.Mesh(new T.BoxGeometry(.5,.35,.08),light);badge.position.set(0,.65,.78);badge.userData.ownedMaterial=true;g.add(badge);
  if(gravity){
   for(const tilt of [-.65,.65]){
    const ring=mesh(g,new T.TorusGeometry(.43,.046,5,18),0xbdeaff,0,1.75,0);
    ring.rotation.y=tilt;
   }
   mesh(g,new T.IcosahedronGeometry(.16,0),0x79ecff,0,1.75,0);
  }
  if(turret){cylinder(g,0,1.53,0,.28,.4,.42,0x34564e,8);const barrel=box(g,0,1.78,.22,.2,.22,.9,0xe9be71);barrel.rotation.x=-.15;}
  if(machine){for(const dx of [-.45,0,.45]){cylinder(g,dx,1.65,0,.09,.09,.8,0xdabb75,6);mesh(g,new T.ConeGeometry(.09,.2,6),0xf5db99,dx,2.15,0);}}
  if(nuke){cylinder(g,0,1.8,0,.22,.22,.9,0xf0cd66,8);for(const turn of [0,Math.PI/2]){const fin=box(g,0,2.15,0,.9,.35,.08,0x394438);fin.rotation.y=turn;}label(g,'!',0,.7,.88,.4,.4,'#394438','#ffdf73');}
  if(bomb){const ball=mesh(g,new T.IcosahedronGeometry(.26,1),0x303631,0,1.55,0);box(g,.16,1.82,0,.09,.25,.08,0xffdb91);}
  if(missile){for(const dx of [-.45,0,.45])box(g,dx,.55,.82,.16,.85,.05,0xffd45b);}
  else if(swarm){for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;box(g,Math.cos(angle)*.22,.65+Math.sin(angle)*.22,.86,.07,.07,.05,0xf6edff);}}
  else if(radar){const ring=mesh(g,new T.TorusGeometry(.29,.04,5,12),0xe0f1cb,0,.68,.85);cylinder(g,.8,1.65,-.25,.025,.025,.9,0x627972);}
  else for(const dx of [-.17,0,.17])box(g,dx,.67,.84,.055,.23,.04,0x775b36);
  label(g,gravity?'GRAV':turret?'TURRET':machine?'MG':nuke?'NUKE':bomb?'BOMB':missile?'MISSILE':drone?'DRONE':swarm?'SWARM':radar?'SCAN':'HEAT',0,.22,.8,1.1,.25,gravity?'#39477e':turret?'#315e50':machine?'#3a556b':nuke?'#394438':bomb?'#844820':missile?'#a83c30':drone?'#27849b':swarm?'#8761bd':radar?'#548f92':'#c69b55',swarm?'#f4ebff':'#edf2d4');
  if(swarm){box(g,0,.99,.805,1.45,.21,.045,0x74539f);label(g,radar?'+ SCAN':'+ HEAT',0,1,.84,1.35,.18,'#74539f','#fff4d1');}
  if(drone){
   box(g,0,1.68,0,1.15,.34,.1,0x317b91);label(g,'+ DRONE',0,1.69,.07,1.1,.27,'#317b91','#e6ffff');
   for(const dx of [-.65,.65]){const rotor=mesh(g,new T.TorusGeometry(.16,.035,4,10),0xcaffff,dx,1.63,0);rotor.rotation.x=Math.PI/2;}
  }
  const pickup={...spec,swarm,missile,drone,bomb,nuke,machine,turret,group:g,focus:new T.Vector3(0,.7,.8),picked:false};
  g.traverse(m=>{if(m.isMesh)m.userData.pickup=pickup;});return pickup;
 });
}
