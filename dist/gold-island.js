import * as T from './vendor/three.module.js';
import {box,part,round} from './gold-models.js';
import {ISLAND_PRIZES,islandSpec,islandNumber} from './gold-state.js';

const V=T.Vector3;
const sectors=['西北 · 残月石廊','东北 · 红叶林','东南 · 蓝晶矿场','西南 · 灯笼竹园'];
const chestSpots=[[-36,-35],[32,-38],[37,29],[-32,32],[-24,-23],[22,-26],[25,21],[-41,17]];
const parcels=[[-44,-21],[-27,-43],[-35,-13],[-9,-36],[14,-41],[39,-28],[30,-11],[42,-6],
  [41,43],[25,33],[44,15],[10,26],[-12,38],[-43,42],[-27,13],[-17,24],
  [-62,-14],[-57,-37],[-41,-60],[-16,-56],[16,-61],[36,-56],[62,-41],[58,-18],
  [60,11],[57,37],[42,62],[14,58],[-19,61],[-38,56],[-63,39],[-59,18],
  [-78,-19],[-82,-48],[-61,-78],[-26,-81],[19,-79],[49,-83],[78,-61],[81,-24],
  [82,20],[77,49],[59,81],[26,78],[-22,83],[-52,79],[-80,58],[-82,24],
  [-91,11],[92,-12]];

function smallChest(parent){
  box(parent,0x27435d,0,-.15,0,1.48,.77,.96);
  box(parent,0x3e6690,0,.36,0,1.53,.35,1.02);
  box(parent,0xc1e3fa,0,.18,0,1.58,.09,1.05,.18);
  for(const s of [-1,1])box(parent,0xa3bad2,s*.54,.01,0,.13,1.12,1.07);
  box(parent,0xffb331,0,.16,.56,.32,.32,.12,.62).rotation.z=Math.PI/4;
  box(parent,0x291e39,0,.16,.63,.09,.15,.04);
}

