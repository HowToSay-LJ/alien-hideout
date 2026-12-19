import * as T from './vendor/three.module.js';
import {random} from './puzzle-state.js';
import {layer,doneCount,allDone,sigils,roads,test} from './forest-state.js';
import {speciesOf} from './tree-species.js';
import {times} from './forest-trials.js';

const TAU=2*Math.PI, V=T.Vector3;
const dark=0x243d35,bark=0x7d4b32,wood=0xb26c40,oak=0xe7bb77,ink=0x372e29,cream=0xfff4c6,gold=0xffbd3d,mint=0x78ffb5;
const berries=[0xff8f65,0x7adac5,0xffc94c,0xc690f5,0x9cdb60];
const biomes=[
 [0xc6e7cc,0x92bf63,0x2b8059,0x5eaa53,0x247063,0xe2bf82],
 [0xc2e7e9,0x74bd8c,0x357f74,0x59a97b,0x266485,0xf0cf9d],
 [0xcbbde8,0x79968a,0x47577d,0x7966ad,0x375b74,0xdcaf91],
 [0xf8d3ac,0xbcb95f,0xcf7439,0xe6a631,0x944943,0xecc181],
 [0x929fd0,0x588c87,0x464b77,0x74679d,0x355a78,0xb2a5ae]
];
const glyphs=['☀','☾','✦','❧','♦','❄','✿','♥'];
function paintSymbol(value){
 const board=document.createElement('canvas');
 board.width=board.height=256;
 const c=board.getContext('2d');
 c.translate(128,128);
 function disk(r,color){c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();}
 disk(124,'#402d24');disk(113,'#f5bf64');disk(103,'#173e37');
 c.fillStyle='#fff0af';c.strokeStyle='#fff0af';c.lineCap='round';c.lineWidth=10;
 if(value==='s3'){
   c.beginPath();c.moveTo(-48,50);c.bezierCurveTo(-85,-22,-24,-52,56,-60);c.bezierCurveTo(58,22,19,71,-48,50);c.fill();
   c.strokeStyle='#173e37';c.beginPath();c.moveTo(-61,64);c.lineTo(26,-28);c.stroke();
 }else if(value==='s4'){
   c.beginPath();c.moveTo(0,-79);c.bezierCurveTo(-184,118,184,118,0,-79);c.fill();
 }else if(value==='s1'){
   disk(63,'#fff0af');c.translate(28,-23);disk(54,'#173e37');
 }else if(value==='s0'){
   disk(38,'#fff0af');
   for(let i=0;i<8;i++){c.rotate(TAU/8);c.beginPath();c.moveTo(0,55);c.lineTo(0,76);c.stroke();}
 }else{
   const symbol=value.startsWith('s')?glyphs[+value[1]]:value;
   c.font='bold '+(value.startsWith('s')?150:106)+'px "Segoe UI Symbol","Microsoft YaHei",sans-serif';
   c.textAlign='center';c.textBaseline='middle';c.fillText(symbol,0,-3);
 }
 const texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
export function makeForest(s,lobby=false){
 const root=new T.Group(),land=group(root),solids=new T.Group(),nodes=new Map(),moving=[],resources=new Set();
 const l=layer(s),kind=s.room,q=test(s),current=s.current;
 const entryIndex=current?(current.code==='seed'?1:current.code==='dew'?2:3+current.sign):0;
 const theme=(s.depth+entryIndex)%5;
 const [sky,grass,leaf,tip,deep,sand]=biomes[theme];
 const r=random((s.seed^Math.imul(109387,s.depth*83+entryIndex*7+kind.length))>>>0),choose=arr=>arr[Math.floor(r()*arr.length)];
 const add=x=>(resources.add(x),x);
 const geometries=new Map(),materials=new Map(),labels=new Map();
 function shape(id,create){if(!geometries.has(id))geometries.set(id,add(create()));return geometries.get(id);}
 function material(color,glow){
   const id=color+'-'+glow;
   if(!materials.has(id))materials.set(id,add(new T.MeshStandardMaterial({color,flatShading:true,roughness:.92,emissive:color,emissiveIntensity:glow})));
   return materials.get(id);
 }
 function mesh(p,geo,color,x,y,z,w,h,d,e=0){
   const m=new T.Mesh(geo,material(color,e));p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);
   m.castShadow=true;m.receiveShadow=true;return m;
 }
 function box(p,c,x,y,z,w,h,d,e=0){return mesh(p,shape('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,e);}
 function ball(p,c,x,y,z,a,b=a,d=a,e=0){return mesh(p,shape('ball',()=>new T.DodecahedronGeometry(1)),c,x,y,z,a,b,d,e);}
 function tube(p,c,x,y,z,top,bottom,h,n=10,e=0){
   const ratio=top/bottom;
   return mesh(p,shape('tube'+n+'/'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,bottom,h,bottom,e);
 }
 function limb(p,c,a,b,w){
   const f=new V(...a),t=new V(...b),mid=f.clone().lerp(t,.5);
   const rod=tube(p,c,mid.x,mid.y,mid.z,w*.73,w,f.distanceTo(t),7);
   rod.quaternion.setFromUnitVectors(new V(0,1,0),t.sub(f).normalize());
   return rod;
 }
 function ring(p,c,x,y,z,size,e=.4){
   const m=mesh(p,shape('ring',()=>new T.TorusGeometry(1,.043,5,36)),c,x,y,z,size,size,size,e);
   m.rotation.x=-Math.PI/2;return m;
 }
 function shadow(p,x,z,a,b=a){
   const m=tube(p,0x4b7546,x,.019,z,1,1,.014,16);m.scale.x=a;m.scale.z=b;m.castShadow=false;
   return m;
 }
 function plate(p,value,x,y,z,size){
   const id=typeof value==='number'?'s'+value:value;
   if(!labels.has(id)){
     const tex=add(paintSymbol(id));
     labels.set(id,add(new T.MeshBasicMaterial({map:tex,alphaTest:.56,side:T.DoubleSide})));
   }
   const m=new T.Mesh(shape('plate',()=>new T.PlaneGeometry(2,2)),labels.get(id));
   p.add(m);m.scale.setScalar(size);m.position.set(x,y,z);return m;
 }
 function solid(x,z,w,d,h=2){return box(solids,dark,x,h/2,z,w,h,d);}
 box(solids,dark,0,-1,0,29,2,28);
 function node(id,name,x,z,y=1.5,width=2.3,height=3,aim=true){
   const obj=group(root,x,0,z);
   if(aim)obj.rotation.y=Math.atan2(-x,11-z);
   const hit=box(obj,ink,0,height/2,0,width,height,1.18);hit.visible=false;
   obj.userData.forestId=id;
   nodes.set(id,{id,name,obj,x,z,focus:new V(0,y,0)});
   return obj;
 }
 function lamp(p,x,y,z){
   box(p,dark,x,y,z,.48,.7,.48);
   box(p,0xffca55,x,y,z,.52,.52,.52,.62);
   tube(p,deep,x,y+.43,z,.054,.45,.33,4);
   ball(p,gold,x,y+.62,z,.075);
 }
 function pine(p,x,z,h,c){
   const g=group(p,x,0,z);g.rotation.y=r()*TAU;
   tube(g,bark,0,h*.31,0,h*.029,h*.053,h*.62,7);
   for(let i=0;i<3;i++)tube(g,i===0?deep:i===1?c:tip,0,h*(.43+i*.208),0,.012*h,h*(.26-.048*i),h*.47,8);
 }
 function oakTree(p,x,z,h,c,crown){
   const g=group(p,x,0,z);g.rotation.y=r()*TAU;
   tube(g,bark,0,h*.31,0,h*.044,h*.084,h*.62,8);
   for(let j=0;j<5;j++){
     const a=j*TAU/5,dx=Math.cos(a),dz=Math.sin(a),y=h*(.55+r()*.18);
     limb(g,bark,[0,.37*h,0],[dx*h*.24,y,dz*h*.24],h*.037);
     limb(g,bark,[0,.12*h,0],[dx*h*.146,.04,dz*h*.146],h*.046);
     ball(g,j%2?c:crown??leaf,dx*h*.22,y+.057*h,dz*h*.22,.252*h,.24*h,.235*h);
   }
   ball(g,crown??tip,0,h*.86,0,h*.319,h*.269,h*.343);
   return g;
 }
 function flowers(p,x,z,c,a=1){
   for(let j=0;j<3;j++){
     const px=x+(j-1)*.35*a,h=(j===1?.53:.32)*a;
     tube(p,deep,px,h*.5,z,.028,.036,h,5);
     ball(p,c,px,h,z,.134*a,.1*a,.132*a,.1);
     ball(p,tip,px+.07,h*.52,z,.12*a,.06*a,.082*a);
   }
 }
 function path(x,z,w=1.08,from=9){
   const dx=x,dz=z-from,len=Math.hypot(dx,dz);
   if(len<.01)return;
   const m=box(land,sand,x/2,.006,(z+from)/2,w*1.8,.022,len);
   m.rotation.y=Math.atan2(dx,dz);m.castShadow=false;
   tube(land,sand,x,.008,z,w,w,.025,14).castShadow=false;
   for(let i=1;i<len/1.6;i++){
     const t=i*1.6/len;
     const stone=ball(land,choose([0xddb48b,0xceac7f,0xf1d69c]),t*x,.04,from+dz*t,w*.49,.064,.4);
     stone.rotation.y=TAU*r();stone.castShadow=false;
   }
 }
 // A clear glade is surrounded by three layers of trees and faceted hills.
 tube(land,grass,0,-.13,0,68,68,.25,48);
 for(let j=0;j<32;j++){
   const a=TAU*j/32;
   ball(land,j%2?deep:leaf,Math.sin(a)*53,-1,Math.cos(a)*53,13,7+r()*19,13);
 }
 for(let j=0;j<110;j++){
   const a=j*2.39996,rad=19+r()*23,x=rad*Math.sin(a),z=rad*Math.cos(a),c=choose([tip,leaf,deep]);
   (r()<.7?pine:oakTree)(land,x,z,7+r()*13,c);
 }
 for(let j=0;j<43;j++){
   const a=TAU*(j+r()*.61)/43,rad=16+3*r();
   const x=rad*Math.sin(a),z=rad*Math.cos(a);
   if(z>10&&Math.abs(x)<10)continue;
   (j%3?pine:oakTree)(land,x,z,5.2+6*r(),j%2?leaf:tip);
   ball(land,leaf,x*.94,.74,z*.94,2,1.38,1.88);
 }
 for(let j=0;j<290;j++){
   const x=(r()-.5)*32,z=(r()-.5)*30,a=.4+r()*.85;
   if(Math.abs(x)<10&&Math.abs(z)<10&&r()<.76)continue;
   if(j%6===0)flowers(land,x,z,choose([0xffdf79,0xfff9bc,0xff8c74]),a);
   else if(j%9===0)ball(land,0x8d967d,x,.13,z,.64*a,.41*a,.46*a);
   else for(let k=-1;k<2;k++)tube(land,k===0?deep:tip,x+k*.117,.16*a,z,0,.101,.49*a,4).rotation.z=-k*.43;
 }
 for(const d of [-1,1]){
   for(let i=0;i<4;i++){
     const x=d*(12.8+r()*1.7),z=-10+i*5.8;
     (i%2?pine:oakTree)(land,x,z,6+r()*5,leaf);
     solid(x,z,.85,.85,6);
     if(i%2===1){
       limb(land,bark,[x,3.74,z],[x-d*1.96,3.62,z],.12);
       limb(land,ink,[x-d*1.8,3.62,z],[x-d*1.8,2.71,z],.031);
       lamp(land,x-d*1.8,2.42,z);
     }
   }
 }
 function arch(id,name,x,z,on){
   const g=node(id,name,x,z,2.3,4.45,5.32);
   const color=on?mint:0x9ba48e;
   for(const d of [-1,1]){
     const p=group(g,d*1.89,0,0);
     for(let j=0;j<6;j++)box(p,j%2?0x647060:0x7a8670,0,j*.71+.39,0,.91,.67,1.04);
     box(p,leaf,0,4.32,0,1.18,.38,1.29);lamp(p,0,3.31,.79);
     box(p,color,-d*.49,1.98,.4,.11,3.85,.13,on?.63:0);
     solid(x+d*1.89,z,.91,1,4.3);
   }
   for(let i=0;i<9;i++){
     const a=Math.PI*i/8;
     box(g,i%2?0x68745e:0x778374,1.89*Math.cos(a),3.99+Math.sin(a)*1.84,0,.98,.83,1.22).rotation.z=a;
     ball(g,leaf,2.12*Math.cos(a),4.17+Math.sin(a)*2.19,-.09,.72,.4,.67);
   }
   for(let j=0;j<7;j++){
     const x=(j-3)*.39;
     box(g,on?0x1f8066:bark,x,2.31,0,.38,4.62,.35,on?.08:0);
   }
   tube(g,dark,0,4.56,0,1.24,1.24,1.79,8);
   plate(g,on?'➜':'×',0,2.53,.43,.94);
   if(on){
     const aura=ring(g,mint,0,2.53,.4,1.23,.81);aura.rotation.x=0;
     moving.push(t=>{aura.scale.setScalar(1.2+.057*Math.sin(t*3));});
   }
   for(const d of [-1,1])flowers(g,d*1.9,1.18,gold,1.36);
   path(x,z);
 }
 function stump(p,sign,on){
   shadow(p,0,0,1.96,1.44);
   for(let j=0;j<7;j++){
     const a=j*TAU/7;
     limb(p,bark,[Math.cos(a)*.85,.81,Math.sin(a)*.85],[Math.cos(a)*1.79,.08,Math.sin(a)*1.79],.28);
   }
   tube(p,bark,0,.68,0,1.22,1.43,1.35,12);
   for(let i=0;i<12;i++){
     const a=i*TAU/12;
     tube(p,i%3?wood:bark,1.19*Math.sin(a),.68,1.19*Math.cos(a),.138,.241,1.28,5);
   }
   for(let j=0;j<5;j++)tube(p,j%2?0xcd8f55:oak,0,1.35+j*.017,0,1.21-j*.204,1.21-j*.204,.049,16);
   ball(p,leaf,-.94,1.32,-.53,.57,.21,.58);
   ball(p,tip,.96,1.31,.16,.31,.19,.55);
   const disc=plate(p,sign,0,2.45,0,.98);
   ring(p,on?mint:gold,0,1.45,0,1.12,on?.7:.21);
   if(on)ring(p,mint,0,2.45,.06,1.055,.81).rotation.x=0;
   moving.push(t=>{disc.position.y=2.48+.049*Math.sin(t*1.65+sign);});
   flowers(p,-1.56,.79,cream);
 }
 function signPost(i,x,z,sign,done,id,name){
   const g=node(id,name,x,z,2.3,2.36,3.85);
   solid(x,z,1.25,.77,3.5);
   for(const d of [-1,1]){
     tube(g,bark,.83*d,1.53,0,.118,.179,3,7);
     lamp(g,1.24*d,2.35,0);
   }
   box(g,wood,0,2.32,0,2.27,1.97,.35);
   box(g,bark,0,3.36,0,2.99,.27,.64);
   box(g,done?mint:leaf,0,3.61,0,3.18,.24,.73,.13);
   plate(g,done?'✓':sign,0,2.34,.26,.91);
   ring(g,done?mint:gold,0,.09,.59,1.44);
   flowers(g,.91,.72,berries[i%5]);
   path(x,z,.68);
 }
 const backGate='return';
 if(kind==='grove'){
   const pair=l.stumps.length===2;
   arch('gate','通往回声岔口',pair?0:2.65,-10.7,l.chosen.length===2);
   const coords=pair?[[-4.4,-1.95],[4.4,-1.95]]:[[-6.52,-1.95],[-.64,-4.47],[6.52,-1.95]];
   for(const [i,sign] of l.stumps.entries()){
     const [x,z]=coords[i],g=node('stump'+i,sigils[sign]+'树桩',x,z,2.42,2.87,3.51);
     path(x,z,1.15);stump(g,sign,l.chosen.includes(sign));solid(x,z,2.42,2.42,1.4);
   }
 }else if(kind==='cross'){
   arch('gate','连通千枝林道',0,-11.42,allDone(l.sites));
   l.paths.forEach((sign,i)=>{
     const side=i%2?-1:1,j=Math.floor(i/2);
     const x=side*(3.49+j*3.41),z=-6.45+j*2.54;
     signPost(i,x,z,sign,l.sites.some(a=>a.sign===sign&&a.done),'site'+i,sigils[sign]+'林道');
   });
 }else if(kind==='fork'){
   const n=l.branches.length;
   l.branches.forEach((b,i)=>{
     const a=(i-(n-1)/2)*Math.min(.54,2.84/Math.max(1,n-1));
     signPost(i,11.7*Math.sin(a),3-13.45*Math.cos(a),String(i+1),b.done,'path'+i,roads[i]);
   });
   const g=node('soil','种下树种',0,6.5,.56,2.8,1.62);
   ball(g,0x895436,0,.06,0,1.52,.48,1.39);
   ring(g,allDone(l.branches)?mint:oak,0,.13,0,1.58);
   for(let i=0;i<9;i++)ball(g,0x8a8b77,1.46*Math.cos(i*TAU/9),.15,1.4*Math.sin(i*TAU/9),.28,.24,.26);
   if(allDone(l.branches))plate(g,3,0,1.56,0,.66);
 }
 if(kind==='trial'){
   arch(backGate,'返回林间岔路',0,-10.7,true);
   if(current.done){
     const trophy=group(root,0,0,-1.85);
     stump(trophy,current.code==='seed'?3:current.code==='dew'?4:2,true);
   }else for(let i=0;i<q.size;i++){
     const axis=(i-(q.size-1)/2);
     const x=axis*(q.size===6?3.6:3.82),z=(q.size===6?-3.1:-1.68)+axis*axis*.12;
     const g=node('piece'+i,'机关 '+(i+1),x,z,1.66,2.82,3.45),n=nodes.get('piece'+i);
     path(x,z,.66);solid(x,z,1.97,1.95,1.15);
     tube(g,bark,0,.39,0,1.28,1.46,.8,10);
     tube(g,oak,0,.86,0,1.29,1.29,.17,10);
     plate(g,String(i+1),0,.56,1.37,.345);
     const lit=()=>{
       ring(g,mint,0,.99,0,1.27,.87);ring(g,mint,0,.15,0,1.55,.48);
     };
     if(q.kind===0){
       const glow=group(g,0,2.07,0);
       for(let j=0;j<5;j++){
         const a=j*TAU/5;
         ball(g,leaf,.66*Math.sin(a),1.11,.66*Math.cos(a),.52,.17,.53);
       }
       ball(glow,berries[i],0,0,0,.63,.77,.63,.29);
       for(const d of [-1,1])ball(glow,cream,d*.67,.36,0,.48,.27,.15,.17).rotation.z=.5*d;
       for(const d of [-1,1])ball(glow,ink,d*.21,.13,.59,.074);
       n.light=glow;moving.push(t=>{glow.position.y=2.07+.097*Math.sin(t*2+i);});
       if(q.song.slice(0,q.n).includes(i))lit();
     }
     if(q.kind===1){
       const height=q.values[i],h=.38+height*.38;
       tube(g,cream,0,.94+h*.5,0,.25,.37,h,9);
       tube(g,berries[i],0,h+1.15,0,.26,1.08,.65,10);
       tube(g,cream,0,h+.88,0,1.09,1.01,.13,10);
       for(let j=0;j<height;j++)tube(g,wood,0,1.11+j*.36,0,.399,.399,.106);
       for(let j=0;j<6;j++)ball(g,cream,.65*Math.sin(j*TAU/6),h+1.196,.65*Math.cos(j*TAU/6),.13);
       if(q.order.slice(0,q.n).includes(height))lit();
       n.name=height+' 环蘑菇';n.focus.y=1+h;
     }
     if(q.kind===2){
       const count=q.values[i];
       for(let j=0;j<count;j++){
         const px=(j%3-1)*.74,pz=j>=3?-.44:.37,py=j>=3?1.77:1.52;
         const f=group(g,px,py,pz);
         ball(f,0x8d4427,0,0,0,.33,.59,.33);
         for(let b=0;b<3;b++)tube(f,0xd08649,0,b*.205-.21,0,.229,.36,.18,7);
         ball(f,tip,.12,.55,0,.24,.1,.11);
       }
       n.name=count+' 颗松果';
       if(q.basket&(1<<i))lit();
     }
     if(q.kind===3){
       const on=q.mask&(1<<i);
       tube(g,leaf,0,1.54,0,.09,.13,1.2);
       for(let j=0;j<6;j++){
         const a=j*TAU/6;
         ball(g,on?0xffde6f:0x6c756c,.63*Math.sin(a),2.17+.63*Math.cos(a),.05,.38,.51,.19,on?.47:0).rotation.z=-a;
       }
       ball(g,on?gold:dark,0,2.17,.19,.48,.48,.25,on?.57:0);
       n.name='花灯 '+(i+1)+(on?' · 亮':' · 暗');if(on)lit();
     }
     if(q.kind===4){
       const seen=q.fixed.includes(i)||q.peek.includes(i);
       tube(g,bark,0,1.45,0,.14,.16,1.05);
       plate(g,seen?[0,1,7][q.pairs[i]]:'?',0,2.05,.22,1.04);
       if(q.fixed.includes(i))lit();
     }
     if(q.kind===5){
       const k=q.wheels[i];tube(g,bark,0,1.45,0,.14,.16,1.05);
       plate(g,times[k],0,2.12,.22,1.19);n.name=times[k]+'季 · 点击转动';
       if(k===q.seasons[i])lit();
     }
   }
 }
 let tree;
 if(lobby||kind==='grown'||kind==='garden'){
   if(kind==='grown'&&!s.finishAt)arch('gate','通往下一层',5,-9.51,true);
   const grove=group(root,lobby?0:-.82,0,lobby?-3.75:-1.73);
   if(lobby)grove.scale.setScalar(.86);
   const spec=speciesOf(s.species);
   const crown=new T.Color(spec.color).lerp(new T.Color(0xfff3b2),.32).getHex();
   tube(grove,leaf,0,.08,0,3.41,3.74,.27,18);
   solid(-.82,-1.73,1.55,1.64,5);
   tree=oakTree(grove,0,0,s.species==='weapon'?9.35:8.68,spec.color,crown);
   tree.rotation.y=0;
   if(s.species==='bean'){
     for(let i=0;i<18;i++)ball(tree,0x41965e,Math.cos(i*.6)*.57,.36+i*.24,Math.sin(i*.6)*.57,.17,.26,.17);
   }
   if(s.species==='forge'||s.species==='weapon'){
     for(let i=0;i<7;i++){
       const a=TAU*i/7;
       tube(tree,spec.color,1.6*Math.cos(a),7.6,1.6*Math.sin(a),.02,1.2,3.8,5,.12).rotation.z=.22*Math.cos(a);
     }
   }
   for(let i=0;i<12;i++){
     const a=i*TAU/12;
     const x=Math.sin(a)*3.04,z=Math.cos(a)*3.04;
     const y=3.38+(i%3)*.48,fruit=group(tree,x,y,z),c=spec.accent;
     tube(tree,wood,x,(y+5.82)/2,z,.021,.035,5.82-y,5);
     fruit.rotation.y=a;
     if(s.species==='weapon'){
       box(fruit,0xe4f7ff,0,.1,0,.17,.77,.1,.26);
       tube(fruit,0xe4f7ff,0,.59,0,0,.13,.23,4,.24);
       box(fruit,c,0,-.27,0,.6,.11,.15,.2);box(fruit,bark,0,-.45,0,.12,.27,.13);
       fruit.rotation.z=-.48;
     }else if(s.species==='ingot'){
       ball(fruit,c,0,0,0,.49,.22,.28,.38);
       ball(fruit,0xffae23,0,.14,0,.26,.22,.21,.37);
       for(const d of [-1,1])box(fruit,c,d*.36,.1,0,.19,.32,.34,.26).rotation.z=-d*.55;
     }else if(s.species==='forge'){
       for(const d of [-1,1])tube(fruit,c,0,d*.22,0,d>0?0:.31,d>0?.31:0,.44,5,.4);
     }else if(s.species==='bean'){
       for(let j=0;j<3;j++)ball(fruit,c,.06*j*j-.12,j*.25-.23,0,.18,.22,.17,.2);
     }else if(s.species==='skill'){
       ball(fruit,c,0,0,0,.24,.24,.24,.58);
       ring(fruit,0x63edff,0,0,0,.39,.58).rotation.x=.38;
     }else if(s.species==='rainbow'){
       plate(fruit,'★',0,0,0,.42);
     }else ball(fruit,gold,0,0,0,.32,.36,.33,.36);
     moving.push(t=>{fruit.position.y=y+.07*Math.sin(t*1.8+i);fruit.rotation.y=a+.24*Math.sin(t+i);});
   }
   for(let i=0;i<10;i++)flowers(grove,3*Math.sin(i*TAU/10),3*Math.cos(i*TAU/10),berries[i%5],1.53);
   if(kind==='grown')moving.push((t,age)=>{const u=Math.min(1,age/1.66);tree.scale.setScalar(.04+.96*(1-(1-u)**3)+.05*Math.sin(Math.PI*u));});
 }
 // Flatten the woodland backdrop into instanced meshes. Interactive objects keep individual hit tests.
 const batches=new Map();land.updateMatrixWorld(true);
 land.traverse(o=>{
   if(!o.isMesh)return;
   const id=o.geometry.id+'-'+o.material.id+'-'+o.castShadow;
   if(!batches.has(id))batches.set(id,[]);
   batches.get(id).push(o);
 });
 for(const objects of batches.values()){
   const source=objects[0],inst=new T.InstancedMesh(source.geometry,source.material,objects.length);
   objects.forEach((o,i)=>inst.setMatrixAt(i,o.matrixWorld));
   inst.receiveShadow=source.receiveShadow;inst.castShadow=source.castShadow;
   root.add(add(inst));
 }
 land.removeFromParent();land.clear();
 const specks=add(new T.BufferGeometry()),points=[];
 for(let j=0;j<174;j++)points.push((r()-.5)*33,r()*8+.23,(r()-.5)*32);
 specks.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const dust=new T.Points(specks,add(new T.PointsMaterial({color:0xffef99,transparent:true,opacity:.83,size:.079,depthWrite:false})));root.add(dust);
 root.updateMatrixWorld(true);solids.updateMatrixWorld(true);
 const pickables=Array.from(nodes.values(),e=>e.obj);
 function pick(ray){
   const part=ray.intersectObjects(pickables,true)[0];if(!part)return null;
   let target=part.object;while(target&&!target.userData.forestId)target=target.parent;
   return nodes.get(target?.userData.forestId);
 }
 function frame(t,age){
   dust.position.y=.26*Math.sin(t*.8);dust.rotation.y=t*.017;
   for(const f of moving)f(t,age);
 }
 return {root,sky,nodes,solids,pick,frame,dispose(){for(const obj of resources)obj.dispose();root.clear();solids.clear();}};
}

export function makeHiker(){
 const body=new T.Group(),torso=group(body,0,.88,0),arms=[],legs=[];
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.79,flatShading:true});
 const black=mat(ink),scarf=mat(0xff9b38),pack=mat(0x597249),white=mat(cream);
 function part(p,geo,m,x,y,z){
   const mesh=new T.Mesh(geo,m);p.add(mesh);mesh.position.set(x,y,z);mesh.castShadow=true;return mesh;
 }
 function stick(p,x,y,z,h,r=.055,m=black){return part(p,new T.CylinderGeometry(r,r,h,8),m,x,y,z);}
 function ball(p,x,y,z,r,m=black){return part(p,new T.IcosahedronGeometry(r,1),m,x,y,z);}
 ball(torso,0,.84,0,.271);stick(torso,0,.29,0,.63,.086);
 stick(torso,0,.585,0,.141,.171,scarf);
 part(torso,new T.BoxGeometry(.37,.39,.26),pack,0,.269,.158);
 part(torso,new T.BoxGeometry(.39,.112,.28),scarf,0,.414,.161);
 const tail=part(torso,new T.BoxGeometry(.147,.48,.079),scarf,.21,.366,.176);tail.rotation.z=.53;
 for(const d of [-1,1]){
   ball(torso,.094*d,.84,-.239,.039,white);
   const arm=group(torso,d*.143,.486,0);arms.push(arm);arm.rotation.z=d*.16;
   stick(arm,0,-.29,0,.57);ball(arm,0,-.6,0,.079);
   const hip=group(torso,d*.102,0,0),knee=group(hip,0,-.405,0);legs.push([hip,knee]);
   stick(hip,0,-.2,0,.418,.064);stick(knee,0,-.196,0,.411,.061);
   const shoe=ball(knee,0,-.39,-.063,.094);shoe.scale.set(1,1,1.8);
 }
 function pose(t,walk){
   const phase=walk.distance*2.7,amp=walk.grounded?Math.min(1,walk.speed||0):.3;
   torso.position.y=.88+Math.abs(Math.sin(phase))*.066*amp;
   for(let i=0;i<2;i++){
     const a=phase+i*Math.PI,step=Math.sin(a)*amp;
     arms[i].rotation.x=-step*.79+(walk.grounded?0:.65);
     legs[i][0].rotation.x=step*.72+.19*amp;
     legs[i][1].rotation.x=-Math.max(0,Math.cos(a))*.89*amp-(walk.grounded?0:.54);
   }
   tail.rotation.x=-.16-.21*amp+.13*Math.sin(t*4);
 }
 function ride(amount){
   torso.rotation.x=-.17*amount;
   for(let i=0;i<2;i++){
     const sign=i?1:-1;
     const [hip,knee]=legs[i];
     hip.rotation.z=sign*1.05*amount;
     hip.rotation.x+=amount*(.72-hip.rotation.x);
     knee.rotation.z=-sign*.86*amount;
     knee.rotation.x+=amount*(-1.12-knee.rotation.x);
     arms[i].rotation.x+=amount*(1.08-arms[i].rotation.x);
     arms[i].rotation.z=sign*(.16+.22*amount);
   }
 }
 return {body,pose,ride,hand:arms[1]};
}
