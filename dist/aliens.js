import * as T from './vendor/three.module.js';

export const SPECIES={
 mineral:{name:'矿簇拟态',height:1.48,focus:[.12,.83,.2],clue:'矿石侧面的三根突起，排列得像手指。'},
 sprout:{name:'叶芽拟态',height:1.72,focus:[.12,1.15,.15],clue:'有片叶子末端分成了三根手指，根部还藏着小脚。'},
 mushroom:{name:'菌伞拟态',height:1.44,focus:[.1,1.05,.1],clue:'菌盖下面多出了一只弯着手肘的小手。'},
 machine:{name:'机匣拟态',height:1.55,focus:[.05,.9,.2],clue:'外壳的接缝错了位，侧面还有一只抓住边缘的小手。'},
 wood:{name:'木结拟态',height:1.22,focus:[.1,.67,.3],clue:'木结边的枝杈像三根手指，树皮下还露着脚趾。'},
 humanoid:{name:'拟人访客',height:1.8,focus:[0,1.42,.2],clue:'看似一块凸起的表面，其实有蜷起的膝盖和手掌。'},
 iceblade:{name:'冰片拟态',height:1.64,focus:[.1,.85,.16],clue:'扇形薄冰的裂口里，三根小指头正扶着冰缘。'},
 pinecone:{name:'松塔拟态',height:1.45,focus:[.1,.77,.2],clue:'一枚松塔鳞片弯成了手掌，底部还露着脚趾。'},
 curledleaf:{name:'卷叶拟态',height:1.17,focus:[.1,.62,.15],clue:'卷起的叶缘下面，有一只握住叶脉的小手。'},
 shell:{name:'螺壳拟态',height:1.35,focus:[.12,.68,.2],clue:'螺壳开口伸出的不是触角，而是一只带手指的小手。'},
 coil:{name:'环缆拟态',height:1.26,focus:[.12,.63,.2],clue:'盘起的电缆末端长出了手指，弯折处像人的肘关节。'},
 geode:{name:'空心矿壳拟态',height:1.45,focus:[.1,.81,.22],clue:'空心矿壳的洞沿被一只小手抓着，底部藏着三根脚趾。'}
};