export function buildIsland(scene,seed,pine,chest){
  const number=islandNumber(seed),spec=islandSpec(number),{side}=spec,half=side/2,edge=half-1;
  const gate=half-18,accent=[0xffc42c,0x74ffa9,0xb697ff,0xffae36][number];
  const main=new T.Group();scene.add(main);
  const blocks=[],occluders=[],items=[];
  let rng=117+seed*919;
  const random=()=>{rng=(1664525*rng+1013904223)>>>0;return rng/4294967296;};
  const angle=seed%4*Math.PI/2;
  const rot=([x,z])=>[Math.round(x*Math.cos(angle)-z*Math.sin(angle)),Math.round(z*Math.cos(angle)+x*Math.sin(angle))];
  const chestIndex=(seed*5+Math.floor(seed/4))%chestSpots.length;
  const treasurePoint=number===3?[[-89,-81],[85,-82],[81,78],[-86,84],[-64,-57],[52,-68],[63,68],[-70,43]][chestIndex]:
    number===1?([[-50,-49],[45,-53],[61,51],[-52,49],[-34,-32],[31,-36],[35,29],[-53,29]][chestIndex]):
    chestSpots[chestIndex].map(v=>Math.round(v*side/100));
  const [cx,cz]=rot(treasurePoint);
  const sector=(cx<0?(cz<0?0:3):(cz<0?1:2));
  const spots=[...parcels.slice(0,spec.boxes).map(rot),[cx,cz]];
  const clear=(x,z,r)=>Math.abs(x)>3+r&&Math.abs(z)>3+r&&Math.abs(x)<edge-r&&Math.abs(z)<edge-r&&
    !spots.some(([px,pz])=>Math.hypot(x-px,z-pz)<r+2.45)&&
    !blocks.some(b=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))<r+1.65);
  function solid(mesh,x,z,w,d){blocks.push({x,z,w,d});occluders.push(mesh);return mesh;}
  function wall(x,z,w,h,d,color=0xb68a64){
    return solid(box(main,color,x,h/2,z,w,h,d),x,z,w,d);
  }
  box(main,0x87634f,0,-3.07,0,side,6,side);
  box(main,0x745263,0,-8,0,side*.91,6,side*.91);
  box(main,0x635573,0,-15,0,side*.7,10,side*.7);
  box(main,[0x89ad76,0xa4b678,0x95b59a,0x8caaad][number],0,-.08,0,side,.16,side);
  for(let n=0;n<side/4;n++)for(let j=0;j<2;j++){
    const v=2-half+4*n;
    box(main,n%2?0xd6b489:0xe3c79c,j?v:0,.004+j*.003,j?0:v,j?3.94:4.3,.025,j?4.3:3.94);
  }
  // A landmark at the crossroads and four different gardens.
  round(main,0xb28562,0,.07,0,4.3,4.6,.18,12);
  round(main,0xecd3a3,0,.15,0,3.9,4,.15,12);
  const halo=part(main,new T.TorusGeometry(3.35,.15,6,48),accent,0,4.1,0,.95);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    part(halo,new T.OctahedronGeometry(.4),0xffdf73,3.96*Math.cos(a),3.96*Math.sin(a),0,.66);
  }
  const lamps=[10,24,39,-12,-32];
  for(let z=59;z<half;z+=20)lamps.push(z,8-z);
  for(const sign of [-1,1]){
    for(const z of lamps){
      const x=sign*3.65;
      wall(x,z,.4,2.45,.4,0x60394a);
      round(main,number?accent:0xff962e,x,2.81,z,.42,.45,.8,6,1.2);
      round(main,0x80423d,x,3.45,z,0,.72,.54,6);
    }
    wall(sign*4,gate,.72,5.9,.72,[0x89363a,0x166353,0x503887,0x23385a][number]);
    box(main,0xffc856,sign*4,4.8,gate,1,.35,1,.3);
  }
  box(main,[0xa44536,0x207d61,0x7355b1,0xcc6e31][number],0,5.45,gate,10.5,.58,.76);
  box(main,0x315759,0,6.05,gate,12.4,.7,1.55);
  if(spec.fee){
    for(let i=-3;i<=3;i++){
      const height=1.45-.26*Math.abs(i);
      round(main,0xffb43a,i*1.5,6.4+height/2,gate,0,.65,height,4,.4);
    }
    for(const sign of [-1,1]){
      box(main,0x223655,sign*5.25,3.73,gate,1.5,4.2,.13);
      box(main,0xffb43a,sign*5.25,3.76,gate+.1,.84,.84,.13,.4).rotation.z=Math.PI/4;
      box(main,0x283957,sign*5.25,3.76,gate+.18,.48,.48,.09).rotation.z=Math.PI/4;
    }
  }
  const sigil=part(main,new T.OctahedronGeometry(.95),accent,0,4.68,gate,.7);sigil.scale.set(.63,1,.58);
  for(let i=1;i<=number;i++)for(const sign of [-1,1]){
    const x=sign*i*1.55;
    round(main,0xebba66,x,4.94,gate,.035,.035,.5+i*.2,6);
    part(main,new T.OctahedronGeometry(.38),accent,x,4.55-i*.15,gate,.7).scale.y=1.45;
  }
  // Each cache has cover facing the approach, with clear paths along the sides.
  for(const [x,z] of spots){
    const h=(x===cx&&z===cz)?3.8:1.2+random()*1.1;
    const alongX=Math.abs(x)>Math.abs(z);
    const px=x-(alongX?Math.sign(x)*2.7:0),pz=z-(alongX?0:Math.sign(z)*2.7);
    const w=alongX?1.15:5.1,d=alongX?5.1:1.15;
    const color=x<0?(z<0?0xbfa98e:0x547649):(z<0?0xc38057:0x6d7b90);
    wall(px,pz,w,h,d,color);
    box(main,x<0?0x73964e:0xedb467,px,h,pz,w+.21,.29,d+.21);
  }
  const sample=()=>random()*(side-6)-(half-3);
  for(let i=0;i<270+number*165;i++){
    const x=sample(),z=sample();
    if(!clear(x,z,1.7))continue;
    if(x<0&&z<0){
      const h=3+random()*6;
      wall(x,z,1.9,h,1.9,0xc3af92);
      for(const y of [.4,h-.2])box(main,0xe8ce96,x,y,z,2.52,.64,2.52);
    }else if(x>0&&z<0){
      const h=4+random()*3.5;
      wall(x,z,.68,h,.68,0x663f31);
      for(let j=-1;j<=1;j++)part(main,new T.DodecahedronGeometry(2.4),[0xd75829,0xff9e3a,0xc43d32][j+1],x+j*1.15,h+1.55-Math.abs(j),z+j*.6).scale.set(1.15,.8,1);
    }else if(x>0){
      const h=2+random()*4.5;
      const rock=part(main,new T.DodecahedronGeometry(1.65),0x63728c,x,1.2,z);
      solid(rock,x,z,2.75,2.75);
      for(let j=-1;j<=1;j++){
        const gem=part(main,new T.OctahedronGeometry(1.09),j?0x59c4cc:0x3c879e,x+j*.68,h*.48,z,.18);
        gem.scale.y=h*(j?.51:.72);gem.rotation.z=-j*.31;
      }
    }else{
      for(let j=-1;j<=1;j++){
        const h=5+random()*4;
        wall(x+j*.62,z+j*.42,.37,h,.37,0x4d7042);
        round(main,0x819839,x+j*.62,h*.82,z+j*.42,.25,1.39,3.5,6);
        round(main,0xff9f39,x+j*.62,h*.5,z+j*.42,.26,.26,.15,6);
      }
    }
  }
  for(let n=0;n<36+number*21;n++){
    const x=sample(),z=sample();
    if(clear(x,z,2.2)){pine(main,x,z,5+random()*5);blocks.push({x,z,w:1,d:1});}
  }
  for(let n=0;n<95+number*60;n++){
    const x=random()*edge*2-edge,z=random()*edge*2-edge;
    if(Math.abs(x)<4||Math.abs(z)<4)continue;
    const rock=part(main,new T.IcosahedronGeometry(.18+random()*.5),n%2?0x5c915d:0x849a65,x,.12,z);
    rock.scale.set(1.7,.92,1.31);
  }
  const cache=new T.Group();cache.position.set(cx,0,cz);main.add(cache);
  cache.rotation.y=Math.atan2(cx,cz);
  const {hinge,ore}=chest(cache,number);cache.scale.setScalar(1.28);
  const giftPts=spots.slice(0,-1);
  for(let i=0;i<giftPts.length;i++){
    const [x,z]=giftPts[i],g=new T.Group();
    main.add(g);g.position.set(x,.66,z);
    if(spec.fee){
      g.rotation.y=Math.atan2(x,z);
      smallChest(g);items.push({id:i,node:g,point:new V(x,.7,z)});
      continue;
    }
    // Rotate IDs within a ring, so old saves still hide the exact boxes already collected.
    const ring=ISLAND_PRIZES.length,id=i-i%ring+(i+seed)%ring;
    const color=[[0xb6344a,0x387d7f,0x864baa,0xe07028],[0x136750,0x0d7593],[0x5f379a,0x3237a0]][number][id%(number?2:4)];
    box(g,color,0,0,0,.86,.72,.86);
    box(g,color,0,.33,0,.96,.18,.96);
    box(g,0xffcd48,0,.05,0,.14,.87,.98,.55);box(g,0xffcd48,0,.05,0,.98,.87,.14,.55);
    for(const s of [-1,1])part(g,new T.OctahedronGeometry(.24),0xffbf38,.2*s,.57,0,.5).scale.set(1,.68,.67);
    if(number)part(g,new T.OctahedronGeometry(.2),accent,0,.78,0,.9).scale.y=1.38;
    if(number===2)part(g,new T.TorusGeometry(.45,.033,5,20),0x92f6ff,0,.73,0,.95).rotation.x=1.28;
    items.push({id,node:g,point:new V(x,.7,z)});
  }
  items.push({id:'chest',node:cache,point:new V(cx,1.28,cz)});
  main.updateMatrixWorld(true);
  return {items,blocks,occluders,halo,hinge,ore,side,spec,clue:sectors[sector]};
}

