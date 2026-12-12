import {FINALE_LEVEL} from './finale.js';
import {buildFinale} from './finale-world.js';
import * as T from './vendor/three.module.js';
import {createAlien as alien} from './aliens.js';
import {EXPANSION_LEVELS,buildExpansion} from './maps.js';
import {STAGES,foundation,observerPosition} from './stages.js';
import {buildFrontiers} from './frontiers.js';
import {CITADEL_LEVEL,buildCitadel} from './citadel.js';
import {ULTIMATE_LEVELS,buildUltimate} from './ultimates.js';
import {PRECISION_EXPANSION_LEVELS,buildPrecisionExpansion} from './precision-expansion.js';
import {PRECISION_LEVEL,buildPrecision} from './precision.js';
import {buildPickups} from './pickups.js';
import {enrichSettlements} from './settlements.js';
import {prepareHiding} from './hiding.js';

export const sceneryKit={box,ball,cylinder,beam,mesh,rock,tree,bench,label};
export const LEVELS=[
 {name:'午后庭院',en:'THE COURTYARD',count:6,weather:'24°',condition:'晴 · 微风',sky:0xdfe6d6,ground:0xa5b47c,note:'育苗长廊、储水角、蜂箱和前院菜畦都藏着访客。<br>沿着四周慢慢找，叶尖和木结里可能藏着手脚。'},
 {name:'静谧港口',en:'THE HARBOR',count:7,weather:'19°',condition:'晴 · 海风',sky:0xd9e6e2,ground:0xb0b3a2,note:'船坞货场、修船棚、灯塔和鱼市都有访客。<br>放大箱体接缝，留意细小的手指与关节。'},
 {name:'沙漠信号站',en:'THE OUTPOST',count:8,weather:'32°',condition:'晴 · 干燥',sky:0xeee2c8,ground:0xd6bc86,note:'峡谷、绿洲、营地、晶矿和废车附近都值得搜索。<br>别只盯着中央建筑，四周也藏着同色的小家伙。'},
 ...EXPANSION_LEVELS,CITADEL_LEVEL,...ULTIMATE_LEVELS,PRECISION_LEVEL,...PRECISION_EXPANSION_LEVELS,FINALE_LEVEL
].map((config,index)=>({...config,...STAGES[index]}));
const mats=new Map();
function mat(color){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:1,flatShading:true}));return mats.get(color);}
const unitBox=new T.BoxGeometry(1,1,1),lowSphere=new T.IcosahedronGeometry(1,0),sphere=new T.IcosahedronGeometry(1,1);
function mesh(parent,g,color,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(g,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function box(p,x,y,z,w,h,d,c){return mesh(p,unitBox,c,x,y,z,w,h,d);}
function ball(p,x,y,z,s,c,scale=[1,1,1]){return mesh(p,lowSphere,c,x,y,z,s*scale[0],s*scale[1],s*scale[2]);}
function cylinder(p,x,y,z,rt,rb,h,c,n=8){return mesh(p,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z);}
function beam(p,a,b,r,c){const d=new T.Vector3(...b).sub(new T.Vector3(...a));const m=cylinder(p,...new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5).toArray(),r,r,d.length(),c,6);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;}
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function label(p,text,x,y,z,w=3,h=.8,bg='#e7e3ce',fg='#58634f') {const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg;ctx.font='600 46px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,68);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:1}));m.position.set(x,y,z);p.add(m);return m;}
function tree(p,x,z,s=1,color=0x7e9459){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);p.add(g);cylinder(g,0,1.55,0,.18,.29,3.1,0x85765a,7);beam(g,[0,2.1,0],[.9,3.5,0],.13,0x85765a);ball(g,0,4.5,0,2.1,color,[1,1.1,.9]);ball(g,1.1,3.8,.1,1.5,0x8da064);ball(g,-1.1,3.8,.1,1.4,color);return g;}
function shrub(p,x,y,z,w=1,c=0x829253){ball(p,x,y,z,w,c,[1,.8,.8]);ball(p,x+.6*w,y-.1,z+.2*w,w*.7,0x8b9c5d);}
function pot(p,x,z,s=1,c=0xbd8767){cylinder(p,x,.43*s,z,.55*s,.38*s,.86*s,c);cylinder(p,x,.83*s,z,.58*s,.58*s,.13*s,c);cylinder(p,x,.91*s,z,.47*s,.47*s,.03*s,0x6b6950);shrub(p,x,1.4*s,z,.7*s);}
function bench(p,x,z,rot=0,c=0xa57d55){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rot;p.add(g);for(let i=0;i<3;i++)box(g,0,.8,(i-1)*.24,3.2,.15,.2,c);for(let i=0;i<2;i++)box(g,0,1.3+i*.3,-.42,3.2,.24,.13,c);for(const a of [-1.25,1.25]){box(g,a,.4,0,.14,.8,.7,0x586257);box(g,a,1.16,-.43,.12,1.4,.12,0x586257);}}
function barrel(p,x,y,z,color=0x6e9293){cylinder(p,x,y+.65,z,.48,.48,1.3,color,10);for(const h of [.16,1.1])cylinder(p,x,y+h,z,.5,.5,.08,0x758177,10);cylinder(p,x,y+1.31,z,.43,.43,.03,color,10);}
function crate(p,x,y,z,s=1,c=0xad936a){box(p,x,y+s*.5,z,s,s,s,c);for(const a of [-.38,.38]){box(p,x+a*s,y+.5*s,z+.51*s,.1*s,s,.06*s,0x897452);box(p,x,y+(.5+a)*s,z+.51*s,s,.1*s,.06*s,0x897452);}let b=box(p,x,y+s*.5,z+.55*s,s*1.12,.1*s,.06*s,0x897452);b.rotation.z=.67;}
function lamp(p,x,z,h=5){cylinder(p,x,h*.5,z,.07,.12,h,0x667666);box(p,x,h,z,.7,.25,.6,0x58695c);box(p,x,h-.16,z,.52,.2,.46,0xf4edc1);}
function rock(p,x,z,s=1,c=0xb5a383){const m=ball(p,x,.55*s,z,s,c,[1,.7,.9]);m.rotation.y=x;return m;}

function yard(g,targets){
 // Warm stucco residence and an open terrace.
 box(g,-7.5,3.3,-6.2,9,6.6,6.5,0xe0ba91);box(g,-7.5,6.68,-6.2,9.55,.28,7,0xc58a69);box(g,-7.5,6.91,-9.4,9.5,.4,.25,0xdcb18a);box(g,-12.1,6.91,-6.2,.25,.4,6.5,0xdcb18a);box(g,-2.9,6.91,-6.2,.25,.4,6.5,0xdcb18a);box(g,-9.5,7.45,-7.1,1.2,1.5,1.2,0xd9ab85);box(g,-9.5,8.23,-7.1,1.4,.12,1.4,0xb37f60);
 for(const x of [-10.2,-6.9]){box(g,x,3.6,-2.9,1.65,2.1,.12,0xf3dec0);box(g,x,3.6,-2.81,1.4,1.85,.09,0x658e87);box(g,x,3.6,-2.73,.08,1.9,.09,0xe5cda5);box(g,x,3.6,-2.7,1.45,.08,.08,0xe5cda5);box(g,x,2.53,-2.6,1.95,.15,.48,0xc58a69);box(g,x-1.05,3.6,-2.85,.36,2.1,.15,0x779789);box(g,x+1.05,3.6,-2.85,.36,2.1,.15,0x779789);}
 box(g,-3.9,1.5,-2.87,1.4,3,.15,0x8f9d77);for(let i=0;i<5;i++)box(g,-3.9,.4+i*.5,-2.76,1.3,.035,.08,0x718566);ball(g,-3.4,1.3,-2.66,.07,0xcfb97c);box(g,-3.9,.12,-2.35,2,.24,1,0xd2c0a0);label(g,'N° 08',-3.9,3.7,-2.7,1,.3);
 // Pergola on the left, with a small café table.
 for(const x of [-13.6,-8.6])for(const z of [1.4,5.7])box(g,x,2.3,z,.17,4.6,.17,0x998468);for(let i=0;i<8;i++)box(g,-11.1,4.65,1.3+i*.65,5.5,.13,.22,0xad9576);box(g,-11.1,4.5,1.4,5.5,.16,.17,0x998468);box(g,-11.1,4.5,5.7,5.5,.16,.17,0x998468);cylinder(g,-11.2,1.15,3.6,1.2,1.2,.15,0xd5ba91,12);cylinder(g,-11.2,.6,3.6,.1,.25,1.1,0x8e836d);pot(g,-13.2,5.3,.7);bench(g,-11.2,2.1,0,0xa8936f);
 // Sage garden shed, water tank, and fence.
 box(g,8.8,2.1,-6.7,7.1,4.2,5,0xa3b29a);box(g,8.8,4.25,-6.7,7.5,.3,5.5,0x6f8e7b);for(let i=0;i<9;i++)box(g,5.5+i*.82,2.1,-4.16,.035,4.15,.04,0x91a289);box(g,7.1,1.25,-4.05,1.8,2.5,.15,0x7f9680);box(g,10.2,2.35,-4.03,1.8,1.4,.13,0xd2d7b4);box(g,10.2,2.35,-3.95,1.56,1.15,.07,0x637f73);cylinder(g,10.6,5.3,-6.5,1.15,1.15,1.8,0xaab3a6,12);for(const y of [4.55,5.95])cylinder(g,10.6,y,-6.5,1.17,1.17,.09,0x849584,12);box(g,11.85,3.4,-4.1,.1,6.3,.1,0x7c8c73);for(let i=0;i<13;i++)box(g,11.2,.35+i*.45,-4.1,1.3,.07,.08,0x7c8c73);box(g,10.55,3.4,-4.1,.1,6.3,.1,0x7c8c73);
 for(let i=0;i<14;i++){box(g,16,1.1,-8+i*1.25,.17,2.2,1.06,0x8d9f70);}box(g,15.9,.7,.1,.17,.14,18,0x748a5e);box(g,15.9,1.65,.1,.17,.14,18,0x748a5e);
 // Path, pool, flower beds, and everyday clutter.
 box(g,0,.025,3.3,4,.08,22,0xdbceb1);for(let i=0;i<11;i++)box(g,.1,.08,-6.7+i*1.8,3.7,.05,1.55,0xe4dac2);box(g,-6,.1,8.7,7,.3,4.3,0xe4d4b2);box(g,-6,.27,8.7,6.2,.12,3.6,0x7fb0a1);for(const x of [-9.5,-2.5])box(g,x,.35,8.7,.32,.4,4.7,0xebdfbf);for(const z of [6.5,10.9])box(g,-6,.35,z,7.3,.4,.3,0xebdfbf);box(g,6.3,.25,7.4,6,.5,4.1,0xd5c9a6);bench(g,6.1,7.4);pot(g,8.2,5.8);pot(g,-6,-1.2,.8);pot(g,6.2,-2.5,.65);barrel(g,13,0,-2,0x899d7d);crate(g,5.8,0,-3.1,.9);
 box(g,-14,.35,8,3,.7,4,0xc4a884);shrub(g,-14,1.1,7.2,1.4);shrub(g,-14,1.2,9,1.2);tree(g,-15,-5,1.3);tree(g,14,-10,1.25);tree(g,10,10,.8,0x84905a);tree(g,4,-12,1.1);tree(g,-3,-12,.8);lamp(g,3.2,7.7);box(g,3,1.2,-1.4,.11,2.4,.11,0x9e8863);box(g,3,2,-1.4,1.4,.8,.15,0xc5b28a);label(g,'GARDEN',3,2,-1.3,1.3,.5);
 const r=rng(41);for(let i=0;i<32;i++){const x=4+r()*10,z=-2+r()*12; if(z>5&&x<9)continue;cylinder(g,x,.18,z,.025,.025,.36,0x819752,5);ball(g,x,.4,z,.12,i%2?0xdac88c:0xe6dfb0);}for(let i=0;i<14;i++)rock(g,-17+r()*34,-12+r()*24,.2+r()*.25,0xb4b896);
 alien(g,targets,-13.7,.82,8.2,0x829253,.8,'左侧层层叠叠的花坛里，有片叶子的轮廓不太自然。',.5, 'sprout');
 alien(g,targets,-5.35,1.25,-2.54,0xe0ba91,.9,'看看住宅门旁边，贴着墙站着的那个轮廓。',.35, 'humanoid');
 alien(g,targets,-6.25,6.83,-6.8,0xc58a69,.85,'视线抬高一点：陶土色屋顶的杂物里，有一块矿石不太自然。',.3, 'mineral');
 alien(g,targets,6.35,.87,7.7,0xa57d55,.72,'木长椅上不只有木头。留意靠背前的小家伙。',.25, 'wood');
 alien(g,targets,10.8,4.43,-5.1,0xaab3a6,.8,'绿色小屋顶上，水箱前面是不是多了一个轮廓？',.5, 'machine');
 alien(g,targets,17.25,.08,3.15,0x8d9f70,.88,'沿着右侧围栏外的草丛找，留意木板与草叶间的轮廓。',.1, 'mushroom');
}

function container(p,x,y,z,w=6.5,d=3.6,h=3,color=0xb57557){box(p,x,y+h/2,z,w,h,d,color);const dark=new T.Color(color).multiplyScalar(.82).getHex();for(let i=0;i<14;i++)box(p,x-w/2+.2+i*(w-.4)/13,y+h/2,z+d/2+.035,.055,h-.2,.06,dark);for(const a of [-1,1]){box(p,x+a*w/2,y+h/2,z,.09,h+.1,d+.08,dark);box(p,x,y+(a===1?h:0),z+d/2+.08,w,.12,.1,dark);}label(p,'ORBIT / CARGO',x,y+h*.6,z+d/2+.08,2.3,.4,'#d3c8a8','#5b695d');}
function dock(g,targets){
 box(g,0,-.35,3,42,.7,27,0xb2b6a5);box(g,0,-.4,-14,52,.22,10,0x7ba6a6);for(let i=0;i<16;i++)box(g,-22+i*3,-.26,-13+(i%3)*1.6,1.7,.035,.08,0xa6c6ba);box(g,0,.12,-9.8,42,.28,.8,0xe2d7b8);for(let i=0;i<28;i++)box(g,-20+i*1.5,.3,-9.8,.45,.05,.75,i%2?0x64756a:0xd8bf70);
 container(g,-9,0,-6,8,4,3.4,0xb97f61);container(g,-9,3.4,-6,8,4,3.4,0x87a2a0);container(g,-.8,0,-5.5,6.8,3.8,3.2,0xd0b775);container(g,8.9,0,-5.4,7.6,4,3.5,0x7b9892);container(g,9.8,3.5,-5.4,5.8,4,3.1,0xba8769);container(g,-12,0,2,6.8,3.8,3.1,0xb5b29a);
 for(const x of [0,4])for(const z of [-10,-7])box(g,x,6.9,z,.32,13.8,.32,0xb69e6b);box(g,2,13.7,-8.5,16,.5,3.7,0xd3b879);box(g,2,11,-8.5,4.5,.3,3.7,0xb69e6b);for(let i=0;i<6;i++){beam(g,[-5+i*2.3,13.9,-10],[-3.9+i*2.3,15.3,-10],.08,0xb69e6b);beam(g,[-3.9+i*2.3,15.3,-10],[-2.8+i*2.3,13.9,-10],.08,0xb69e6b);}box(g,1.4,12.4,-7.1,2.3,2.5,2.2,0xbab69a);box(g,1.4,12.7,-5.97,1.9,1.4,.05,0x667d74);beam(g,[-3,13.3,-8],[-3,7.3,-8],.025,0x6c786a);const hook=new T.Mesh(new T.TorusGeometry(.3,.07,6,10,Math.PI*1.6),mat(0x6c786a));hook.position.set(-3,7.1,-8);g.add(hook);
 // Office with striped sunshade.
 box(g,14.7,1.9,3,5.3,3.8,5,0xe2d5b3);box(g,14.7,3.93,3,5.7,.25,5.3,0x879a8a);box(g,14.6,1.6,5.53,1.35,3.2,.12,0x7f9685);box(g,16.3,2.3,5.58,1.3,1.2,.12,0x688d85);label(g,'HARBOR 02',14.6,3.36,5.59,3.7,.4);for(let i=0;i<8;i++)box(g,12.4+i*.65,3,6.1,.65,.1,1.2,i%2?0xcac7a5:0x839b83);cylinder(g,13.3,4.5,2,.6,.6,.9,0xadb4a5,8);
 // Moorings, bollards, rope, storage and forklift.
 for(const x of [-17,-7,5,17]){cylinder(g,x,.45,11,.35,.45,.9,0x586e64);cylinder(g,x,.93,11,.45,.45,.15,0x586e64);}for(let i=0;i<3;i++){const rope=new T.Mesh(new T.TorusGeometry(.65-i*.07,.07,5,12),mat(0xc8b58a));rope.rotation.x=Math.PI/2;rope.position.set(-14,.15+i*.08,8);g.add(rope);}for(const [x,z] of [[-7,4],[-5.8,4.5],[-6.2,3.4]])barrel(g,x,0,z,0x7e9791);crate(g,7,0,6,1.7);crate(g,8.9,0,6,1.7);crate(g,7.3,1.7,6,1.4);crate(g,-16,0,-4,1.7);crate(g,-17.5,0,-2,1.3);
 const f=new T.Group();f.position.set(1.5,0,5.5);g.add(f);box(f,0,.8,0,2.1,1.1,2.8,0xd2ae56);box(f,0,1.5,-.8,2,.6,.9,0xd2ae56);for(const x of [-1.08,1.08])for(const z of [-.8,.9]){const w=cylinder(f,x,.5,z,.5,.5,.3,0x526458,10);w.rotation.z=Math.PI/2;cylinder(f,x,.5,z,.22,.22,.33,0x899783,10).rotation.z=Math.PI/2;}for(const x of [-.85,.85]){box(f,x,2.1,-.8,.1,2.3,.1,0x637366);box(f,x,2.1,1,.1,2.3,.1,0x637366);box(f,x,2,1.6,.13,3.8,.14,0x627569);box(f,x,.25,2.3,.14,.14,1.9,0x627569);}box(f,0,3.3,0,2.2,.18,2.3,0xd3af61);box(f,0,1.45,.1,.8,.35,.8,0x5e6d5d);box(f,0,1.9,-.25,.8,.75,.15,0x5e6d5d);
 for(let i=0;i<9;i++)box(g,-3,.025,-7+i*2.1,.18,.03,1.1,0xe7ddbd);lamp(g,-17,5,5.7);lamp(g,10,9,5.7);for(let i=0;i<4;i++){cylinder(g,6+i*.8,.35,9,.04,.28,.7,0xcba26c);cylinder(g,6+i*.8,.42,9,.13,.17,.13,0xe3d9b9);}
 alien(g,targets,-10.3,3.43,-3.67,0x87a2a0,.9,'左侧叠起的蓝绿色集装箱，前面有一道特别的轮廓。',.25, 'machine');
 alien(g,targets,-.3,.12,-3.28,0xd0b775,.85,'中间的黄色箱体前，藏着一个同样黄色的小家伙。',.25, 'humanoid');
 alien(g,targets,9.1,6.65,-5.4,0xba8769,.85,'看看右侧最高的集装箱顶，几块锈色碎料混在一起。',.3, 'mineral');
 alien(g,targets,-6.7,.1,4.4,0x7e9791,.72,'几个蓝绿色油桶中间，似乎多出了一道弯曲的轮廓。',.5, 'mushroom');
 alien(g,targets,7.3,1.78,6.91,0xad936a,.75,'右前方堆起来的木箱前，木纹里藏着一个轮廓。',.2, 'wood');
 alien(g,targets,15.6,4.08,3.1,0xadb4a5,.8,'港口办公室的屋顶上，还有一位安静的访客。',.2, 'machine');
 alien(g,targets,-12.1,.12,4.65,0xb5b29a,.83,'左前方灰色集装箱的外壁，颜色似乎有点不均匀。',.3, 'humanoid');
}
function cactus(p,x,z,h=3){cylinder(p,x,h/2,z,.24,.3,h,0x87966a,7);ball(p,x,h,z,.25,0x87966a);beam(p,[x,h*.45,z],[x-.75,h*.45,z],.17,0x87966a);cylinder(p,x-.75,h*.6,z,.16,.18,h*.3,0x87966a,7);beam(p,[x,h*.65,z],[x+.65,h*.65,z],.16,0x87966a);cylinder(p,x+.65,h*.77,z,.15,.17,h*.24,0x87966a,7);}
function desert(g,targets){
 box(g,-6.7,2.5,-5.3,9,5,7,0xc8b995);box(g,-6.7,5.1,-5.3,9.4,.25,7.4,0xe0d1ad);box(g,-6.7,5.35,-8.85,9.4,.4,.2,0xc8b995);box(g,-11.2,5.35,-5.3,.2,.4,7,0xc8b995);box(g,-6.7,0,-1.3,10,.4,1.2,0xd9c6a0);for(const x of [-9.2,-4.3]){box(g,x,2.8,-1.76,1.5,1.3,.12,0x7d9390);box(g,x,2.1,-1.6,1.7,.12,.4,0xe3d3b0);}box(g,-6.7,1.65,-1.73,1.6,3.3,.12,0x84978a);label(g,'KEPLER / 03',-6.7,4.2,-1.68,4.5,.5);for(let i=0;i<5;i++)box(g,-6.7,1.2,-1.55+i*.65,3,.08,.35,0xc7b58d);
 // Observatory dome and radio dish.
 cylinder(g,-7,5.5,-5.1,2.7,2.7,.7,0xd9d0b5,16);mesh(g,new T.SphereGeometry(2.65,12,6,0,Math.PI*2,0,Math.PI/2),0xe2dac1,-7,5.84,-5.1);box(g,-7,7.1,-3.5,.36,2.45,.12,0x95a69a);box(g,-7,2.7,-1.7,.1,5.4,.1,0x939783);box(g,-8,2.7,-1.7,.1,5.4,.1,0x939783);for(let i=0;i<12;i++)box(g,-7.5,.25+i*.43,-1.7,1,.06,.08,0x939783);
 box(g,8.5,1.8,-5.2,7,3.6,5.5,0xb4b7a3);box(g,8.5,3.7,-5.2,7.4,.24,5.9,0x899e92);box(g,8.5,1.5,-2.38,2.1,3,.1,0x7a8f85);box(g,6,2.25,-2.35,1.3,1.3,.1,0x758d88);label(g,'RESEARCH',8.5,3.23,-2.31,2.7,.35);cylinder(g,9,5,-5,.14,.26,2.6,0x8b978c);const dish=new T.Group();dish.position.set(9,6.4,-5);dish.rotation.set(.45,0,.3);g.add(dish);mesh(dish,new T.SphereGeometry(2,12,5,0,Math.PI*2,0,Math.PI/3),0xddd8bc,0,0,0);beam(dish,[0,0,0],[0,3.1,0],.05,0x8b978c);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;beam(dish,[Math.cos(a)*1.7,1,Math.sin(a)*1.7],[0,2.8,0],.045,0x8b978c);}
 // Solar array and equipment at the foreground.
 for(let i=0;i<3;i++){const gr=new T.Group();gr.position.set(-10+i*3.3,0,6);g.add(gr);box(gr,0,.7,0,.15,1.4,.15,0x9e9d86);const panel=box(gr,0,1.5,0,2.9,.12,2.8,0x526f75);panel.rotation.x=.25;for(let j=-1;j<=1;j++){const line=box(gr,j*.85,1.58,0,.025,.02,2.75,0x91a6a3);line.rotation.x=.25;}for(let j=-1;j<=1;j++)box(gr,0,1.59-j*.23,j*.9,2.85,.025,.035,0x91a6a3);}
 for(const [x,z,h] of [[14,5,3.3],[-15,0,3],[-13,-10,2.8],[12,10,2],[17,-6,4]])cactus(g,x,z,h);rock(g,-15,7,2.4,0xbfa47c);rock(g,-13.5,9,1.8,0xc6ae85);rock(g,14,-11,2.8,0xbfa47c);rock(g,5,9,2,0xc7ad81);rock(g,7,10,1.2,0xb99c73);barrel(g,4,0,-1,0xa6aa95);barrel(g,5.1,0,-.5,0xa6aa95);crate(g,11.6,0,-1,1.1,0xb6a077);
 box(g,2,1.6,-10,.2,3.2,.2,0x8c8f79);box(g,2,4.7,-10,.14,6.2,.14,0x8c8f79);for(let i=0;i<5;i++)box(g,2,4+i*.8,-10,3-i*.35,.05,.05,0x8c8f79);box(g,2,2,-9.9,.65,1.1,.3,0xb0b4a0);const cable=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(2,7,-10),new T.Vector3(5,5,-7),new T.Vector3(8,3.8,-5)]),new T.LineBasicMaterial({color:0x91967d}));g.add(cable);
 const r=rng(87);for(let i=0;i<42;i++){let x=r()*35-17,z=r()*25-12;if(Math.abs(x)<12&&z<2)continue;rock(g,x,z,.18+r()*.36,0xc2a87c);}for(let i=0;i<18;i++){const x=r()*34-17,z=r()*25-12;for(let j=0;j<3;j++)beam(g,[x,0,z],[x+(j-1)*.2,.3+r()*.2,z+.1],.02,0xb6a575);}
 alien(g,targets,-3.1,.2,-1.44,0xc8b995,.82,'观测站正面的沙色墙边，有一个几乎一样颜色的小家伙。',.3, 'humanoid');
 alien(g,targets,-10.5,5.24,-3.3,0xe0d1ad,.8,'圆顶旁边的屋顶边缘，有个突起与通风口不太一样。',.2, 'mushroom');
 alien(g,targets,-13.4,.1,10.8,0xc6ae85,.85,'左前方那堆岩石中，有一簇矿石的分叉不太自然。',.5, 'mineral');
 alien(g,targets,13.9,.1,5.5,0x87966a,.86,'右边的仙人掌丛中，有一株的分叉形状有些特别。',.1, 'sprout');
 alien(g,targets,7.3,3.85,-3.6,0x899e92,.72,'雷达小屋的绿色屋顶上，留意天线前面的轮廓。',.2, 'machine');
 alien(g,targets,-7,.3,7.65,0x526f75,.78,'太阳能板前，有块蓝灰色的影子不像设备。',.35, 'machine');
 alien(g,targets,4.4,.1,1.2,0xa6aa95,.75,'小屋前面的两个储存桶中间，还有一个轮廓。',.25, 'mushroom');
 alien(g,targets,5.1,.3,10.5,0xc7ad81,.8,'右前方沙色大石头前，藏着最后一位害羞的访客。',.2, 'mineral');
}

