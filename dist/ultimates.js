import * as T from './vendor/three.module.js';
import {STAGES,foundation,surveyPoint,FLOOR_HEIGHT,observerPosition} from './stages.js';
import {districtSlots} from './challenge.js';
import {moveCitadelGuest} from './citadel.js';
import {ULTIMATE_PLANS,ultimateSupplySites} from './ultimate-layouts.js';

export const ULTIMATE_LEVELS=[
 {name:'潮汐机库',en:'TIDAL FOUNDRY',art:'tidal',sky:0xcbdcde,ground:0x859da3,backdrop:0x88aeb4,note:'潮汐船坞与海上能源港：两层各 30 位访客。<br>干船坞、潮汐闸门、海藻工坊和浮岛之间都值得搜索。'},
 {name:'终焉天穹',en:'APEX CITADEL',art:'apex',sky:0xd7d5df,ground:0xa99482,backdrop:0xa3a8b8,note:'熔岩、冰封、星环：三层各 30 位访客。<br>前沿与远端都有藏点；切层搜索，最高放大 10 倍。'}
];
const types=['mineral','machine','geode','coil','humanoid','mushroom','iceblade','pinecone','wood','shell','curledleaf','sprout'];
const titles=[
 ['潜艇干船坞','潮汐水闸','锈蚀船肋','深海采样井','海底电缆塔','斜坡修船台','浮筒装配场','集装箱斜桥','船用螺旋桨坊','信标浮标池'],
 ['海藻培养室','盐田结晶池','折翼水上机','悬索观测桥','海浪发电阵','雨水收集塔','风帆仓库','珊瑚样本园','潮汐钟台','应急救生港'],
 ['熔炉浇铸口','黑曜石峡谷','熔岩导流渠','钻探井架','锻锤装配台','耐热陶瓷库','地火压力罐','矿渣分选台','磁轨熔铸车','冷却鳍片场'],
 ['冰封档案库','蓝冰裂谷','冻土样本室','雪橇补给场','低温反应堆','冰钻检修棚','极光天线阵','封存记忆塔','雪晶分析台','融水净化池'],
 ['星环传送门','轨道钟摆','陨石标本园','碎片回收坞','引力透镜台','星图投影井','折叠太阳翼','深空信标阵','返回舱降落坪','天穹总控台']
];

