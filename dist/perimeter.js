import * as T from './vendor/three.module.js';
import {observerPosition} from './stages.js';

export function buildPerimeter(index,g,targets,k){
 const {box,ball,cylinder,beam,mesh,rock,crate,barrel,terrain,grass,pipeStack,alien}=k;
 const observer=observerPosition(index),districts=[];
 function district(name,x,z){const d=new T.Group();d.name=name;d.position.set(x,0,z);d.userData.searchDistrict=true;g.add(d);districts.push(d);return d;}
 function aim(a){a.group.rotation.y=Math.atan2(observer.x-a.group.position.x,observer.z-a.group.position.z);}
 function move(id,x,y,z,hint,landmark){const a=targets[id];a.group.position.set(x,y,z);a.originY=y;a.hint=hint;a.landmark=landmark;aim(a);}
 function guest(x,y,z,color,type,hint,landmark){const a=alien(g,targets,x,y,z,color,.82,hint,0,type);a.landmark=landmark;aim(a);return a;}
 function shrub(p,x,y,z,r,c=0x829253){ball(p,x,y,z,r,c,[1,.8,.75]);ball(p,x+r*.5,y-.1,z,r*.7,c);}
 function path(points,width,color){for(let i=1;i<points.length;i++){const [ax,az]=points[i-1],[bx,bz]=points[i],m=box(g,(ax+bx)/2,.065,(az+bz)/2,width,.1,Math.hypot(bx-ax,bz-az),color);m.rotation.y=Math.atan2(bx-ax,bz-az);}}
 function planter(p,x,z,w,d){box(p,x,.45,z,w,.9,d,0xc4a884);box(p,x,.92,z,w-.2,.06,d-.2,0x859461);}
 function cactus(p,x,z,h=2){cylinder(p,x,h/2,z,.22,.3,h,0x87966a,7);ball(p,x,h,z,.23,0x87966a);beam(p,[x,.5*h,z],[x+.65,.5*h,z],.14,0x87966a);beam(p,[x+.65,.5*h,z],[x+.65,h*.85,z],.14,0x87966a);}
 if(index===0){
  const west=district('西侧育苗长廊',-19,1);
  box(west,0,.06,0,4.6,.1,17,0xb7c18d);
  for(const z of [-6,-2,2]){planter(west,0,z,3.6,2);for(const x of [-1,0,1])shrub(west,x,1.4,z,.5);}
  for(const z of [-7,3])for(const x of [-1.8,1.8])box(west,x,2.4,z,.13,4.8,.13,0x9f8b6a);
  for(let i=0;i<9;i++)box(west,0,4.8,-7+i*1.25,4.3,.12,.19,0xbca47e);
  planter(west,-.4,5,3.5,2);shrub(west,-1,1.1,5.2,.65);shrub(west,.6,1.2,4.6,.55);
  move(0,-19.5,.95,6.4,'最左侧育苗长廊的花盆边，有片叶尖像手掌。','西侧育苗长廊');
  const north=district('后院储水角',17,-12.5);
  box(north,0,.3,0,6,.6,5,0xc6c6a0);
  for(const x of [-1.6,1.6])for(const z of [-1.2,1.2])box(north,x,1.6,z,.25,2.6,.25,0x8b9b7e);
  cylinder(north,0,3.4,0,1.9,1.9,2.8,0xaab3a6,10);cylinder(north,0,4.88,0,2.05,2.05,.16,0x7e9584,10);
  beam(north,[1.9,3.5,0],[2.3,3.5,0],.12,0x8b9b7e);beam(north,[2.3,3.5,0],[2.3,.6,0],.12,0x8b9b7e);
  box(north,1,1.05,1.6,1.3,1.5,.65,0xaab3a6);barrel(north,-2,.3,1.6,0x91a188);
  const east=district('东侧堆肥与蜂箱',19,7.5);
  for(let i=0;i<4;i++)box(east,-.4,.2+i*.33,-2,3,.22,2.3,0xa3946c);
  for(const z of [1.1,2.8]){box(east,-.6,.75,z,1.8,1.5,1.25,0xb7b98b);box(east,-.6,1.6,z,2.05,.2,1.5,0x8d9f70);box(east,-.6,.4,z+.65,.7,.08,.08,0x72885b);}
  shrub(east,.7,.45,3.9,.7,0x8d9f70);grass(east,1,.05,3,1.4,0x8d9f70);rock(east,-1,4.1,.6,0x8d9f70);
  move(5,20,.08,11.3,'最右侧蜂箱外的草丛里，扁平的菌盖下露出小手。','东侧堆肥与蜂箱');
  const south=district('前院工具与菜畦',-1,13.6);
  for(const x of [-6,5]){planter(south,x,0,6,2.8);for(let j=0;j<5;j++){shrub(south,x-2+j,1.18,-.5,.38,0x8da05f);grass(south,x-2+j,.95,.55,1.1,0x7d9357);}}
  const cart=new T.Group();cart.position.set(-.5,.75,.25);cart.rotation.set(0,.4,-.15);south.add(cart);
  box(cart,0,0,0,1.8,.3,2.4,0xa57d55);for(const x of [-.9,.9]){box(cart,x,.4,0,.1,.7,2.5,0xa57d55);beam(cart,[x,-.2,-1],[x,-.2,-2.3],.07,0x7f8d6b);}
  cylinder(south,-.5,.3,1.5,.35,.35,.18,0x7f8d6b,8).rotation.z=Math.PI/2;crate(south,1.2,0,-.3,.8,0xa57d55);
  guest(18.6,.62,-12.9,0xaab3a6,'machine','后院高水箱右侧的水泵旁，有块同色外壳露出小手。','后院储水角');
  guest(-.1,.15,14.5,0xa57d55,'wood','最前方独轮车旁的木料里，树皮下露出了脚趾。','前院工具与菜畦');
  path([[-18,10],[-12,13],[-1,13]],1,0xd6c6a1);path([[16,11],[19,2],[19,-9]],.8,0xc9c59a);
  for(const [x,z]of [[-19,-12],[-14,-14],[-8,-14],[1,-14],[7,-14],[12,-14],[20,-4],[20,1],[-12,14],[14,14]]){shrub(g,x,.45,z,.85,0x91a468);grass(g,x+.7,.05,z,.95);}
 }else if(index===1){
  box(g,0,.015,-16,59,.03,9,0x7ca7a8);box(g,0,.02,18,59,.04,5.5,0x91b3aa);
  path([[-26,14],[-26,-10],[26,-10],[26,14]],3,0xc7c8b2);
  const west=district('西侧干船坞',-25,-4);
  box(west,0,.15,0,7.5,.3,13,0x819b98);box(west,0,.3,0,5.5,.08,10,0x6e9194);
  for(const x of [-3.5,3.5]){box(west,x,.6,0,.5,1.2,14,0xc4c6ac);for(const z of [-5,0,5])cylinder(west,x,1.4,z,.16,.2,1.2,0x8e9c88,6);}
  box(west,0,1.1,0,3.4,1.2,7.5,0x8a9f99);for(const x of [-1.7,1.7])box(west,x,1.8,0,.18,1.4,8,0x8a9f99);box(west,0,2.6,-1.4,2.7,2,2.5,0xd4d7bd);box(west,0,3.65,-1.4,3.1,.16,2.8,0x859c92);
  beam(west,[0,2,-3],[0,6,-3],.1,0x8a9d91);beam(west,[-2.6,3.7,-3],[2.6,3.7,-3],.07,0x8a9d91);
  const cargo=district('西侧缆绳货场',-25,9);
  box(cargo,0,.06,0,7,.12,8,0xc4bea2);for(const [x,z,h]of [[-2,-2,1.4],[1,-2.5,2.1],[2,1,1.5],[-2,2.8,.9]])crate(cargo,x,0,z,h,0xad936a);
  pipeStack(cargo,-.7,.05,-1,0x8d9b8b);for(let i=0;i<3;i++){const rope=mesh(cargo,new T.TorusGeometry(.9-i*.08,.08,5,12),0xbdaa83,-1,.15+i*.15,2);rope.rotation.x=Math.PI/2;}
  const repair=district('东侧修船棚',26,2);
  box(repair,0,.08,0,7,.16,15,0xbfc3aa);for(const x of [-2.7,2.7])for(const z of [-5,3])box(repair,x,3.2,z,.2,6.4,.2,0x8d9b8b);
  const roof=box(repair,0,6.4,-1,6.8,.25,10,0x899f94);roof.rotation.z=.07;
  box(repair,0,1.25,-3,4.4,2.5,1.5,0xb5b29a);for(let i=0;i<6;i++)box(repair,-1.8+i*.7,1.25,-2.2,.06,2.1,.1,0x8d9b8b);
  pipeStack(repair,-1,0,1,0x8d9b8b);barrel(repair,1.4,0,4,0xadb4a5);crate(repair,-1.5,0,4.5,1.2,0xb5b29a);
  const beacon=district('北端灯塔与栈桥',23,-16.4);
  box(beacon,0,.42,0,10,.84,7.6,0xbec5b2);cylinder(beacon,0,3.8,-.5,1.5,2,6.8,0xd4d7bd,9);cylinder(beacon,0,7.1,-.5,2.1,2.1,.3,0x839e97,9);cylinder(beacon,0,7.8,-.5,1.1,1.1,1.1,0x819da3,8);mesh(beacon,new T.ConeGeometry(1.8,1.4,8),0x9a9982,0,9.05,-.5);
  for(const x of [-4,4])for(const z of [-2.8,2.8])cylinder(beacon,x,1.3,z,.15,.2,1.8,0x8d9b8b,6);
  box(beacon,3,1.3,1,1.9,1.8,1.6,0xadb4a5);barrel(beacon,-2.7,.84,1.8,0xadb4a5);
  const market=district('南岸鱼市',7,17.5);
  box(market,0,.35,0,15,.7,5.5,0xc3b996);
  for(const x of [-6,-1,4]){box(market,x,1.25,-.4,3.5,1.8,1.5,0xb5b29a);for(const side of [-1,1])box(market,x+side*1.7,2.1,-1.2,.1,3.5,.1,0x9a8c70);for(let n=0;n<5;n++)box(market,x-1.6+n*.8,3.8,-.4,.75,.14,2.8,n%2?0xc8c5a0:0x8c9e8d);crate(market,x,.7,1.5,.75,0xb5b29a);}
  move(6,11.8,.76,19.3,'最前方鱼市棚架的右端，货箱边有一道蜷起的膝盖轮廓。','南岸鱼市');
  guest(-25,.1,10.3,0xad936a,'wood','最左侧缆绳货场的木料堆里，有几根不自然的手指。','西侧缆绳货场');
  guest(27.2,.1,7.3,0xadb4a5,'machine','最右侧修船棚前的油桶旁，有块设备外壳的接缝不齐。','东侧修船棚');
  guest(27.6,.86,-15.8,0xadb4a5,'machine','后方灯塔栈桥的电源箱右侧，有件小设备露出手掌。','北端灯塔与栈桥');
  const pier=district('北岸渔船泊位',-9,-16.5);
  box(pier,0,.3,0,19,.6,1.4,0xb8b69a);for(const x of [-8,-2,6]){box(pier,x,.25,2,1.5,.5,6,0xb8b69a);cylinder(pier,x,1,3.5,.16,.2,2,0x8d9b8b,6);}
  const hull=box(pier,-7,.75,-2.2,5,1.2,2.6,0x8ca29b);hull.rotation.y=.13;box(pier,-7,1.65,-2.2,2.3,1.1,2,0xd2d4ba);
  for(const [x,z]of [[-27,17],[-19,18],[-12,17],[-3,14],[19,16],[27,13],[-25,-12],[9,-18]]){crate(g,x,.05,z,1.1,0xb5b29a);barrel(g,x+1.4,.05,z-.4,0x8d9b8b);}
 }else{
  path([[-31,16],[-27,5],[-30,-15],[-10,-21],[16,-19],[31,-14],[33,8],[13,21],[-9,20],[-31,16]],2,0xc3ab82);
  const canyon=district('西侧风蚀峡谷',-32,5);
  terrain(canyon,0,-2,12,25,2.1,0xcfb17e,7011);
  for(const [x,z,h,r]of [[-3,-8,6,2.2],[1,-6,8,2.7],[-4,0,4,2],[2,2,5,2.2],[-3,8,3,1.8]]){cylinder(canyon,x,h/2,z,r*.6,r,h,0xbfa47c,6);cylinder(canyon,x,h*.72,z,r*.86,r*.86,.25,0xd3bb8f,6);}
  beam(canyon,[-3,5.5,-8],[1,6.9,-6],1.3,0xc6ae85);rock(canyon,-1,7,.9,0xc6ae85);rock(canyon,1.5,9,1.2,0xc6ae85);
  const oasis=district('西北干涸绿洲',-28,-18);
  cylinder(oasis,0,.08,0,6,6,.16,0xa89d7d,10).scale.z=.7;cylinder(oasis,0,.18,0,4.8,4.8,.12,0xbaa98a,10).scale.z=.64;
  for(const [x,z,h]of [[-4,-2,5.7],[3,-2.5,4.8]]){beam(oasis,[x,0,z],[x+.8,h,z+.4],.22,0x938565);for(let n=0;n<5;n++){const a=n*1.25;const leaf=ball(oasis,x+.8+Math.cos(a),h-.2,z+.4+Math.sin(a),1,0x9c9f6e,[1.8,.15,.6]);leaf.rotation.y=-a;}}
  for(const [x,z]of [[-4,3],[-1,3.6],[3,2.8]])rock(oasis,x,z,.8,0xa6aa95);grass(oasis,-3,.1,2.7,1.5,0xb6a575);
  const camp=district('北侧勘探营地',-7,-21);
  box(camp,0,.12,0,17,.24,8,0xcdb88e);
  for(const x of [-5,1.5]){box(camp,x,1.2,0,4.5,2.4,3.5,0xc8b995);const left=box(camp,x-1.2,3,-.2,2.7,.14,4.2,0xa6aa95);left.rotation.z=.45;const right=box(camp,x+1.2,3,-.2,2.7,.14,4.2,0xa6aa95);right.rotation.z=-.45;}
  box(camp,6,1,1,2.6,2,1.7,0xc8b995);crate(camp,4.7,0,2.8,.9,0xc8b995);barrel(camp,-4,.12,2.5,0xa6aa95);
  beam(camp,[5,0,-2],[5,6.3,-2],.07,0x8c9e94);box(camp,5,6,-2,2.2,.12,.8,0x899e92);
  const terrace=district('东北晶矿台地',28,-18);
  terrain(terrace,0,0,18,14,2.8,0xcfb17e,7121);
  for(const [x,z,h]of [[-5,-2,4],[-1,-4,6],[3,-3,4.7],[6,0,3]]){cylinder(terrace,x,h/2,z,1.5,2.5,h,0xc7ad81,5);const shard=mesh(terrace,new T.ConeGeometry(.8,2.4,5),0xc7ad81,x,h+1.2,z);shard.rotation.z=.1*x;}
  for(const [x,z]of [[-4,4],[0,4.5],[4,4.8]])rock(terrace,x,z,.9,0xc7ad81);
  const bridge=district('东侧干河床与石桥',32,6);
  box(bridge,0,.03,0,7,.06,24,0xb39c78);for(const x of [-5,5])terrain(bridge,x,0,4,24,2.6,0xd1b683,7340+x);
  for(let i=0;i<5;i++)box(bridge,0,.4+i*.25,-2-i*.9,10,.35,1.1,0xbca17b);
  box(bridge,0,1.7,-5,12,.35,3,0xc6ae85);for(const x of [-4,4])box(bridge,x,.8,-5,1.5,1.6,2,0xbca17b);
  for(const [x,z,s]of [[-2,5,1],[2,4,.8],[-1,8,.9],[3,8,1.1]])rock(bridge,x,z,s,0xc6ae85);
  const wreck=district('南侧废弃运输车',10,21);
  box(wreck,0,.08,0,18,.16,8,0xd3bc92);
  const truck=new T.Group();truck.rotation.y=-.2;wreck.add(truck);box(truck,0,1.35,0,3,1.2,6,0x899e92);box(truck,0,2.55,-1.7,2.8,2.2,2.2,0x899e92);box(truck,0,2.8,-.55,2.3,.7,.1,0x667e7d);
  for(const x of [-1.55,1.55])for(const z of [-1.5,2]){const wheel=cylinder(truck,x,.65,z,.65,.65,.3,0x7d8470,8);wheel.rotation.z=Math.PI/2;}
  for(const x of [-1.45,1.45])box(truck,x,2,1.7,.13,1.2,3.2,0x899e92);box(wreck,4,.4,1.2,3,.8,1.4,0x899e92);pipeStack(wreck,-4,.1,1,0x899e92);
  const solar=district('西南备用电站',-22,20);
  box(solar,0,.08,0,12,.16,8,0xc4b28c);for(const x of [-3.5,2.5]){box(solar,x,1.1,0,.15,2.2,.15,0x8c9e94);const panel=box(solar,x,2.1,0,4.7,.18,4.5,0x728f91);panel.rotation.x=.25;for(let n=0;n<4;n++)box(solar,x-1.7+n*1.1,2.22,0,.04,.04,4.3,0x9bb1ac);}
  barrel(solar,0,0,3,0xa6aa95);box(solar,4,1,-2,1.8,2,1.4,0x899e92);
  move(6,-30,.28,-19.5,'西北角干涸绿洲的棕榈树下，扁石下面伸出了一只小手。','西北干涸绿洲');
  move(7,28,1.05,-12.9,'东北晶矿台地靠前的碎料里，有块矿石露出脚趾。','东北晶矿台地');
  guest(-33,.12,15,0xc6ae85,'mineral','最左侧风蚀峡谷的出口，碎石中露着几根小手指。','西侧风蚀峡谷');
  guest(33,.1,14,0xc6ae85,'mineral','最右侧干河床的碎石滩上，有个小脚贴着地面。','东侧干河床与石桥');
  guest(-.1,2.1,-20,0xc8b995,'humanoid','后方勘探营地右侧的储物箱上，有道蜷起的膝盖轮廓。','北侧勘探营地');
  guest(14,.12,23,0x899e92,'machine','最前方废弃运输车的散落零件中，有块外壳伸出了小手。','南侧废弃运输车');
  for(const [x,z,h]of [[-34,-14,1.8],[-36,-4,2.4],[-33,20,1.7],[-12,21,2.3],[1,22,1.5],[23,22,2],[35,19,1.7],[35,-8,1.8],[20,-23,2],[-17,-23,1.6]]){cactus(g,x,z,h);rock(g,x-1,z,.65,0xbfa47c);grass(g,x+1,.06,z+.5,1.2,0xb6a575);}
 }
 g.userData.districts=districts.map(d=>d.name);
}