// Faceted, continuous mounds sit inside the playable scene, with flat borders
// so paths and building foundations remain readable from the observation point.
function terrain(p,x,z,w,d,h,color,seed=1,y=0){
 const rand=rng(seed),n=8,positions=[],colors=[],height=[];
 for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){
  const u=ix/n,v=iz/n,edge=Math.sin(u*Math.PI)*Math.sin(v*Math.PI);
  height.push(y+.015+edge*h*(.7+.22*Math.sin(u*8+v*5)+rand()*.2));
 }
 const vertex=(ix,iz)=>[x+(ix/n-.5)*w,height[iz*(n+1)+ix],z+(iz/n-.5)*d];
 for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++)for(const tri of [[[ix,iz],[ix,iz+1],[ix+1,iz]],[[ix+1,iz],[ix,iz+1],[ix+1,iz+1]]]){
  const c=new T.Color(color).multiplyScalar(.96+rand()*.08);
  for(const [vx,vz]of tri){positions.push(...vertex(vx,vz));colors.push(c.r,c.g,c.b);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,flatShading:true});const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;m.userData.ownedMaterial=true;p.add(m);return m;
}
function grass(p,x,y,z,s=1,color=0x839358){
 for(let j=0;j<5;j++){const a=j*2.4;const blade=mesh(p,new T.ConeGeometry(.055*s,.6*s,3),color,x+Math.cos(a)*.17*s,y+.25*s,z+Math.sin(a)*.17*s);blade.rotation.z=Math.sin(a)*.32;}
}
function pipeStack(p,x,y,z,color=0x8d9b8b){
 for(let row=0;row<2;row++)for(let i=0;i<3-row;i++){
  const tube=new T.Mesh(new T.CylinderGeometry(.27,.27,2.4,8,1,true),mat(color));tube.rotation.z=Math.PI/2;tube.position.set(x,y+.28+row*.5,z+i*.6+row*.3);tube.castShadow=true;tube.receiveShadow=true;p.add(tube);
 }
}
function enrichLandscape(g,index){
 const rand=rng(581+index);
 if(index===0){
  // Uneven orchard banks, terraced beds and a dry creek replace empty lawn.
  terrain(g,-17.1,-1.8,6,21,1.55,0xa3b27a,1);
  terrain(g,0,-12.7,25,4.5,1.5,0x9aab75,2);
  terrain(g,12.2,9.4,9,7.5,.88,0xa6b879,3);
  terrain(g,-4,12.5,14,3.8,.7,0xaeba85,4);
  for(let row=0;row<3;row++){
   const x=-17.3+row*.75,z=5.8-row*2.2,y=.24+row*.28;
   box(g,x,y,z,4,.35,1.8,0xc2ad85);box(g,x,y+.2,z,3.65,.1,1.5,0x8d9565);
   for(let j=0;j<4;j++)shrub(g,x-1.3+j*.82,y+.55,z,.46,0x829253);
  }
  for(let i=0;i<13;i++){const z=-1+i*.95,x=12.9+Math.sin(i*.6)*.9;rock(g,x,z,.48+rand()*.38,0xb4b896);rock(g,x+.6,z,.3+rand()*.3,0xa6ae8c);}
  for(const [x,z,s]of [[-18,-8,.8],[-18,3,.72],[-2,-13,.72],[7,-12,.8],[17.6,-4,.8],[-16,12,.7]])tree(g,x,z,s,0x899c64);
  for(let i=0;i<30;i++){let x=-18+rand()*36,z=-12+rand()*25;if(Math.abs(x)<3||x>-11&&x<-2&&z>5&&z<11||x>-13&&x<12&&z<-2)continue;shrub(g,x,.32,z,.45+rand()*.45,i%3?0x90a367:0x829253);grass(g,x+.6,.05,z,.8);}
  // Blend the roof silhouette into storage pots, roof tiles and vents.
  for(const [x,z,h]of [[-7.3,-7.2,.9],[-6.4,-7.7,.6],[-5.4,-7.1,.75],[-6,-5.5,.65]]){
   cylinder(g,x,6.86+h*.5,z,.3,.36,h,0xc58a69,7);cylinder(g,x,6.86+h,z,.33,.33,.08,0xc58a69,7);
  }
  for(let i=0;i<7;i++)box(g,-4.1,6.9+i*.07,-7.4,1.3,.06,.65,0xc58a69);
  box(g,-7.3,7.15,-5.3,.75,.6,.8,0xc58a69);
  // Lattice, creeping plants and pots break up the wall target's outline.
  for(let i=0;i<6;i++)box(g,-5.8+i*.19,1.5,-2.67,.025,2.4,.04,0xc49f79);
  for(let i=0;i<6;i++)box(g,-5.32,.4+i*.4,-2.65,1.05,.025,.05,0xc49f79);
  for(const [x,y]of [[-5.72,.9],[-5.65,1.45],[-5.4,1.1],[-5.78,2.1]])ball(g,x,y,-2.55,.23,0x9ca773);
  pot(g,-5.45,-1.9,.82);pot(g,-4.55,-1.5,.62,0xc58a69);
  shrub(g,-13.45,1.05,8.8,.68,0x829253);shrub(g,-14.35,1.25,8.1,.72,0x829253);
  crate(g,5.6,.6,7.9,.52,0xa57d55);box(g,6.9,1.35,7.55,.42,.8,.28,0xa57d55);pot(g,7.4,8.15,.6);
  cylinder(g,10.05,4.83,-5.05,.38,.38,.8,0xaab3a6);cylinder(g,11.35,4.77,-5.5,.3,.3,.68,0xaab3a6);pipeStack(g,9.4,4.4,-6,0xaab3a6);
  for(let i=0;i<10;i++){const z=-1+i*.85;grass(g,16.45,.02,z,1.25,0x8d9f70);if(i%2===0)shrub(g,16.7,.48,z,.6,0x8d9f70);}
  for(let i=0;i<6;i++)rock(g,-17+rand()*5,10+rand()*3,.65+rand()*.5,0xa9b38a);
 }else if(index===1){
  // A rocky tidal edge and stepped loading aprons give the port depth.
  box(g,0,-.45,15.5,47,.22,8.5,0x85a9a2);
  terrain(g,-18,3,6.5,21,1.2,0x9ba58c,10);
  terrain(g,18.7,-4.2,5.5,13,.75,0xa2aa95,11);
  for(let i=0;i<30;i++){const x=-21+i*1.5,z=13.5+Math.sin(i*1.3)*.8;rock(g,x,z,.65+rand()*.95,i%3?0xabb2a0:0x929f8d);}
  for(let i=0;i<13;i++)rock(g,-20+rand()*3,-10+i*1.6,.6+rand()*.7,0x99a58f);
  for(let j=0;j<3;j++){box(g,-11+j*.4,.16+j*.16,9.8-j*.55,6-j*.8,.3,2,0xbfc1ac);}
  for(const [x,z]of [[-17,-7],[-18,6],[18.4,-6],[17,9]]){grass(g,x,.1,z,1.5,0x8c9e7a);shrub(g,x+.3,.4,z+.5,.6,0x8d9e7b);}
  container(g,-16.1,0,-8,4.2,2.8,2.8,0x9ca793);container(g,14.2,0,-9,4.4,3,2.7,0xa7a991);
  for(const [x,y,z,s]of [[-16,0,1,1.3],[-16,1.3,1,1.05],[-15,0,7,.95],[-8.2,0,7,1.2],[-9.5,0,6.6,1],[-8.2,1.2,7,.9],[4.6,0,8,1.1],[9.8,0,8.4,.8],[12,0,8,1.1]])crate(g,x,y,z,s);
  pipeStack(g,-11,0,8.5,0x89978c);pipeStack(g,4.6,0,2,0x899b91);pipeStack(g,-8.8,6.85,-6.6,0x87a2a0);
  for(const [x,z]of [[-7.6,4.2],[-6.8,5.1],[-5.4,3.4],[-8.2,3.2]])barrel(g,x,0,z,0x7e9791);
  // Cargo paraphernalia repeat the silhouettes and colours of hidden aliens.
  box(g,-10.7,4.12,-3.67,.4,1.4,.4,0x87a2a0);box(g,-9.6,3.8,-3.7,.55,.75,.5,0x87a2a0);
  for(let i=0;i<5;i++)box(g,-.6+i*.23,.33,-2.85,.15,.65,.65,0xd0b775);
  for(const [x,z,h]of [[8.4,-5.5,.65],[9.8,-5.1,.45],[10.4,-6.2,.7]])box(g,x,6.68+h/2,z,.65,h,.75,0xba8769);
  for(let i=0;i<4;i++)box(g,8.9,6.72+i*.1,-4.6,1.8,.08,.55,0xba8769);
  box(g,7.85,2.18,7.1,.5,.9,.6,0xad936a);crate(g,6.65,1.7,7.3,.5,0xad936a);
  for(const [x,z]of [[14.8,3.5],[16.3,2.5],[15,1.7]])cylinder(g,x,4.42,z,.27,.32,.8,0xadb4a5,8);
  box(g,-12.65,.7,4.35,.38,1.4,.28,0xb5b29a);box(g,-11.6,.45,4.24,.5,.9,.3,0xb5b29a);
  for(let i=0;i<6;i++){box(g,11.5+i*.6,.1,10.5,.55,.16,1.5,0x9da58d);}
 }else{
  // Interlocking dune fields, eroded mesas, a dry wadi and ruined walls.
  terrain(g,-16,-1,8,22,2,0xd1b683,20);
  terrain(g,15.8,-1,8,22,1.4,0xd5bc88,21);
  terrain(g,0,-12,33,6.5,2,0xccae7b,22);
  terrain(g,1.5,11.8,12,5,1,0xd9c18e,23);
  terrain(g,-13.5,12.5,10,4,.65,0xd7bc88,24);
  for(const [x,z,h,s]of [[-18,-9,3.3,2.2],[-16,-12,4.3,2.6],[17,-10,3.8,2.5],[18,1,2.4,1.5],[-18,5,2.2,1.6]]){
   cylinder(g,x,h*.5,z,s*.72,s,h,0xbba17b,5);cylinder(g,x,h*.74,z,s*.85,s*.85,.22,0xc9b086,5);rock(g,x+1,z+1,s*.6,0xc6aa7c);
  }
  for(let i=0;i<17;i++){const x=-.8+Math.sin(i*.43)*1.2,z=-9+i*1.28;rock(g,x,z,.35+rand()*.5,0xbba079);rock(g,x+1,z,.25+rand()*.3,0xc5aa7c);}
  for(let row=0;row<3;row++)for(let i=0;i<5-row;i++)box(g,-17.7+i*.7,.2+row*.4,9.5,.68,.38,.7,0xc6ae85);
  for(let i=0;i<6;i++)box(g,11.5+i*.65,.22,8.5,.61,.44,.75,0xbca17b);
  for(const [x,z,h]of [[12.9,5.9,1.2],[14.9,5.3,1.7],[14.6,6.7,.8],[16.2,9,2.4],[-15,10.8,1],[-17,-4,1.5]])cactus(g,x,z,h);
  for(let i=0;i<27;i++){let x=-19+rand()*38,z=-12+rand()*25;if(x>-12&&x<13&&z<-1)continue;rock(g,x,z,.3+rand()*.65,i%2?0xc2a87c:0xd1b884);grass(g,x+.4,.06,z,.7,0xb6a575);}
  // Sandstone fragments and ducts hide each target's lower outline.
  for(let i=0;i<4;i++)box(g,-3.5+i*.48,.3,-.9,.42,.6,.55,0xc8b995);
  box(g,-3.8,.5,-1.25,.65,1,.7,0xc8b995);box(g,-2.4,.22,-.4,.8,.44,.5,0xc8b995);
  for(const [x,z,h]of [[-10.9,-2.8,.7],[-9.8,-3.5,.5],[-10.6,-4.1,.8]])cylinder(g,x,5.25+h*.5,z,.28,.35,h,0xe0d1ad,7);
  rock(g,-13.1,11.3,.62,0xc6ae85);rock(g,-14.1,11.6,.73,0xc6ae85);
  pipeStack(g,6.1,3.85,-5.2,0x899e92);box(g,7.95,4.05,-3,.4,.4,.7,0x899e92);
  box(g,-7.6,.45,7.4,.4,.9,.4,0x526f75);for(let i=0;i<5;i++)box(g,-6.3,.12+i*.08,7.8,1.2,.05,.85,0x526f75);
  barrel(g,3.2,0,.4,0xa6aa95);cylinder(g,5,.4,.7,.25,.25,.8,0xa6aa95,8);
  rock(g,5.8,11.2,.6,0xc7ad81);rock(g,4.4,11,.55,0xc7ad81);
 }
}