// Each specimen has its own silhouette and real geometric tells. Every part,
// including eyes, fingers and seams, shares the exact camouflage material.
export function createAlien(parent,targets,x,y,z,color,scale,hint,rotation=0,type='humanoid'){
 const info=SPECIES[type],g=new T.Group(),parts=[],clueMeshes=[],eyeMeshes=[];
 const skin=new T.MeshStandardMaterial({color,roughness:1,flatShading:true});
 const box=new T.BoxGeometry(1,1,1),facet=new T.IcosahedronGeometry(1,0),round=new T.IcosahedronGeometry(1,1);
 function add(geo,px,py,pz,sx=1,sy=1,sz=1,tell=false){
  const m=new T.Mesh(geo,skin);m.position.set(px,py,pz);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;g.add(m);parts.push(m);
  if(tell){m.userData.clue=true;clueMeshes.push(m);}return m;
 }
 function link(a,b,r=.065,tell=false){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),mid=new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5);const m=add(new T.CylinderGeometry(r,r,v.length(),5),...mid.toArray(),1,1,1,tell);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
 function hand(px,py,pz,size=1){
  add(facet,px,py,pz,.16*size,.13*size,.085*size,true);
  for(let j=0;j<3;j++){const dx=(j-1)*.105*size;const finger=add(box,px+dx,py+.16*size,pz+.02*size,.067*size,(j===1?.26:.2)*size,.07*size,true);finger.rotation.z=-(j-1)*.17;}
  const thumb=add(box,px-.18*size,py+.01*size,pz+.03*size,.18*size,.065*size,.08*size,true);thumb.rotation.z=-.5;
 }
 function foot(px,py,pz,size=1){add(round,px,py,pz,.16*size,.08*size,.22*size,true);for(let j=0;j<3;j++)add(facet,px+(j-1)*.085*size,py-.015*size,pz+.2*size,.055*size,.045*size,.085*size,true);}
 if(type==='mineral'){
  const core=add(facet,0,.52,0,.64,.48,.49);core.rotation.set(.2,.3,.1);
  add(facet,-.4,.3,.13,.37,.27,.36).rotation.z=.4;
  add(facet,.3,.4,-.22,.39,.34,.38).rotation.y=.8;
  for(const [px,py,pz,h,r,tilt]of [[-.22,.93,0,.66,.19,-.22],[.08,1.1,-.12,.75,.17,.18],[.36,.8,.01,.47,.15,.4]]){
   const crystal=add(new T.CylinderGeometry(0,r,h,5),px,py,pz);crystal.rotation.z=tilt;
  }
  link([.37,.45,.2],[.57,.64,.28],.085,true);hand(.64,.7,.32,.85);foot(.35,.1,.31,.8);foot(-.22,.08,.24,.72);
 }else if(type==='sprout'){
  link([0,.08,0],[0,1.13,0],.13);
  for(const [px,py,pz,sz,rot]of [[-.36,.72,0,.54,-.85],[.32,.9,-.05,.6,.8],[-.19,1.21,-.08,.48,-.45],[.08,1.4,0,.42,.15],[.4,.46,.03,.4,1.1]]){
   const leaf=add(facet,px,py,pz,.22,sz,.1);leaf.rotation.z=rot;
  }
  link([.15,.94,.12],[.5,1.1,.2],.07,true);hand(.55,1.15,.22,.85);foot(.17,.07,.13,.65);
 }else if(type==='mushroom'){
  add(new T.CylinderGeometry(.17,.25,.85,7),0,.5,0);
  add(facet,0,1.03,0,.73,.32,.59);
  add(new T.CylinderGeometry(.56,.65,.075,9),0,.94,0);
  add(facet,-.23,1.19,.05,.2,.1,.2);
  link([.15,.55,.12],[.44,.37,.21],.08,true);link([.44,.37,.21],[.6,.65,.28],.065,true);hand(.61,.7,.3,.83);
  foot(-.12,.08,.13,.7);
 }else if(type==='machine'){
  add(box,-.27,.64,0,.53,1.05,.64);
  add(box,.3,.68,0,.52,.97,.61).rotation.z=-.025;
  add(box,0,1.2,-.01,1.15,.13,.72);
  for(let j=0;j<4;j++)add(box,-.27,.42+j*.16,.337,.34,.035,.045);
  link([-.27,1.25,-.05],[-.27,1.46,-.05],.035);add(facet,-.27,1.47,-.05,.075,.055,.06);
  // This is a bent arm, although at a distance it reads as a cable.
  link([.53,.45,0],[.76,.68,.12],.075,true);link([.76,.68,.12],[.62,.92,.28],.065,true);hand(.59,1.0,.35,.75);
  foot(.33,.08,.24,.72);
 }else if(type==='wood'){
  const log=add(new T.CylinderGeometry(.46,.55,.9,7),0,.49,0);log.rotation.x=Math.PI/2;
  for(const radius of [.16,.29,.4])add(new T.TorusGeometry(radius,.018,4,9),0,.49,.463);
  add(box,-.4,.5,0,.11,.6,1.02).rotation.z=-.2;
  link([.32,.55,0],[.54,.71,.12],.11,true);hand(.62,.8,.18,.9);
  foot(.25,.075,.39,.75);foot(-.22,.08,.3,.7);
 }else if(type==='iceblade'){
  add(facet,0,.13,0,.67,.13,.38);
  for(const [px,h,tilt]of [[-.37,.95,-.38],[0,1.53,.05],[.34,1.16,.34]]){
   const shard=add(new T.CylinderGeometry(0,.25,h,3),px,.12+h/2,-.04,1,1,.35);shard.rotation.z=tilt;
  }
  link([.3,.49,.12],[.48,.67,.2],.055,true);hand(.48,.74,.22,.64);foot(-.2,.075,.25,.65);
 }else if(type==='pinecone'){
  add(round,0,.59,0,.39,.57,.34);
  for(let row=0;row<4;row++)for(let j=0;j<5;j++){
   const angle=j*Math.PI*2/5+row*.58,r=.35-row*.055;
   const scale=add(facet,Math.sin(angle)*r,.3+row*.25,Math.cos(angle)*r,.22-row*.025,.21,.13);scale.rotation.set(.3,angle,(j-2)*.08);
  }
  link([0,1.12,0],[.13,1.36,.02],.055);
  link([.2,.53,.19],[.38,.55,.33],.055,true);hand(.43,.7,.35,.65);foot(-.15,.065,.24,.7);
 }else if(type==='curledleaf'){
  const sections=[[.13,.48,.12],[.16,.26,.55],[.22,-.05,.65],[.38,-.35,.5],[.68,-.43,.35],[.88,-.26,.24],[.83,-.08,.12]],vertices=[],indices=[];
  sections.forEach(([py,pz,w],i)=>{for(const side of [-1,0,1])vertices.push(side*w,py+(side===0?.035:0),pz);if(i)for(let j=0;j<2;j++){const a=(i-1)*3+j,b=i*3+j;indices.push(a,b,a+1,a+1,b,b+1);}});
  const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute(vertices,3));blade.setIndex(indices);blade.computeVertexNormals();add(blade,0,0,0);skin.side=T.DoubleSide;
  for(let i=1;i<sections.length;i++)link([0,sections[i-1][0]+.05,sections[i-1][1]],[0,sections[i][0]+.05,sections[i][1]],.022);
  link([.15,.39,.06],[.4,.35,.24],.055,true);hand(.45,.49,.29,.7);foot(-.3,.065,.24,.62);
 }else if(type==='shell'){
  add(round,-.07,.57,-.08,.57,.55,.34);
  for(let n=0;n<18;n++){
   const a=n*.48,r=.08+n*.022;
   const segment=add(box,-.07+Math.cos(a)*r,.59+Math.sin(a)*r,.29,.16,.14,.11);segment.rotation.z=a+.55;
  }
  const lip=add(new T.TorusGeometry(.27,.09,5,8,Math.PI*1.65),.37,.3,.14);lip.rotation.y=.35;
  link([.38,.24,.15],[.62,.22,.3],.075,true);hand(.67,.38,.34,.72);foot(-.22,.06,.2,.65);
 }else if(type==='coil'){
  for(let n=0;n<3;n++){const loop=add(new T.TorusGeometry(.52-n*.05,.095,5,10),-.08,.16+n*.16,0);loop.rotation.x=Math.PI/2;loop.rotation.z=n*.12;}
  link([-.51,.47,0],[-.63,.79,.04],.085);link([-.63,.79,.04],[-.27,.97,.03],.085);add(box,-.24,.97,.03,.24,.18,.2);
  link([.39,.38,.08],[.66,.21,.2],.08,true);link([.66,.21,.2],[.68,.45,.29],.07,true);hand(.67,.53,.32,.72);
  foot(-.26,.06,.28,.65);
 }else if(type==='geode'){
  add(facet,-.1,.52,-.18,.58,.55,.27);
  const rim=add(new T.TorusGeometry(.47,.17,3,7),-.1,.63,.08,1,1.12,1);rim.rotation.z=.2;
  for(const [px,py,angle]of [[-.36,.43,-.6],[.11,.47,.5],[-.27,.89,.4]]){const inner=add(new T.ConeGeometry(.1,.28,4),px,py,.18);inner.rotation.z=angle;}
  link([.28,.48,.15],[.47,.68,.21],.065,true);hand(.46,.79,.25,.75);foot(-.21,.065,.28,.75);
 }else{
  add(round,0,.76,0,.25,.4,.19);
  add(round,-.035,1.39,0,.33,.34,.25);
  for(const sign of [-1,1]){
   const eye=add(round,sign*.13-.035,1.42,.23,.1,.115,.012);eye.rotation.z=sign*-.3;eyeMeshes.push(eye);
  }
  link([-.2,.9,0],[-.33,.62,.11],.065);link([-.33,.62,.11],[-.16,.52,.27],.06);hand(-.1,.54,.3,.55);
  link([.2,.94,0],[.39,.88,.13],.065);hand(.42,1,.2,.67);
  link([-.1,.46,0],[-.3,.25,.2],.09,true);link([-.3,.25,.2],[-.26,.07,.32],.065,true);
  link([.1,.45,0],[.25,.43,.29],.09,true);link([.25,.43,.29],[.21,.08,.4],.065,true);
  foot(-.26,.06,.36,.65);foot(.21,.06,.43,.65);
 }
 g.position.set(x,y,z);g.scale.setScalar(scale*.62);g.rotation.y=rotation;parent.add(g);
 const a={id:targets.length,type,speciesName:info.name,height:info.height,focus:new T.Vector3(...info.focus),group:g,skin,color:new T.Color(color),eyeMeshes,parts,clueMeshes,hint,clue:info.clue,found:false,originY:y};
 parts.forEach(m=>m.userData.alien=a);targets.push(a);return a;
}
