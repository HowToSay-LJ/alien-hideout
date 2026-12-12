import * as T from './vendor/three.module.js';

export function part(parent,geo,color,x,y,z,light=0){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.69,flatShading:true,emissive:color,emissiveIntensity:light}));
  m.position.set(x,y,z);parent.add(m);return m;
}
export function box(parent,color,x,y,z,w,h,d,light=0){
  return part(parent,new T.BoxGeometry(w,h,d),color,x,y,z,light);
}
export function round(parent,color,x,y,z,top,bottom,h,sides=10,light=0){
  return part(parent,new T.CylinderGeometry(top,bottom,h,sides),color,x,y,z,light);
}
export function clearModels(group){
  group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  group.clear();
}
export function nugget(parent){
  const ore=new T.Group();parent.add(ore);
  const core=part(ore,new T.DodecahedronGeometry(.52),0xe68b09,0,0,0,.28);
  core.scale.set(.95,1.04,.9);core.rotation.set(.1,.4,.3);
  for(const side of [-1,1]){
    const vein=part(ore,new T.OctahedronGeometry(.35),0xffc320,.26*side,.08*side,.14,.26);
    vein.scale.set(.8,1.32,.8);vein.rotation.z=-side*.48;
  }
  const star=new T.Group();ore.add(star);star.position.set(.18,.36,.38);
  box(star,0xfff5ae,0,0,0,.055,.32,.05,2);
  box(star,0xfff5ae,0,0,0,.24,.055,.05,2);
  return ore;
}

