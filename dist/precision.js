import * as T from './vendor/three.module.js';
import {foundation,surveyPoint} from './stages.js';
import {districtSlots} from './challenge.js';
import {moveCitadelGuest} from './citadel.js';

export const PRECISION_LEVEL={name:'寂静靶场',en:'ZERO MARGIN',art:'precision',sky:0xdedbd3,ground:0xb7ad98,backdrop:0xc5c4b7,note:'零失误挑战：2 分钟，12 位访客，12 发子弹，0 次提示。<br>一枪落空即失败。每局随机 2～5 个补给箱；拾取不耗弹药，搜索道具不计提示。'};

export function buildPrecision(g,targets,k,seed=0,natural=false){
 const {box,ball,cylinder,beam,mesh,rock,crate,barrel,label,alien,rng}=k,base=foundation(9);
 box(g,base.center.x,-.7,base.center.z,72,1.4,48,0xb7ad98).rotation.y=base.rotation;
 box(g,base.center.x,-1.55,base.center.z,71,.3,47,0x8a958b).rotation.y=base.rotation;
 const streets=new T.Group();streets.rotation.y=base.rotation;g.add(streets);
 box(streets,0,.03,0,4,.06,45,0xd4c6a7);box(streets,0,.04,-3,68,.08,3,0xd4c6a7);
 for(const x of [-35,35])for(let z=-21;z<24;z+=6){box(streets,x,.35,z,.3,.7,.3,0x788778);box(streets,x,.1,z,1,.2,3,0xc9b98f);}
 const specs=[
  {name:'碎晶回收台',u:-25,v:-8,colors:[0xa3a79b,0xb4a78e,0x91a0a0],types:['mineral','geode','iceblade']},
  {name:'封存机修间',u:-16,v:17,colors:[0x7e9690,0x9aa998,0xb2aa8c],types:['machine','coil','humanoid']},
  {name:'孢子样本庭',u:16,v:17,colors:[0x8b9c75,0xa3a786,0x94aa91],types:['sprout','mushroom','curledleaf']},
  {name:'旧木与贝壳库',u:25,v:-8,colors:[0xac9672,0xa5a184,0xb5ad92],types:['wood','pinecone','shell']}
 ];
 g.userData.districts=[];
 for(const [di,s]of specs.entries()){
  const d=new T.Group();d.name=s.name;d.position.copy(surveyPoint(s.u,s.v));d.rotation.y=base.rotation;d.userData.searchDistrict=true;g.add(d);g.userData.districts.push(d);
  const [c1,c2,c3]=s.colors;
  if(di===0){
   for(const [x,z,h]of [[-5,-2,2.5],[-1,-3,4],[4,-1,2]]){rock(d,x,z,h*.55,c1);cylinder(d,x,h/2,z,0,h*.25,h,c3,5);}
   box(d,0,.8,0,9,.25,2,c2);for(const x of [-3,3])box(d,x,.4,0,.2,.8,1.5,0x73857b);crate(d,6,0,-2,1.5,c2);
  }else if(di===1){
   for(const x of [-5,5])box(d,x,2.5,-2,.22,5,.22,c1);box(d,0,5,-2,11,.25,3,c2);
   for(const [x,h]of [[-3,2.3],[1,3.2],[5,1.4]]){box(d,x,h/2,-1,2,h,2,c1);cylinder(d,x,h+.4,-1,.25,.35,.8,c3);}
   for(const x of [-5,-3]){const coil=mesh(d,new T.TorusGeometry(.7,.16,5,12),c1,x,.4,1.2);coil.rotation.x=Math.PI/2;}
  }else if(di===2){
   for(const x of [-5,0,5]){box(d,x,.35,-1,3,.7,5,c2);for(const z of [-2,0]){cylinder(d,x,1.5,z,.1,.15,2.3,c1,5);ball(d,x,2.6,z,1,c1,[1,.55,1]);ball(d,x+.8,2.1,z,.65,c3);}}
   barrel(d,6,0,-3,c3);
  }else{
   for(const [x,z,w]of [[-4,-2,4],[1,-3,3],[5,0,2]]){box(d,x,.35,z,w,.7,2,c1);for(let n=0;n<4;n++)box(d,x-w/2+n*w/3,.75,z,.1,.1,2,c2);}
   for(const x of [-5,0,5]){const shell=mesh(d,new T.SphereGeometry(1.1,8,4,0,Math.PI*2,0,Math.PI/2),c3,x,.2,-1);shell.rotation.z=.25;}
  }
  label(d,String(di+1).padStart(2,'0')+' / QUARANTINE',0,1.6,-3,4,.5);
  const slots=[[-4,3.8],[0,4.5],[4,3.8],[-6,7],[1,9],[6,7]].map(([x,z])=>new T.Vector3(x,.08,z));
  if(!natural)for(const [n,p]of slots.entries()){rock(d,p.x-1,p.z-.75,.38,s.colors[n%3]);rock(d,p.x+1.1,p.z-.85,.3,s.colors[(n+1)%3]);}
  const selected=districtSlots(seed,di);
  for(let n=0;n<3;n++){const a=alien(g,targets,0,0,0,s.colors[n],.82,`${s.name}：检查同色碎片里的手指或关节。`,0,s.types[n]);a.floor=0;a.level=9;a.landmark=s.name;a.district=d;a.districtIndex=di;a.slots=slots;a.localHome=slots[n].clone();moveCitadelGuest(a,selected[n]);}
 }
 // Compact isolation beacon and low service furniture between all four zones.
 const hub=new T.Group();hub.rotation.y=base.rotation;g.add(hub);
 cylinder(hub,0,.3,-7,4,4,.6,0xc7baa0,10);cylinder(hub,0,2,-7,.5,.9,3.4,0x8b9b8e,6);ball(hub,0,4,-7,1.2,0xc3b68e);
 for(const x of [-7,7]){box(hub,x,.5,-3,2,1,1.4,0x8b9b8e);beam(hub,[x,1,-3],[x,2,-3],.06,0x73857b);}
 const random=rng(91821);
 for(let n=0;n<130;n++){const u=(random()-.5)*68,v=-22+random()*42;if(specs.some(s=>Math.abs(s.u-u)<9&&Math.abs(s.v-v)<12)||Math.abs(u)<11)continue;const p=surveyPoint(u,v);rock(g,p.x,p.z,.15+random()*.25,n%3?0xa9aa95:0x939e8c);}
 g.updateMatrixWorld(true);
}
