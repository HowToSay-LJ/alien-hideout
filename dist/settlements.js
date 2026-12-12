import * as T from './vendor/three.module.js';
import {foundation,observerPosition,surveyPoint,STAGES} from './stages.js';
import {SUPPLIES,CITADEL_SUPPLY_SITES} from './supplies.js';
import {ultimateSupplySites} from './ultimate-layouts.js';
import {precisionSupplySites} from './precision-layout.js';

// Infill is authored as small, furnished compounds rather than more isolated
// monuments. It is deterministic and shared by both play styles and the finale.
const palettes=[
 [0xc6ac82,0xe4d1a8,0x937e62,0x7a9690,0xb39b75], // desert settlement
 [0xb4c3c1,0xe2e6d8,0x7e9699,0x6d8f9a,0xc6cfbf], // snow research village
 [0x9caa83,0xc3c7a0,0x768567,0x789c8e,0xaaa680], // marsh boardwalk hamlet
 [0xa3aba4,0xcccebb,0x7a8e8b,0x92a49b,0xb5b4a0], // lunar service town
 [0x91a99c,0xc4c8a8,0x6d8d81,0x91b0a1,0xa4b29a], // ark workshop
 [0x9bb292,0xd2ceb0,0x7d987b,0x94b9a1,0xb4c29c], // ark garden homes
 [0x92abae,0xc9c4a9,0x6d8b92,0x789eaa,0xa4b4a9], // tidal dockyard
 [0xa0b79f,0xd3ceb0,0x7a9992,0x87b2a4,0xb4c4a4], // energy harbour
 [0xb89a7c,0xd4bea0,0x7c8583,0xa4866e,0xbaaa8f], // forge streets
 [0xa4bbc5,0xdce3db,0x7e9ca9,0x8eb9c8,0xbcccd0], // frozen archive
 [0xb0b8bf,0xe0d7bc,0x7f94a1,0x9faac4,0xbfc7bc], // orbital station
 [0xa1ac94,0xd0c9ad,0x7e8e7a,0x8ca59a,0xb5b89f], // training complex
 [0xc0a07b,0xe0c4a0,0x9b7f65,0x8d9b8a,0xbda983], // red sandstone town
 [0x9cafa4,0xd0ceae,0x708e88,0x86a7a5,0xabb7a4]  // fog harbour
];
const themes=(level,floor)=>level<6?level-2:level===6?4+floor:level===7?6+floor:level===8?8+floor:level+2;
const excluded=o=>{for(let q=o;q;q=q.parent)if(q.userData.background||q.userData.alien||q.userData.pickup)return true;return false;};
const randomFor=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const unit=new T.BoxGeometry(1,1,1).toNonIndexed(),unitPos=unit.attributes.position,unitNorm=unit.attributes.normal;

// Repeated windows, trim, paving and furniture share a handful of draw calls.
// Real walls/roof/posts remain individual solid meshes for walking collision.
function builder(parent){
 const materials=new Map(),batches=new Map(),matrix=new T.Matrix4(),normal=new T.Matrix3(),q=new T.Quaternion();
 const material=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:1,flatShading:true}));return materials.get(c);};
 const add=(x,y,z,w,h,d,c,solid=false,ry=0,rz=0)=>{
  if(solid){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);m.rotation.set(0,ry,rz);m.castShadow=true;m.receiveShadow=true;m.userData.ownedMaterial=true;parent.add(m);return m;}
  const key=c+':'+Math.floor(x/28)+':'+Math.floor(z/28);
  if(!batches.has(key))batches.set(key,{color:c,position:[],normal:[]});const batch=batches.get(key);
  q.setFromEuler(new T.Euler(0,ry,rz));matrix.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d));normal.getNormalMatrix(matrix);
  for(let i=0;i<unitPos.count;i++){const p=new T.Vector3().fromBufferAttribute(unitPos,i).applyMatrix4(matrix),n=new T.Vector3().fromBufferAttribute(unitNorm,i).applyMatrix3(normal).normalize();batch.position.push(p.x,p.y,p.z);batch.normal.push(n.x,n.y,n.z);}
 };
 const finish=()=>{for(const b of batches.values()){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.position,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.normal,3));const m=new T.Mesh(geo,material(b.color));m.castShadow=true;m.receiveShadow=true;m.userData.walkDecoration=true;m.userData.ownedMaterial=true;parent.add(m);}};
 return{add,finish};
}