// Find an existing surface. Clone just this mesh's material, since scenery shares materials.
export function bindHost(m,group,eye){
  group.updateWorldMatrix(true,true);
  const dir=m.root.position.clone().sub(eye);
  const ray=new T.Raycaster(eye,dir.clone().normalize(),0,dir.length()+.02);
  const hit=ray.intersectObject(group,true).find(h=>{
    const o=h.object;
    if(!o.isMesh||!o.material?.emissive)return false;
    for(let p=o;p&&p!==group;p=p.parent){
      if(!p.visible||p.userData.alien||p.userData.pickup||p.userData.background||p.userData.nukeEffect||p.userData.drone||p.userData.swarm)return false;
    }
    return true;
  });
  m.out=dir.normalize().negate().multiplyScalar(.92);
  // If the object was cleared by a terrain effect, the gold is left behind.
  if(!hit){m.ore.visible=true;m.exposed=true;return;}
  m.root.position.copy(hit.point);m.point.copy(hit.point);
  m.host=hit.object;
  if(!m.opened){
    m.original=m.host.material;
    m.glow=m.original.clone();m.glow.emissive.setHex(0xff9b13);
    m.host.material=m.glow;
  }
}
export function unbindHost(m){
  if(m.glow){
    if(m.host.material===m.glow)m.host.material=m.original;
    m.glow.dispose();m.glow=null;
  }
}
function spider(parent){
  const spider=new T.Group();parent.add(spider);
  const abdomen=part(spider,new T.IcosahedronGeometry(.27,1),0x493730,0,-.17,-.1);
  abdomen.scale.set(1,.79,1.16);
  part(spider,new T.IcosahedronGeometry(.21,1),0x362d30,0,-.18,.22);
  const link=(a,b,r)=>{
    const d=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const mesh=round(spider,0x493338,mid.x,mid.y,mid.z,r*.7,r,d.length(),5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  };
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const k=i-1.5;
      const a=new T.Vector3(.12*s,-.18,k*.09),b=new T.Vector3((.42-.055*Math.abs(k))*s,-.025,k*.22),c=new T.Vector3((.6-.068*Math.abs(k))*s,-.55,k*.34);
      link(a,b,.054);link(b,c,.043);
    }
    part(spider,new T.IcosahedronGeometry(.067,1),0xffeeac,s*.088,-.145,.399);
    part(spider,new T.IcosahedronGeometry(.042,1),0x2a241d,s*.088,-.14,.444);
  }
  const stone=nugget(spider);stone.scale.setScalar(.6);stone.position.set(0,.18,-.08);
  return spider;
}
function pit(g){
  round(g,0x774728,0,.065,0,.82,.95,.18,11);
  round(g,0x301f1e,0,.158,0,.58,.61,.015,11);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const clod=part(g,new T.DodecahedronGeometry(.17+i%3*.035),[0x89522e,0xb2733a,0xd09962][i%3],.72*Math.sin(a),.16,.72*Math.cos(a));
    clod.scale.y=.6+(i%4)*.13;
  }
}
export function coinEmblem(parent){
  const token=new T.Group();parent.add(token);
  round(token,0xf8a42e,0,0,0,.53,.53,.16,16,.38).rotation.x=Math.PI/2;
  for(const sign of [-1,1]){
    part(token,new T.TorusGeometry(.45,.038,6,20),0xffee94,0,0,sign*.085,.64);
    const face=new T.Group();token.add(face);face.rotation.y=sign<0?Math.PI:0;
    box(face,0x663519,-.15,0,.095,.075,.49,.035);
    box(face,0x663519,.18,0,.095,.071,.275,.035);
    for(const s of [-1,1]){
      box(face,0x663519,-.046,s*.21,.095,.24,.07,.035);
      box(face,0x663519,.127,s*.154,.095,.17,.07,.035).rotation.z=-s*.78;
    }
  }
  return token;
}
function coinPad(g){
  round(g,0x223758,0,.07,0,1.13,1.23,.18,10);
  round(g,0xffb620,0,.2,0,1.04,1.04,.09,10,.58);
  round(g,0x284562,0,.28,0,.93,.97,.1,10);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    box(g,0xffd861,Math.sin(a)*.73,.35,Math.cos(a)*.73,.24,.06,.12,.65).rotation.y=a;
  }
  const token=coinEmblem(g);token.position.y=1.35;return token;
}
function beanPad(g,count){
  const glow=count===2?0xb88cff:0x86fc91;
  round(g,0x374237,0,.07,0,1.12,1.22,.18,8);
  round(g,glow,0,.18,0,1.04,1.04,.06,8,.63);
  round(g,0x573824,0,.24,0,.92,.97,.11,8);
  const sprout=new T.Group();g.add(sprout);sprout.position.y=1.35;
  round(sprout,0x518733,0,-.44,0,.046,.09,1,7,.2);
  for(const s of [-1,1]){
    const leaf=part(sprout,new T.IcosahedronGeometry(.34,1),s<0?0x45bd53:0x96da41,s*.34,-.19,0,.25);
    leaf.scale.set(1.31,.35,.69);leaf.rotation.z=s*.55;
  }
  for(let i=0;i<count;i++){
    const seed=part(sprout,new T.IcosahedronGeometry(.23,1),glow,(i-(count-1)/2)*.52,.32,0,.7);
    seed.scale.set(.84,1.38,.83);seed.rotation.z=.52;
    part(seed,new T.IcosahedronGeometry(.075,1),0xffffbf,.025,.02,.207,.5).scale.y=1.5;
  }
  return sprout;
}
function landing(g){
  round(g,0x264959,0,.07,0,1.12,1.22,.18,8);
  round(g,0xeaa842,0,.18,0,1.02,1.02,.055,8,.35);
  round(g,0x237e85,0,.22,0,.94,.94,.04,8);
  box(g,0xffd782,0,.26,0,.91,.05,.91,1).rotation.y=.785;
  box(g,0x235970,0,.293,0,.65,.04,.65).rotation.y=.785;
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const wing=box(g,0x8fffee,s*(.32+.21*i),1.19+.16*i,0,.26,.12,.13,1);
    wing.rotation.z=s*.56;
  }
  const diamond=part(g,new T.OctahedronGeometry(.32),0xffce50,0,1.35,0,.75);
  diamond.scale.y=1.5;return diamond;
}
export function makeSite(parent,entry,heading,opened){
  const root=new T.Group();parent.add(root);root.position.fromArray(entry.xyz);
  root.rotation.y=heading;
  const shell=new T.Group();root.add(shell);
  let pulse;
  if(entry.kind==='pit')pit(shell);
  if(entry.kind==='pad'){
    pulse=entry.number===3?coinPad(shell):entry.number?beanPad(shell,entry.number):landing(shell);
  }
  const ore=entry.kind==='pad'?null:entry.spider?spider(root):nugget(root);
  if(ore){ore.visible=opened||entry.kind==='ore';ore.position.y=entry.kind==='house'?0:entry.kind==='pit'?1.03:.56;}
  const model={...entry,root,shell,pulse,ore,opened,age:10,point:root.position.clone()};
  root.traverse(o=>{if(o.isMesh)o.userData.goldEntry=model;});
  model.point.y+=entry.kind==='house'?0:entry.kind==='pit'?.12:entry.kind==='pad'?1.2:.56;
  return model;
}
export function emerge(model){
  unbindHost(model);model.age=0;model.opened=true;model.ore.visible=true;
  if(model.kind==='pit'){
    const worm=new T.Group();model.root.add(worm);model.worm=worm;
    for(let i=0;i<9;i++){
      const segment=part(worm,new T.IcosahedronGeometry(i===8?.15:.115,1),i%2?0xe86a41:0xf6956f,Math.sin(i*.78)*.13,i*.088,0);
      if(i===8)for(const s of [-1,1])part(worm,new T.OctahedronGeometry(.032),0x321e20,segment.position.x+s*.059,.76,.118);
    }
  }
}
export function animateSite(m,t,dt){
  m.age+=dt;
  if(m.kind==='house'){
    if(m.host&&!m.host.visible){unbindHost(m);m.exposed=true;m.ore.visible=true;}
    if(m.glow)m.glow.emissiveIntensity=.78+.62*Math.sin(t*3.6);
    if(m.ore.visible){
      const p=Math.min(1,m.age/.72);
      m.ore.position.copy(m.out).multiplyScalar(p);
      m.ore.position.y+=Math.sin(p*Math.PI)*1.65+.16*p+.05*Math.sin(t*2);
      m.ore.rotation.y=t*.74+p*6.28;
      m.point.copy(m.root.position).add(m.ore.position);
    }
    return;
  }
  if(m.kind==='ore'){
    m.ore.position.y=.56;
    m.ore.rotation.y=m.spider?.09*Math.sin(t*1.32):.4;
    return;
  }
  if(m.kind==='pad'){m.pulse.position.y=1.35+.12*Math.sin(t*2);m.pulse.rotation.y=t;return;}
  if(!m.ore.visible)return;
  const pit=m.kind==='pit',p=Math.max(0,Math.min(1,(m.age-(pit?.65:0))/.68));
  if(m.worm){
    m.worm.position.y=.15-.95*Math.min(1,m.age/.78);
    m.worm.rotation.y=t*6;
    if(m.age>.8){m.worm.removeFromParent();clearModels(m.worm);m.worm=null;}
  }
  const end=1.03;
  m.ore.position.y=(1-p)*(pit?-.6:1.2)+p*end+Math.sin(Math.PI*p)*1.38+Math.sin(t*2)*.056;
  m.ore.rotation.y=t*.68+p*6.28;
  if(m.opened)m.point.copy(m.root.position).add(m.ore.position);
}
