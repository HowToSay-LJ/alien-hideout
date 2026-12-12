import * as T from './vendor/three.module.js';
import {buildIsland,navigable,nearby,inPickupRange} from './gold-island.js';
import {part,round,box,clearModels,nugget,coinEmblem} from './gold-models.js';
import {islandNumber} from './gold-state.js';

function island(parent,x,y,z,r){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);
  round(g,0x64536c,0,-r*.63,0,r*.98,r*.23,r,9);
  round(g,0x9e7170,0,-r*.16,0,r,r*.86,r*.28,9);
  round(g,0x669b82,0,-.1,0,r,r,.2,9);
  for(let i=0;i<6;i++){
    const a=i*1.047;
    part(g,new T.DodecahedronGeometry(r*.24),0x70546a,r*.65*Math.cos(a),-r*.43,r*.65*Math.sin(a));
  }
  return g;
}
function pine(g,x,z,size){
  round(g,0x603d38,x,size*.21,z,size*.055,size*.065,.46*size,7);
  for(let j=0;j<3;j++)round(g,[0x286468,0x408985,0x8cb690][j],x,(.45+j*.18)*size,z,0,(.3-j*.043)*size,size*.49,7);
}
function carpet(camera){
  const rug=new T.Group();camera.add(rug);
  rug.position.set(0,-.74,-1.05);
  box(rug,0x812045,0,0,0,2.12,.07,1.82);
  box(rug,0xf8c259,0,.04,0,2.04,.02,1.72,.12);
  box(rug,0x25536d,0,.057,0,1.9,.02,1.58);
  for(let i=-4;i<=4;i++){
    box(rug,0xffb640,i*.225,.08,-.71,.123,.015,.123,.4).rotation.y=.785;
    box(rug,0xffcd72,i*.235,-.031,-.99,.055,.05,.21).rotation.x=-.2;
  }
  for(const [w,h,c] of [[.71,.08,0xe49b4d],[.61,.09,0xb63446],[.36,.1,0xffe888]]){
    box(rug,c,0,h,-.08,w,.018,w).rotation.y=.785;
  }
  return rug;
}
// The stalk runs just outside the south cliff. A leaf carries the player up to the gate.
function beanstalk(scene,camera,half,number){
  const light=number===2?0xc290ff:0xcafa63;
  const stalk=new T.Group();scene.add(stalk);
  stalk.position.set(-2.7,0,half+3.4);
  const path=Array.from({length:65},(_,i)=>new T.Vector3(Math.cos(i*.26)*.66,i*.8-43,Math.sin(i*.26)*.66));
  const stem=new T.CatmullRomCurve3(path);
  part(stalk,new T.TubeGeometry(stem,84,.55,8,false),0x44823b,0,0,0);
  const curl=path.map((p,i)=>p.clone().add(new T.Vector3(.61*Math.sin(i*.68),0,.61*Math.cos(i*.68))));
  part(stalk,new T.TubeGeometry(new T.CatmullRomCurve3(curl),128,.145,6,false),0x98c947,0,0,0,.13);
  for(let i=2;i<path.length;i+=4){
    const p=path[i],s=i%8===2?1:-1;
    const leaf=part(stalk,new T.IcosahedronGeometry(1,1),i%3?0x5eaf3d:0x96c940,p.x+1.26*s,p.y+.64,p.z);
    leaf.scale.set(1.8,.23,.81);leaf.rotation.z=s*.54;
    part(stalk,new T.OctahedronGeometry(.23),light,p.x+s*.7,p.y+1.1,p.z+.65,1.2);
  }
  const lift=new T.Group();camera.add(lift);lift.position.set(0,-.89,-1.24);
  part(lift,new T.IcosahedronGeometry(1,2),0x5a9e3f,0,0,0).scale.set(1.37,.13,1.76);
  box(lift,light,0,.11,0,.075,.05,3.24,.25);
  for(let i=-2;i<3;i++)for(const s of [-1,1]){
    box(lift,0xa4d74e,.49*s,.096,i*.46,1.16,.04,.045).rotation.y=s*.5;
  }
  return lift;
}
function coinLift(camera){
  const platform=new T.Group();camera.add(platform);
  platform.position.z=-1.05;
  round(platform,0x273b5b,0,0,0,1.22,1.12,.15,12);
  round(platform,0xffaa23,0,.08,0,1.23,1.23,.055,12,.55);
  round(platform,0x253e62,0,.13,0,1.04,1.05,.05,12);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(platform,0xffda6a,Math.sin(a)*.87,.17,Math.cos(a)*.87,.12,.04,.17,.72).rotation.y=a;
  }
  return platform;
}
function chest(parent,number){
  const g=new T.Group();parent.add(g);g.position.set(0,.25,0);
  const hinge=new T.Group();hinge.position.set(0,.95,-.68);g.add(hinge);
  box(g,[0x9d3b22,0x14564b,0x443577,0x182c51][number],0,.45,0,2.25,.9,1.36);
  box(hinge,[0xbb4925,0x1c8569,0x8153b8,0xffa324][number],0,.21,.68,2.25,.46,1.36);
  for(const x of [-.89,.89]){
    box(g,0xf7b636,x,.46,0,.19,.95,1.4,.27);
    box(hinge,0xffbf36,x,.22,.68,.19,.5,1.42,.27);
  }
  for(const y of [.1,.86])box(g,0xffc041,0,y,0,2.33,.145,1.46,.24);
  box(g,0xffcd42,0,.78,.764,.49,.49,.15,.36).rotation.z=.785;
  box(g,0x452641,0,.78,.85,.174,.174,.04).rotation.z=.785;
  const ore=number>=2?new T.Group():nugget(g);
  if(number===3){
    g.add(ore);
    const crest=coinEmblem(ore);crest.scale.setScalar(.82);
    for(let i=-2;i<=2;i++){
      const h=i===0?.59:.4;
      round(hinge,0xffc644,i*.4,.42+h/2,.68,0,.256,h,4,.56);
      part(hinge,new T.OctahedronGeometry(.073),0x7cffff,i*.4,.43+h,.68,.85);
    }
    part(g,new T.OctahedronGeometry(.23),0x70edff,0,.78,.92,.92);
  }
  if(number===2){
    g.add(ore);
    for(const s of [-1,0,1]){
      const shard=part(ore,new T.OctahedronGeometry(.4),s?0x78edff:0xd297ff,.41*s,s?0:.28,0,1);
      shard.scale.set(.57,1.54,.57);shard.rotation.z=-s*.46;
    }
    part(g,new T.OctahedronGeometry(.23),0xb496ff,0,.78,.92,.92);
  }
  ore.visible=false;
  return {hinge,ore};
}