function concealTargets(g,targets,index){
 const observer=observerPosition(index);
 const kinds=[['leaves','pots','tiles','wood','vents','leaves'],['cargo','cargo','tiles','barrels','wood','vents','cargo'],['rock','vents','rock','cactus','vents','panels','barrels','rock'],['vents','rock','rock','cargo','vents','wood','leaves','rock'],['rock','wood','leaves','leaves','barrels','rock','wood','leaves'],['rock','cargo','vents','rock','panels','rock','vents','cargo']][index];
 targets.forEach((a,i)=>{
  const s=a.group.scale.x,c=a.color.getHex(),p=a.group.position;
  const toward=new T.Vector3(observer.x-p.x,0,observer.z-p.z).normalize();
  const side=s*(a.type==='humanoid'?.32:.7);
  const x=p.x+toward.x*.55-toward.z*side,z=p.z+toward.z*.55+toward.x*side;
  // At this short distance the prop conceals the torso, leaving a readable
  // upper outline. Ray tests verify the actual final geometry for each spot.
  const h=(s*a.height*.46+.55*(observer.y-p.y)/Math.hypot(observer.x-p.x,observer.z-p.z))*.72;
  switch(kinds[i]||({mineral:'rock',sprout:'leaves',mushroom:'rock',machine:'vents',wood:'wood',humanoid:'cargo'}[a.type])){
   case 'leaves':ball(g,x,p.y+h*.45,z,h*.62,c,[1,.9,.75]);ball(g,x-.25,p.y+h*.5,z-.15,h*.53,c);break;
   case 'pots':cylinder(g,x,p.y+h*.48,z,s*.48,s*.6,h*.96,c,7);cylinder(g,x,p.y+h*.94,z,s*.5,s*.5,.08,c,7);box(g,x,p.y-.06,z-.2,s*1.5,.12,1.1,c);break;
   case 'tiles':for(let j=0;j<5;j++)box(g,x+(j%2)*.08,p.y+h*(j+.5)/5,z,s*1.4,h/5*.94,s*.75,c);break;
   case 'wood':box(g,x,p.y*.5,z,h,p.y,h,c);crate(g,x,p.y,z,h,c);break;
   case 'cargo':box(g,x,p.y+h*.5,z,s*1.2,h,s*.7,c);for(let j=0;j<3;j++)box(g,x-s*.4+j*s*.4,p.y+h*.5,z+s*.36,.035,h,.03,c);if(p.y>2)box(g,x,p.y-.08,z-.2,1.7,.15,1.3,c);break;
   case 'vents':cylinder(g,x,p.y+h*.5,z,s*.52,s*.52,h,c,8);cylinder(g,x,p.y+h,z,s*.59,s*.59,.06,c,8);break;
   case 'barrels':cylinder(g,x,p.y+h*.5,z,s*.58,s*.58,h,c,10);break;
   case 'rock':ball(g,x,p.y+h*.44,z,h*.65,c,[1,.86,.8]);break;
   case 'cactus':cylinder(g,x,p.y+h*.5,z,s*.3,s*.35,h,c,7);ball(g,x,p.y+h*.96,z,s*.31,c);break;
   case 'panels':box(g,x,p.y+h*.5,z,s*1.35,h,.12,c).rotation.y=.1;break;
  }
 });
}

