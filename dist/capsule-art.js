import * as T from './vendor/three.module.js';
const ink=0x281f46,pink=0xff5087,gold=0xffc23c,cream=0xfff6da,aqua=0x6fffe1;
export const colors=[0xff81b0,0x5cedaa,0x56c9ff];
export const capsuleBuilding={
 message:'开张啦！靠近扭蛋机按 F 选配件，花零件马上扭一颗',
 hint:'F 选址建扭蛋厂 · 左键射出扭蛋',height:3.65,
 build(group,part){
   const cylinder=(r,rb,h,y,c,lit)=>part(group,new T.CylinderGeometry(r,rb,h,24),c,0,y,0,lit);
   const ball=(r,x,y,z,c,lit)=>part(group,new T.SphereGeometry(r,14,10),c,x,y,z,lit);
   const block=(w,h,d,x,y,z,c)=>part(group,new T.BoxGeometry(w,h,d),c,x,y,z);
   cylinder(1.45,1.5,.25,.16,ink);
   cylinder(1.31,1.39,1.1,.8,pink);
   cylinder(1.37,1.38,.14,.32,gold);
   cylinder(1.34,1.41,.18,1.36,ink);
   cylinder(1.32,1.35,.1,1.5,aqua,true);
   const shell=ball(1.38,0,2.34,0,0x9ff8ff);
   Object.assign(shell.material,{transparent:true,opacity:.22,depthWrite:false,roughness:.16});
   const drum=new T.Group();drum.position.y=2.34;group.add(drum);
   const half=new T.SphereGeometry(.29,10,6,0,Math.PI*2,0,Math.PI/2);
   for(let i=0;i<19;i++){
     const egg=new T.Group(),angle=i*2.4,y=i*.086-.77,r=Math.sqrt(1-y*y)*.93;
     egg.position.set(r*Math.sin(angle),y,r*Math.cos(angle));egg.rotation.set(i*.32,0,i*.61);drum.add(egg);
     part(egg,half,[...colors,gold][i%4],0,.018,0);
     part(egg,half,cream,0,-.018,0).rotation.x=Math.PI;
     part(egg,new T.CylinderGeometry(.29,.29,.045,10),ink,0,0,0);
   }
   cylinder(1.01,1.14,.16,3.23,ink);
   cylinder(.73,1.08,.27,3.43,pink);
   cylinder(.77,.77,.09,3.6,gold);
   for(const s of [-1,1]){
     const ear=ball(.2,s*.4,3.94,0,pink);
     ear.scale.y=2.4;ear.rotation.z=-s*.34;
     const core=ball(.114,s*.4,3.97,.155,cream);
     core.scale.y=2.62;core.rotation.z=-s*.34;
     ball(.12,s*.34,3.43,.87,ink).scale.y=1.25;
     ball(.04,s*.34-.02,3.49,.974,cream,true);
     block(.16,.07,.08,s*.59,3.35,.8,cream);
   }
   const arrow=part(group,new T.OctahedronGeometry(.21),aqua,0,4.48,0,true);
   block(1.26,.88,.37,0,.85,1.19,ink);
   block(1.34,.13,.64,0,.43,1.41,gold);
   const flap=block(1.02,.58,.09,0,.9,1.4,0xa34689);
   const crank=new T.Group();crank.position.set(.99,.95,1.02);crank.rotation.y=.47;group.add(crank);
   part(crank,new T.CylinderGeometry(.33,.33,.14,16),gold,0,0,.04).rotation.x=Math.PI/2;
   part(crank,new T.BoxGeometry(.5,.13,.15),cream,0,0,.17);
   const lamp=ball(.2,-.93,1,1.06,aqua,true);
   return (dt,t,on,open)=>{
     drum.rotation.y+=dt*(open?6:on?1.35:.2);drum.rotation.z+=dt*(open?4:.31);
     if(on||open)crank.rotation.z-=dt*(open?9:2);
     flap.scale.y+=(Number(!open)-flap.scale.y)*Math.min(1,dt*15);flap.position.y=1.19-.29*flap.scale.y;
     lamp.material.color.setHex(on?aqua:gold);
     arrow.rotation.y=t*2;arrow.position.y=4.64+Math.sin(3*t)*.14;
   };
 }
};