function compound(b,x,z,y,rotation,variant,theme,random,scale=1){
 const [wall,roof,frame,glass,paving]=palettes[theme],c=Math.cos(rotation),s=Math.sin(rotation);
 const box=(u,h,v,w,dh,d,color,solid=false,turn=0,tilt=0)=>b.add(x+(c*u+s*v)*scale,y+h*scale,z+(-s*u+c*v)*scale,w*scale,dh*scale,d*scale,color,solid,rotation+turn,tilt);
 const height=2.8+random()*.7;
 const windows=(width,depth,h=height)=>{depth-=1.2;
  box(0,1.1,depth/2+.035,1.05,2.2,.12,frame);box(.35,1.15,depth/2+.12,.07,.1,.08,roof);
  for(const u of [-width*.31,width*.31]){box(u,h*.57,depth/2+.07,1.18,1.05,.13,roof);box(u,h*.57,depth/2+.15,1,.86,.08,glass);box(u,h*.57,depth/2+.2,.045,.88,.05,roof);box(u,h*.57,depth/2+.2,1,.045,.05,roof);box(u,h*.57-.6,depth/2+.25,1.32,.12,.45,frame);}
  for(const side of [-1,1]){box(side*(width/2+.04),h*.6,0,.12,.9,1.4,roof);box(side*(width/2+.11),h*.6,0,.08,.72,1.2,glass);}
 };
 const house=(w,d,h)=>{box(0,h/2,-.6,w,h,d,wall,true);box(0,h+.14,-.6,w+.5,.28,d+.5,roof,true);windows(w,d,h);
  for(const u of [-w*.27,w*.27]){box(u,h*.61,-.6-d/2-.055,1.25,1,.1,roof);box(u,h*.61,-.6-d/2-.12,1.07,.8,.06,glass);box(u,h*.61,-.6-d/2-.16,.045,.82,.04,roof);box(u,h*.61-.56,-.6-d/2-.18,1.4,.12,.32,frame);}
  box(0,.2,-.6-d/2-.06,w,.2,.12,roof);
 };
 const crate=(u,v,size=1)=>{box(u,size/2,v,size,size,size,wall,true);for(const q of [-.32,.32])box(u+q*size,size/2,v+size*.51,.09,size,.07,frame);box(u,size/2,v+size*.55,size,.09,.07,roof);};
 const post=(u,v,h)=>box(u,h/2,v,.16,h,.16,frame,true);
 const bench=(u,v)=>{box(u,.7,v,2.1,.16,.65,frame,true);box(u,1.1,v-.3,2.1,.65,.12,wall);for(const a of [-.8,.8])box(u+a,.35,v,.12,.7,.5,frame);};
 const planter=(u,v)=>{box(u,.25,v,1.2,.5,1.1,roof,true);box(u,.7,v,.9,.45,.8,theme===9?0xcddbd6:0x8d9c73);box(u+.25,1.05,v,.5,.45,.5,theme===9?0xe1e7dc:0xa6b388);};
 // A small forecourt and side passage make each building readable up close.
 box(0,.035,0,8.6,.07,8.8,paving);box(0,.08,3.1,3,.1,2,roof);
 switch(variant){
  case 0:
   house(5.7,4.4,height);box(-1.5,height+.6,-1.2,.65,1.15,.7,frame);
   if([1,2,9].includes(theme)){for(const side of [-1,1])box(side*1.4,height+.65,-.6,3.2,.18,5.1,roof,false,0,-side*.32);}
   else{box(1.3,height+.52,-1.1,1.5,.6,1,frame);for(let i=0;i<4;i++)box(.8+i*.3,height+.84,-1.1,.06,.04,.9,roof);}
   bench(-2.4,3.3);planter(3.5,2.4);break;
  case 1:
   for(const u of [-3,3])for(const v of [-2.6,2])post(u,v,3.7);
   box(0,3.8,-.3,6.7,.22,5.4,roof,true);box(0,1.6,-2.6,6.1,3.2,.18,wall,true);
   box(-1,1,-1.6,3.1,.22,1.1,frame,true);for(const u of [-2,-.6,.6])box(u,1.4,-1.6,.5,.55,.6,glass);
   crate(2,1.6,1.2);crate(2,-.2,.85);bench(-2.3,3.3);break;
  case 2:
   box(-1.25,1.35,-1,3.9,2.7,5.2,wall,true);box(2,1.1,-1.5,2.3,2.2,4.2,glass,true);
   for(let j=0;j<8;j++)box(-3.05+j*.5,1.35,1.64,.075,2.5,.08,frame);
   box(-1.25,2.78,-1,4.1,.16,5.4,roof,true);box(2,2.28,-1.5,2.5,.16,4.4,roof,true);
   for(const u of [-2,-.5])box(u,1.35,1.73,.08,2.35,.08,roof);crate(2,2.2,1.1);break;
  case 3:
   for(const u of [-1.8,1.5]){box(u,1.3,-1.3,2.1,2.6,2.3,wall,true);box(u,2.7,-1.3,2.4,.2,2.6,roof,true);for(const h of [.5,2.1])box(u,h,-.12,2.2,.12,.1,frame);box(u,3.15,-1.3,.3,.8,.3,frame,true);}
   box(-.15,3.5,-1.3,3.7,.3,.3,frame);box(2.8,.9,1.7,1.1,1.8,1.4,glass,true);box(-1.1,.45,2.5,3.1,.9,.8,roof,true);break;
  case 4:
   house(5,4.4,2.6);for(const u of [-1.6,0,1.6]){box(u,2.7,-.6,1.4,.12,4.1,glass);box(u,1.7,1.7,1.3,1.45,.1,glass);}
   for(const u of [-2.9,0,2.9])planter(u,3.25);break;
  case 5:
   for(const u of [-2.8,2.8])for(const v of [-1.7,1.8])post(u,v,3.2);
   for(let i=0;i<7;i++)box(-2.6+i*.87,3.25,0,.87,.16,4.3,i%2?roof:glass);
   box(0,.8,.7,4.7,1.6,.8,wall,true);for(const u of [-1.5,0,1.5])box(u,1.8,.7,.7,.4,.65,roof);
   crate(-2.3,-1.2,.95);bench(1.8,3.3);break;
  case 6:
   house(5.3,3.7,height);box(2.5,1,1.3,2.1,2,2.8,glass,true);box(2.5,2.1,1.3,2.4,.2,3.1,roof,true);
   box(-1,2.45,2.5,3.4,.16,1.6,frame);post(-2.6,3.2,2.4);planter(-3.5,1.8);crate(.3,3.3,.85);break;
  case 7:
   box(-2,1.2,-1,2.8,2.4,3.5,wall,true);box(-2,2.5,-1,3,.2,3.8,roof,true);box(-2,1.2,.8,1.6,1.8,.12,glass);
   for(const v of [-1.7,1.2]){post(1.7,v,1.7);box(1.7,1.9,v,3.2,.2,2.3,glass,true);for(const u of [.5,1.3,2.1,2.9])box(u,2.02,v,.035,.035,2.1,roof);}
   crate(-2.3,2.7,.9);break;
  case 8:
   for(const u of [-2.7,2.7])for(const v of [-2,2])post(u,v,3.4);
   box(0,3.5,0,6.2,.2,4.8,roof,true);for(const u of [-2.2,2.2])bench(u,0);
   planter(-3.2,3.3);planter(3.2,3.3);box(0,.7,0,1.4,.16,1.4,wall,true);post(0,0,.7);break;
 }
 // Open side fences, lamps and signs; never a sealed compound perimeter.
 const side=random()<.5?-1:1;for(const v of [-3,0,3])post(side*4,v,1.05);
 box(side*4,.7,0,.09,.12,6,frame);box(side*4,.35,0,.09,.12,6,frame);
 post(-3.65,3.5,2.7);box(-3.65,2.7,3.5,.55,.18,.5,frame);box(-3.65,2.56,3.5,.4,.14,.35,0xe8dfb5);
 box(.8,2.2,2.35,1.4,.38,.1,roof);for(let i=0;i<3;i++)box(.37+i*.28,2.2,2.42,.12,.12,.03,frame);
}

