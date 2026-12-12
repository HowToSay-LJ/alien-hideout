import {districtSlots} from './challenge.js';
import * as T from './vendor/three.module.js';
import {surveyPoint,observerPosition,FLOOR_HEIGHT,foundation} from './stages.js';

export const CITADEL_LEVEL={name:'零号方舟',en:'THE LAST ARK',art:'citadel',sky:0xc7d8d7,ground:0x8c9c92,backdrop:0xb3c4bb,hill:0x849b8d,note:'终极双层区域：下层机械矿城，上层空中生态港。<br>切换楼层逐区搜索，最多放大 10 倍；道具箱散落在两层。'};
export const FLOOR_NAMES=['机械矿城','空中生态港'];

// Two vertically separated decks of one structure, each with its own eight
// authored districts. Cutting away the other deck makes both searchable.
export function buildCitadel(g,targets,k,layoutSeed=0){
 const {box,ball,cylinder,beam,mesh,rock,crate,barrel,label,terrain,grass,pipeStack,alien,rng}=k;
 const floors=[],floorBase=foundation(6),random=rng(67041);
 const stations=[[-65,-12],[-74,28],[-52,68],[0,78],[58,68],[76,24],[62,-13],[0,4]];
 function floorGroup(n){const f=new T.Group();f.position.y=n*FLOOR_HEIGHT;f.name=FLOOR_NAMES[n];g.add(f);return f;}
 function district(parent,name,u,v){const d=new T.Group();d.name=name;d.userData.searchDistrict=true;d.position.copy(surveyPoint(u,v));d.rotation.y=.556;parent.add(d);parent.userData.districts.push(d);return d;}
 function route(parent,points,color,width=3){for(let i=1;i<points.length;i++){const a=surveyPoint(...points[i-1]),b=surveyPoint(...points[i]),delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);const m=box(parent,mid.x,.06,mid.z,width,.12,delta.length(),color);m.rotation.y=Math.atan2(delta.x,delta.z);}}
 function guest(d,x,y,z,color,type,detail){
  const floor=floors.find(f=>f.group===d.parent).index;
  g.updateMatrixWorld(true);const p=d.localToWorld(new T.Vector3(x,y,z)),observer=observerPosition(6,floor),local=floors[floor].group.worldToLocal(p.clone());
  const a=alien(floors[floor].group,targets,local.x,local.y,local.z,color,.92,`${floor+1}F ${d.name}：${detail}`,Math.atan2(observer.x-p.x,observer.z-p.z),type);
  a.floor=floor;a.landmark=d.name;a.district=d;a.localHome=new T.Vector3(x,y,z);
  return a;
 }
 function plant(d,x,z,h=3,c=0x7f9a68){cylinder(d,x,h*.38,z,.12,.22,h*.76,0x8c8c6d,6);ball(d,x,h,z,h*.48,c,[1,1.1,.8]);ball(d,x+.6,h*.8,z+.3,h*.3,c);}
 function crystal(d,x,z,h,c){const m=cylinder(d,x,h/2,z,0,h*.23,h,c,5);m.rotation.z=x*.02;}
 function ring(d,x,y,z,r,c){const m=mesh(d,new T.TorusGeometry(r,.17,5,16),c,x,y,z);m.rotation.x=Math.PI/2;return m;}
 for(let n=0;n<2;n++){
  const f=floorGroup(n);f.userData.districts=[];floors.push({index:n,name:FLOOR_NAMES[n],baseY:n*FLOOR_HEIGHT,group:f});
  box(f,floorBase.center.x,-1.0,floorBase.center.z,190,2,112,n?0xb8c6aa:0x8c9c92).rotation.y=floorBase.rotation;
  box(f,floorBase.center.x,-2.2,floorBase.center.z,190,.4,112,0x627c74).rotation.y=floorBase.rotation;
  for(const u of [-94,94]){const p=surveyPoint(u,31);box(f,p.x,.5,p.z,.6,1,111,n?0xd3d9bb:0xa8b3a0).rotation.y=floorBase.rotation;}
  route(f,[[-87,-20],[-84,26],[-59,75],[0,84],[65,75],[86,28],[84,-20]],n?0xd3cfad:0xb2b9a1,3.5);
  route(f,[[-84,25],[-35,19],[0,4],[37,20],[85,28]],n?0xc6c9a7:0xa6b2a1,3);
  route(f,[[0,-24],[0,4],[-8,43],[0,84]],n?0xd5d2af:0xafb8a4,4);
  // Sparse natural detail fills the corridors between landmarks without
  // manufacturing repeated copies of whole districts.
  for(let i=0;i<220;i++){
   const u=-90+random()*180,v=-21+random()*102;
   if(stations.some(([x,z])=>Math.hypot(u-x,v-z)<16)||Math.abs(u)<6)continue;
   const p=surveyPoint(u,v);if(n){grass(f,p.x,.05,p.z,1+random(),i%3?0x8b9c71:0xa5ad7c);if(i%3===0)plant(f,p.x,p.z,2+random()*2);}
   else rock(f,p.x,p.z,.5+random()*1.8,i%4?0x81948b:0xadaf93);
  }
  // Matching lift housings visually connect the decks. The second floor
  // has its own landing instead of reusing the ground-floor machinery.
  const elevator=district(f,n?'上层升降机出口':'下层升降机入口',-17,-17);
  for(const x of [-3,3])box(elevator,x,4,0,.45,8,.5,0x667e77);
  box(elevator,0,8,0,6.5,.35,2,0xa6b5a0);box(elevator,0,1.3,0,5.5,.25,3,0xbac4ad);
  box(elevator,0,3,-1,4.7,3.2,.3,n?0x9bb6a3:0x7d9690);label(elevator,n?'02 / SKY DECK':'01 / ENGINE DECK',0,6.5,.3,4.5,.65);
 }
 const lower=floors[0].group,upper=floors[1].group;
 // Long, continuous features join the districts instead of leaving a bare
 // enlarged slab between isolated landmarks.
 function zone(parent,points,color){const shape=new T.Shape();points.forEach(([u,v],i)=>{const p=surveyPoint(u,v);i?shape.lineTo(p.x,-p.z):shape.moveTo(p.x,-p.z);});shape.closePath();const m=mesh(parent,new T.ShapeGeometry(shape),color,0,.14,0);m.rotation.x=-Math.PI/2;}
 zone(lower,[[-49,10],[-28,14],[-17,32],[-30,49],[-48,47],[-40,29]],0x879b8d);
 zone(lower,[[10,23],[23,17],[39,28],[38,52],[17,61],[12,42]],0x99aa95);
 zone(upper,[[-42,11],[-26,12],[-18,30],[-31,48],[-45,44],[-35,28]],0x86ad99);
 zone(upper,[[14,16],[33,13],[46,29],[37,47],[20,53],[12,35]],0x9bb888);
 {
  const d=district(lower,'贯穿式矿石沟',-31,29);
  terrain(d,0,0,22,38,3.4,0x83988b,6711);
  for(const [x,z,h]of [[-7,-12,3.5],[-8,1,5],[-6,13,4],[7,-7,2.7],[6,7,4.1]])cylinder(d,x,h/2,z,1.8,2.7,h,0x9eac96,5);
  route(lower,[[-39,8],[-35,23],[-34,45]],0x697f78,3);
  for(const u of [-43,-39]){const a=surveyPoint(u,10,2.4),b=surveyPoint(u+6,47,2.4);beam(lower,a.toArray(),b.toArray(),.4,0xadb59d);}
  for(const v of [12,25,40]){const p=surveyPoint(-40,v);box(lower,p.x,1.1,p.z,3,2.2,1.3,0x7f9788);}
 }
 {
  const d=district(lower,'沉降池与跨渠管桥',25,35);
  cylinder(d,0,.45,0,10,11,.9,0xb3bba3,14);cylinder(d,0,.92,0,9.4,9.4,.08,0x6e9c94,14);
  beam(d,[-11,1,0],[11,1,0],.3,0x607d74);cylinder(d,0,1.7,0,.35,.55,1.4,0x849e90);
  for(const x of [-7,7]){beam(d,[x,1.4,0],[x,1.4,-18],.6,0x91a99a);for(const z of [-7,-15])box(d,x,.5,z,2,1,1,0xacb6a0);}
  for(const [x,z]of [[-11,7],[11,5],[8,-9]])barrel(d,x,0,z,0x7d998c);
 }
 {
  const d=district(lower,'中转维修棚',-15,54);
  for(const x of [-6,6])for(const z of [-4,4])box(d,x,2.8,z,.22,5.6,.22,0x758e81);
  for(let j=0;j<8;j++)box(d,-6+j*1.7,5.6,0,1.4,.16,9,0xa6b599);
  box(d,0,.2,0,14,.4,10,0x9baa94);for(const x of [-4,0,4])crate(d,x,.4,2,1.7,0xb7aa84);
  pipeStack(d,-3,.4,-2,0x839a8c);box(d,5,1.3,-2,2,2,2,0x91a69a);
 }
 {
  const d=district(lower,'配电阶台',33,0);
  for(let j=0;j<3;j++){box(d,j*3,.35+j*.25,-j*2,5,.7,4,0xa3b298);box(d,j*3,1.7+j*.25,-j*2,2,2,2,0x7e988b);for(const x of [-.5,.5])cylinder(d,j*3+x,3+j*.25,-j*2,.17,.25,.6,0xb6c0a7,6);}
  for(const x of [-4,10]){beam(d,[x,0,-6],[x,6,-6],.12,0x91a98e);box(d,x,6,-6,3,.2,.4,0x91a98e);}beam(d,[-4,6,-6],[10,5.5,-6],.03,0x758c79);
 }
 {
  const d=district(upper,'溪流花园与拱桥',-31,28);
  for(const [x,z,s]of [[-7,-12,3],[-9,-3,2.6],[7,3,3],[6,12,2.8]]){rock(d,x,z,s,0xa7b89a);plant(d,x+3.5,z-1,2.4,0x879f6b);}
  for(let j=0;j<9;j++){const x=-6+j*1.5,h=1+Math.sin(j/8*Math.PI)*1.5;box(d,x,h,0,1.6,.22,4,0xc6c4a0);for(const z of [-2,2]){box(d,x,h+.55,z,.1,1.1,.1,0x91a185);if(j)beam(d,[x-1.5,1+Math.sin((j-1)/8*Math.PI)*1.5+1.1,z],[x,h+1.1,z],.07,0x91a185);}}
  for(let j=0;j<12;j++){const x=Math.sin(j)*3;ball(d,x,.3,-14+j*2.5,.7,0xa8ba84,[1,.1,1]);}
 }
 {
  const d=district(upper,'悬台果园',27,29);
  terrain(d,0,0,26,28,2.2,0xa9bc8e,6712);
  for(const [x,z,h]of [[-8,-9,2],[-1,-7,1.5],[7,-2,1.8],[-6,2,1.2],[2,7,1.6],[8,10,1.1]]){box(d,x,h/2,z,5,h,5,0xc0c5a0);plant(d,x,z,2.3+h*.25,0x88a16a);ball(d,x-1,2.3+h*.2,z+.7,.25,0xc7b77f);}
  for(let j=0;j<6;j++)box(d,-10+j,.15+j*.25,10,2,.3,3,0xcbd0ac);
 }
 {
  const d=district(upper,'光能廊架',-25,54);
  for(const x of [-7,0,7]){box(d,x,1.6,0,.2,3.2,.2,0x99ad91);const panel=box(d,x,3.3,0,6,.18,7,0x6b9190);panel.rotation.x=.24;for(let j=-2;j<=2;j++)box(d,x+j,3.42,0,.035,.025,6.8,0xa7bdb0).rotation.x=.24;}
  for(const x of [-5,5]){box(d,x,.4,5,4,.8,2,0xb1be92);for(let j=0;j<4;j++)grass(d,x-1+j*.7,.85,5,1.4,0x86a16b);}
 }
 {
  const d=district(upper,'观景池与样本小径',35,0);
  cylinder(d,0,.2,0,8,8,.4,0xc4cfad,10).scale.z=.7;cylinder(d,0,.44,0,7.3,7.3,.06,0x8bb3a3,10).scale.z=.7;
  for(const [x,z]of [[-8,-3],[8,-3],[5,6]])plant(d,x,z,4.7,0x8ba674);
  for(let j=0;j<7;j++){const a=j*.45;box(d,Math.cos(a)*10,.15,Math.sin(a)*7,2,.3,1.5,0xd0d2ae).rotation.y=-a;}
 }
 // 1F west forecourt: a slanted crusher belt and irregular ore stockpile.
 {
  const d=district(lower,'破碎机料场',-65,-12);
  for(const [x,z,s]of [[-7,-2,3.7],[-3,-4,2.8],[0,-3,3.2],[5,-4,2.1]])rock(d,x,z,s,0x9da28c);
  box(d,4,2.4,0,5,4.8,4,0x8a9a8c);cylinder(d,4,5.3,0,3.2,1.6,1.2,0xb4baa3,6);
  const belt=box(d,-1,2.5,2.5,12,.5,2.1,0x6d827c);belt.rotation.z=.25;
  for(let j=0;j<7;j++)box(d,-6+j*1.6,1.2+j*.25,2.5,.2,.4,2.4,0xa8b59f);
  guest(d,0,-0.01,7,0x9da28c,'mineral','传送带前的矿堆里，矿枝末端像手掌。');
  guest(d,5,.1,6.7,0x8a9a8c,'machine','破碎机脚下，外壳接缝露出了小手。');
  guest(d,-5,.05,6.2,0x9da28c,'geode','中空石块的洞沿有几根手指。');
 }
 // 1F west middle: two steam boilers connected by a looping pipe gallery.
 {
  const d=district(lower,'地热管廊',-74,28);
  for(const x of [-5,4]){cylinder(d,x,3,-2,2.3,2.3,6,0x8faaa0,10);ring(d,x,5.5,-2,2.35,0x607d74);beam(d,[x,3,0],[x,3,4],.6,0x77978d);}
  beam(d,[-5,6,-2],[-5,8,-2],.4,0x77978d);beam(d,[-5,8,-2],[4,8,-2],.4,0x77978d);beam(d,[4,8,-2],[4,6,-2],.4,0x77978d);
  for(let j=0;j<4;j++){const v=mesh(d,new T.TorusGeometry(.65,.12,5,10),0xbfb894,-7+j*4,2,3);}
  pipeStack(d,-3,0,4,0x77978d);
  guest(d,-5,.08,7.5,0x77978d,'coil','地热管线末端，有一段电缆弯成了手肘。');
  guest(d,0,.08,8,0x8faaa0,'humanoid','浅绿色阀门旁边，有道蜷起的膝盖。');
  guest(d,5,.08,7,0x8faaa0,'mushroom','排气帽下藏着一只小手。');
 }
 // 1F northwest: an excavated violet crystal amphitheatre.
 {
  const d=district(lower,'晶体开采厅',-52,68);
  terrain(d,0,-4,25,15,4,0x8a9694,6701);
  for(const [x,z,h]of [[-7,-3,7],[-4,-6,10],[2,-5,8],[6,-1,5],[0,0,4]])crystal(d,x,z,h,0x9d9fae);
  for(let j=0;j<5;j++)box(d,-3+j*1.4,.1,3,1,.2,3,0xb4b6b3);
  guest(d,-5,.08,8,0x9d9fae,'iceblade','紫灰晶片的边缘藏着一只手。');
  guest(d,1,.08,9,0x9d9fae,'geode','晶洞前那块空壳正抓着洞口。');
  guest(d,6,.08,7.5,0x8a9694,'pinecone','细碎石片叠得像松塔，底下却有脚趾。');
 }
 // 1F far side: a single locomotive, two offset wagons and curved rails.
 {
  const d=district(lower,'列车转运站',0,78);
  for(const z of [-1.3,1.3])box(d,0,.2,z,29,.15,.12,0x667e78);
  for(let j=0;j<19;j++)box(d,-14+j*1.55,.12,0,.5,.2,3.7,0x8e927b);
  for(const [x,length]of [[-7,8],[4,7]]){box(d,x,1.4,0,length,1.8,3.5,0xb3a78d);for(const q of [-2.2,2.2])for(const z of [-1.8,1.8]){const wh=cylinder(d,x+q,.6,z,.65,.65,.3,0x62786f,8);wh.rotation.x=Math.PI/2;}}
  box(d,11,2.4,0,4,4.2,3.8,0x79968c);box(d,11,3.2,1.94,3.2,1.3,.1,0xa7c4ba);cylinder(d,8.6,3.4,0,.5,.7,2.3,0x7f9184);
  guest(d,-7,.08,5,0xb3a78d,'wood','货车旁的旧木垫块，木纹下露着脚趾。');
  guest(d,0,.08,5.5,0x8e927b,'shell','铁轨边的盘形零件，开口里有手。');
  guest(d,9,.08,5,0x79968c,'machine','车头前的一块外壳边缘有错位接缝。');
 }
 // 1F northeast: a rectangular cooling reservoir with a spillway.
 {
  const d=district(lower,'冷却水库',58,68);
  box(d,0,.12,0,21,.25,15,0x719e9e);for(const x of [-11,11])box(d,x,.7,0,.8,1.4,16,0xabb8a8);box(d,0,.7,-8,22,1.4,.7,0xabb8a8);
  for(let i=0;i<4;i++)box(d,-7+i*4,.3,1,2.5,.5,9,0x9caf9c);
  for(const x of [-6,5]){cylinder(d,x,4,-7,2.3,2.8,8,0xa3b9b0,10);beam(d,[x,3,-4],[x,.5,1],.55,0x77948b);}
  guest(d,-7,.08,9,0x77948b,'curledleaf','出水口卷起的衬片里，有个小关节。');
  guest(d,0,.08,9.7,0xa3b9b0,'iceblade','浅灰色冷凝片的缺口里露着手指。');
  guest(d,7,.08,9,0x9caf9c,'sprout','水库边的苔藓分叉像三根手指。');
 }
 // 1F east middle: a broken assembly line with three different robot arms.
 {
  const d=district(lower,'废弃装配线',76,24);
  box(d,0,1,0,19,1,3,0x748f84);for(let j=0;j<12;j++){const roller=cylinder(d,-8+j*1.5,1.6,0,.2,.2,2.8,0xaab9a7,7);roller.rotation.x=Math.PI/2;}
  for(const [x,h,reach]of [[-6,5,2],[0,7,-2],[6,4,3]]){cylinder(d,x,1,-4,1.1,1.5,2,0xb2ad8e);beam(d,[x,2,-4],[x,h,-3],.35,0xb2ad8e);beam(d,[x,h,-3],[x+reach,h-2,.5],.3,0xb2ad8e);box(d,x+reach,h-2,.5,1.3,.35,1.5,0x778a7f);}
  guest(d,-7,.08,5.5,0xb2ad8e,'humanoid','机械臂底座旁，有块零件抱着膝盖。');
  guest(d,0,.08,6.5,0x748f84,'coil','散开的环缆末端长出了小指头。');
  guest(d,7,.08,5.5,0xaab9a7,'mineral','灰绿金属碎料里，三根突起排列得太整齐。');
 }
 // 1F east apron: low cargo ramps, an open gantry and scattered pallets.
 {
  const d=district(lower,'地下货运坞',62,-13);
  for(let j=0;j<4;j++)box(d,0,.15+j*.25,-j*1.4,17,.3,1.8,0xa5b09b);
  for(const x of [-8,8])box(d,x,5,-3,.5,10,.5,0x8fa598);box(d,0,10,-3,17,.5,1,0xb8bd9e);beam(d,[-2,10,-3],[-2,4,-3],.05,0x687f76);
  for(const [x,z,s]of [[-5,0,2.4],[-2,-2,1.7],[5,-1,2.8],[4,2,1.6]])crate(d,x,0,z,s,0xad9e7d);
  guest(d,-5,.08,7,0xad9e7d,'wood','木托盘外缘有一块长着脚趾的木结。');
  guest(d,0,.08,8,0xad9e7d,'pinecone','包装碎屑叠成的小堆里藏着手掌。');
  guest(d,6,.08,6.5,0x8fa598,'shell','吊机旁盘起的零件，开口伸出了一只手。');
 }
 // 1F centre: radial service trenches and a dismantled turbine.
 {
  const d=district(lower,'涡轮维修坪',0,4);
  cylinder(d,0,.2,0,11,11,.4,0xa7b09a,12);ring(d,0,.5,0,7,0x6d8980);
  const rotor=cylinder(d,0,3,-2,2.6,2.6,7,0x8ca69b,10);rotor.rotation.z=Math.PI/2;
  for(let j=0;j<8;j++){const a=j*Math.PI/4;box(d,Math.cos(a)*4,.5,Math.sin(a)*4,1,.2,2.4,0xc0bc9b).rotation.y=-a;}
  barrel(d,-5,0,2,0x879b88);pipeStack(d,4,0,1,0x7d9588);
  guest(d,-5,.08,7.5,0x879b88,'mushroom','工具桶旁的扁盖下面，有一只手。');
  guest(d,0,.08,9,0x7d9588,'curledleaf','卷起的密封片里藏着关节。');
  guest(d,6,.08,7,0x879b88,'sprout','维修坪边的绿色杂草有手指一样的叶尖。');
 }
 // 2F southwest: an open greenhouse with a segmented roof frame.
 {
  const d=district(upper,'悬空温室',-64,-12);
  for(const x of [-9,9])for(const z of [-5,4])box(d,x,3.5,z,.16,7,.16,0xb8c9ab);
  for(let i=0;i<6;i++){const z=-5+i*1.9;beam(d,[-9,7,z],[0,10,z],.12,0xb8c9ab);beam(d,[0,10,z],[9,7,z],.12,0xb8c9ab);}
  for(const x of [-6,0,6]){box(d,x,.5,0,3,1,9,0xa2ac83);for(const z of [-3,0,3])plant(d,x,z,2.2,0x879e67);}
  guest(d,-6,.08,7,0x879e67,'sprout','温室门口的叶尖，有一片分成了三根手指。');
  guest(d,0,.08,7.7,0xa2ac83,'pinecone','种子堆里的松塔，底部露着脚趾。');
  guest(d,6,.08,7,0x879e67,'curledleaf','卷叶的内侧有一只握住叶脉的小手。');
 }
 // 2F west: terraced water gardens descending toward the observation edge.
 {
  const d=district(upper,'水培梯田',-76,28);
  for(let j=0;j<4;j++){box(d,0,.3+j*.7,-j*3,20-j*2,.6+j*1.4,2.8,0xb4bea0);box(d,0,.65+j*1.4,-j*3,18-j*2,.08,2,0x83b2a1);for(const x of [-6,-2,2,6]){grass(d,x,.8+j*1.4,-j*3,1.5,0x8b9c68);}}
  guest(d,-7,.08,5,0x8b9c68,'wood','最下一级水槽旁的木结，枝杈像手指。');
  guest(d,0,.08,6,0x83b2a1,'shell','水边浅绿的螺壳，开口里露出小手。');
  guest(d,7,.08,5,0xb4bea0,'mushroom','梯田前的扁石下面，有个弯起的手肘。');
 }
 // 2F northwest: asymmetrical wind towers on a raised grassy ridge.
 {
  const d=district(upper,'风力脊线',-52,70);
  terrain(d,0,-3,27,17,3.1,0xa9ba8f,6702);
  for(const [x,z,h]of [[-8,-4,12],[0,-7,16],[8,-3,10]]){cylinder(d,x,h/2,z,.16,.5,h,0xc5d2bb,7);ball(d,x,h,z,.6,0xa0b3a2);for(let j=0;j<3;j++){const a=j*2.094;beam(d,[x,h,z+.3],[x+Math.sin(a)*4.5,h+Math.cos(a)*4.5,z+.3],.17,0xd9ddc0);}}
  guest(d,-6,.08,7,0xc5d2bb,'iceblade','风塔脚下的薄片，有手指扶着边缘。');
  guest(d,0,.08,8,0xa0b3a2,'machine','检修箱旁边的一块外壳接缝错了位。');
  guest(d,6,.08,7,0xa9ba8f,'mineral','山脊碎石里有三根像手指的分叉。');
 }
 // 2F far side: a single wide landing platform and winged shuttle.
 {
  const d=district(upper,'星际停机坪',0,78);
  cylinder(d,0,.2,0,17,17,.4,0xa6b8a8,12);ring(d,0,.5,0,12,0xd9d6b6);
  box(d,0,2,0,5,3,12,0xc2ccbb);box(d,0,3.2,2,4,1.1,5,0x86a9a5);
  for(const side of [-1,1]){const wing=box(d,side*6,1.5,-1,10,.45,5,0xb2c1ad);wing.rotation.y=side*.2;cylinder(d,side*7,1.3,-4,1.1,1.3,2.6,0x8caaa0,8).rotation.x=Math.PI/2;beam(d,[side*2,1,-3],[side*3,.3,-3],.2,0x6f8d80);}
  guest(d,-8,.08,10,0xc2ccbb,'humanoid','飞船左侧的浅灰碎料里，有道蜷起的膝盖。');
  guest(d,0,.08,12.5,0x8caaa0,'coil','坪前充电线的末端长出了手。');
  guest(d,8,.08,10,0xb2c1ad,'geode','右侧空心隔热壳的洞口，被小手抓住了。');
 }
 // 2F northeast: round basins, a stepped spillway and floating leaf beds.
 {
  const d=district(upper,'云端蓄水庭',57,68);
  for(const [x,z,r,h]of [[-5,-3,6,2],[6,0,5,1]]){cylinder(d,x,h/2,z,r,r,h,0xb9c8a9,12);cylinder(d,x,h+.03,z,r-.5,r-.5,.08,0x80aca2,12);}
  for(let i=0;i<6;i++)box(d,-1+i*.8,1.8-i*.25,3+i*.7,2,.3,1,0xc8d1b3);
  for(const [x,z]of [[-7,-3],[-3,-1],[5,-1],[7,1]])ball(d,x,2.1,z,.9,0x8d9d6a,[1,.1,1]);
  guest(d,-7,.08,8,0x80aca2,'shell','水池外的螺壳开口里，藏着手指。');
  guest(d,0,.08,9,0x8d9d6a,'curledleaf','折起的荷叶边缘有个小关节。');
  guest(d,7,.08,8,0xb9c8a9,'iceblade','浅色水垢薄片的缺口里露着手掌。');
 }
 // 2F east: a forest of differently shaped antennae and cable junctions.
 {
  const d=district(upper,'天线森林',75,26);
  for(const [x,z,h]of [[-7,-3,9],[-1,-6,13],[6,-2,8]]){cylinder(d,x,h/2,z,.12,.3,h,0x9eb5a6,7);for(let j=0;j<4;j++)box(d,x,h-1-j*1.2,z,6-j*.9,.08,.12,0xd4d8bc);box(d,x,1.1,z,2,2.2,1.7,0x89a49a);}
  const dish=mesh(d,new T.SphereGeometry(3,10,5,0,Math.PI*2,0,Math.PI/3),0xcbd4bd,2,5,0);dish.rotation.x=.6;
  for(let j=0;j<4;j++)ring(d,-5+j*3,.2,3,.65,0x7e9b8e);
  guest(d,-6,.08,7,0x89a49a,'machine','天线底座旁，有个外壳边缘伸着手。');
  guest(d,0,.08,8,0x7e9b8e,'coil','成圈的缆线里，有个带手指的末端。');
  guest(d,6,.08,7,0x9eb5a6,'wood','灰绿支撑杆旁，木纹状凸起露出脚趾。');
 }
 // 2F southeast: staggered seed vaults and octagonal sample drums.
 {
  const d=district(upper,'生态样本仓',62,-14);
  for(const [x,z,h]of [[-6,-3,5],[0,-6,7],[6,-1,4]]){cylinder(d,x,h/2,z,2.2,2.2,h,0xb7b69a,8);cylinder(d,x,h,z,2.5,2.5,.3,0x809c8c,8);box(d,x,h*.5,z+2.1,1.2,h*.55,.08,0x91b2a3);}
  for(const x of [-4,0,4]){box(d,x,.4,3,2,.8,1.5,0xa89b7d);plant(d,x,3,1.5,0x849b6b);}
  guest(d,-5,.08,7,0xb7b69a,'pinecone','样本罐旁的种子堆，鳞片下面有脚趾。');
  guest(d,0,.08,8,0x849b6b,'sprout','育苗盒外的一片叶子分出了小手。');
  guest(d,6,.08,7,0xb7b69a,'mushroom','圆罐旁的扁盖下面，有只弯起的手。');
 }
 // 2F centre: terraced observatory, tilted optical tube and orbital sculpture.
 {
  const d=district(upper,'天穹观测台',0,4);
  for(let j=0;j<3;j++)cylinder(d,0,.3+j*.5,-2,10-j*2,10-j*2,.6,0xc4cbb0,12);
  cylinder(d,0,3,-3,1.2,1.6,4,0x8ca99a,8);const tube=cylinder(d,0,5,-2,1,1.2,6,0xa5b9ad,10);tube.rotation.x=.8;
  const orbit=mesh(d,new T.TorusGeometry(4,.2,6,20),0xc0b88f,-6,5,-4);orbit.rotation.set(.5,.8,.1);ball(d,-6,5,-4,1.1,0x91ab9b);
  guest(d,-6,.08,8,0xc4cbb0,'geode','观测台前的空心石壳，被几根手指抓着。');
  guest(d,0,.08,10,0xa5b9ad,'humanoid','镜筒运输架旁，有个蜷缩的人形轮廓。');
  guest(d,6,.08,8,0xc0b88f,'mineral','金色仪器碎片里，分叉像三根手指。');
 }
 // Keep the seeded slot indices; prepareHiding maps them onto surveyed terrain.
 const districts=[...new Set(targets.map(a=>a.district))];
 for(const [di,d]of districts.entries()){
  const guests=targets.filter(a=>a.district===d),front=Math.max(...guests.map(a=>a.localHome.z));
  const slots=[...guests.map(a=>a.localHome.clone()),new T.Vector3(-9,.08,front+4),new T.Vector3(-1,.08,front+7),new T.Vector3(8,.08,front+4)];
  if(d.name==='晶体开采厅'){slots[4].set(-13,.08,8);slots[5].set(11,.08,6);}
  if(d.name==='天穹观测台')slots[4].x=-4;
  d.userData.hideSlots=slots;
  const selected=districtSlots(layoutSeed,di);
  for(const [j,a]of guests.entries()){
   a.districtIndex=di;a.slot=selected[j];a.slots=slots;
   moveCitadelGuest(a,selected[j]);
   if(layoutSeed)a.hint=(a.floor+1)+'F '+d.name+'：留意普通碎片之间的异样轮廓。';
  }
 }
 // Long support piers descend from the upper deck; they are outside target
 // districts and make its height apparent when looking over the railing.
 for(const [u,v]of [[-90,-20],[90,-20],[-90,82],[90,82]]){const p=surveyPoint(u,v);box(upper,p.x,-16,p.z,3,32,3,0x728d81);}
 lower.visible=true;upper.visible=false;g.updateMatrixWorld(true);return floors;
}

export function setWorldFloor(world,index){
 if(!world.floors)return;
 world.activeFloor=Number.isInteger(index)?Math.max(0,Math.min(world.floors.length-1,index)):0;for(const f of world.floors)f.group.visible=f.index===world.activeFloor;
 world.group.updateMatrixWorld(true);
}

export function moveCitadelGuest(a,slot){
 a.district.updateWorldMatrix(true,false);
 const p=a.district.localToWorld(a.slots[slot].clone()),observer=observerPosition(a.level??6,a.floor);
 a.group.position.copy(a.group.parent.worldToLocal(p.clone()));a.originY=a.group.position.y;
 a.group.rotation.y=Math.atan2(observer.x-p.x,observer.z-p.z);a.slot=slot;
 const color=a.district.userData.hideColors?.[slot];if(color!==undefined){a.color.set(color);a.skin.color.set(color);}
 a.group.updateMatrixWorld(true);
}
