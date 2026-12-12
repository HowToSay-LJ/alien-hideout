import * as T from './vendor/three.module.js';
import {STAGES,foundation,surveyPoint} from './stages.js';
import {districtSlots} from './challenge.js';
import {moveCitadelGuest} from './citadel.js';
import {PRECISION_EXPANSION_PLANS,precisionSupplySites} from './precision-layout.js';

export const PRECISION_EXPANSION_LEVELS=[
 {name:'赤砂断层',en:'RED SAND FAULT',art:'redfault',sky:0xe5d9c5,ground:0xc5ad88,backdrop:0xd3c0a0,note:'零失误 II：2 分钟，18 位访客，18 发子弹，0 次提示。<br>砂岩、提升井和干涸绿洲都藏着访客。每局随机 2～5 箱补给，一枪落空立即失败。'},
 {name:'雾港禁区',en:'SILENT TIDE',art:'fogport',sky:0xcbd9d9,ground:0x9cafa6,backdrop:0x7e9c9d,note:'零失误 III：2 分钟，24 位访客，24 发子弹，0 次提示。<br>沿沉船、冷库、潮汐钟楼和远端船坞搜索。每局仍只有 2～5 箱补给，一枪落空立即失败。'}
];
const types=['mineral','geode','iceblade','machine','coil','humanoid','sprout','mushroom','curledleaf','wood','pinecone','shell'];
export function buildPrecisionExpansion(level,g,targets,k,seed=0,natural=false){
 const {box,ball,cylinder,beam,mesh,rock,crate,barrel,label,grass,alien,rng}=k,plan=PRECISION_EXPANSION_PLANS[level],stage=STAGES[level],base=foundation(level),palette=PRECISION_EXPANSION_LEVELS[level-10];
 box(g,base.center.x,-.7,base.center.z,stage.width,1.4,stage.depth,palette.ground).rotation.y=base.rotation;
 box(g,base.center.x,-1.6,base.center.z,stage.width-1,.4,stage.depth-1,level===10?0x9d9980:0x6e8e87).rotation.y=base.rotation;
 const ring=(d,x,y,z,r,c,rx=0)=>{const m=mesh(d,new T.TorusGeometry(r,.16,5,16),c,x,y,z);m.rotation.x=rx;return m;};
 const ribbon=(points,width,color)=>{for(let n=1;n<points.length;n++){const a=surveyPoint(...points[n-1]),b=surveyPoint(...points[n]),delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);box(g,mid.x,.04,mid.z,width,.08,delta.length()+.2,color).rotation.y=Math.atan2(delta.x,delta.z);}};
 // Continuous fault line versus angular dock channels: two separate plans.
 if(level===10){ribbon([[-7,-23],[-9,-5],[5,9],[3,22],[10,44]],5,0xac8969);ribbon([[-49,11],[-24,8],[1,13],[28,9],[51,11]],2,0xe0c79c);}
 else{ribbon([[-67,-23],[-66,22],[-12,30],[-12,69]],5,0x729a9b);ribbon([[72,25],[36,25],[35,68]],6,0x729a9b);ribbon([[0,-24],[0,20],[24,42],[69,42]],3,0xbec2a8);}
 g.userData.districts=[];
 for(const [di,[u,v]]of plan.stations.entries()){
  const d=new T.Group(),[c1,c2,c3]=plan.colors[di];d.name=plan.names[di];d.position.copy(surveyPoint(u,v));d.rotation.y=base.rotation;d.userData.searchDistrict=true;g.add(d);g.userData.districts.push(d);
  if(level===10){switch(di){
   case 0:
    for(const [x,z,h,w]of [[-6,-3,5,3],[-2,-5,7,4],[3,-4,4,4],[7,-1,3,2]]){cylinder(d,x,h/2,z,w*.65,w,h,c1,5);box(d,x,h*.55,z+.5,w*1.4,.2,w*.8,c2);}
    for(const x of [-4,3])rock(d,x,1,1.3,c3);break;
   case 1:
    for(const x of [-5,5]){box(d,x,3,-2,.4,6,.4,c1);beam(d,[x,0,-4],[x,6,0],.12,c2);}box(d,0,6,-2,11,.4,2,c2);ring(d,0,5,-1,1.4,c3);beam(d,[0,5,-1],[0,1,-1],.07,c3);box(d,0,.4,-1,7,.8,5,c1);crate(d,6,0,1,1.4,c2);break;
   case 2:
    for(const [x,z,h]of [[-6,-3,3],[0,-5,5],[6,-1,2]]){cylinder(d,x,h/2,z,1.8,2.1,h,c1,6);cylinder(d,x,h+.1,z,2,2,.2,c2,6);beam(d,[x,h,-1+z],[x,h,1],.25,c3);}
    for(const x of [-4,4])barrel(d,x,0,2,c2);break;
   case 3:
    box(d,0,.15,-3,18,.3,10,c2);box(d,0,.34,-3,16,.08,8,c3);for(const x of [-9,9])box(d,x,.65,-3,.5,1,11,c1);
    for(const x of [-5,0,5]){box(d,x,.7,-4,2,.6,7,c1);cylinder(d,x,2,-7,0,1,3,c2,5);}break;
   case 4:
    for(const x of [-6,6]){box(d,x,2.8,-2,.25,5.6,.25,c3);beam(d,[x,1,1],[x,4,-5],.15,c2);}box(d,0,4,-3,14,.3,2,c2).rotation.z=.16;
    for(const [x,z,s]of [[-4,-1,2],[1,-3,2.4],[6,1,1.6]])crate(d,x,0,z,s,c1);break;
   case 5:
    cylinder(d,0,.2,-3,8,8,.4,c2,9).scale.z=.6;cylinder(d,0,.43,-3,6.8,6.8,.08,0x999e7c,9).scale.z=.6;
    for(const [x,z,h]of [[-7,-4,3],[5,-5,4],[7,0,2]]){cylinder(d,x,h/2,z,.17,.3,h,c2,6);for(const dx of [-1,1]){beam(d,[x,h*.55,z],[x+dx,h*.9,z],.12,c1);ball(d,x+dx,h*.9,z,.6,c1,[1,.4,1]);}}break;
  }}else{switch(di){
   case 0:
    for(let n=0;n<6;n++){const z=-6+n*1.5;beam(d,[-7,3,z],[-4,.5,z],.18,c1);beam(d,[-4,.5,z],[5,.5,z],.18,c1);beam(d,[5,.5,z],[7,2,z],.18,c1);}box(d,0,.6,-2,1,.8,13,c2);for(const x of [-7,6])rock(d,x,1,1.4,c3);break;
   case 1:
    for(const x of [-7,7]){box(d,x,3,-3,.35,6,.35,c1);beam(d,[x,6,-3],[0,3.5,-3],.06,c3);}for(let n=0;n<9;n++)box(d,-6+n*1.5,2.5,-3,1.4,.2,4,c2);box(d,0,.8,1,8,1.6,2,c1);break;
   case 2:
    for(const [x,z,h]of [[-5,-3,4],[3,-5,5],[6,1,2]]){box(d,x,h/2,z,5,h,4,c1);box(d,x,h+.15,z,5.4,.3,4.4,c2);for(let n=0;n<4;n++)box(d,x-1.8+n*1.2,h/2,z+2.03,.1,h-.2,.1,c3);}
    barrel(d,-7,0,1,c2);break;
   case 3:
    cylinder(d,0,2.3,-3,3,4,4.6,c1,8);ring(d,0,5.2,-3,2.3,c2);beam(d,[0,5.2,-3],[1.3,6.3,-3],.1,c3);beam(d,[0,5.2,-3],[-1.5,5.2,-3],.1,c3);for(const x of [-6,6])box(d,x,.5,0,3,1,3,c2);break;
   case 4:
    ball(d,0,1.5,-2,1,c1,[3,1.5,8]);box(d,0,3,-4,4,2,5,c2);box(d,0,3.3,-1.45,3,1,.1,c3);beam(d,[0,4,-4],[0,7,-4],.12,c3);for(const x of [-6,6])cylinder(d,x,1.1,0,.7,.7,4,c3,8).rotation.x=Math.PI/2;break;
   case 5:
    for(const [x,z,r]of [[-6,-2,2],[0,-5,2.5],[6,0,1.5]]){ring(d,x,r,z,r,c1);cylinder(d,x,r,z,.5,.5,2,c2).rotation.x=Math.PI/2;box(d,x,.25,z,3,.5,2,c3);}beam(d,[-6,.4,1],[6,.4,1],.14,c1);break;
   case 6:
    cylinder(d,0,.2,-2,8,8,.4,c2,10).scale.z=.7;cylinder(d,0,.43,-2,7,7,.05,0x80aaa3,10).scale.z=.7;
    for(const [x,z,h]of [[-5,-4,2],[1,-3,3],[6,0,2]]){rock(d,x,z,1.4,c2);cylinder(d,x,h/2,z,.1,.2,h,c3);ball(d,x,h,z,1.2,c1,[1,.6,1]);}break;
   case 7:
    for(const x of [-6,0,6]){box(d,x,1,-2,.2,2,.2,c3);const panel=box(d,x,2.2,-2,5,.2,7,c1);panel.rotation.x=.28;for(let n=0;n<4;n++)box(d,x-1.5+n,2.35,-2,.03,.05,6.7,c2).rotation.x=.28;}box(d,0,.5,3,9,1,1.5,c2);break;
  }}
  label(d,String(di+1).padStart(2,'0')+' / '+(level===10?'FAULT':'DOCK'),-6,1.4,2,2.7,.45);
  const slots=[[-5,5],[0,6],[5,5],[-7,9],[1,12],[7,9]].map(([x,z])=>new T.Vector3(x,.08,z));
  if(!natural)for(const [n,p]of slots.entries()){rock(d,p.x-1.05,p.z-.8,.4,plan.colors[di][n%3]);rock(d,p.x+1.1,p.z-.9,.3,plan.colors[di][(n+1)%3]);}
  const selected=districtSlots(seed,di);
  for(let n=0;n<3;n++){const a=alien(g,targets,0,0,0,plan.colors[di][n],.82,`${d.name}：留意碎片边缘的手指、脚趾和关节。`,0,types[(di*3+n+(level===11?3:0))%12]);a.floor=0;a.level=level;a.landmark=d.name;a.district=d;a.districtIndex=di;a.slots=slots;a.localHome=slots[n].clone();moveCitadelGuest(a,selected[n]);}
 }
 // Fill the corridors and perimeter while reserving sight lines to every slot.
 const sites=precisionSupplySites(level),ends=plan.stations.flatMap(([u,v])=>[[-5,5],[0,6],[5,5],[-7,9],[1,12],[7,9]].map(([x,z])=>[u+x,v-z])).concat(sites);
 const preservesView=(u,v,r,h)=>!ends.some(([x,z])=>{const t=(v+43.57)/(z+43.57);return t>0&&t<1&&Math.abs(u-x*t)<r+1.4&&h>18*(1-t)-.7;});
 const random=rng(level*19873);
 for(let n=0;n<(level===10?210:310);n++){
  const u=(random()-.5)*(stage.width-7),v=-22+random()*(stage.depth-7),size=n%9===0?1+random()*1.8:.18+random()*.4;
  if(plan.stations.some(([x,z])=>Math.abs(u-x)<11&&v>z-15&&v<z+9)||sites.some(([x,z])=>Math.hypot(u-x,v-z)<3)||!preservesView(u,v,size,size*1.3))continue;
  const p=surveyPoint(u,v);if(level===11&&n%3===0&&size<1)grass(g,p.x,.03,p.z,.6+random(),0x879d79);else rock(g,p.x,p.z,size,level===10?(n%3?0xb69e7c:0x999d88):(n%3?0x92a69b:0xb2b59c));
 }
 for(const u of [-stage.width/2+1.5,stage.width/2-1.5])for(let v=-21;v<stage.depth-27;v+=7){const p=surveyPoint(u,v);box(g,p.x,.4,p.z,.25,.8,.25,level===10?0x9b987d:0x758f87);}
 g.updateMatrixWorld(true);
}