// Separate camera keeps the player's feet, view and campaign checkpoint on the launch floor.
export function skyRide(reduced,seed=0){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.04,310);
  scene.add(camera,new T.HemisphereLight(0xfff1d5,0xa595d8,2.1));
  const sun=new T.DirectionalLight(0xffe6b2,2.9);sun.position.set(-8,11,6);scene.add(sun);
  scene.fog=new T.FogExp2([0xf5ccb6,0xf5ccb6,0xe1cbf8,0xecceb1][islandNumber(seed)],.012);
  const sky=new T.Mesh(new T.SphereGeometry(282,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 d; void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;
      void main(){
        vec3 v=normalize(d);
        vec3 c=mix(vec3(1.,.75,.57),vec3(.23,.42,.66),smoothstep(-.09,.43,v.y));
        float r=distance(v,normalize(vec3(-.45,.18,-1.)));
        c+=vec3(1.,.74,.35)*(.4*exp(-8.*r)+.7*(1.-smoothstep(.083,.087,r)));
        gl_FragColor=vec4(c,1.);
      }`
  }));scene.add(sky);
  const land=buildIsland(scene,seed,pine,chest);
  const half=land.side/2,beans=land.spec.beans;
  for(let i=0;i<12;i++){
    const g=island(scene,(i%2?1:-1)*(half+13+(i*7)%33),Math.sin(i*15)*4-3,80-i*13,5+i%5);
    pine(g,.7,0,4.3);pine(g,-1,.25,2.7);
  }
  for(let i=0;i<36;i++){
    const x=Math.cos(i*2.47)*(half+22),y=-5-3*Math.sin(i*4),z=half+60-i*5.4;
    if(beans&&Math.abs(x)<14&&Math.abs(z-half)<24)continue;
    for(let k=-1;k<=1;k++)part(scene,new T.DodecahedronGeometry(6.8),0xffefeb,x+3*k,y-Math.abs(k),z).scale.set(1.6,.75,1);
  }
  const mount=land.spec.fee?coinLift(camera):beans?beanstalk(scene,camera,half,beans):carpet(camera);
  const {hinge,ore,halo}=land;
  const keys=new Set();
  let elapsed=0,opened=0,paid=false,arrived=false,yaw=0,pitch=-.09;
  const pos=new T.Vector3(0,1.7,half-5);
  const move=(dx,dz)=>{
    if(navigable(land,pos.x+dx,pos.z))pos.x+=dx;
    if(navigable(land,pos.x,pos.z+dz))pos.z+=dz;
  };
  return {
    get arrived(){return arrived;},
    get clue(){return land.clue;},
    get location(){
      const north=Math.round(yaw*4/Math.PI);
      return ['北','东北','东','东南','南','西南','西','西北'][((north%8)+8)%8]+'　'+(pos.x<0?'西':'东')+Math.round(Math.abs(pos.x))+' m · '+(pos.z<0?'北':'南')+Math.round(Math.abs(pos.z))+' m';
    },
    press(code,down){if(down)keys.add(code);else keys.delete(code);},
    clear(){keys.clear();},
    look(dx,dy){if(arrived){yaw+=dx*.0043;pitch=T.MathUtils.clamp(pitch-dy*.0043,-1.43,1.15);}},
    target(x,y){return arrived?nearby(land,camera,x,y):null;},
    canAutoOpen(item){return arrived&&inPickupRange(land,item,camera.position);},
    restock(){
      paid=false;opened=0;hinge.rotation.x=0;ore.visible=false;
      for(const item of land.items){item.taken=false;item.node.visible=true;}
    },
    mark(id,instant=false){
      const item=land.items.find(e=>e.id===id);
      if(!item||item.taken)return;
      item.taken=true;
      if(id==='chest'){paid=true;if(instant)opened=1;}
      else item.node.visible=false;
    },
    draw(renderer,dt){
      elapsed+=dt;
      const p=reduced?1:Math.min(1,elapsed/4.4),s=p*p*(3-2*p);
      camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
      if(p<1){
        if(beans){
          const rise=Math.min(1,s/.72),drift=T.MathUtils.smoothstep(s,.66,1);
          const y=-36+43*rise-5.3*drift;
          camera.position.set(1.15*Math.sin(6*s)*(1-drift),y,half+11-16*drift);
          camera.lookAt(-2.4*(1-drift),y+3.2-4.9*drift,half+3-29*drift);
        }else{
          camera.position.set(7*Math.sin(s*4.9)*(1-s),1.7+Math.sin(s*Math.PI)*14,pos.z+71*(1-s));
          camera.lookAt(0,0,pos.z-21);
        }
        mount.rotation.z=Math.sin(elapsed*3)*.04*(1-p);
        mount.position.y=-.74-.44*s**6;
      }else{
        mount.visible=false;arrived=true;
        const k=code=>Number(keys.has(code));
        yaw+=(k('ArrowRight')-k('ArrowLeft'))*dt*2.05;
        pitch=T.MathUtils.clamp(pitch+(k('PageUp')-k('PageDown'))*dt*1.4,-1.43,1.15);
        const forward=Math.sign(k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')),side=k('KeyD')-k('KeyA');
        const step=(k('ShiftLeft')||k('ShiftRight')?13:7)*dt/Math.max(1,Math.hypot(forward,side));
        move((Math.sin(yaw)*forward+Math.cos(yaw)*side)*step,(-Math.cos(yaw)*forward+Math.sin(yaw)*side)*step);
        camera.position.copy(pos);camera.rotation.set(pitch,-yaw,0,'YXZ');
      }
      sky.position.copy(camera.position);
      halo.rotation.z=reduced?0:elapsed*.09;
      if(paid){
        opened=reduced?1:Math.min(1,opened+dt*1.5);
        hinge.rotation.x=-opened*1.95;
        ore.visible=opened<1;ore.position.y=.75+opened*1.5;
        ore.scale.setScalar(1-opened**4);
      }
      renderer.render(scene,camera);
    },
    dispose(){clearModels(scene);}
  };
}