// Each floor has ten authored landmarks and a different connected landscape.
// Hiding positions are surveyed against the existing landmark geometry.
export function buildUltimate(level,g,targets,k,seed=0){
 const {box,ball,cylinder,beam,mesh,rock,crate,barrel,label,grass,alien,rng}=k;
 const plan=ULTIMATE_PLANS[level],stage=STAGES[level],base=foundation(level),floors=[];
 const ring=(d,x,y,z,r,c,rx=0)=>{const m=mesh(d,new T.TorusGeometry(r,.25,5,18),c,x,y,z);m.rotation.x=rx;return m;};
 const pipe=(d,a,b,r,c)=>beam(d,a,b,r,c);
 function landscape(d,style,c){
  const [ground,light,metal,accent]=c;
  switch(style){
   case 0: // Open drydock, pointed submarine and service gantry.
    box(d,0,.1,-4,23,.2,14,metal);for(const x of [-11,11])box(d,x,1.2,-4,.7,2.4,15,light);
    ball(d,0,2,-5,1,accent,[3,2,8]);cylinder(d,0,4,-6,.9,1.2,2,metal);for(const x of [-6,6])pipe(d,[x,0,-8],[x,8,-8],.2,light);pipe(d,[-6,8,-8],[6,8,-8],.25,light);break;
   case 1:
    for(const x of [-8,8])box(d,x,3,-4,3,6,11,light);box(d,0,.15,-4,13,.3,13,0x699ba5);for(let n=0;n<6;n++)box(d,0,1+n*.8,-6,13,.3,.4,metal);ring(d,8,6,-4,1.3,accent);break;
   case 2:
    for(let n=0;n<8;n++){const z=-10+n*1.7;pipe(d,[-7,4,z],[-4,1,z],.22,accent);pipe(d,[-4,1,z],[4,1,z],.22,accent);pipe(d,[4,1,z],[7,4,z],.22,accent);}box(d,0,.6,-4,1,1,15,metal);break;
   case 3:
    cylinder(d,0,.4,-4,8,8,.8,light,12);cylinder(d,0,.85,-4,6.5,6.5,.1,metal,12);for(const x of [-5,5])box(d,x,5,-5,.6,10,.6,accent);pipe(d,[-5,10,-5],[5,10,-5],.3,accent);pipe(d,[0,10,-5],[0,2,-5],.08,metal);break;
   case 4:
    for(let n=0;n<4;n++){const x=-7+n*4.5;box(d,x,1.5,-4,3,3,4,metal);cylinder(d,x,4,-4,1,1,2,light);ring(d,x,5.5,-4,1.6,accent,Math.PI/2);}pipe(d,[-8,2,-8],[8,2,-8],.4,accent);break;
   case 5:
    for(let n=0;n<7;n++)box(d,0,.2+n*.35,3-n*2,18,.4,2,light);for(const x of [-7,7])pipe(d,[x,1,3],[x,4,-10],.2,metal);box(d,0,3,-6,6,2,8,accent);break;
   case 6:
    for(const [x,z]of [[-7,-5],[0,-8],[7,-3]]){cylinder(d,x,2,z,1.8,1.8,4,accent,10).rotation.x=Math.PI/2;for(const q of [-2,2])ring(d,x,2,z+q,1.9,metal);}break;
   case 7:
    for(const [x,z,h]of [[-6,-7,4],[4,-8,6],[7,0,3]]){box(d,x,h/2,z,7,h,4,accent);for(let n=0;n<5;n++)box(d,x-2+n,h/2,z+2.03,.1,h,.1,light);}pipe(d,[-9,3,-4],[7,6,-7],.6,metal);break;
   case 8:
    cylinder(d,0,2,-4,1.4,1.4,4,metal);for(let n=0;n<5;n++){const a=n*1.257;const b=box(d,Math.sin(a)*4,2,-4+Math.cos(a)*4,3,.4,5,accent);b.rotation.y=a;b.rotation.z=.2;}crate(d,-8,0,0,2,light);break;
   case 9:
    cylinder(d,0,.2,-3,10,10,.4,light,12);cylinder(d,0,.45,-3,9,9,.06,0x79a8ad,12);for(const [x,z,h]of [[-6,-4,3],[0,-8,6],[5,-1,4]]){cylinder(d,x,h/2,z,.2,1.1,h,accent);ball(d,x,h,z,.8,light);}break;
   case 10:
    for(const x of [-7,0,7]){box(d,x,.5,-4,4,1,12,light);for(const z of [-8,-4,0]){pipe(d,[x,1,z],[x,4,z],.12,metal);ball(d,x,4,z,1.4,accent,[1,.5,1]);}}break;
   case 11:
    for(let n=0;n<4;n++){box(d,-7+n*4.5,.25,-4,4,.5,12,light);box(d,-7+n*4.5,.54,-4,3.5,.05,11,metal);for(let j=0;j<3;j++)rock(d,-7+n*4.5,-7+j*3,.8,accent);}break;
   case 12:
    box(d,0,2,-4,4,2,13,light);ball(d,0,2,2,1,metal,[2,1,2]);for(const x of [-7,7]){box(d,x,2,-5,10,.3,5,accent).rotation.y=x*.025;box(d,x*.5,.5,-3,1,1,12,metal);}box(d,0,4,-10,.3,4,3,accent);break;
   case 13:
    for(const x of [-10,10]){box(d,x,5,-4,.4,10,.4,light);pipe(d,[x,9,-4],[0,5,-4],.08,metal);}for(let n=0;n<13;n++)box(d,-9+n*1.5,3+Math.abs(n-6)*.15,-4,1.5,.2,4,accent);break;
   case 14:
    for(const x of [-7,0,7]){box(d,x,.5,-4,3,1,11,metal);for(let n=0;n<4;n++)cylinder(d,x,1.8,-8+n*2.4,1.5,1.5,2.3,accent,8).rotation.z=Math.PI/2;}break;
   case 15:
    for(const x of [-5,5]){cylinder(d,x,4,-4,2,3,8,light);cylinder(d,x,8.5,-4,5,1,1,accent);pipe(d,[x,2,-2],[x,2,3],.4,metal);}break;
   case 16:
    for(const [x,z,h]of [[-7,-5,8],[0,-9,11],[7,-3,6]]){pipe(d,[x,0,z],[x,h,z],.15,metal);const s=mesh(d,new T.ConeGeometry(3,h*.8,3),accent,x+1,h*.55,z);s.rotation.z=-.2;}break;
   case 17:
    for(const [x,z,h]of [[-7,-4,4],[0,-8,6],[7,-2,3]]){pipe(d,[x,0,z],[x,h,z],.4,accent);for(const t of [-1,1]){pipe(d,[x,h*.5,z],[x+t*2,h*.8,z],.3,accent);ball(d,x+t*2,h*.8,z,.6,light);}}break;
   case 18:
    cylinder(d,0,1,-4,7,8,2,light,12);ring(d,0,5,-4,4,accent);pipe(d,[0,5,-4],[2,7,-4],.15,metal);pipe(d,[0,5,-4],[-2,5,-4],.15,metal);break;
   case 19:
    for(const x of [-6,6]){ball(d,x,1,-3,1,accent,[2,1,6]);box(d,x,2,-5,3,1,4,light);ring(d,x,2,-1,1,metal,Math.PI/2);}box(d,0,.3,-8,20,.6,2,metal);break;
  }
 }
 for(let floor=0;floor<stage.floors;floor++){
  const f=new T.Group();f.name=plan.names[floor];f.position.y=floor*FLOOR_HEIGHT;f.userData.districts=[];g.add(f);
  floors.push({index:floor,name:f.name,baseY:f.position.y,group:f});
  const c=plan.colors[floor],theme=level===7?floor:floor+2,random=rng(8217+theme*983);
  box(f,base.center.x,-1,base.center.z,stage.width,2,stage.depth,c[0]).rotation.y=base.rotation;
  // Continuous water, lava, ice or orbital trenches connect remote districts.
  const path=[];for(let j=0;j<14;j++){const v=-20+j*(stage.depth-10)/14,u=Math.sin(j*.7+theme)*18;path.push([u,v]);}
  const channel=[0x527e8b,0x69a69b,0x994b35,0x77a7c3,0x777eac][theme];
  for(let j=1;j<path.length;j++){const a=surveyPoint(...path[j-1]),b=surveyPoint(...path[j]),m=a.clone().add(b).multiplyScalar(.5),delta=b.clone().sub(a);box(f,m.x,.03,m.z,6,.06,delta.length()+1,channel).rotation.y=Math.atan2(delta.x,delta.z);}
  for(let j=0;j<plan.stations.length;j++){
   const [u,v]=plan.stations[j],d=new T.Group();d.position.copy(surveyPoint(u,v));d.rotation.y=base.rotation;d.name=titles[theme][j];d.userData.searchDistrict=true;f.add(d);f.userData.districts.push(d);
   const style=level===7?floor*10+j:(floor*7+j+3)%20;
   landscape(d,style,c);
   if(level===8){ // Distinct geology and machinery around the final tower.
    if(floor===0)for(const x of [-9,9]){rock(d,x,-9,2.5,c[3]);cylinder(d,x,2,-10,0,1.7,4,c[2],5);}
    if(floor===1)for(const [x,z,h]of [[-9,-8,6],[7,-10,8]])cylinder(d,x,h/2,z,0,2,h,c[1],5);
    if(floor===2){ring(d,0,8,-11,5,c[1],j*.23);pipe(d,[-6,0,-11],[-6,8,-11],.2,c[2]);pipe(d,[6,0,-11],[6,8,-11],.2,c[2]);}
   }
   label(d,String(floor+1)+'F / '+String(j+1).padStart(2,'0'),-8,1.1,4,2,.5);
   // Six occupied-or-decoy spots in two irregular bands, three aliens each.
   const slots=[new T.Vector3(-7,.08,9),new T.Vector3(0,.08,10),new T.Vector3(7,.08,9),new T.Vector3(-10,.08,14),new T.Vector3(-1,.08,18),new T.Vector3(9,.08,14)];
   if((level===7&&floor===1&&j===2)||(level===8&&floor===2&&j===9))slots[4].set(-5,.08,17);
   if(level===8&&floor===2&&j===4)slots[2].set(-12,.08,9);
   // Visitors will use the landmark's existing geometry, without staging props.
   const selected=districtSlots(seed,floor*10+j);
   for(let n=0;n<3;n++){
    const type=types[(j*3+n+floor*4)%types.length],color=c[1+n],a=alien(f,targets,0,0,0,color,.92,`${floor+1}F ${d.name}：观察碎片间的手指、关节或脚趾。`,0,type);
    a.floor=floor;a.level=level;a.landmark=d.name;a.district=d;a.districtIndex=floor*10+j;a.slots=slots;a.localHome=slots[n].clone();moveCitadelGuest(a,selected[n]);
   }
  }
  // Small terrain follows the full footprint, with clear loot and target lanes.
  const sites=ultimateSupplySites(level,floor);
  const sightEnds=plan.stations.flatMap(([u,v])=>[[-7,9],[0,10],[7,9],[-10,14],[-1,18],[9,14],[-5,17],[-12,9]].map(([x,z])=>[u+x,v-z])).concat(sites);
  const preservesView=(u,v,r,h)=>!sightEnds.some(([x,z])=>{const t=(v+43.57)/(z+43.57);return t>0&&t<1&&Math.abs(u-x*t)<r+1.4&&h>18*(1-t)-.7;});
  for(let j=0;j<470;j++){
   const u=(random()-.5)*(stage.width-10),v=-21+random()*(stage.depth-8);
   if(plan.stations.some(([x,z])=>Math.abs(x-u)<17&&v>z-24&&v<z+15)||sites.some(([x,z])=>Math.hypot(x-u,z-v)<5))continue;
   const p=surveyPoint(u,v),size=j%6===0?1.5+random()*3:.18+random()*.45;
   if(!preservesView(u,v,size,size*1.3))continue;
   if(theme===1&&size<1)grass(f,p.x,.03,p.z,.5+random()*.6,c[3]);else rock(f,p.x,p.z,size,j%3?c[0]:c[3]);
   if(size>2&&theme===3&&preservesView(u,v,2,5))cylinder(f,p.x,2.5,p.z,0,1.8,5,c[1],5);
   if(j%13===0){const q=surveyPoint(u,v);box(f,q.x,.25,q.z,3,.5,1.4,c[2]).rotation.y=base.rotation;}
  }
  for(const u of [-stage.width/2+2,stage.width/2-2])for(let j=0;j<10;j++){const p=surveyPoint(u,-18+j*(stage.depth-12)/10);box(f,p.x,.6,p.z,.5,1.2,.5,c[1]);}
  const lift=new T.Group();lift.position.copy(surveyPoint(0,-7));lift.rotation.y=base.rotation;f.add(lift);for(const x of [-4,4])box(lift,x,3,0,.3,6,.3,c[2]);box(lift,0,6,0,9,.3,2,c[1]);label(lift,String(floor+1).padStart(2,'0')+' / DECK',0,4.8,.2,5,.8);
  f.visible=floor===0;
 }
 g.updateMatrixWorld(true);return floors;
}
