import * as T from './vendor/three.module.js';

export const EXPANSION_LEVELS=[
 {name:'雪地研究站',en:'THE FROST STATION',art:'snow',count:8,weather:'−12°',condition:'晴 · 积雪',sky:0xdce8ed,ground:0xe1e6e0,backdrop:0xd5e0e4,hill:0xc2d2da,note:'这里有 8 种访客，包括冰片与松塔拟态。<br>留意冰缘的小手和鳞片下的脚趾。'},
 {name:'沼泽遗迹',en:'THE SUNKEN RUINS',art:'swamp',count:8,weather:'26°',condition:'薄雾 · 湿地',sky:0xcbd9c7,ground:0x667f69,backdrop:0xa4b9a4,hill:0x95ac8c,note:'这里有 8 种访客，包括卷叶与螺壳拟态。<br>观察卷起的叶缘、螺壳开口和细小的关节。'},
 {name:'月面矿场',en:'THE LUNAR QUARRY',art:'moon',count:8,weather:'06',condition:'扇区 · 静海',sky:0xaaaebb,ground:0x9396a0,backdrop:0x9fa3b0,hill:0x838995,note:'这里有 8 种访客，包括环缆与空心矿壳拟态。<br>电缆末端可能长着手，矿壳洞沿也藏着指头。'}
];

