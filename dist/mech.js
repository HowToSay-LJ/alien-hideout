import * as T from './vendor/three.module.js';
const V=T.Vector3,steel=0x536c81,ink=0x162338,gold=0xf79b29,light=0xffcd62,glass=0x0b546c,ice=0x73fcff;
// Build each moving section once. The bevels use two tapered octagonal profiles.
function section(build){
 const positions=[],colors=[];
 function add(g,c,x,y,z,rx=0,ry=0,rz=0){
   if(g.index)g=g.toNonIndexed();
   g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
   const a=g.attributes.position,col=new T.Color(c);
   for(let i=0;i<a.count;i++){positions.push(a.getX(i),a.getY(i),a.getZ(i));colors.push(col.r,col.g,col.b);}
   g.dispose();
 }
 function shell(c,x,y,z,w,h,d,t=1,rx=0,rz=0){
   const g=new T.CylinderGeometry(t*.5,.5,h,8,1,false,Math.PI/8);
   g.scale(w,1,d);add(g,c,x,y,z,rx,0,rz);
 }
 function tube(c,x,y,z,r,h,rx=0,rz=0){
   add(new T.CylinderGeometry(r,r,h,8),c,x,y,z,rx,0,rz);
 }
 build(shell,tube);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
const half=Math.PI/2;
function torso(shell,tube){
 shell(ink,0,1.66,0,1.35,.55,1.05,.76);
 tube(steel,0,1.99,0,.42,.43);
 shell(ink,0,2.49,.08,1.57,1.03,1.29,1.25);
 shell(gold,0,2.03,-.12,1.04,.32,1.29,1.34);
 shell(steel,0,3.03,.07,1.78,.2,1.29,.79);
 shell(ink,0,3.31,-.11,1.02,.5,.91,.82);
 shell(gold,0,3.55,-.13,1.1,.24,1,.69);
 shell(ice,0,3.32,-.5,.72,.115,.23,.86);
 for(const s of [-1,1]){
   shell(gold,s*.75,2.58,-.26,.34,.91,.71,1.55,0,-s*.23);
   shell(steel,s*1.21,2.53,0,.59,.78,.71,1.2,0,s*.21);
   shell(gold,s*1.22,2.97,0,1.06,.61,1.26,.69,0,-s*.24);
   shell(light,s*1.21,3.22,0,.78,.11,.92,.84,0,-s*.24);
   tube(ink,s*1.24,2.12,-.56,.31,1.22,half);
   tube(steel,s*1.24,2.12,-1.19,.21,.63,half);
   tube(ink,s*1.24,2.12,-1.52,.26,.25,half);
   tube(ice,s*1.24,2.12,-1.65,.145,.04,half);
   tube(ink,s*.76,3.38,.42,.325,.89,half-.13);
   for(const dx of [-.11,.11])for(const dy of [-.11,.11])
     tube(0xff6136,s*.76+dx,3.44+dy,-.035,.076,.09,half);
   shell(steel,s*.56,2.62,.8,.57,1.26,.61,.88);
   tube(ink,s*.56,2.29,.79,.32,.28);
   tube(ice,s*.56,2.13,.79,.22,.09);
   for(let j=0;j<3;j++)shell(j===0?ice:ink,s*.56,2.64+j*.14,1.055,.37,.07,.08);
 }
 shell(ink,0,2.51,.73,.44,.86,.38);
 shell(ice,0,2.51,.94,.12,.65,.12);
}
function canopy(shell){
 shell(glass,0,-.4,-.14,1.18,.83,.55,.79,-.23);
 shell(ice,0,-.24,-.405,.75,.09,.09,1,-.25);
 shell(gold,0,-.81,-.05,1.2,.18,.63,.95,-.21);
 for(const s of [-1,1])shell(steel,s*.49,-.4,-.26,.095,.84,.15,1,-.24,s*.11);
}
function thigh(shell,tube){
 tube(ink,0,0,0,.31,.49,0,half);
 shell(steel,0,-.32,0,.5,.68,.55,1.26);
 shell(gold,0,-.29,-.21,.53,.43,.34,1.12);
}
function shin(shell,tube){
 tube(ink,0,0,0,.27,.69,0,half);
 shell(steel,0,-.36,.02,.48,.68,.6,1.25);
 shell(gold,0,-.24,-.18,.5,.67,.5,1.42,-.19);
 shell(light,0,-.02,-.44,.43,.12,.12);
 shell(ink,0,-.73,-.12,.82,.25,1.18,.82);
 shell(steel,0,-.59,-.33,.71,.19,.77,.7,.18);
}
export function mechRenderer(instances,mat){
 const body=instances(section(torso),mat,512),door=instances(section(canopy),mat,512);
 const upper=instances(section(thigh),mat,1024),lower=instances(section(shin),mat,1024);
 const batches=[body,door,upper,lower],pose=new T.Object3D(),root=new T.Matrix4(),m=new T.Matrix4();
 function part(mesh,x,y,z,angle=0){
   pose.position.set(x,y,z);pose.rotation.set(angle,0,0);pose.updateMatrix();
   mesh.setMatrixAt(mesh.count++,m.multiplyMatrices(root,pose.matrix));
 }
 function draw(u,p,yaw,dt,open=0){
   const travel=u.last?Math.min(.45,Math.hypot(p.x-u.last.x,p.z-u.last.z)):0;
   (u.last??=new V()).copy(p);
   u.stride=(u.stride||0)+(Math.min(1,travel/Math.max(.001,dt*3))-(u.stride||0))*Math.min(1,dt*10);
   u.phase=((u.phase||0)+Math.min(dt*13,travel*2.3))%(Math.PI*2);
   const swing=Math.sin(u.phase)*u.stride,bob=Math.abs(swing)*.066;
   root.makeRotationY(yaw);root.setPosition(p);
   part(body,0,bob,0);
   part(door,0,2.99+bob,-.66,open*1.98);
   for(const s of [-1,1]){
     const lift=Math.max(0,Math.cos(u.phase)*s)*u.stride;
     const angle=s*swing*.51+lift*.36+.13;
     const knee=.27+lift*.81;
     const h=1.53+bob;
     part(upper,s*.48,h,0,angle);
     part(lower,s*.48,h-.69*Math.cos(angle),-.69*Math.sin(angle),angle-knee);
   }
 }
 return {draw,begin(){for(const b of batches)b.count=0;},end(){for(const b of batches)b.instanceMatrix.needsUpdate=true;}};
}