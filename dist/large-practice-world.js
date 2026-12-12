import * as T from './vendor/three.module.js';
import {createAlien,SPECIES} from './aliens.js';
import {layoutRandom} from './challenge.js';

export const LARGE_PRACTICE_CONFIG={name:'大型技能试验场',en:'GRAND SKILL LAB',count:72,width:240,depth:180,height:24,wide:true,maxZoom:10,practice:true,largePractice:true,sky:0xdce8e6,ground:0xb3c3b1,note:'240 × 180 米 · 六个不同训练区 · 72 位访客。<br>十种技能各 20 次，T 补满、G 刷新访客。时间和弹药无限，不发奖励；支持定点狙击和第一人称。'};
export const PRACTICE_REGIONS=[
 {name:'高墙攀爬区',label:'01 / CLIMB',x:-78,z:-42,color:0xc4d4c3},
 {name:'连桥屋顶区',label:'02 / ROOFTOPS',x:0,z:-42,color:0xb6d0d2},
 {name:'阶地矿场区',label:'03 / QUARRY',x:78,z:-42,color:0xd8c8aa},
 {name:'集装机库区',label:'04 / HANGARS',x:-78,z:38,color:0xbdc5d4},
 {name:'墙阵穿行区',label:'05 / MAZE',x:0,z:38,color:0xc9bfce},
 {name:'水渠平台区',label:'06 / CANALS',x:78,z:38,color:0xb8d0c5}
];
export function createLargePracticeWorld(seed=1){
 const group=new T.Group(),targets=[],materials=new Map(),sites=PRACTICE_REGIONS.map(()=>[]),regions=PRACTICE_REGIONS.map(r=>({...r}));
 function material(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:1,flatShading:true}));return materials.get(color);}
 function box(x,y,z,w,h,d,color,turn=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);m.rotation.y=turn;m.castShadow=true;m.receiveShadow=true;m.userData.ownedMaterial=true;group.add(m);return m;}
 function site(zone,x,y,z,color){sites[zone].push({position:[x,y,z],color});}
 function sign(text,x,z,color){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#f4f5e7';ctx.fillRect(0,0,512,128);ctx.fillStyle=color;ctx.font='bold 38px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const panel=new T.Mesh(new T.PlaneGeometry(12,3),new T.MeshBasicMaterial({map:texture}));panel.position.set(x,4,z);panel.userData.walkDecoration=true;group.add(panel);box(x-5,2,z,.15,4,.15,0x758b7d);box(x+5,2,z,.15,4,.15,0x758b7d);}
 box(0,-.6,0,240,1.2,180,0xb3c3b1);
 box(0,.02,0,240,.04,9,0xe1e4d5);for(const x of [-39,39])box(x,.025,0,7,.05,180,0xe1e4d5);
 // Six districts have different structures and routes, rather than scaling
 // up empty ground or stamping the same cluster across the larger arena.
 for(const [i,r]of regions.entries()){
  box(r.x,.03,r.z,70,.06,66,r.color);sign(r.label,r.x,r.z+30,'#456c68');
  for(const [dx,dz]of [[-29,-25],[29,-23],[-28,24],[28,22],[-10,24],[12,-25]]){
   const color=i===2?0xad9d7c:0x8ba38b;box(r.x+dx,.65,r.z+dz,2.6,1.3,2.2,color);box(r.x+dx,1.38,r.z+dz,2.8,.16,2.4,0x788f78);site(i,r.x+dx,1.49,r.z+dz,color);
  }
 }
 // 01: straight, rotated, thin and overhanging walls, with stepped descent.
 for(const [j,data]of [[0,[-21,-13,5,0]],[1,[-8,-12,10,.22]],[2,[8,-15,16,0]],[3,[23,-10,21,-.2]]]){
  const [dx,dz,h,angle]=data,x=-78+dx,z=-42+dz;colorWall(j,x,z,h,angle);
  function colorWall(j,x,z,h,angle){const c=[0xa4b8a1,0x96afa8,0xaab5a5,0x9caaa5][j];box(x,h/2,z,9,h,4,c,angle);box(x,h+.2,z,11,.4,6,0x74958d,angle);site(0,x,h+.45,z,c);site(0,x-2,h+.45,z,c);site(0,x+3,0,z+4,c);}
 }
 for(let i=0;i<7;i++){const h=(i+1)*.7;box(-98+i*5,h/2,-27,4.8,h,7,0xacbca2);site(0,-98+i*5,h+.05,-27,0xacbca2);}
 // 02: four roofs joined by raised walkways; broad stairways remain walkable.
 for(const [dx,dz,h,w,d]of [[-22,-15,6,15,14],[16,-14,11,18,16],[-20,13,8,17,13],[17,13,15,16,13]]){
  box(dx,h/2,-42+dz,w,h,d,0x9fb9bf);box(dx,h+.25,-42+dz,w+1,.5,d+1,0x678f9e);
  for(const ox of [-4,1,5])site(1,dx+ox,h+.53,-42+dz+(ox===1?2:-2),0x9fb9bf);
  box(dx,h+.85,-42+dz,2,1.2,2,0xb2c6bc);
 }
 box(-2,8.2,-29,23,.6,4,0x769eaa);box(-20,6.1,-43,4,.3,15,0x769eaa);
 for(let i=0;i<20;i++){const h=(i+1)*.3;box(-22,h/2,-40-i*.5,3,h,.52,0xc4d5d1);}
 // 03: quarry terraces, crystal rubble and broad sloped ramps.
 for(const [j,[dx,dz,w,d,h]]of [[-19,-13,19,20,3],[5,-16,18,17,6],[22,6,16,20,10],[-13,16,23,11,2]].entries()){
  box(78+dx,h/2,-42+dz,w,h,d,0xb4a187);box(78+dx,h+.1,-42+dz,w+.4,.2,d+.4,0xd5c19a);
  for(const ox of [-5,0,5])site(2,78+dx+ox,h+.22,-42+dz,0xb4a187);
  const ramp=box(78+dx,h/2,-42+dz+d/2+5,5,.4,Math.hypot(h,10),0xc9b18b);ramp.rotation.x=Math.atan2(h,10);
 }
 for(let i=0;i<14;i++){const x=51+(i%7)*8,z=-62+Math.floor(i/7)*43,r=1.3+(i%3)*.4,m=new T.Mesh(new T.DodecahedronGeometry(r,0),material(0x9f9a8c));m.position.set(x,r*.65,z);m.rotation.set(.2,i*.8,.1);m.castShadow=true;m.userData.ownedMaterial=true;group.add(m);site(2,x,r*1.7,z,0x9f9a8c);}
 // 04: hangars, an open loading apron, stacked containers and a gantry.
 for(const [dx,dz,w,d,h]of [[-19,-14,20,24,10],[17,-15,20,23,14]]){
  const x=-78+dx,z=38+dz;for(const side of [-1,1])box(x+side*w/2,h/2,z,1,h,d,0x9daebc);box(x,h/2,z-d/2,w,h,1,0x9daebc);box(x,h+.2,z,w+2,.4,d+2,0x6f889d);
  for(const ox of [-6,0,6])site(3,x+ox,h+.45,z,0x9daebc);site(3,x,0,z+6,0x9daebc);
 }
 for(let i=0;i<8;i++){const x=-105+(i%4)*15,z=50+Math.floor(i/4)*10,h=i%3===0?5.6:2.8,c=i%2?0xb6a582:0x809f9c;box(x,h/2,z,11,h,5,c);for(const ox of [-3,3])site(3,x+ox,h+.05,z,c);}
 box(-78,17,43,55,1,1.5,0x677f8b);for(const x of [-104,-52])box(x,8.5,43,1.5,17,1.5,0x677f8b);
 // 05: alternating maze walls, narrow passages and an open central tower.
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const x=-25+col*16,z=16+row*13,h=3+(row+col)%3*2,c=[0xa99bb5,0xb1a7b6,0x979db0][(row+col)%3];box(x,h/2,z,col%2?2:11,h,col%2?10:2,c);site(4,x,h+.05,z,c);if((row+col)%2===0)site(4,x+4,0,z+4,c);
 }
 box(0,9,38,8,18,8,0x9b90a8);box(0,18.25,38,10,.5,10,0x766c8b);site(4,0,18.55,38,0x9b90a8);
 // 06: shallow canals stay solid and traversable; bridges cross each lane.
 for(const dz of [-16,8]){box(78,.07,38+dz,65,.1,7,0x7daeb3);for(const dx of [-23,0,23])box(78+dx,.3,38+dz,6,.5,10,0xa88e6d);}
 for(const [dx,dz,h,w]of [[-21,-26,4,10],[8,-24,7,13],[25,-2,5,10],[-18,0,9,12],[0,23,12,16],[24,24,3,10]]){
  const x=78+dx,z=38+dz;box(x,h/2,z,w,h,9,0x9eb7ad);box(x,h+.15,z,w+1,.3,10,0x739b91);for(const ox of [-3,2])site(5,x+ox,h+.33,z,0x9eb7ad);site(5,x-w/2-1,0,z,0x9eb7ad);
 }
 // Small details line the outer roads, so the enlarged margins are usable.
 for(let x=-108;x<=108;x+=18)for(const z of [-83,83]){box(x,1,z,2,2,2,0x94a98b);box(x,2.15,z,2.8,.3,2.8,0x789572);}
 for(const x of [-115,115])for(let z=-66;z<=66;z+=22){box(x,2.5,z,.25,5,.25,0x6f8581);box(x,5.2,z,1.3,.4,1.3,0xf2e1ae);}
 const random=layoutRandom(seed^0x2da91371),types=Object.keys(SPECIES);
 for(let zone=0;zone<sites.length;zone++){
  const selected=sites[zone].map(s=>({...s,key:random()})).sort((a,b)=>a.key-b.key).slice(0,12);
  for(const s of selected){createAlien(group,targets,...s.position,s.color,.85,regions[zone].name+' · 屋顶、墙顶和地面都可练习。',(random()-.5)*.8,types[targets.length%types.length]);const a=targets.at(-1);a.floor=0;a.practiceRegion=zone;}
 }
 group.userData.walkAccess=true;group.updateMatrixWorld(true);return{group,targets,pickups:[],config:LARGE_PRACTICE_CONFIG,regions,activeFloor:0};
}