// Shared scene primitives keep every map in the same low-poly visual language.
export function buildExpansion(index,g,targets,k){
 const {box,ball,cylinder,beam,mesh,rock,crate,barrel,label,terrain,grass,pipeStack,rng,alien}=k;
 function pine(x,z,s=1){
  cylinder(g,x,1.1*s,z,.16*s,.25*s,2.2*s,0x84918e,7);
  for(let j=0;j<3;j++){
   const y=(1.6+j*1.15)*s,r=(1.9-j*.4)*s;
   mesh(g,new T.ConeGeometry(r,2.7*s,7),0x76968d,x,y,z);
   mesh(g,new T.ConeGeometry(r*.93,2.4*s,7),0xe0e8e5,x,y+.3*s,z);
  }
 }
 function fungus(x,y,z,s=1,c=0x9da77c){cylinder(g,x,y+.48*s,z,.13*s,.2*s,.96*s,0x94997a,6);ball(g,x,y+1.02*s,z,.85*s,c,[1,.35,.8]);}
 function mangrove(x,z,s=1){
  cylinder(g,x,2*s,z,.32*s,.6*s,4*s,0x7c8060,7);
  for(let j=0;j<5;j++){const a=j*1.26;beam(g,[x,1.5*s,z],[x+Math.cos(a)*1.65*s,.1,z+Math.sin(a)*1.65*s],.17*s,0x7c8060);}
  beam(g,[x,2.7*s,z],[x-1.3*s,4.5*s,z],.2*s,0x7c8060);
  ball(g,x-.8*s,4.8*s,z,2.4*s,0x79916b,[1,.65,1]);ball(g,x+1.3*s,4.2*s,z+.2,1.8*s,0x879a72,[1,.7,1]);
 }
 function crystal(x,y,z,s=1,c=0x899ca5){
  for(const [dx,h,r] of [[-.35,1.1,.3],[.08,1.65,.32],[.45,.8,.23]]){
   const m=mesh(g,new T.CylinderGeometry(0,r*s,h*s,5),c,x+dx*s,y+h*s*.5,z);m.rotation.z=dx*.5;
  }
 }
 if(index===3){
  terrain(g,-16,-2,8,23,1.4,0xdce5e3,31);terrain(g,0,-12,32,5,1.9,0xd8e2e4,32);terrain(g,15.7,4,7,18,1,0xd6e1e2,33);
  // Faceted frozen lake, fissures and broken ice along its near bank.
  cylinder(g,-9,.03,7,5.1,5.5,.12,0x91b7c5,10).scale.set(1,.9,.74);
  for(let i=0;i<6;i++){const b=box(g,-12+i*1.05,.105,6.1+Math.sin(i)*.5,1.2,.02,.045,0xc1dce0);b.rotation.y=i%2?.5:-.7;}
  for(const [x,z,s]of [[-13,9,1],[-11.5,10.2,.8],[-8.8,10.4,.6],[-5,8.8,.9],[-13,4,1.1]])rock(g,x,z,s,0xc3d9df);
  // Raised modular station, insulated roof, windows and entry stairs.
  box(g,-7.5,.25,-5.5,10,.5,7.8,0xb2c6ce);box(g,-7.5,2.6,-5.5,9.2,4.7,7,0xb4c8cc);
  box(g,-7.5,5.02,-5.5,9.8,.24,7.6,0xe2e8e4);box(g,-7.5,1,-1.96,9.1,.22,.08,0x829fa6);
  for(const x of [-10.4,-7.3]){box(g,x,2.9,-1.93,2,1.3,.12,0xf1f0e5);box(g,x,2.9,-1.83,1.8,1.1,.08,0x77959d);box(g,x,2.9,-1.76,.06,1.13,.04,0xdbe3dc);}
  box(g,-4.6,1.7,-1.93,1.35,3,.14,0x829fa6);label(g,'BOREAL / 04',-7.5,4.32,-1.79,4.4,.45,'#dce4de','#5f797c');
  for(let i=0;i<3;i++)box(g,-4.6,.12+i*.13,-.8-i*.35,2,.24,.5,0xc3d2d2);
  for(const [x,z]of [[-9,-5],[-7.8,-6],[-6.6,-4.7]]){cylinder(g,x,5.5,z,.35,.35,.8,0xb4c8cc);box(g,x,5.96,z,.9,.12,.9,0xe2e8e4);}
  // Remote instrument pod and a tall meteorological mast.
  cylinder(g,9,1.6,-5.6,3,3,3.2,0x9eb8b8,10);mesh(g,new T.SphereGeometry(3.15,10,5,0,Math.PI*2,0,Math.PI/2),0xe0e6df,9,3.2,-5.6);
  box(g,9,1.3,-2.59,1.5,2.6,.18,0x78979c);box(g,10.8,2,-3.18,1.2,.8,.12,0x77959d);box(g,10.6,3.22,-2.95,2,.16,1.5,0xe0e6df);cylinder(g,3,4.5,-9,.1,.17,9,0x8a9e9f);
  for(let j=0;j<4;j++)beam(g,[3,5.2+j,-9],[4.4-j*.2,5.2+j,-9],.045,0x8a9e9f);
  box(g,3,3.5,-8.9,.7,1.1,.25,0xafc2c1);crystal(9.8,3.25,-3.4,.6,0xe0e6df);
  for(const [x,z,s]of [[-16,-8,1.2],[-17,1,.85],[15,-9,1.1],[15.7,-2,.85],[14.5,4.6,.85],[-1,-12,.9]])pine(x,z,s);
  // Sled, stacked logs and a shallow core-drilling trench.
  for(const x of [.9,3.1]){box(g,x,.15,7.8,.15,.18,4.3,0x8e9fa0);box(g,x,.55,7.8,.1,.8,2.8,0x9eb0af);}box(g,2,.75,7.8,2.6,.16,3.1,0xa8bbba);
  for(let i=0;i<4;i++){const log=cylinder(g,3.8+i*.38,.27,8.3,.23,.23,1.8,0x969981,7);log.rotation.x=Math.PI/2;}
  box(g,10.7,.03,9,4,.08,3.5,0xb0c4ca);for(const x of [9.1,12.3])box(g,x,.3,9,.6,.6,4,0xdce5e3);
  beam(g,[11,0,8.2],[11,3,8.2],.12,0x859ea5);box(g,11,2.1,8.2,1,.7,.9,0xa3b9bc);cylinder(g,11,.5,8.2,.09,.09,2.5,0x859ea5,6);
  crate(g,7.5,0,9.4,1.15,0xa3b9bc);barrel(g,2,0,-.6,0x9eb8b8);barrel(g,3.1,0,-.6,0x9eb8b8);
  const r=rng(340);for(let i=0;i<18;i++){const x=-17+r()*34,z=-11+r()*23;if(Math.abs(x)<12&&z<2)continue;rock(g,x,z,.18+r()*.3,0xd7e1df);}
  for(let i=0;i<5;i++)grass(g,-15+i*.4,.04,3.2+i*.24,1.2,0x91aeb7);
  alien(g,targets,-8.4,5.16,-4.4,0xb4c8cc,.82,'研究站屋顶的通风筒旁，有件设备的接缝不太齐。',.3,'machine');
  alien(g,targets,-10.1,.12,10.35,0xc3d9df,.85,'冰湖近岸的薄冰之间，有几根小指头扶着扇形冰片。',.2,'iceblade');
  alien(g,targets,14.4,.12,6.1,0xdce5e3,.82,'右侧雪松前的积雪里，有块雪露出了弯曲的小肘。',.2,'mushroom');
  alien(g,targets,-3.65,.1,-1.65,0xb4c8cc,.83,'研究站正面右端，墙脚那块凸起有点像蜷起的膝盖。',.3,'humanoid');
  alien(g,targets,10.55,3.3,-2.9,0xe0e6df,.77,'圆形观测舱的屋檐边，一片白色积冰的裂口里藏着小手。',.3,'iceblade');
  alien(g,targets,4.4,.12,9.45,0x969981,.85,'雪橇旁的木料堆，仔细找从木结边伸出的手指。',.2,'wood');
  alien(g,targets,-14.55,.1,4.4,0x91aeb7,.8,'冰湖左边冻草中的落地松塔，有枚鳞片像一只手掌。',.4,'pinecone');
  rock(g,11.1,10.9,.55,0xb0c4ca);rock(g,12.4,10.3,.6,0xb0c4ca);
  alien(g,targets,11.7,.1,10.75,0xb0c4ca,.85,'钻探坑前沿的小冰砾间，留意贴着地面的小脚。',.2,'mineral');
 }else if(index===4){
  // Connected pools and low islands form a marsh, crossed by two boardwalks.
  box(g,0,.035,1,39,.08,25,0x6f9180);
  for(const [x,z,rx,rz]of [[-8,-4,10,8],[10,-4,7,6],[-12,7,5,5],[7,8,8,5]]){const m=cylinder(g,x,.16,z,rx,rx+.3,.36,0x8c9e71,10);m.scale.z=rz/rx;}
  terrain(g,-16,-8,7,8,1.6,0x83976b,41,.32);terrain(g,14,-10,10,6,1.2,0x899b71,42,.32);
  for(let i=0;i<22;i++)box(g,-1.4,.5,-10+i*1.05,2.2,.15,.91,0xa2a481);
  for(let i=0;i<10;i++)box(g,-1+i*1.1,.5,5.5,.96,.15,2.1,0xa2a481);
  for(let i=0;i<7;i++){cylinder(g,-2.6,.62,-9+i*3,.09,.12,1.35,0x858e6a,6);cylinder(g,-.2,.62,-9+i*3,.09,.12,1.35,0x858e6a,6);}
  // Broken, moss-covered temple: steps, paired columns, partial arch.
  box(g,-7.1,.64,-4.3,8.4,.65,7,0x9da785);box(g,-7.1,1.1,-4.7,7.2,.35,5.5,0xacb293);
  for(let i=0;i<4;i++)box(g,-6.8,.36+i*.17,.5-i*.65,4.2,.24,.65,0x9da785);
  for(const [x,z,h]of [[-10,-6,5],[-4.2,-6,5],[-10,-2.4,3.6],[-4.2,-2.4,2.5]]){
   cylinder(g,x,1.3+h*.5,z,.48,.62,h,0xa6ae8b,7);cylinder(g,x,1.38,z,.75,.75,.24,0x8f9f76,7);box(g,x,1.35+h,z,1.4,.26,1.35,0x9ba880);
  }
  box(g,-7.1,6.4,-6,7.2,.6,1.5,0x9da785);for(let i=0;i<4;i++)ball(g,-10+i*1.9,6.76,-6,.65,0x789366,[1,.35,.85]);
  box(g,-7.1,2.7,-6.2,3.7,3,.65,0x939f79);for(let i=0;i<3;i++)box(g,-8.1+i,2.7,-5.84,.3,1.3,.06,0x7c926c);
  const fallen=cylinder(g,-7,.8,2.1,.53,.62,4,0x9da785,7);fallen.rotation.z=Math.PI/2;fallen.rotation.y=.25;
  // Timber field shelter on stilts, with barrels and a rope bridge landing.
  for(const x of [7,12])for(const z of [-7.7,-3.5])cylinder(g,x,1.4,z,.18,.23,2.8,0x7c8060,7);
  box(g,9.5,2.3,-5.5,6,.25,5.7,0x9b9f7c);box(g,9.5,3.7,-6.2,4.8,2.6,3.7,0x9ba58b);
  box(g,9.5,5.1,-6.1,5.6,.26,4.7,0x728d73);box(g,9.5,3.5,-4.29,1.5,2.3,.12,0x71886a);box(g,11,3.8,-4.25,1,.7,.08,0x637f74);
  label(g,'FIELD / 05',9.5,4.8,-4.2,3.5,.35,'#b5bd9b','#526d56');barrel(g,11.5,2.45,-3.3,0x8c9c82);crate(g,7.5,2.45,-3.4,.9,0x9b9f7c);
  for(let i=0;i<6;i++)box(g,9.4,.45+i*.32,.8-i*.65,2.3,.18,.8,0xa2a481);
  for(const [x,z,s]of [[-15,-7,1.1],[15,-7,1.1],[-14,6,.9],[14.8,4,.8],[-1,-12,1]])mangrove(x,z,s);
  const log=cylinder(g,-11.3,.65,7.5,.55,.65,4.2,0x7c8060,8);log.rotation.z=Math.PI/2;log.rotation.y=-.4;
  for(const [x,z,s]of [[5,9,1.4],[6.5,8.4,.9],[-12,-.2,1.2],[-11,1.2,.7],[13,2,1.1]])fungus(x,.35,z,s);
  const r=rng(450);for(let i=0;i<24;i++){const x=-18+r()*36,z=-11+r()*23;if((x>-12&&x<-2&&z<3)||(x>6&&z<1)||Math.abs(x+1.4)<1.6)continue;grass(g,x,.28,z,1.2+r()*.6,0x829665);}
  for(const [x,z]of [[3,7],[2,8.4],[4.2,9],[10,10.7],[-16,9],[-4,9]]){cylinder(g,x,.13,z,.7,.7,.03,0x8ca779,7);cylinder(g,x+.5,.14,z+.4,.45,.45,.03,0x93ac7c,6);}
  for(const [x,z,s]of [[-6,1.4,.6],[-9,3,.8],[6,11,.7],[8,9,.65],[-12,8.9,.8]])rock(g,x,z,s,0x9da785);
  for(const [x,z]of [[3,9],[3.5,9.1],[4,9.3],[2.8,9.8]])grass(g,x,.35,z,1.2,0x829665);
  fungus(5.8,.35,9.5,.65);fungus(6.7,.35,9.1,.55);
  for(let i=0;i<4;i++)ball(g,-9.8+i*.35,6.85,-5.9,.35,0x789366,[1,1.1,.75]);
  alien(g,targets,-6.6,.48,.55,0x9da785,.84,'遗迹前面的石阶边，有块石头的边缘像三根手指。',.25,'mineral');
  alien(g,targets,-10.6,.35,8.6,0x7c8060,.85,'左前方倒下的树干旁，木结下藏着小脚。',.3,'wood');
  alien(g,targets,3.45,.35,9.5,0x829665,.84,'栈道右前方的湿地里，一片卷叶的边缘被小手握住了。',.2,'curledleaf');
  alien(g,targets,6.3,.35,9.4,0x9da77c,.84,'右前方菌丛中，有一朵菌盖下面伸出了小手。',.25,'mushroom');
  alien(g,targets,10.9,2.46,-2.55,0x8c9c82,.78,'高脚小屋前的露台上，储物桶旁有件不寻常的设备。',.3,'machine');
  alien(g,targets,-4.25,.97,-1.65,0xa6ae8b,.82,'遗迹右边那根断柱底座前，有一道蜷起来的轮廓。',.2,'humanoid');
  alien(g,targets,13.8,.35,5.35,0x7c8060,.85,'右侧红树林的树根之间，螺壳开口伸出了带手指的小手。',.3,'shell');
  alien(g,targets,-9.2,6.73,-5.65,0x789366,.86,'抬头看遗迹横梁上的青苔，其中一丛叶尖不太自然。',.3,'sprout');
 }else{
  // Irregular crater rims and shallow floors, with a winding ore channel.
  terrain(g,-16,-5,8,19,2,0x9296a0,51);terrain(g,15,-9,10,9,2.2,0x8c929f,52);terrain(g,1,-12,19,4,1.6,0x999ca7,53);
  function crater(x,z,r){
   cylinder(g,x,.035,z,r,r,.07,0x777f8b,12);
   for(let j=0;j<12;j++){const a=j*Math.PI/6;const b=ball(g,x+Math.cos(a)*r,.28,z+Math.sin(a)*r,.8+r*.12,0xa4a6ad,[1.3,.55,.9]);b.rotation.y=-a;}
  }
  crater(-11,7,3.8);crater(12.8,8.8,3.1);crater(1,-8,2.3);
  // Habitat and airlock with ribbed conduit to the power station.
  cylinder(g,-8,1.7,-5.3,3.7,3.7,3.4,0xb4b9bd,12);mesh(g,new T.SphereGeometry(3.8,12,6,0,Math.PI*2,0,Math.PI/2),0xc7c9c6,-8,3.4,-5.3);
  box(g,-8,1.55,-1.2,2.7,3.1,2.4,0xa2b0b3);box(g,-8,1.4,.05,1.8,2.8,.15,0x758c96);box(g,-8,1.6,.15,1.1,.55,.06,0x546f80);
  label(g,'SELENE / 06',-8,3,.07,2.8,.35,'#c3cac8','#516774');for(let i=0;i<4;i++)box(g,-8,.09+i*.1,1.9-i*.4,2.8,.18,.45,0xa6b0b5);
  for(let i=0;i<8;i++){const tube=cylinder(g,-3.5+i*.6,.7,-4.5,.66,.66,.5,0xadb7ba,8);tube.rotation.z=Math.PI/2;}
  box(g,4,1.3,-4.5,4,2.6,4,0x9aa9ae);box(g,4,2.69,-4.5,4.4,.18,4.4,0xb7bfbd);for(let i=0;i<5;i++)box(g,3+i*.45,1.5,-2.45,.18,1.3,.08,0x7e929a);
  cylinder(g,5,3.8,-4.5,.1,.16,2.4,0x8a9ba3);ball(g,5,5,-4.5,.75,0xc7c9c6,[1,.25,1]);
  // Excavator on a rail above a mineral trench, with a bucket at the end.
  box(g,10,.04,-2,5,.08,7.5,0x747f8b);for(const x of [7.6,12.4])box(g,x,.25,-2,.24,.4,8,0xa4afb2);
  box(g,10,.65,-4,4.5,.7,2.6,0x829da3);box(g,10,1.65,-4.5,2.1,1.7,1.8,0xc2b78e);box(g,10,1.85,-3.55,1.6,.8,.08,0x667e8a);
  beam(g,[10,1.1,-3.5],[10,5.2,-1.5],.3,0xc2b78e);beam(g,[10,5.2,-1.5],[10,1.3,1.1],.25,0xc2b78e);box(g,10,.85,1.4,1.8,.8,1.3,0x8e9ea4);
  for(let i=0;i<4;i++)box(g,9.4+i*.4,.4,2,.2,.3,.8,0x8e9ea4);
  for(const [x,z,s]of [[8.7,-.2,1.2],[11.5,1.7,.8],[12.1,9.1,.9],[-12,6.7,1.2],[-10,9,.8]])crystal(x,.08,z,s,0x899ca5);
  // Rover, power panels and ore storage, all static like the hidden visitors.
  box(g,1,1,7,3.1,.7,3.7,0xbdc2bd);box(g,1,1.7,6.4,2.4,.8,1.6,0xa7b5b6);box(g,1,1.9,7.23,1.9,.35,.1,0x6b8793);box(g,1.4,1.33,8.6,1.8,.14,1.6,0xbdc2bd);box(g,.8,1.65,8.5,.55,.5,.7,0xbdc2bd);
  for(const x of [-.7,2.7])for(const z of [5.8,8.2]){const wheel=cylinder(g,x,.52,z,.58,.58,.35,0x697f8c,10);wheel.rotation.z=Math.PI/2;}
  beam(g,[1,2,6],[1,3.3,6],.04,0x8299a2);ball(g,1,3.4,6,.22,0xa7b5b6);
  for(let i=0;i<2;i++){box(g,-.7+i*4,.7,1,.13,1.4,.13,0x8b9da6);const p=box(g,-.7+i*4,1.5,1,3.5,.15,2.8,0x637e91);p.rotation.x=.2;for(let j=-1;j<2;j++)box(g,-.7+i*4+j,1.59,1,.03,.03,2.7,0x92a8b4);}
  crate(g,5.9,0,9.1,1.2,0xa4afb2);crate(g,7.3,0,8.4,1,0xa4afb2);pipeStack(g,-3,.05,10.1,0x8c9fa9);
  const r=rng(550);for(let i=0;i<30;i++){const x=-18+r()*36,z=-12+r()*24;if((x>-12&&x<13&&z<3)||Math.abs(x)<4&&z>4)continue;rock(g,x,z,.2+r()*.5,0xa4a6ad);}
  crystal(-10,.05,11.35,.7,0x899ca5);rock(g,-8.7,11.7,.55,0x899ca5);rock(g,12,12.8,.65,0xa4a6ad);rock(g,13.1,12.1,.55,0xa4a6ad);rock(g,12.75,12.75,.44,0xa4a6ad);
  alien(g,targets,-9.4,.1,11.4,0x899ca5,.84,'左前方陨石坑的晶簇旁，空心矿壳的洞沿被一只小手抓着。',.3,'geode');
  alien(g,targets,-6.15,.12,-.4,0xa2b0b3,.8,'居住舱入口右侧，灰蓝色的墙脚有个小小的关节。',.3,'humanoid');
  alien(g,targets,3.1,2.8,-3.4,0xb7bfbd,.82,'能源站的平屋顶上，仪器接缝里像是夹着一只手。',.3,'machine');
  alien(g,targets,10.9,.12,2.2,0x899ca5,.82,'采矿机械铲斗旁，矿晶的分叉有一点异常。',.2,'mineral');
  alien(g,targets,1.7,1.4,8.85,0xbdc2bd,.76,'月球车车尾附近，白色壳体的轮廓不是完全笔直的。',.2,'machine');
  alien(g,targets,12.8,.43,12.8,0xa4a6ad,.84,'右前方陨石坑外缘，扁平的石块下面伸出一只手。',.2,'mushroom');
  alien(g,targets,-2.6,.12,11.4,0x8c9fa9,.83,'前方堆放的管线里，一圈电缆的末端长出了手指。',.2,'coil');
  alien(g,targets,6.6,.12,10.1,0xa4afb2,.85,'右前方矿料箱之间，有件小设备的缝隙没有对齐。',.3,'machine');
 }
}