// Batch by primitive so a long train costs the same draw calls as a single pet.
export function petArt(scene){
 const root=new T.Group(),pose=new T.Object3D(),tint=new T.Color();
 root.userData.walkDecoration=true;scene.add(root);root.visible=false;
 const solid=new T.MeshStandardMaterial({roughness:.53,metalness:.08,flatShading:true});
 const lit=new T.MeshBasicMaterial({toneMapped:false});
 const batches={};
 function batch(key,geo,mat=solid,size=128){
   const m=new T.InstancedMesh(geo,mat,size);m.count=0;m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   batches[key]=m;root.add(m);return m;
 }
 batch('ball',new T.SphereGeometry(1,10,7));
 batch('box',new T.BoxGeometry());
 batch('spike',new T.ConeGeometry(1,1,7));
 batch('ring',new T.TorusGeometry(1,.085,5,20),lit);
 batch('flash',new T.SphereGeometry(1,7,5),lit);
 function put(key,c){
   let m=batches[key];
   if(m.count===m.instanceMatrix.count){
     const prev=m;
     m=batch(key,prev.geometry,prev.material,prev.count*2);
     m.instanceMatrix.array.set(prev.instanceMatrix.array);
     m.setColorAt(0,tint);m.instanceColor.array.set(prev.instanceColor.array);m.count=prev.count;
     root.remove(prev);prev.dispose();
   }
   pose.updateMatrix();m.setMatrixAt(m.count,pose.matrix);m.setColorAt(m.count++,tint.set(c));
 }
 function draw(u,time,train,engine){
   const {p,k,yaw}=u,h=Math.floor(k%9/3),leg=k%3,c=colors[h],big=k>=9;
   const a=Math.cos(yaw),b=Math.sin(yaw),pop=Math.min(1,u.age*3);
   const scale=(big?1.58:1)*(.22+.78*pop);
   const bounce=Math.sin(time*8+u.phase),jump=leg===1?Math.abs(bounce)*.75:leg===2?.72+.12*bounce:.04*bounce;
   const base=p.y+(train?.14*bounce:jump)*scale;
   function at(shape,col,x,y,z,w,d=w,l=w,rz=0,rx=0){
     pose.position.set(p.x+(a*x+b*z)*scale,base+y*scale,p.z+(a*z-b*x)*scale);
     pose.rotation.set(rx,yaw,rz,'YXZ');pose.scale.set(w*scale,d*scale,l*scale);put(shape,col);
   }
   if(pop<.92){
     at('ball',c,0,.42+Math.sin(pop*Math.PI)*.47+.36*pop,0,.39,.3,.39);
     at('ball',cream,0,.33+Math.sin(pop*Math.PI)*.47-.19*pop,0,.388,.24,.388);
     if(pop<.52)return;
   }
   const chomp=Math.max(0,1-u.since*4);
   at('ball',c,0,.76,0,.55,.46,.49);
   at('ball',cream,0,.62,.211,.448,.305,.345);
   for(const s of [-1,1]){
     if(h===0){
       at('ball',c,s*.254,1.4,0,.13,.44,.12,-s*(.23+.09*bounce));
       at('ball',0xff4a82,s*.254,1.42,.09,.078,.32,.066,-s*(.23+.09*bounce));
       at('ball',0xf3315a,s*.47,.64,.29+(s===1?chomp:0)*.79,.22);
       at('box',cream,s*.48,.59,.13,.29,.25,.14);
     }else if(h===1){
       at('ball',c,s*.28,1.083,.15,.225);
       at('ball',cream,s*.28,1.10,.28,.155);
     }else{
       at('spike',c,s*.55,.68,-.06,.155,.42,.28,-s*1.17);
       at('spike',cream,s*.11,.635,.55,.073,.15,.075,Math.PI);
     }
     const ex=s*(h===1?.28:.214),ey=h===1?1.12:.91,ez=h===1?.407:.436;
     at('ball',ink,ex,ey,ez,.071,.098,.062);
     at('flash',cream,ex-.012,ey+.035,ez+.052,.023);
     if(leg===0||train){
       at('box',ink,s*.22,.28,0,.29,.16,.6);
       for(const z of [-.17,.17])at('ball',train?gold:0x9973ff,s*.27,.15,z,.12,.15,.15);
     }else if(leg===1){
       at('ball',gold,s*.2,.1,0,.18,.09,.24);
       for(let j=0;j<3;j++)at('ring',cream,s*.2,.18+j*.074,0,.115,.115,.11,0,1.37);
     }
   }
   if(!h)at('ball',ink,0,.718,.547,.07,.049,.04);
   if(h===1){
     at('ball',gold,0,.66,.55,.29+chomp*.07,.24,.24);
     at('ball',ink,0,.66,.705,.21,.16,.1);
   }
   if(h===2){
     at('spike',c,0,1.24,-.15,.13,.42,.28,0,-.35);
     at('box',ink,0,.58,.535,.41,.09+chomp*.13,.04);
     at('box',0xffb051,0,.55,.6,.237,.08,.22);
   }
   if(leg===2&&!train){
     at('ball',ink,0,.29,0,.64,.165,.62);
     at('ring',aqua,0,.29,0,.635,.635,.65,0,Math.PI/2);
     at('flash',aqua,0,.13,0,.28,.13,.27);
   }
   if(big){
     at('ring',gold,0,1.36,.16,.265,.265,.21,0,Math.PI/2);
     for(const s of [-1,0,1])at('spike',gold,s*.169,1.485,.18,.112,s?.32:.5,.116,-s*.24);
   }
   if(engine){
     at('box',pink,0,.32,.43,1.11,.21,.49);
     at('flash',gold,0,.36,.738,.125);
     at('box',ink,0,1.62,-.23,.36,.54,.37);
     at('box',gold,0,1.92,-.23,.52,.16,.5);
     for(let j=0;j<3;j++){const q=(time*1.63+j/3)%1;at('ball',cream,0,2.05+q*.89,-.25-q*.7,.18*(1-q));}
   }
 }
 function link(from,to,c,width=.055){
   pose.position.lerpVectors(from,to,.5);pose.lookAt(to);pose.scale.set(width,width,Math.max(.01,from.distanceTo(to)));put('box',c);
 }
 function effect(f){
   const t=Math.min(1,f.age/f.life);
   pose.position.lerpVectors(f.from,f.to,t);
   if(f.kind==='wave'){
     pose.rotation.set(Math.PI/2,0,0);pose.scale.setScalar(.2+t*f.radius);put('ring',aqua);return;
   }
   if(f.kind==='glove'){
     link(f.from,pose.position.clone(),cream,.08);
     pose.position.lerpVectors(f.from,f.to,t);pose.scale.setScalar(.24);put('ball',0xff365f);return;
   }
   pose.position.y+=Math.sin(t*Math.PI)*1.1;
   pose.rotation.set(5*t,t*4,4*t);
   if(f.kind==='bread'){
     pose.scale.set(.48,.52,.17);put('box',0xb25819);
     pose.scale.set(.4,.44,.18);put('box',0xffdf92);
   }else{
     pose.scale.setScalar(.24);put('flash',pink);
     pose.scale.set(.25,.25,.25);put('ring',gold);
   }
 }
 return {
   draw,link,effect,
   start(){root.visible=true;for(const m of root.children)m.count=0;},
   finish(){for(const m of root.children)if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}},
   hide(){root.visible=false;}
 };
}