function reservePoints(world,level,floor,group){
 const result=[],seen=new Set(),add=p=>{p=group.worldToLocal(p.clone());const key=p.toArray().map(x=>x.toFixed(2)).join(',');if(!seen.has(key)){seen.add(key);result.push(p);}};
 for(const a of world.targets.filter(a=>a.floor===floor)){
  if(a.slots&&a.district)for(const p of a.slots)add(a.district.localToWorld(p.clone()));
  add(a.group.localToWorld(a.focus.clone()));add(a.group.getWorldPosition(new T.Vector3()));
 }
 for(const p of SUPPLIES[level].filter(p=>p.floor===floor)){const q=p.survey?surveyPoint(p.position[0],p.position[2],p.position[1]):new T.Vector3(...p.position);result.push(q);}
 const sites=level>=9?precisionSupplySites(level):level>=7?ultimateSupplySites(level,floor):level===6?CITADEL_SUPPLY_SITES[floor]:[];
 for(const [u,v]of sites)result.push(surveyPoint(u,v,.12));
 return result;
}

export function enrichSettlements(world,level){
 if(level<2)return world;
 world.group.updateMatrixWorld(true);
 const stage=STAGES[level],base=foundation(level),toWorld=(x,z)=>new T.Vector3(x,0,z).applyAxisAngle(new T.Vector3(0,1,0),base.rotation).add(base.center);
 for(let floor=0;floor<(world.floors?.length||1);floor++){
  const group=world.floors?.[floor]?.group||world.group,baseY=world.floors?.[floor]?.baseY||0,theme=themes(level,floor),random=randomFor(85171+level*993+floor*71);
  const reserved=reservePoints(world,level,floor,group),observer=group.worldToLocal(observerPosition(level,floor)),ray=new T.Raycaster(),groundMeshes=[],obstacles=[];
  group.traverse(m=>{
   if(!m.isMesh||excluded(m)||m.geometry.type==='PlaneGeometry'||m.material.map)return;
   const bounds=new T.Box3().setFromObject(m);bounds.min.y-=baseY;bounds.max.y-=baseY;const size=bounds.getSize(new T.Vector3());
   if(bounds.max.y<.35||m.geometry.type==='BufferGeometry'||m.geometry.type==='ShapeGeometry')groundMeshes.push(m);
   if(bounds.max.y>1.4&&Math.max(size.x,size.z)>1.2&&bounds.min.y<6&&m.geometry.type!=='BufferGeometry'&&m.geometry.type!=='ShapeGeometry')obstacles.push(bounds);
  });
  const substantial=obstacles.filter(b=>{const s=b.getSize(new T.Vector3());return s.y>1.3&&Math.min(s.x,s.z)>1.8&&Math.max(s.x,s.z)<26;});
  const decor=new T.Group();decor.name='连贯街区与生活设施';decor.userData.settlement=true;group.add(decor);
  const build=builder(decor),sites=[],protect=new T.Box3(),box=new T.Box3(),down=new T.Vector3(0,-1,0);
  const ground=(x,z)=>{ray.set(new T.Vector3(x,baseY+5,z),down);ray.far=6;const hit=ray.intersectObjects(groundMeshes,false).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.7);return hit?hit.point.y-baseY:null;};
  function fits(p,radius,height){
   box.set(new T.Vector3(p.x-radius,p.y+.15,p.z-radius),new T.Vector3(p.x+radius,p.y+height,p.z+radius));
   if(obstacles.some(b=>b.intersectsBox(box)))return false;
   for(const target of reserved){
    if(Math.hypot(p.x-target.x,p.z-target.z)<radius+2.4)return false;
    // Preserve the complete small target silhouette, including every random slot.
    protect.copy(box).expandByScalar(1.05);const end=target.clone().setY(target.y+1.2),direction=end.clone().sub(observer),distance=direction.length();
    const at=new T.Ray(observer,direction.normalize()).intersectBox(protect,new T.Vector3());if(at&&at.distanceTo(observer)<distance)return false;
   }
   return true;
  }
  // Staggered blocks leave several-metre-wide alleys. Smaller infill passes
  // fill the remaining gaps while retaining the original authored landmarks.
  const candidates=[];
  for(let row=0,z=-stage.depth/2+6;z<stage.depth/2-6;row++,z+=8.5)for(let x=-stage.width/2+6;x<stage.width/2-6;x+=8.5)candidates.push([x+(row%2?1.7:0)+(random()-.5)*2,z+(random()-.5)*2]);
  for(const scale of (level===2||level===9?[1,.72,.58]:[1,.72]))for(const [x,z]of candidates){
   if(Math.abs(x)<3.5)continue;const p=toWorld(x,z);p.y=ground(p.x,p.z);if(p.y===null||p.y>1.3)continue;
   const radius=5.6*scale;if(!fits(p,radius,4.65*scale))continue;
   const heights=[[-3.7,-3.7],[3.7,-3.7],[-3.7,3.7],[3.7,3.7]].map(([dx,dz])=>ground(p.x+dx*scale,p.z+dz*scale));
   if(heights.some(h=>h===null||Math.abs(h-p.y)>.4))continue;
   const variants=scale<.7?[3,7]:theme===2?[0,1,4,5,8]:[0,1,2,3,4,5,6,7,8],variant=variants[Math.floor(random()*variants.length)];
   const turn=base.rotation+(random()<.5?0:Math.PI);compound(build,p.x,p.z,p.y,turn,variant,theme,random,scale);
   sites.push({position:p.toArray(),variant,theme,scale});const occupied=radius*.8,bounds=new T.Box3(new T.Vector3(p.x-occupied,p.y,p.z-occupied),new T.Vector3(p.x+occupied,p.y+4.65*scale,p.z+occupied));obstacles.push(bounds);substantial.push(bounds);
  }
  // Narrow leftover spaces receive utility kiosks, not another giant rock.
  // These also break up the long outer approaches between protected hide lanes.
  let kiosks=0;
  for(let z=-stage.depth/2+4;z<stage.depth/2-3;z+=6)for(let x=-stage.width/2+4;x<stage.width/2-3;x+=6){
   if(Math.abs(x)<3.5)continue;const p=toWorld(x,z);
   const distance=Math.min(...substantial.map(b=>Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z))));
   if(distance<11)continue;p.y=ground(p.x,p.z);if(p.y===null||p.y>1.3||!fits(p,2.65,3.1))continue;
   const [wall,roof,frame,glass,paving]=palettes[theme],r=base.rotation,c=Math.cos(r),s=Math.sin(r),put=(u,h,v,w,dh,d,color,solid=false)=>build.add(p.x+c*u+s*v,p.y+h,p.z-s*u+c*v,w,dh,d,color,solid,r);
   put(0,.035,0,4.3,.07,4.4,paving);put(0,1.1,-.4,2.7,2.2,2.4,wall,true);put(0,2.3,-.4,3,.2,2.8,roof,true);
   put(0,1.25,.83,2,1.1,.1,frame);put(0,1.25,.9,1.8,.9,.05,glass);put(0,.66,1,2.3,.12,.5,roof);
   put(0,1.3,-1.65,1.5,.7,.1,glass);put(-1.9,.55,.7,.6,1.1,.8,frame,true);put(1.8,.4,1,1,.8,.9,roof,true);
   const bounds=new T.Box3(new T.Vector3(p.x-2.3,p.y,p.z-2.3),new T.Vector3(p.x+2.3,p.y+2.5,p.z+2.3));obstacles.push(bounds);substantial.push(bounds);kiosks++;
  }
  // Join the compounds to the existing scene with thin walkable paving and
  // alternating roadside service bays, rather than only loose ground stones.
  for(const site of sites){const p=new T.Vector3(...site.position),neighbor=sites.filter(s=>s!==site).map(s=>({s,d:p.distanceTo(new T.Vector3(...s.position))})).sort((a,b)=>a.d-b.d)[0];
   if(neighbor&&neighbor.d<26){const q=new T.Vector3(...neighbor.s.position),delta=q.clone().sub(p),mid=p.clone().add(q).multiplyScalar(.5);build.add(mid.x,.035,mid.z,2.4,.065,delta.length(),palettes[theme][4],false,Math.atan2(delta.x,delta.z));}
  }
  build.finish();decor.userData.compounds=sites;decor.userData.kiosks=kiosks;group.userData.settlementCount=sites.length;group.userData.kioskCount=kiosks;
 }
 world.group.updateMatrixWorld(true);return world;
}
