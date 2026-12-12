import * as T from './vendor/three.module.js';
import {surveyPoint,CAMERA_POSITION} from './stages.js';

// Each outer landscape is composed once, with its own silhouette, route and
// terrain. Shared primitives are building materials, not repeated outposts.
export function buildLandscape(index,g,targets,k){
 const {box,ball,cylinder,beam,mesh,rock,crate,barrel,label,terrain,grass,pipeStack,alien}=k;
 function place(name,u,v,turn=0){const z=new T.Group();z.name=name;z.position.copy(surveyPoint(u,v));z.rotation.y=.556+turn;g.add(z);return z;}
 function patch(points,color,y=.025){
  const shape=new T.Shape();points.forEach(([u,v],i)=>{const p=surveyPoint(u,v);i?shape.lineTo(p.x,-p.z):shape.moveTo(p.x,-p.z);});shape.closePath();
  const m=mesh(g,new T.ShapeGeometry(shape),color,0,y,0);m.rotation.x=-Math.PI/2;return m;
 }
 function visitor(z,x,y,d,color,type,hint){
  z.updateMatrixWorld(true);const p=z.localToWorld(new T.Vector3(x,y,d));
  const a=alien(g,targets,p.x,p.y,p.z,color,.8,z.name+'：'+hint,Math.atan2(CAMERA_POSITION.x-p.x,CAMERA_POSITION.z-p.z),type);
  a.landmark=z.name;return a;
 }
 function reeds(z,x,d,n=5,c=0x829665){for(let i=0;i<n;i++)grass(z,x+Math.sin(i*2.3)*1.3,.1,d+Math.cos(i*1.7),.8+(i%3)*.3,c);}
 function brokenBoat(z,x,d,turn=0){const b=new T.Group();b.position.set(x,.15,d);b.rotation.y=turn;z.add(b);box(b,0,.16,0,1.7,.18,4.5,0x8c8e69);for(const side of [-1,1]){box(b,side*.85,.55,0,.17,.85,4.8,0x8c8e69).rotation.z=-side*.18;}for(let i=0;i<3;i++)box(b,0,.56,-1.3+i*1.3,1.8,.13,.4,0x9ba17b);ball(b,0,.4,-2.4,1,0x8c8e69,[.85,.5,.55]);return b;}
 function path(points,color,width=1.4){
  for(let i=1;i<points.length;i++){const a=surveyPoint(...points[i-1]),b=surveyPoint(...points[i]),delta=b.clone().sub(a),length=delta.length(),mid=a.clone().add(b).multiplyScalar(.5);const m=box(g,mid.x,.035,mid.z,width,.07,length,color);m.rotation.y=Math.atan2(delta.x,delta.z);}
 }
 function crystal(z,x,y,d,h,c){const c1=mesh(z,new T.CylinderGeometry(0,h*.23,h,5),c,x,y+h/2,d);c1.rotation.z=x*.025;return c1;}

 if(index===3){
  // A single broken ice shelf follows a curved meltwater channel on the west.
  patch([[-45,-18],[-33,-17],[-29,-7],[-34,4],[-27,14],[-29,30],[-42,37],[-44,23],[-37,13],[-41,3],[-37,-8]],0x91b8c9);
  const glacier=place('冰蚀拱门',-34,-4,-.2);
  for(const [x,z,h,w]of [[-7,0,5,2.5],[-5,-4,8,3],[3,-4,6.5,2.4],[7,-1,4.5,2]]){const ice=cylinder(glacier,x,h/2,z,w*.7,w,h,0xc3d9df,5);ice.rotation.z=x*.018;}
  beam(glacier,[-5,6.8,-4],[3,6,-4],1.35,0xd7e5e6);ball(glacier,0,6.4,-4,2.1,0xd7e5e6,[2,.65,.85]);
  for(const [x,z,s]of [[-4,4,.9],[-2,4.6,.55],[2,3.3,1.2],[5,2,1.3]])rock(glacier,x,z,s,0xc3d9df);
  visitor(glacier,-2,.08,4.4,0xc3d9df,'iceblade','看拱门前扇形的碎冰，冰缘上有几根小指头。');
  // One cableway crosses the glacier. Its fallen cabin lies below a broken line.
  const lift=place('废弃索道',-27,27,.28);
  for(const [x,h]of [[-7,8],[8,6]]){beam(lift,[x-1,0,-1],[x,h,-1],.25,0x839da5);beam(lift,[x+1,0,-1],[x,h,-1],.25,0x839da5);box(lift,x,h,-1,4,.24,.3,0x839da5);}
  beam(lift,[-7,8,-1],[0,6.4,-1],.035,0x718e98);beam(lift,[0,6.4,-1],[8,6,-1],.035,0x718e98);
  const cabin=new T.Group();cabin.position.set(-2,1.2,1);cabin.rotation.set(.16,.25,.35);lift.add(cabin);box(cabin,0,0,0,3,2.1,2.5,0x9eb8b8);box(cabin,0,.6,1.27,2.5,.8,.05,0x738f9a);box(cabin,0,1.2,0,3.4,.2,2.8,0xe0e6df);
  crate(lift,2,0,2.4,.9,0x9eb8b8);box(lift,3.4,.2,1.6,2,.4,.8,0x9eb8b8);
  visitor(lift,2.6,.06,3.6,0x9eb8b8,'machine','倒下的索道车旁，有块外壳的接缝没对齐。');
  // Ridge, steam pools, then a windswept weather installation on the east.
  const springs=place('冰下温泉',9,32,-.15);
  cylinder(springs,0,.02,0,5.4,5.4,.04,0x8eafb2,11).scale.z=.65;
  for(const [x,z,h]of [[-6,-2,2.6],[-3,-5,4.5],[2,-4,3.8],[6,-1,2.2]]){cylinder(springs,x,h/2,z,.9,1.5,h,0xbbbfae,6);ball(springs,x,h,z,1.2,0xdce5e3,[1,.3,1]);}
  for(let j=0;j<7;j++)grass(springs,-4+j*.8,.02,3.3+Math.sin(j),1.4,0x91aeb7);
  visitor(springs,-2,.06,3.9,0x91aeb7,'sprout','温泉边的冻草里，有片叶尖像一只手。');
  const weather=place('倾倒气象塔',35,18,.48);
  beam(weather,[-6,.3,0],[5,5.8,-3],.3,0x839ca2);beam(weather,[-5,.1,1],[5,5.8,-3],.13,0x839ca2);
  for(let i=0;i<5;i++)beam(weather,[-4+i*2,.8+i*.85,1-i*.5],[-3+i*2,.9+i*.85,-1-i*.5],.09,0x839ca2);
  box(weather,5,6,-3,4,.2,.7,0x9fb8bb);barrel(weather,-4,0,2,0xa5bdc1);box(weather,-1,.35,1,2.8,.7,1.1,0xa5bdc1);
  visitor(weather,-1,.07,2.8,0xa5bdc1,'machine','断裂的气象塔底部，设备边缘露出了一只小手。');
  const moraine=place('雪崩堆积坡',34,-11,-.3);
  terrain(moraine,0,-4,18,11,3.6,0xd1dfe1,9001);
  for(const [x,z,s]of [[-6,-3,2.2],[-2,1,1.8],[2,-1,2.7],[7,0,1.5],[4,3,.8]])rock(moraine,x,z,s,0xc3d9df);
  const log=cylinder(moraine,-4,.45,3,.4,.55,5,0x969981,7);log.rotation.z=1.3;log.rotation.y=.4;
  visitor(moraine,-3,.08,4.4,0x969981,'pinecone','被雪埋住的断木前，松塔的鳞片下露着脚趾。');
  visitor(moraine,4,.08,4.3,0xc3d9df,'mineral','雪崩坡最前面的冰砾里，留意三根并排的突起。');
  path([[-22,-6],[-24,8],[-19,20],[-27,27]],0xc7d7db,.8);path([[16,7],[25,13],[35,18]],0xc7d7db,.8);
  for(const [u,v,w,d,h]of [[-42,16,8,15,2],[0,38,22,6,3],[32,34,22,8,2.4],[42,4,7,18,2]]){const p=surveyPoint(u,v);terrain(g,p.x,p.z,w,d,h,0xdce5e3,Math.round(100+u+v));}
 }else if(index===4){
  // A branching, irregular wetland connects ruins, woodland and a landing.
  patch([[-58,-20],[-36,-18],[-29,-5],[-33,8],[-24,21],[-35,35],[-25,48],[-47,50],[-56,31],[-49,14],[-58,1]],0x6b9180);
  patch([[18,-19],[54,-18],[58,2],[46,10],[55,25],[42,43],[28,48],[17,35],[29,24],[20,10]],0x709785);
  const root=place('倒木溪谷',-43,-10,.38);
  const trunk=cylinder(root,0,2.1,0,2,2.5,15,0x7c8060,8);trunk.rotation.z=1.38;
  for(let i=0;i<5;i++)beam(root,[-6,2.8,0],[-10,Math.max(.2,3-i*.6),(i-2)*1.2],.25,0x7c8060);
  box(root,6,1.1,0,2,2.2,2.5,0x87916d);for(const x of [-4,-1,2,5])ball(root,x,3.2,0,1.1,0x849965,[1,.35,.8]);
  reeds(root,-2,4,8);visitor(root,1,.08,3.5,0x7c8060,'wood','横倒的巨木靠近你的这一侧，有个木结带着脚趾。');
  visitor(root,-5,.1,4.2,0x829665,'sprout','大树根边的芦苇里，留意像手掌的叶片。');
  const court=place('半沉圆形祭场',-40,25,-.12);
  for(let ring=0;ring<3;ring++){const r=8-ring*1.8;const steps=mesh(court,new T.RingGeometry(r-1.4,r,12),0x9da785,0,.15+ring*.3,0);steps.rotation.x=-Math.PI/2;}
  for(const [a,h]of [[.2,3.2],[1.1,5],[2.1,2.7],[3.2,4.2],[4.2,2],[5.1,3.8]]){const x=Math.cos(a)*7,z=Math.sin(a)*7;cylinder(court,x,h/2,z,.55,.8,h,0xa6ae8b,7);box(court,x,h,z,1.6,.2,1.5,0x84996e);}
  cylinder(court,-1,.65,0,2.7,3.1,1.3,0x8e9d76,8);box(court,-1,1.4,0,3.4,.2,2.8,0xa4af88);
  visitor(court,-2,.08,8.3,0x9da785,'mineral','环形石阶外缘，有块碎石多了几根手指。');
  visitor(court,4,.08,7.8,0xa6ae8b,'humanoid','祭场右侧残柱旁，有道蜷起的膝盖轮廓。');
  const stair=place('断裂山门',-15,45,.26);
  for(let i=0;i<8;i++)box(stair,0,.15+i*.25,3-i*.75,7-i*.3,.3,.8,0x969f7c);
  box(stair,-3,4,-3,1.4,8,1.6,0xa0a785);box(stair,3,2.8,-3,1.6,5.6,1.6,0xa0a785);beam(stair,[-3,7.5,-3],[.7,6.6,-3],.8,0xa0a785);
  for(const [x,z,s]of [[-5,2,1.2],[4,4,1.6],[5,-2,1.8]])rock(stair,x,z,s,0x939f79);
  visitor(stair,-4,.08,4.5,0x939f79,'mushroom','倒塌山门脚下的扁石下面，有一只弯着的小手。');
  const obelisk=place('斜塔苔岛',30,39,-.35);
  cylinder(obelisk,0,.12,0,8,8,.24,0x8c9e71,9).scale.z=.7;
  const pillar=mesh(obelisk,new T.CylinderGeometry(.8,1.7,9,4),0x929f7d,0,4.5,0);pillar.rotation.z=.27;box(obelisk,1.2,1.1,0,4,2.2,3,0xa4af88);
  for(let i=0;i<4;i++)box(obelisk,-1.6+i*.5,4+i*.6,1.1,.4,.6,.05,0x718e6c);
  reeds(obelisk,-3,4,9);visitor(obelisk,3,.25,4.1,0x829665,'curledleaf','斜塔附近的苔草里，卷起的叶缘被一只小手抓着。');
  visitor(obelisk,-3,.25,4.2,0x929f7d,'mineral','斜塔前的石砾中，有个小脚贴着地面。');
  const mill=place('废水车',48,13,.3);
  box(mill,-2,1.8,0,5,3.6,4,0x8f9b79);box(mill,-2,3.75,0,6,.25,5,0x718b6c).rotation.z=-.08;
  const wheel=new T.Group();wheel.position.set(2.1,2.7,0);wheel.rotation.y=.3;mill.add(wheel);
  const rim=mesh(wheel,new T.TorusGeometry(2.5,.19,5,12),0x7c8060,0,0,0);for(let n=0;n<8;n++){const a=n*Math.PI/4;beam(wheel,[0,0,0],[Math.cos(a)*2.5,Math.sin(a)*2.5,0],.1,0x7c8060);const paddle=box(wheel,Math.cos(a)*2.5,Math.sin(a)*2.5,0,.6,.2,1,0x9ba17b);paddle.rotation.z=a;}
  beam(mill,[-4,0,3],[-4,3,3],.14,0x7c8060);box(mill,-2,.8,3.5,5,.16,2,0xa2a481);barrel(mill,-3,.9,3.7,0x8c9c82);
  visitor(mill,-1,.9,4,0x8c9c82,'machine','水车木台的桶边，有件外壳错位的小设备。');
  const landing=place('沉船渡口',42,-13,-.45);
  brokenBoat(landing,-3,1,-.25);brokenBoat(landing,4,-1,1.3);
  for(let i=0;i<9;i++){const plank=box(landing,-1+i*.65,.45,-3, .55,.12,3.5-i*.2,0xa2a481);plank.rotation.y=i>5?.1*(i-5):0;}
  for(const x of [-1,3.7])cylinder(landing,x,1,-3,.12,.18,2,0x7c8060,6);
  reeds(landing,1,3.2,7);visitor(landing,-2,.08,3.7,0x8c8e69,'shell','半沉的小船船头旁，螺壳开口里有几根手指。');
  visitor(landing,3,.08,3.7,0x829665,'sprout','渡口外侧的水草里，有片叶子像在伸手。');
  path([[-21,0],[-29,9],[-30,21],[-40,25]],0xa2a481,1.5);path([[17,4],[30,4],[38,13],[48,13]],0xa2a481,1.25);
  for(const [u,v,r]of [[-51,7,6],[-29,34,5],[6,45,8],[48,30,6]]){const p=surveyPoint(u,v);terrain(g,p.x,p.z,r*2,r*1.4,1.7,0x85996c,Math.round(u+v+155));}
 }else{
  // One large terraced excavation, connected to a refinery by a conveyor.
  const pit=place('阶梯露天矿坑',-47,0,.1);
  cylinder(pit,0,.02,0,12,12,.04,0x646f7e,14).scale.z=.74;
  for(let n=0;n<4;n++){const ring=mesh(pit,new T.RingGeometry(5+n*2.1,6.7+n*2.1,14),[0x7e8796,0x8d94a0,0x9da2ab,0xaeb1b7][n],0,.18+n*.35,0);ring.rotation.x=-Math.PI/2;ring.scale.y=.74;}
  const ramp=box(pit,7,.7,4,3,.2,14,0x9ba3ae);ramp.rotation.set(-.07,.5,0);
  for(const [x,z,h]of [[-7,-2,2.5],[-4,-4,3.6],[0,-3,2],[5,-4,1.6]])crystal(pit,x,.08,z,h,0x899ca5);
  visitor(pit,-8,.08,9.5,0x899ca5,'mineral','矿坑左前沿的矿晶旁，有块石头藏着小脚。');
  visitor(pit,8,.08,10.3,0xa4a6ad,'mushroom','矿坑斜坡出口的扁石下，多了一只小手。');
  const gantry=place('重型装载龙门架',-60,26,-.3);
  for(const x of [-6,6]){beam(gantry,[x-1.4,0,0],[x,9,0],.4,0xb9ae83);beam(gantry,[x+1.4,0,0],[x,9,0],.4,0xb9ae83);box(gantry,x,.4,0,4,.8,4,0x8499a3);}
  box(gantry,0,9.2,0,16,.7,2.2,0xc2b78e);box(gantry,-2,8.2,0,2,1.6,2,0x829da3);beam(gantry,[-2,7.4,0],[-2,3.4,0],.035,0x677d88);box(gantry,-2,3.1,0,2,.45,1.5,0x829da3);
  box(gantry,4,1,3,3.4,2,2,0xa4afb2);crate(gantry,1,0,3.5,1.3,0xa4afb2);
  visitor(gantry,2,.06,4.8,0xa4afb2,'machine','龙门架下的装卸箱前，有条缝隙没对齐。');
  visitor(gantry,-5,.06,3.8,0x8499a3,'humanoid','左侧支架脚边，留意一块像膝盖的凸起。');
  const refinery=place('矿石精炼塔',-32,43,.14);
  for(const [x,z,h,r]of [[-4,0,8,1.8],[1,-2,5,2.6],[5,1,3.2,1.5]]){cylinder(refinery,x,h/2,z,r,r,h,0xa6b2b7,10);mesh(refinery,new T.ConeGeometry(r+.2,1.4,10),0xc2c8c6,x,h+.7,z);}
  beam(refinery,[-4,4,0],[1,4,-2],.33,0x8198a4);beam(refinery,[1,2,-2],[5,2,1],.3,0x8198a4);
  box(refinery,0,1.3,2.8,8,2.6,2.4,0x9aa9ae);for(let i=0;i<6;i++)box(refinery,-3+i*1.1,1.5,4.03,.45,1,.06,0x738c99);
  pipeStack(refinery,-4,.05,5,0x8198a4);
  visitor(refinery,-2,.08,5.8,0x8198a4,'wood','精炼塔前的输送管口，圆环边有几根手指。');
  visitor(refinery,3,.08,4.8,0x9aa9ae,'coil','精炼控制柜右侧，盘起的电缆末端像一只手掌。');
  const conveyor=place('斜坡输送带',-37,20,-.4);
  const belt=box(conveyor,0,2.4,0,2.4,.4,24,0x798d99);belt.rotation.x=-.12;
  for(const z of [-9,-3,3,9]){beam(conveyor,[-1.1,0,z],[-1.1,2.4-z*.12,z],.12,0xa4afb2);beam(conveyor,[1.1,0,z],[1.1,2.4-z*.12,z],.12,0xa4afb2);}
  for(let i=0;i<12;i++)box(conveyor,0,2.65-(-11+i*2)*.12,-11+i*2,2.35,.08,.14,0xa4afb2);
  const wreck=place('坠落登陆器',-5,53,-.55);
  const body=new T.Group();body.rotation.set(.2,0,.27);body.position.y=3.3;wreck.add(body);cylinder(body,0,0,0,3.3,2.3,5,0xc3c7c5,8);mesh(body,new T.ConeGeometry(3.3,2,8),0xd5d5cd,0,3.5,0);box(body,0,.7,3.1,2,.9,.1,0x708b9b);
  for(const side of [-1,1]){beam(wreck,[side*2,2,0],[side*6,.3,2],.18,0x8c9fa9);cylinder(wreck,side*6,.15,2,1.2,1.2,.3,0x8c9fa9,6);}
  box(wreck,7,.3,-1,6,.15,3,0x637e91).rotation.y=.6;rock(wreck,-5,4,1.1,0xa4a6ad);
  visitor(wreck,4,.08,4.8,0xc3c7c5,'machine','倾斜登陆器的右支腿旁，一块壳体的边缘像手掌。');
  visitor(wreck,-4,.08,5,0xa4a6ad,'mineral','坠落划痕前的灰色碎块里，有三根并排的突起。');
  const dish=place('深空通信碟',29,46,.3);
  for(const x of [-2,2])beam(dish,[x,0,0],[0,5,0],.35,0x8a9ba3);
  const dishHead=new T.Group();dishHead.position.set(0,5,0);dishHead.rotation.x=-.42;dish.add(dishHead);
  const bowlGeometry=new T.SphereGeometry(5.5,12,5,0,Math.PI*2,Math.PI*2/3,Math.PI/3);bowlGeometry.translate(0,5.5,0);
  const bowl=mesh(dishHead,bowlGeometry,0xc7cece,0,0,0);bowl.material=bowl.material.clone();bowl.material.side=T.DoubleSide;
  beam(dishHead,[0,0,0],[0,7,0],.1,0x8a9ba3);for(const x of [-4,4])beam(dishHead,[x,2,0],[0,6.5,0],.09,0x8a9ba3);
  box(dish,-5,1,3,3,2,2.3,0xa4afb2);barrel(dish,-3,0,4,0xa4afb2);
  visitor(dish,-4,.08,5,0xa4afb2,'machine','巨型通信碟旁的电源箱前，有件设备悄悄伸出了手。');
  visitor(dish,3,.08,3.8,0x8a9ba3,'coil','通信碟支撑架旁的环缆，末端弯折处像人的手肘。');
  const fault=place('玄武岩断层',60,25,-.25);
  for(const [x,z,h,r]of [[-6,-3,4,1.5],[-3,-2,7,1.7],[0,-4,9,2],[3,-2,6,1.7],[6,0,3.5,1.6]]){cylinder(fault,x,h/2,z,r*.8,r,h,0x7e8a99,6);}
  beam(fault,[-3,5,-2],[3,4.8,-2],1.15,0x8f98a4);for(let i=0;i<5;i++)rock(fault,-5+i*2.3,2+Math.sin(i),.65+(.2*i%1),0x8f98a4);
  visitor(fault,-4,.08,4.3,0x8f98a4,'geode','柱状断层左侧的空心落石，洞沿上有一只小手。');
  visitor(fault,4,.08,3.6,0x8f98a4,'mushroom','断层右边的扁平岩块下，有弯曲的手肘。');
  const rail=place('脱轨运输线',57,-8,.22);
  for(const x of [-1.1,1.1])box(rail,x,.11,-1,.12,.18,24,0x899da8);for(let i=0;i<14;i++)box(rail,0,.07,-12+i*1.8,3,.12,.32,0xa5adb4);
  const cart=new T.Group();cart.position.set(3.5,.8,2);cart.rotation.set(.1,.5,.3);rail.add(cart);box(cart,0,0,0,4,1.2,6,0x9caeb5);for(const x of [-1.7,1.7])box(cart,x,.9,0,.22,1.6,5.8,0x9caeb5);for(let i=0;i<4;i++)ball(cart,(i%2?1:-1),1,(i<2?-1:1),.8,0x899ca5);
  for(const [x,z]of [[-3,4],[-1,6],[4,7]])rock(rail,x,z,.8,0x899ca5);
  visitor(rail,-1,.08,7.4,0x899ca5,'mineral','脱轨矿车洒落的矿料里，有一块长了手指。');
  visitor(rail,4,.08,5.6,0x9caeb5,'machine','倾覆矿车的前侧，一块外壳接缝不自然。');
  const fissure=place('晶洞裂隙',-67,-13,-.18);
  box(fissure,0,.03,-1,12,.06,3.3,0x637484).rotation.y=-.35;
  for(const [x,z,h]of [[-5,-1,2.4],[-2,-3,4.5],[2,-2,3.2],[5,0,1.8]])crystal(fissure,x,0,z,h,0x899ca5);
  visitor(fissure,-2,.08,2.9,0x899ca5,'geode','裂隙靠近你的这一侧，空心矿壳底部藏着脚趾。');
  visitor(fissure,4,.08,2.8,0x899ca5,'sprout','裂隙右边有根像晶体的分叉，末端却像手掌。');
  path([[-20,3],[-31,6],[-47,0]],0x8c97a3,2.3);path([[15,8],[33,1],[57,-8]],0x8c97a3,1.8);
  for(const [u,v,w,d,h]of [[-69,44,14,20,3],[49,55,24,8,2.5],[-12,30,13,12,1.5],[40,16,9,18,2],[67,3,10,18,2.4]]){const p=surveyPoint(u,v);terrain(g,p.x,p.z,w,d,h,0x969ba5,Math.round(900+u+v));}
 }
}