export function createWorld(index,layoutSeed=0,supplySeed=0,customSupplies,options={}){
 if(index===12)return buildFinale(LEVELS[12],LEVELS,createWorld,layoutSeed,supplySeed,options.supplyVersion,customSupplies);const g=new T.Group(),targets=[],config=LEVELS[index];
 const kit={box,ball,cylinder,beam,mesh,rock,crate,barrel,label,terrain,grass,pipeStack,rng,alien};
 const natural=(index>=6&&index<=8)||options.natural;
 const finish=world=>{
  const result=options.raw?world:enrichSettlements(prepareHiding(world,index,kit,{natural}),index);
  if(customSupplies?.some(p=>p.extra))landExtraPickups(result);
  return result;
 };
 if(index>=9){
  if(index===9)buildPrecision(g,targets,kit,layoutSeed,natural);else buildPrecisionExpansion(index,g,targets,kit,layoutSeed,natural);const pickups=buildPickups(index,g,null,kit,supplySeed,customSupplies,options.supplyVersion);
  const ground=mesh(g,new T.PlaneGeometry(300,300),config.backdrop,0,-2,0);ground.rotation.x=-Math.PI/2;ground.userData.background=true;
  return finish({group:g,targets,pickups,config,activeFloor:0});
 }
 if(index>=6){
  const floors=(index===6?buildCitadel(g,targets,kit,layoutSeed):buildUltimate(index,g,targets,kit,layoutSeed)),pickups=buildPickups(index,g,floors,kit,supplySeed,customSupplies,options.supplyVersion);
  const sea=mesh(g,new T.PlaneGeometry(700,700),config.backdrop,0,-3,0);sea.rotation.x=-Math.PI/2;sea.userData.background=true;
  return finish({group:g,targets,pickups,config,floors,activeFloor:0});
 }
 const floor=foundation(index);box(g,floor.center.x,-.65,floor.center.z,config.width,1.3,config.depth,config.ground).rotation.y=floor.rotation;box(g,floor.center.x,-1.42,floor.center.z,config.width-.5,.26,config.depth-.5,config.hill??(index===2?0xb6a17a:0x8b9776)).rotation.y=floor.rotation;const backdrop=new T.Mesh(new T.PlaneGeometry(600,600),mat(config.backdrop??(index===2?0xe2cfab:index===1?0xa6c2b8:0xd3ddc2)));backdrop.rotation.x=-Math.PI/2;backdrop.position.y=-1.7;backdrop.receiveShadow=true;backdrop.userData.background=true;g.add(backdrop);
 const r=rng(99+index);for(let i=0;i<22;i++){const a=i/22*Math.PI*2,radius=config.wide?config.width*.75+45:43;const x=Math.cos(a)*(radius+r()*24),z=Math.sin(a)*(radius+r()*24)-7;const hill=ball(g,x,-2,z,5+r()*10,config.hill??(index===2?(i%2?0xcbb892:0xd8c29b):index===1?0xa1b9ac:(i%2?0xbdcaaa:0xc4cfb5)),[1,.5,1]);hill.castShadow=false;hill.userData.background=true;}
 if(index===0)yard(g,targets);else if(index===1)dock(g,targets);else if(index===2)desert(g,targets);else buildExpansion(index,g,targets,{box,ball,cylinder,beam,mesh,rock,crate,barrel,label,terrain,grass,pipeStack,rng,alien});
 if(index<3)enrichLandscape(g,index);buildFrontiers(index,g,targets,{box,ball,cylinder,beam,mesh,rock,crate,barrel,label,terrain,grass,pipeStack,rng,alien});concealTargets(g,targets,index);
 targets.forEach(a=>a.floor=0);const pickups=buildPickups(index,g,null,kit,0,customSupplies,options.supplyVersion);
 return finish({group:g,targets,pickups,config,activeFloor:0});}

// New boxes land on the local surface, including elevated roofs and platforms.
function landExtraPickups(world){
 world.group.updateMatrixWorld(true);
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 for(const box of world.pickups.filter(p=>p.extra)){
  const root=box.group.parent,origin=box.group.getWorldPosition(new T.Vector3());origin.y+=150;
  ray.set(origin,down);
  const hit=ray.intersectObject(root,true).find(({object})=>{
   for(let p=object;p&&p!==root;p=p.parent)if(!p.visible||p.userData.pickup||p.userData.alien||p.userData.background)return false;
   return true;
  });
  if(hit)box.group.position.y=root.worldToLocal(hit.point.clone()).y+.1;
 }
}

export function disposeWorld(world){const geo=new Set(),textures=new Set();world.group.traverse(o=>{if(o.isMesh){if(![unitBox,lowSphere,sphere].includes(o.geometry))geo.add(o.geometry);if(o.material.map){textures.add(o.material.map);o.material.dispose();}else if(o.userData.ownedMaterial)o.material.dispose();}});geo.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());world.targets.forEach(a=>{a.skin.dispose();});}