export function navigable({blocks,side},x,z){
  return Math.abs(x)<=side/2-.45&&Math.abs(z)<=side/2-.45&&
    !blocks.some(b=>Math.abs(x-b.x)<b.w/2+.34&&Math.abs(z-b.z)<b.d/2+.34);
}

export const AUTO_CHEST_RADIUS=3;
export function inPickupRange(island,item,position){
  return !!item&&!item.taken&&(item.id==='chest'||!!island.spec.fee)&&
    Math.hypot(item.point.x-position.x,item.point.z-position.z)<=AUTO_CHEST_RADIUS;
}

export function nearby(island,camera,px,py){
  const ray=new T.Raycaster(),dir=camera.getWorldDirection(new V());
  let best=null,score=-Infinity;
  for(const item of island.items){
    if(item.taken)continue;
    const d=item.point.clone().sub(camera.position),dist=d.length();
    if(dist>4.25)continue;
    d.normalize();ray.set(camera.position,d);ray.far=dist-.08;
    if(ray.intersectObjects(island.occluders,false).length)continue;
    // A nearby chest can open behind the player, but never through a wall.
    if(px===undefined&&inPickupRange(island,item,camera.position))return item;
    if(px!==undefined){
      ray.setFromCamera(new T.Vector2(px,py),camera);ray.far=6;
      if(!ray.intersectObject(item.node,true).length)continue;
    }
    const align=dir.dot(d);
    if(px===undefined&&dist>1.8&&align<.53)continue;
    if(align-dist*.08>score){score=align-dist*.08;best=item;}
  }
  return best;
}
