import * as T from './vendor/three.module.js';
import {trials,insideChamber,keyCount,markNames} from './puzzle-keys.js';
import {activeRoute} from './puzzle-paths.js';
import {createAlien} from './aliens.js';
import {box,part,round,clearModels} from './gold-models.js';
import {solved,rooms,nextRoom,random,shuffle,symbols,directions} from './puzzle-state.js';

const TAU=2*Math.PI;
const colors=[
 // sky, stone, floor, foliage, accent, wall, underside
 [0xc3e4db,0xc2b597,0x9abb88,0x48875d,0xffcf58,0x586e69,0x596d69],
 [0xb8def4,0xa1becf,0x86c4ba,0x287978,0x69f6f8,0x42708d,0x455678],
 [0xd5cff3,0xada5d2,0x8889ad,0x6559a8,0xffc16e,0x504876,0x4d4277],
 [0xf5dab9,0xd4a786,0xc99f80,0xb46141,0xffc942,0x774c4c,0x825755],
 [0xd2e3f8,0xbbcfd6,0xafc2cc,0x5985a8,0xa9ffdc,0x546884,0x4e6d84],
 [0xf0c7dd,0xcb9f9e,0xb3b79a,0xab6284,0xffeb77,0x744e65,0x815a70]
];
const gold=0xf4bd52,cream=0xffebae,ink=0x29414b,metal=0x4e6c75,mint=0x46f9bc,blue=0x39c9fb,red=0xe04c44;
const chimeColors=[0xff796e,0x71dacd,0xf2ba4d,0xa68ce4];
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function ball(g,c,x,y,z,r,e=0){return part(g,new T.IcosahedronGeometry(r,1),c,x,y,z,e);}
function hoop(g,c,x,y,z,r,w=.07,flat=false,e=.25){
 const m=part(g,new T.TorusGeometry(r,w,6,32),c,x,y,z,e);if(flat)m.rotation.x=Math.PI/2;return m;
}
function line(g,c,x1,z1,x2,z2,y,w=.14,e=0){
 const m=box(g,c,(x1+x2)/2,y,(z1+z2)/2,Math.hypot(x2-x1,z2-z1),w,w,e);
 m.rotation.y=-Math.atan2(z2-z1,x2-x1);return m;
}
function gem(g,c,x,y,z,r=.52){
 const m=part(g,new T.OctahedronGeometry(r),c,x,y,z,.36);m.scale.y=1.47;return m;
}
function shade(g,x,z,r=1){
 const m=round(g,0x233946,x,.037,z,r,r,.02,16);
 m.material.transparent=true;m.material.opacity=.16;m.material.depthWrite=false;return m;
}
function icon(g,i,c,bg){
 if(i===0){
  ball(g,c,0,0,0,.34,.4).scale.z=.4;
  for(let j=0;j<8;j++){const a=j*TAU/8;box(g,c,.51*Math.sin(a),.51*Math.cos(a),0,.105,.25,.09,.42).rotation.z=-a;}
 }else if(i===1){
  ball(g,c,0,0,0,.52,.42).scale.z=.21;
  ball(g,bg,.21,.15,.075,.46).scale.z=.18;
 }else for(let j=0;j<2;j++){const a=gem(g,c,0,0,0,.37);a.scale.set(.55,1.83,.47);a.rotation.z=j*Math.PI/2;}
}
function pedestal(g,c,r=.94){
 shade(g,0,0,r*1.24);
 round(g,ink,0,.17,0,r,r*1.13,.32,8);
 round(g,c,0,.36,0,r*.92,r,.14,8,.16);
 round(g,metal,0,.52,0,r*.86,r*.85,.24,8);
}
function tree(parent,x,z,tone,r,variant){
 const g=group(parent,x,0,z);g.scale.setScalar(r);
 shade(g,0,0,1.35);round(g,0x754e38,0,1,0,.16,.31,2.1,7);
 if(variant)for(let j=0;j<3;j++)round(g,j===1?0x528969:tone,0,2+j*.87,0,.06,1.46-j*.25,2.4,8);
 else for(const [dx,y,dz,a] of [[-.56,2.2,-.2,1.16],[.65,2.55,.29,1.01],[.06,3.23,-.1,1.17]]){
  const m=part(g,new T.DodecahedronGeometry(a),tone,dx,y,dz);
  m.material.color.offsetHSL(0,.02,(y-2)*.09);
 }
}
function lantern(g,x,z){
 box(g,ink,x,.72,z,.16,1.44,.16);
 box(g,gold,x,1.35,z,.61,.14,.61);
 box(g,0xffdf82,x,1.73,z,.48,.66,.48,.56);
 round(g,ink,x,2.18,z,.07,.66,.39,4).rotation.y=Math.PI/4;
}
function doorway(g,c,on,side){
 const glow=on?c:0x64747b;
 box(g,ink,0,2.23,0,3.3,4.46,.68);
 box(g,on?0x184752:0x404d57,0,2,.42,2.75,4.02,.18);
 for(let j=0;j<6;j++)box(g,on?0x3d8b90:0x53616b,-1.11+.445*j,2,.54,.39,3.84,.13,on?.23:0);
 for(const d of [-1,1]){
  box(g,metal,1.66*d,2,.16,.52,4.1,1.18);
  for(const y of [.34,3.82])box(g,glow,1.66*d,y,.21,.72,.34,1.33,.12);
  box(g,glow,1.32*d,2,.71,.11,3.76,.1,on?.72:0);
  const roof=box(g,ink,d*1.03,4.65,.15,2.57,.35,1.64);
  roof.rotation.z=-d*.42;
  box(g,glow,d*1.03,4.58,1.02,2.57,.14,.14,.28).rotation.z=-d*.42;
 }
 box(g,metal,0,4.1,.25,4.1,.31,1.4);
 const crest=group(g,0,2.17,.81);
 hoop(crest,glow,0,0,0,.94,.096,false,on?.48:.04);
 if(on)icon(crest,side?1:2,cream,0x184752);
 else{hoop(crest,gold,0,.18,0,.32,.085);box(crest,gold,0,-.15,.08,.79,.6,.22);box(crest,ink,0,-.16,.21,.12,.31,.05);}
 for(let i=0;i<2;i++)box(g,i===0?metal:ink,0,.12+i*.16,1.52-i*.46,3.77-i*.25,.23,.93);
}
function plaque(g){
 pedestal(g,gold,.96);
 box(g,ink,0,1.38,0,1.8,1.65,.54);
 box(g,gold,0,1.38,.3,1.64,1.47,.11);
 box(g,0x395761,0,1.38,.37,1.48,1.32,.09);
 for(let i=0;i<3;i++)box(g,cream,0,1.75-i*.34,.44,1.03-i*.15,.08,.07,.42);
 gem(g,gold,0,2.37,0,.22);
}
function runePlate(g,i,on,isTarget=false){
 const c=on?mint:[gold,blue,0xcb89ff][i];
 pedestal(g,c,.86);
 box(g,ink,0,1.18,0,.32,1.32,.32);
 const disc=group(g,0,2.03,0);disc.rotation.x=-.23;
 round(disc,ink,0,0,0,1.16,1.19,.38,32).rotation.x=Math.PI/2;
 hoop(disc,c,0,0,.23,1.08,.1);
 if(isTarget)hoop(disc,c,0,0,.24,.81,.042);
 icon(group(disc,0,0,.32),i,c,ink);
}
function column(g,x,z,h,c,accent){
 box(g,c,x,h/2,z,.99,h,.99);
 for(const y of [.32,h-.25])box(g,ink,x,y,z,1.4,.46,1.4);
 box(g,accent,x,h-.55,z,1.15,.13,1.15,.24);
}
function mirrorRay(g,path,stop){
 for(let j=0;j<=stop;j++){
  const [x,z]=path[j],[a,b]=path[j+1];
  line(g,0xffdf72,x,z,a,b,1.21,.105,.92);
  line(g,0xfff9de,x,z,a,b,1.24,.044,1.1);
 }
}
// The visitor reuses the game's humanoid model. The eyes and antenna stay visible at map scale.
function visitorModel(g,variant){
 const color=[0x99ee42,0x5aefbf,0xffae56,0xc999ff][variant%4];
 const alien=createAlien(g,[],0,.14,0,color,1.96,'解谜访客');
 const a=alien.group;
 a.rotation.x=-.13;
 alien.skin.emissive.set(color);alien.skin.emissiveIntensity=.1;
 for(const eye of alien.eyeMeshes){
   eye.material=new T.MeshStandardMaterial({color:0x142b38,roughness:.3});
   eye.scale.set(.12,.154,.07);
   eye.position.z=.214;
   ball(a,cream,eye.position.x-.022,1.474,.278,.029,.66);
 }
 // The silver collar carries a small star. A different hue marks each visitor.
 hoop(a,ink,0,1.081,0,.215,.057,true);
 hoop(a,gold,0,1.12,0,.219,.027,true);
 gem(a,gold,0,.82,.21,.094);
 const stalk=round(a,ink,0,1.82,0,.023,.03,.27,6);
 stalk.rotation.z=.26;
 ball(a,gold,-.035,1.98,0,.097,.55);
 const touch=box(g,ink,0,1.25,0,1.08,2.27,.8);
 touch.visible=false;
 // Raycaster also tests invisible meshes. Keep the gap between the arms clickable.
 const shadow=round(g,ink,0,.057,0,.68,.68,.014,18);
 Object.assign(shadow.material,{transparent:true,opacity:.15,depthWrite:false});
 return (t,age)=>{
   const u=Math.min(1,Math.max(0,age/.42));
   a.scale.setScalar(1.96*.62*(1-(1-u)**3+.16*Math.sin(u*Math.PI)));
   a.position.y=.14+.07*Math.sin(t*2.34);
   a.rotation.y=.15+.25*Math.sin(t*1.55);
   a.rotation.z=.045*Math.sin(t*2.7);
   shadow.scale.setScalar(.9+.08*Math.sin(t*2.34));
 };
}
export function roomTheme(s){
 const key=Object.keys(rooms).indexOf(s.room);
 const r=random((s.seed^Math.imul(key+1,77471))>>>0);
 return (Math.floor(r()*colors.length)+s.chapter+key)%colors.length;
}
export function makeRoom(s){
 if(s.branch)return makeRoom(s.branch);
 const groupRoot=new T.Group(),solids=new T.Group(),nodes=[],moving=[],bridge=[];
 const room=s.room,key=Object.keys(rooms).indexOf(room),r=random((s.seed^Math.imul(key+1,77471))>>>0);
 const palette=colors[roomTheme(s)];
 const [sky,stone,floor,leaf,accent,wall,base]=palette;
 const pick=a=>a[Math.floor(r()*a.length)];
 const side=r()>.5?1:-1,outer=10.25+r()*.75,depth=8+r()*.5;
 const vault=room==='vault',forest=['yard','weight','water'].includes(room);
 const ph=r()*2;
 const layout=random((s.seed^Math.imul(key+5,912931))>>>0),ox=layout()*1.7-.85,oz=layout()*1.24-.62;
 const solid=(x,z,w,d,h=1.4,y=h/2)=>box(solids,ink,x,y,z,w,h,d);
 const solidDeck=(x,z,w,d)=>solid(x,z,w,d,1.4,-.7);
 function node(id,name,x,z,focus=1,size=1.05){
   const obj=group(groupRoot,x,0,z);
   const n={id,name,obj,x,z,focus:new T.Vector3(0,focus,0),size};nodes.push(n);
   obj.userData.puzzle=id;return obj;
 }
 function slab(x,z,w,d,grassy){
  solidDeck(x,z,w,d);
  box(groupRoot,base,x,-1,z,w-.65,1.74,d-.6);
  box(groupRoot,stone,x,-.54,z,w+.19,.48,d+.2);
  box(groupRoot,floor,x,-.19,z,w,.38,d);
  const nx=Math.round(w/2.07),nz=Math.round(d/2.11);
  for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){
    if(grassy&&r()<.61)continue;
    const tile=box(groupRoot,grassy?floor:stone,x+(a-(nx-1)/2)*w/nx,-.002,z+(b-(nz-1)/2)*d/nz,w/nx-.044,.038,d/nz-.044);
    tile.material.color.offsetHSL(0,0,(r()-.45)*.1);
  }
  for(let j=0;j<nx;j++){
    const w2=w/nx,xx=x+(j-(nx-1)/2)*w2,drop=1.14+r()*1.88;
    box(groupRoot,base,xx,-drop/2-.72,z+d/2-.55,w2-.12,drop,.9).material.color.offsetHSL(0,0,(r()-.5)*.12);
    if(j%3===1)gem(groupRoot,accent,xx,-1.05,z+d/2,.25);
  }
 }
 if(vault){
  slab(0,3.2,2*outer,10.3,false);slab(0,-6.74,9.4,3.6,false);
  if(solved(s,'sun')){
    for(let i=0;i<6;i++){
      const z=-2.17-i*.53,b=group(groupRoot,0,0,z);bridge.push(b);
      box(b,stone,0,-.17,0,3.32,.32,.54);
      for(const d of [-1,1])box(b,gold,d*1.56,.04,0,.16,.16,.57,.28);
    }
    solidDeck(0,-3.47,3.3,3.7);
  }
 }else slab(0,0,outer*2,depth*2,forest);
 const mode=Math.floor(r()*3);
 const surroundings=group(groupRoot);
 for(const d of [-1,1]){
   const x=d*(outer-.82);
   for(let i=0;i<4;i++){
     const z=(vault?-.82:-6.74)+i*(vault?2.22:3.59);
     if((forest||mode===1)&&r()<.78){
       tree(surroundings,x,z,leaf,.61+r()*.59,r()>.58);
       solid(x,z,.62,.62,2.9);
     }else{
       column(surroundings,x,z,.94+r()*2.83,stone,accent);solid(x,z,1,1,2.8);
     }
   }
   if(!vault)for(let j=0;j<3;j++){
     const xx=d*(4.5+j*1.82);
     if(!forest)box(surroundings,wall,xx,1.1,-depth+.48,1.86,2.2,.82);
     if(j===1||!forest)column(surroundings,xx,-depth+.45,2.5+r()*1.4,stone,accent);
     else tree(surroundings,xx,-depth+.67,leaf,.88+r()*.49,mode===0);
     solid(xx,-depth+.6,1.32,1,2.2);
   }
 }
 // Plants, scattered stonework and small lights vary by room and by run.
 for(let i=0;i<28;i++){
   const x=pick([-1,1])*(8.08+r()*1.65),z=(vault?-1:-6)+r()*(vault?8:13);
   if(i%3===0)part(surroundings,new T.DodecahedronGeometry(.22+.37*r()),stone,x,.24,z);
   else for(let j=0;j<3;j++){
     const m=part(surroundings,new T.OctahedronGeometry(.31),j===1?leaf:0x58935c,x+(j-1)*.22,.26,z);
     m.scale.y=1.25+r();m.rotation.z=(1-j)*.56;
     if(j===1&&i%2)ball(surroundings,pick([0xffac63,0xffebb2,0xf4a2ba]),x,.8,z,.17,.21);
   }
 }
 for(let i=0;i<8;i++){
  const x=(i%2===0?-1:1)*(16+r()*14),z=-6-r()*22,y=-6-r()*6,w=2.5+r()*3;
  const island=group(groupRoot,x,y,z);
  round(island,base,0,-2,0,w,.78,4,7);round(island,floor,0,.16,0,w+.06,w,.35,7);
  tree(island,0,0,leaf,1+r()*.5,true);moving.push({obj:island,y,phase:r()*6,amount:.34});
 }
 function exit(id,name,x,z,open,sideGate=false){
   const g=node(id,name,x,z,2.1,1.85);
   doorway(g,sideGate?blue:open?mint:accent,open,sideGate);solid(x,z,3.84,1.44,4.5);
   for(const d of [-1,1])lantern(g,d*2.49,.42);
   return g;
 }
 const canGo=nextRoom(s);
 if(s.small&&!insideChamber(s))exit('return','返回主地图',0,-6.51,true);
 else if(room!=='study'&&!vault&&!insideChamber(s)){
   const x=vault?0:room==='hall'?0:side*(r()>.54?1.58:0);
   exit(canGo?'next':'gate',canGo?'前往'+rooms[canGo]:s.completed?'通关星门':'封闭的门',x,vault?-7.33:-6.58,!!canGo||s.completed);
 }
 function sign(x,z){
   const obj=node('clue','阅读石碑',x,z,1.52);plaque(obj);solid(x,z,1.54,.64,2.2);
 }
 if(room==='yard'){
   const corners=shuffle([[-1,-1],[1,-1],[-1,1],[1,1]],r).map(([a,b])=>[a*(5.56+r()*1.36),b*(4.42+r()*.99)]);
   const cells=[...corners,...shuffle([[-4.16,.17],[4.17,-.27],[.07,2.28]],r)];
   for(const [i,[x,z]] of cells.entries()){
     if(i<3){
       const g=node('lever'+i,'开关 '+(i+1),x,z,1.1);
       const on=!!(s.switches&(1<<i)),color=on?mint:red;
       pedestal(g,color,.77);
       for(const d of [-1,1])box(g,ink,.24*d,.83,0,.15,.39,.56);
       const stick=group(g,0,.94,0);stick.rotation.x=on?-.63:.63;
       round(stick,cream,0,.49,0,.085,.1,1.1,8);
       round(stick,color,0,1,0,.22,.22,1.07,10,.22).rotation.z=Math.PI/2;
       hoop(g,color,0,.064,0,.94,.04,true);
       solid(x,z,1.46,1.46,1.7);
     }else if(i<5){
       tree(groupRoot,x,z,leaf,.84,mode!==1);solid(x,z,.7,.7,2.8);
     }else{
       for(let j=-1;j<2;j++)part(groupRoot,new T.DodecahedronGeometry(.41+r()*.38),stone,x+j*.71,.38,z+r()*.23);
     }
   }
   for(const d of [-1,1])for(let j=0;j<4;j++)box(groupRoot,stone,d*.57,.042,-3.7+j*1.09,1.06,.056,1.02);
 }
 if(vault){
   const trialColors=[0xff9654,0x2be5c9,0xcba2ff];
   const active=!s.items.includes('sun'),unlocked=keyCount(s)===3;
   // The south portal is double sided so its key remains visible from the overview.
   function keyBadge(parent,x,y,z,color,k){
     const badge=group(parent,x,y,z);
     hoop(badge,color,0,.41,0,.29,.088);
     box(badge,color,0,-.2,0,.14,.72,.12,.42);
     for(let j=0;j<2;j++)box(badge,color,.145,-.52+j*.22,0,.32,.104,.115,.41);
     if(k!=null)for(let j=0;j<=k;j++)ball(badge,cream,(j-k/2)*.23,-.84,0,.08,.32);
   }
   const drop=[[ -7.22,2.86,1.02 ],[7.22,2.86,-1.02],[0,7.51,Math.PI]];
   for(const [index,[x,z,angle]] of drop.entries()){
     const k=s.doors[index],done=active?s.keys[k]:!!s.visits.sun?.[k]?.completed,c=done?mint:trialColors[k];
     const g=active||activeRoute(s)?.t==='sun'?node('door'+k,active?rooms[trials[k]]+(done?' · 已解开':''):'光束 '+(k+1),x,z,1.88):group(groupRoot,x,0,z);
     const arch=group(g);arch.rotation.y=angle;arch.scale.setScalar(.82);
     doorway(arch,c,true,false);
     for(const d of [-1,1]){
       round(arch,ink,0,2.13,1.04*d,1.11,1.11,.16,24).rotation.x=Math.PI/2;
       hoop(arch,c,0,2.13,1.14*d,1.03,.095);
       if(done){
         const tick=group(arch,0,2.08,1.24*d);tick.rotation.y=d===1?0:Math.PI;
         box(tick,mint,-.34,-.13,0,.56,.14,.12,.42).rotation.z=-.77;
         box(tick,mint,.18,.08,0,1.12,.14,.12,.42).rotation.z=.86;
        }else if(!active)icon(group(arch,0,2.1,1.27*d),0,gold,ink);
       else keyBadge(arch,0,2.21,1.23*d,c,k);
     }
     solid(x,z,index===2?3.2:1.62,index===2?1.68:3.06,3.89);
   }
   if(active){
     const g=node('seal','三钥门 · '+keyCount(s)+' / 3',0,-7.33,2.04);
     doorway(g,gold,unlocked,false);solid(0,-7.33,3.8,1.4,4.5);
     box(g,ink,0,2.21,1.08,3.7,2.19,.19);
     for(let i=0;i<3;i++)keyBadge(g,(i-1)*1.12,2.24,1.23,s.keys[i]?trialColors[i]:0x73919a);
     for(const d of [-1,1]){lantern(g,d*2.54,.5);box(g,gold,d*1.89,2.13,.93,.17,4.29,.19,.34);}
     if(unlocked)for(let i=0;i<5;i++)gem(groupRoot,gold,0,.23,-2.26-i*.56,.13);
   }else exit(canGo?'next':'gate',canGo?'前往'+rooms[canGo]:s.completed?'通关星门':'封闭的门',0,-7.33,!!canGo||s.completed);
   runePlate(node('target','太阳板',side*4.44,-.72,2),0,solved(s,'sun'),true);
   solid(side*4.44,-.72,1.86,.78,2.9);
   for(const x of [-2.73,2.73])for(let j=0;j<4;j++)box(groupRoot,wall,x,.01,1+j*1.08,.64,.08,.95);
   hoop(groupRoot,gold,0,.075,2.76,1.85,.068,true);
 }
 if(insideChamber(s)){
   exit('return','返回日辉密室',0,-6.51,true);
   const k=trials.indexOf(room);
   if(k!==-1&&s.keys[k]){
     const badge=group(groupRoot,0,4.87,-5.89);
     hoop(badge,gold,0,.6,0,.43,.124);box(badge,gold,0,-.43,0,.22,1.27,.2,.4);
     box(badge,gold,.21,-.93,0,.47,.2,.2,.4);moving.push({obj:badge,y:4.87,phase:0,amount:.14,spin:true});
   }
 }
 if(room==='spire'){
   s.heights.forEach((h,i)=>{
     const x=(i-2)*3.23,z=(i%2?2.62:-.32)+oz,on=s.touched.includes(i);
     const g=node('spire'+i,h+' 层石塔',x,z,.58+h*.38);
     pedestal(g,on?mint:stone,1.15);
     for(let j=0;j<h;j++){
       box(g,on?0x338c77:wall,0,1+j*.74,0,1.4-j*.065,.72,1.4-j*.065);
       box(g,on?mint:cream,0,1.3+j*.74,0,1.64-j*.065,.132,1.64-j*.065,.18);
     }
     gem(g,on?mint:gold,0,1.08+h*.74,0,.32);solid(x,z,1.84,1.84,1.44+h*.74);
   });
 }
 if(room==='trail'){
   const place=i=>[(i%3-1)*3.09+ox,(Math.floor(i/3)-1)*3.08+.83+oz];
   for(let i=0;i<9;i++){
     const [x,z]=place(i),lit=s.trail.includes(i),color=i===s.first?0x61ef63:i===s.last?gold:lit?mint:metal;
     const g=node('tile'+i,i===s.first?'绿星 · 起点':i===s.last?'金星 · 终点':'星格 '+(i+1),x,z,.46);
     box(g,ink,0,.24,0,2.81,.46,2.81);
     box(g,color,0,.49,0,2.54,.1,2.54,lit?.3:.14);
     if(i===s.first||i===s.last){
       const m=group(g,0,.67,0);m.rotation.x=-Math.PI/2;m.scale.setScalar(1.28);icon(m,2,cream,ink);
     }else ball(g,lit?cream:stone,0,.59,0,.24,.2);
     if(i===s.trail.at(-1))hoop(g,cream,0,.7,0,1.03,.082,true);
   }
   for(let i=1;i<s.trail.length;i++)line(groupRoot,cream,...place(s.trail[i-1]),...place(s.trail[i]),.65,.2,.47);
   solid(ox,.83+oz,9.1,9.1,.59);
 }
 if(room==='rings'){
   for(let i=0;i<3;i++){
     const x=(i-1)*5.44,z=(i===1?2:0)+oz,dest=i===s.destination;
     const g=node('rod'+i,(i+1)+' 号柱'+(dest?' · 金柱':''),x,z,1.32);
     pedestal(g,dest?gold:stone,2.2);
     round(g,dest?gold:ink,0,2.38,0,.21,.24,3.78,12,dest?.46:0);
     gem(g,dest?gold:stone,0,4.32,0,.32);
     if(dest)hoop(g,gold,0,.76,0,2.11,.083,true);
     let y=1.04;
     for(let j=2;j>=0;j--)if(s.discs[j]===i){
       const picked=s.selected===i&&s.discs.indexOf(i)===j;
       hoop(g,[0x51edcb,0xf28a62,0x9c86ff][j],0,picked?3.6:y,0,.69+j*.439,.31,true,.14);
       if(picked)hoop(g,cream,0,3.6,0,1.03+j*.439,.081,true);
       y+=.74;
     }
     solid(x,z,3.67,3.67,2.7);
   }
 }
 if(room==='relic'){
   const spots=[[-5.86,-1.45],[0,-.86],[5.86,-1.45],[-3.45,3.96],[3.45,3.96]];
   for(const [i,[a,b]] of spots.entries()){
     const x=a+ox*.55,z=b+oz,open=s.opened&&i===s.answer;
     const g=node('case'+i,s.seals[i].map(m=>markNames[m]).join(' · '),x,z,1.12);
     shade(g,0,0,1.82);
     box(g,ink,0,.74,0,3.98,1.47,1.88);
     box(g,wall,0,.86,0,3.65,1.2,1.98);
     for(const d of [-1,1])box(g,gold,d*1.78,.87,0,.17,1.55,2.08,.15);
     const lid=group(g,0,1.55,-.89);lid.rotation.x=open?-1.87:-.36;
     box(lid,ink,0,.04,.91,4.02,.27,2.28);
     box(lid,metal,0,.24,.91,3.74,.18,2.04);
     for(let j=0;j<3;j++){
       const symbol=group(lid,(j-1)*1.18,.39,.93);symbol.rotation.x=-Math.PI/2;symbol.scale.setScalar(.86);
       const m=s.seals[i][j];icon(symbol,m,[gold,blue,0xdeafff][m],metal);
     }
     if(open&&!s.items.includes('sun')){
       const g2=node('crystal','拿取日光棱镜',x,z,2.64);
       const m=gem(g2,gold,0,2.62,0,.68);
       moving.push({obj:m,phase:1,amount:.13,y:2.62,spin:true});
       hoop(g2,cream,0,2.55,0,.92,.048,true);
     }
     solid(x,z,3.92,1.94,1.78);
   }
 }
 if(room==='hall'){
   const clear=solved(s,'moon');
   exit('study','进入月影书库',-side*(6.24+ox*.75),-2.83+oz,true,true);
   sign(-side*(5.08-ox*.85),3.25+oz);
   runePlate(node('target','月牙靶',side*(6.05+ox*.64),-1.64-oz,2),1,clear,true);
   solid(side*(6.05+ox*.64),-1.64-oz,1.93,.76,2.85);
   for(let i=0;i<3;i++){
     const x=(i-1)*(2.48+ph*.23),z=-1.94+oz,c=s.needles[i];
     const g=node('dial'+i,'罗盘 '+(i+1)+' · '+directions[c],x,z,.88);
     pedestal(g,stone,1.06);
     round(g,ink,0,.68,0,.92,.93,.14,24);
     for(let j=0;j<4;j++)ball(g,!j?red:cream,Math.sin(j*Math.PI/2)*.78,.81,-Math.cos(j*Math.PI/2)*.78,.104,.24);
     const arrow=group(g,0,.91,0);arrow.rotation.y=-c*Math.PI/2;
     box(arrow,gold,0,0,0,.16,.11,1.22,.5);
     round(arrow,gold,0,0,-.46,.015,.26,.49,5,.5).rotation.x=-Math.PI/2;
     solid(x,z,2,2,1.16);
   }
   if(!clear){
     const g=node('shield','水幕封锁',0,.28,1.39,4.1);
     for(let i=-8;i<=8;i++){
       const sheet=box(g,0x38d0fc,i*.48,1.56,0,.45,3.1,.14,.3);
       Object.assign(sheet.material,{transparent:true,opacity:i%2===0?.46:.66,depthWrite:false});
     }
     for(let i=0;i<2;i++)box(g,blue,0,i*3.09,0,8.37,.12,.32,.52);
     solid(0,.28,8.54,.26,3.1);
   }
 }
 if(room==='study'){
   exit('back','回到水幕大厅',ox*1.5,-6.32,true,true);sign(side*5.9,4.18+oz);
   const order=shuffle([0,1,2],r);
   for(const [i,v] of order.entries()){
     const x=(i-1)*4.65+ox,z=(i===1?2.94:.38)*side+oz;
     runePlate(node('rune'+v,symbols[v]+'符印',x,z,2),v,s.runeCode.slice(0,s.runeStep).includes(v));
     solid(x,z,1.92,.79,2.9);
   }
   for(const d of [-1,1])for(let i=0;i<3;i++){
     const library=group(groupRoot,d*(4.2+i*1.28),0,-4.65);
     for(let j=0;j<4;j++){
       box(library,0x6b4936,0,.33+j*.85,0,1.34,.12,.93);
       for(let m=-2;m<=2;m++)box(library,pick([0xce8f4d,0x428681,0x943b55,0x614f79]),m*.23,.73+j*.85,0,.19,.45+r()*.24,.64);
     }
     solid(library.position.x,-4.65,1.2,1,3.6);
   }
 }

 if(room==='water'){
   const z1=2+r(),z2=-2+r()*.84,d=3.55+r()*.6;
   const path=[[-7,z1],[-d,z1],[-d,z2],[d,z2],[d,z1],[7,z1]];
   const unlit=s.pipes.findIndex(Boolean);
   const fill=unlit<0?4:unlit;
   for(let i=0;i<5;i++){
     const [x,z]=path[i],[a,b]=path[i+1],angle=Math.atan2(b-z,a-x);
     const dx=Math.cos(angle)*1.17,dz=Math.sin(angle)*1.17;
     line(groupRoot,wall,x+dx,z+dz,a-dx,b-dz,.32,.75);
     line(groupRoot,i<=fill?blue:ink,x+dx,z+dz,a-dx,b-dz,.6,.37,.22);
   }
   for(const [i,xy] of path.slice(1,5).entries()){
     const [x,z]=xy;
     const g=node('pipe'+i,'转动弯管',x,z,.63);
     round(g,metal,0,.27,0,1.39,1.45,.52,16);
     hoop(g,gold,0,.56,0,1.34,.078,true);
     const joint=group(g);joint.rotation.y=s.pipes[i]*Math.PI/2;
     for(const p of [path[i],path[i+2]]){
       const a=Math.atan2(p[1]-z,p[0]-x),dx=1.35*Math.cos(a),dz=1.35*Math.sin(a);
       line(joint,cream,0,0,dx,dz,.51,.57);
       line(joint,i<fill?blue:ink,0,0,dx,dz,.71,.36,.19);
     }
     solid(x,z,2.1,2.1,.71);
   }
   for(const d of [-1,1]){
     round(groupRoot,wall,d*7,.28,z1,1.52,1.33,.55,12);
     round(groupRoot,d<0||fill===4?blue:ink,d*7,.58,z1,1.32,1.32,.15,12,.2);
     if(d<0)gem(groupRoot,blue,d*7,1.56,z1,.49);
     else for(let i=0;i<5;i++){
       const x=7+Math.cos(i*1.25)*.64,z=z1+Math.sin(i*1.25)*.62;
       round(groupRoot,leaf,x,.93,z,.09,.09,.84);
       ball(groupRoot,fill===4?gold:leaf,x,1.39,z,.32);
     }
   }
 }
 if(room==='weight'){
   const load=s.fruit.reduce((sum,n,i)=>sum+n*((s.picked>>i)&1),0);
   round(groupRoot,ink,0,1.35,-2,.26,.43,2.7,10);
   const beam=group(groupRoot,0,2.5,-2);beam.rotation.z=T.MathUtils.clamp((load-s.weight)*.055,-.32,.32);
   box(beam,gold,0,0,0,7.3,.19,.3,.15);
   for(const d of [-1,1]){
     const end=group(beam,d*3.29,0,0);end.rotation.z=-beam.rotation.z;
     for(const j of [-1,1])round(end,ink,j*.86,-.55,0,.032,.032,1.18,6);
     round(end,metal,0,-1.14,0,1.24,.85,.29,12);
     for(let j=0;j<(d===1?s.weight:load);j++)ball(end,d===1?gold:mint,((j%3)-1)*.55,-.8+Math.floor(j/3)*.5,0,.28);
   }
   s.fruit.forEach((value,i)=>{
     const x=(i-1.5)*3.58,z=2.7+Math.cos(i*2+ph);
     const g=node('fruit'+i,'重量 '+value,x,z,1.21);
     const on=!!(s.picked&(1<<i));pedestal(g,on?mint:stone,1.21);
     for(let k=0;k<value;k++){
       const xx=(k-(value-1)/2)*.54;
       ball(g,on?mint:chimeColors[i],xx,1.07,0,.32,.1);
       box(g,leaf,xx+.08,1.45,0,.24,.16,.1).rotation.z=.5;
     }
     if(on)hoop(g,mint,0,.75,0,1.19,.09,true);
     solid(x,z,2,.9,1.07);
   });
 }
 if(room==='echo'){
   const g=node('listen','播放钟声',0,4.72,.68);
   pedestal(g,accent,1.32);round(g,ink,0,.67,0,1.05,1.05,.1,28);
   for(const r of [.64,.87])hoop(g,gold,0,.74,0,r,.034,true);
   round(g,cream,0,.78,0,.52,.52,.09,3).rotation.y=1.5;
   solid(0,4.72,2,2,.84);
   for(let i=0;i<4;i++){
     const x=(i-1.5)*3.94+ox,z=oz+.62+(Math.abs(i-1.5)-1)*side*(1.4+.32*ph);
     const b=node('bell'+i,'第 '+(i+1)+' 口钟',x,z,1.64);
     const c=chimeColors[i];
     for(const d of [-1,1])box(b,wall,d*1.42,1.62,0,.24,3.24,.34);
     box(b,gold,0,3.24,0,3.49,.24,.45,.21);
     round(b,c,0,1.88,0,.49,1.01,1.48,14,.1);
     round(b,gold,0,1.11,0,1.12,1.16,.14,14);
     ball(b,ink,0,.81,0,.32);
     for(let j=0;j<=i;j++)ball(b,cream,(j-i/2)*.29,1.86,.76,.112,.64);
     solid(x,z,2.6,1.2,2.85);
   }
 }
 if(room==='orbit'){
   const origin=group(groupRoot,0,.07,.8);
   ball(origin,0xffc756,0,1,0,1.14,.42);
   solid(0,.8,1.5,1.5,1.9);
   s.orbits.forEach((j,i)=>{
     const radius=2.2+j*1.38,angle=.41+ph*.42+i*TAU/4;
     const x=Math.cos(angle)*radius,z=.8+Math.sin(angle)*radius;
     const on=(s.reverse?3-j:j)<s.orbitStep;
     hoop(origin,on?mint:ink,0,.036,0,radius,.062,true);
     const g=node('planet'+i,'行星',x,z,1);
     ball(g,on?mint:chimeColors[i],0,1,0,.77,.15);
     hoop(g,on?cream:stone,0,1,0,1.02,.063).rotation.x=1.26;
     shade(g,0,0,.72);solid(x,z,1,1,1.5);
   });
 }
 if(room==='mirror'){
   const x1=(-3.71+ox)*side,x2=(4+ox)*side;
   const path=[[-7.15*side,3.2+oz],[x1,3.2+oz],[x1,-2.08-oz],[x2,-2.08-oz],[x2,3.72+oz]];
   const stop=s.mirrors.findIndex(Boolean);
   for(let i=0;i<3;i++){
     const [x,z]=path[i+1],g=node('mirror'+i,'转动光镜',x,z,1.18);
     pedestal(g,stone,1.28);
     const panel=group(g,0,1.26,0);panel.rotation.y=side*(i===2?-1:1)*(s.mirrors[i]?-1:1)*Math.PI/4;
     box(panel,ink,0,0,0,2.56,1.54,.21);
     box(panel,0xa6f0fb,0,0,.02,2.29,1.29,.32,.31);
     for(const d of [-1,1])ball(panel,gold,d*1.17,.77,0,.14,.32);
     solid(x,z,1.92,1.92,2.1);
   }
   gem(groupRoot,gold,path[0][0],1.24,path[0][1],.91);
   gem(groupRoot,stop<0?mint:wall,path[4][0],1.24,path[4][1],.91);
   mirrorRay(groupRoot,path,stop===-1?3:stop);
   if(stop>=0){
     const [x,z]=path[stop+1],[a,b]=path[stop+2];
     line(groupRoot,gold,x,z,x+Math.sign(x-a)*2.45,z+Math.sign(z-b)*2.45,1.21,.1,.9);
   }
 }
 if(room==='grid'){
   const field=group(groupRoot,ox,.04,.74+oz);
   box(field,wall,0,.1,0,10,.22,9.94);
   for(let i=0;i<9;i++){
     const x=(i%3-1)*3.22+ox,z=(Math.floor(i/3)-1)*3.2+.74+oz,on=!!(s.grid&(1<<i));
     const g=node('lamp'+i,'星灯 '+(i+1)+(on?' · 亮':' · 暗'),x,z,.51);
     box(g,ink,0,.31,0,3,.34,3);
     box(g,on?0x1ba491:metal,0,.51,0,2.69,.12,2.69,on?.13:0);
     const badge=group(g,0,.72,0);badge.rotation.x=-Math.PI/2;badge.scale.setScalar(1.44);
     icon(badge,2,on?0xc5ff82:0x425566,ink);
   }
   solid(ox,.74+oz,10,9.94,.57);
 }
 if(room==='pairs'||room==='mosaic'){
   const pair=room==='pairs',columns=pair?4:3;
   for(let i=0;i<columns*2;i++){
     const x=(i%columns-(columns-1)/2)*(pair?3.84:4.67)+ox*.48,z=i<columns?-1.15+oz:3.49+oz;
     const revealed=pair&&(s.turned.includes(i)||s.matched.includes(i));
     const c=pair?(revealed?chimeColors[s.faces[i]]:wall):s.choice===i?gold:stone;
     const g=node((pair?'pair':'swap')+i,pair?'宝石牌 '+(i+1):s.tiles[i]+' 颗宝石',x,z,.8);
     pedestal(g,c,1.56);
     round(g,c,0,.73,0,1.38,1.42,.25,10,.08);
     if(pair){
       if(revealed){
         gem(g,c,0,1.49,0,.56);
         for(let j=0;j<=s.faces[i];j++)ball(g,cream,(j-s.faces[i]/2)*.28,.96,.85,.091,.24);
       }else{
         const badge=group(g,0,.98,0);badge.rotation.x=-Math.PI/2;icon(badge,2,cream,ink);
       }
       if(s.matched.includes(i))hoop(g,mint,0,.96,0,1.36,.09,true);
     }else{
       for(let j=0;j<s.tiles[i];j++)gem(g,ink,(j%3-1)*.69,1.23,j>2?.47:-.47,.28);
       if(s.choice===i)hoop(g,cream,0,.98,0,1.43,.09,true);
     }
     solid(x,z,2.65,2.65,1.02);
   }
 }
 if(room==='relay'){
   const lineColors=[0xff9455,0x32ccd3,0xb88bee];
   for(let k=0;k<3;k++){
     const x=(k-1)*3.25+ox;
     const top=group(groupRoot,x,0,-3.81);
     pedestal(top,gold,1.03);gem(top,lineColors[s.pattern[k]],0,1.52,0,.65);
     solid(x,-3.81,1.23,1.25,1.6);
   }
   for(let i=0;i<3;i++){
     const z=-1.46+i*2.98;
     const g=node('row'+i,'右移第 '+(i+1)+' 排',ox,z,.71);
     box(g,ink,0,.3,0,10.3,.58,2.4);
     for(let k=0;k<3;k++){
       const m=s.pattern[(k+3-s.rolls[i])%3],x=(k-1)*3.25;
       box(g,lineColors[m],x,.68,0,2.96,.23,2.15,.16);
       const b=group(g,x,.91,0);b.rotation.x=-Math.PI/2;icon(b,m,cream,lineColors[m]);
     }
     for(let d of [-1,1])box(g,gold,5.78,.61,d*.32,.95,.18,.22,.33).rotation.y=d*.77;
     solid(ox,z,10.3,2.4,.83);
   }
 }
 // A glowing ring marks an entrance. Resolved sites give way to the normal controls.
 const route=activeRoute(s);
 if(route){
   if(route.t==='moon')for(let i=0;i<3;i++){
     const x=(i-1)*2.58,z=2.64;
     const g=node('pearl'+i,'月光珠',x,z,1.38);
     pedestal(g,stone,.82);ball(g,s.visits.moon?.[i]?.completed?mint:blue,0,1.33,0,.54,.34);
     solid(x,z,1.17,1.17,1.36);
   }
   route.sites.forEach((id,i)=>{
     const n=nodes.find(n=>n.id===id);
     const done=s.visits[route.t]?.[i]?.completed;
     n.name=(done?'已解开 · ':'进入机关室 · ')+n.name;
     if(route.t==='switch'||done)return;
     const high=new T.Box3().setFromObject(n.obj).max.y;
     const star=group(n.obj,0,high+.63,0);
     hoop(star,gold,0,0,0,.52,.07,true,.68);
     gem(star,cream,0,.13,0,.25);
     moving.push({obj:star,phase:i,amount:.12,y:high+.63});
   });
 }
 // Keep the visitor on the room's floor and away from exits, puzzles and the player's spawn.
 let animateVisitor;
 if(s.waiting){
   const zones={
    yard:[[6.78,5.04],[2.83,3.38],[-2.81,3.37],[-6.82,4.97]],
    vault:[[-4.43,4.55],[4.42,4.55],[-3.71,2.53],[3.71,2.53]],
    relic:[[-6.91,4.89],[6.91,4.89],[.16,3.28],[.32,2.8]],
    hall:[[-2.67,3.38],[2.67,3.38],[-.88,2.13],[1.32,3.05]],
    study:[[-4.32,5.07],[4.32,5.07],[-2.66,3.08],[2.66,3.08]],
    water:[[0,-1.03],[1.43,1.78],[-1.54,1.82],[-2.1,5.11],[2.08,5.01]],
    weight:[[0,.38],[5.67,-1.45],[-5.67,-1.45],[1.46,5.13],[-1.48,5.13]],
    echo:[[-3.86,4.19],[3.86,4.19],[-5.14,4.81],[5.17,4.81]],
    orbit:[[-6.52,4.69],[6.52,4.69],[-5.55,-3.43],[5.55,-3.43],[-3.57,5.68],[3.57,5.68]],
    mirror:[[-1.6,2.01],[1.63,2.01],[1.03,.19],[-1.12,.24]],
    grid:[[-6.72,2.86],[6.72,2.86],[-6.8,-1.14],[6.8,-1.14]]
   };
   const places=shuffle(zones[room]??[[-6.87,5.23],[6.84,5.25]],random((s.seed^Math.imul(s.solved,918737))>>>0));
   groupRoot.updateMatrixWorld(true);
   const start=new T.Vector3(0,1.65,vault?3.65:depth*.86);
   const view=new T.Raycaster();
   const clear=([x,z])=>{
     const delta=new T.Vector3(x,1.5,z).sub(start);
     view.far=delta.length()-.15;view.set(start,delta.normalize());
     return !view.intersectObject(groupRoot,true).some(h=>!h.object.material.transparent);
   };
   const open=places.filter(([x,z])=>nodes.every(n=>Math.hypot(n.x-x,n.z-z)>1.97));
   const [x,z]=open.find(clear)??places.find(clear)??open[0]??places[0];
   animateVisitor=visitorModel(node('visitor','外星人 · 点击发现',x,z,1.5),s.caught+s.chapter);
 }
 // Preserve all random choices on revisits. Rendering a hint never consumes randomness.
 groupRoot.updateMatrixWorld(true);solids.updateMatrixWorld(true);
 const targets=new Map(nodes.map(n=>[n.id,n]));
 function hit(raycaster){
  const hits=raycaster.intersectObjects(nodes.map(n=>n.obj),true);
  for(const hit of hits){
   let obj=hit.object;
   while(obj&&!obj.userData.puzzle)obj=obj.parent;
   if(!obj)continue;
   const id=obj.userData.puzzle;
   if(id.startsWith('dial')&&!solved(s,'moon'))return targets.get('shield');
   return targets.get(id);
  }
  return null;
 }
 function frame(t,age,buildBridge){
   animateVisitor?.(t,age);
   for(const a of moving){
     a.obj.position.y=a.y+Math.sin(t*1.3+a.phase)*a.amount;
     if(a.spin)a.obj.rotation.y=t*1.56;
   }
   if(buildBridge)bridge.forEach((b,i)=>{const left=1-T.MathUtils.clamp((age-i*.084)/.48,0,1);b.position.y=-4*left*left;});
 }
 return {group:groupRoot,solids,sky,accent,targets,nodes,hit,frame,
  dispose(){clearModels(groupRoot);clearModels(solids);}};
}
