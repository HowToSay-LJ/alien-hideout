import * as T from './vendor/three.module.js';
import {wide,halfX,halfZ,channels,walls,water,fortress} from './siege-terrain.js';
import {color} from './factory-state.js';
const ink=0x182937,steel=0x496678,gold=0xffb43f,red=0xff4e52,cyan=0x4dffda;
const box=new T.BoxGeometry(),orb=new T.IcosahedronGeometry(1,1),cone=new T.ConeGeometry(1,1,6);
const mats=new Map();
function mesh(g,geo,c,x,y,z,a,b,d,lit=false){
 const key=c+':'+lit;
 if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,flatShading:true}));
 const o=new T.Mesh(geo,mats.get(key));g.add(o);o.position.set(x,y,z);o.scale.set(a,b,d);return o;
}
const block=(g,...p)=>mesh(g,box,...p);
export function field(scene){
 scene.background=new T.Color(0x233859);scene.fog=new T.FogExp2(0x3e5378,wide?.004:.009);
 const sky=new T.Mesh(new T.SphereGeometry(wide?1280:158,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 dir;void main(){vec3 p=normalize(dir);float h=smoothstep(-.06,.39,p.y);vec3 c=mix(vec3(.89,.51,.43),vec3(.08,.16,.34),pow(h,.55));gl_FragColor=vec4(c,1.);}' }));
 scene.add(sky);
 if(wide)mesh(scene,orb,0xffedb5,220,230,-800,55,55,55,true);
 else mesh(scene,orb,0xffedb5,40,14,-97,9,9,9,true);
 for(let i=0;i<54;i++){
   const a=i*.119,r=wide?765:67+12*Math.random(),height=wide?190:5+Math.random()*21;
   mesh(scene,cone,i%2?0x2d4569:0x1a304d,r*Math.cos(a),-4,r*Math.sin(a),wide?92:8,wide?110+Math.random()*165:height,wide?100:10);
 }
 scene.add(new T.HemisphereLight(0xe6faff,0xa3747a,1.75));
 const sun=new T.DirectionalLight(0xffeccb,2.25);sun.position.set(-20,30,12);scene.add(sun);
 if(wide){
   block(scene,0x344f58,0,-.125,0,1000,.24,1000);
   const grid=new T.GridHelper(1000,200,0x729898,0x47636a);scene.add(grid);
   for(const k of [-1,1]){
     block(scene,ink,k*500,1,0,1,2,1000);
     block(scene,ink,0,1,k*500,1000,2,1);
   }
   let seed=147;
   const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   const decor=(geometry,tint,points)=>{
     const m=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:tint,flatShading:true}),points.length);
     const obj=new T.Object3D();
     points.forEach(([x,y,z,w,h],i)=>{
       obj.position.set(x,y,z);obj.scale.set(w,h,w);obj.rotation.y=rand()*6;obj.updateMatrix();m.setMatrixAt(i,obj.matrix);
     });
     scene.add(m);
   };
   const pines=[],trunks=[],stones=[];
   for(let i=0;i<180;i++){
     const a=rand()*964-482,b=rand()*960-480;
     for(let n=0;n<12;n++){
       const x=a+rand()*23-11,z=b+rand()*23-11,k=1+rand()*1.7;
       if(Math.abs(x)<50&&Math.abs(z)<80||channels.some(([mid])=>Math.abs(mid-z)<9)||walls.some(o=>x>o.l-3&&x<o.r+3&&z>o.t-3&&z<o.b+3))continue;
       if(z< -280||n%5===0)stones.push([x,-.1,z,k,k*.55]);
       else{trunks.push([x,k,z,.28*k,k*2]);pines.push([x,2.5*k,z,1.05*k,3.6*k]);}
     }
   }
   decor(cone,0x20635c,pines);decor(box,0x774e32,trunks);decor(orb,0x647381,stones);
   for(const [mid,xs] of channels)for(const x of xs)for(const k of [-1,1]){
     block(scene,0x293d4c,x,.012,mid+k*19,6,.02,32);
     for(let j=0;j<5;j++)block(scene,gold,x,.035,mid+k*(6+j*6),.18,.03,2,true);
   }
 }else{
 block(scene,ink,0,-1.1,0,102,2,74);
 block(scene,fortress?0x394354:0x365263,0,-.125,0,100,.24,72);
 const grid=new T.GridHelper(100,40,0x597181,0x445f70);grid.scale.z=.72;scene.add(grid);
 for(const x of [-38,0,38]){
   const lane=new T.Group();scene.add(lane);lane.position.set(x/2,.016,-11);lane.rotation.y=Math.atan2(-x,44);
   lane.visible=!fortress;const len=Math.hypot(x,44);
   block(lane,0x263e51,0,0,0,3.7,.03,len);
   for(const sign of [-1,1]){
     block(lane,0x70828b,1.75*sign,.023,0,.07,.02,len);
     for(let i=1;i<len;i+=3)block(lane,0xf99373,sign*.37,.03,i-len/2,.78,.015,.11,true).rotation.y=sign*.5;
     block(scene,ink,x+sign*2.3,1.5,-34,1,3,1.5);
     block(scene,red,x+sign*2.3,1.7,-33.2,.28,2.7,.1,true);
   }
   block(scene,steel,x,3.1,-34,6,.7,1.6);
   block(scene,red,x,3,-33.16,4,.2,.1,true);
 }
 for(const sign of [-1,1]){
   for(let j=-48;j<=48;j+=3){
     block(scene,steel,j,.04,sign*36.35,2.82,.47,.8);
     block(scene,sign===1?cyan:red,j,.31,sign*36.35,1,.05,.2,true);
   }
   for(let i=0;i<52;i++){
     const x=sign*(53+Math.random()*12),z=Math.random()*86-43;
     mesh(scene,orb,i%2?0x233348:0x152b43,x,-4,z,1+Math.random()*3,2+Math.random()*6,2.6);
     if(i%6===0)mesh(scene,cone,0x46afa8,x,0,z,.48,4,.48).rotation.z=.4;
   }
   for(let j=-33;j<=33;j+=3)block(scene,ink,sign*50,.04,j,.64,.6,2.85);
 }
 }
 for(const {l,r,t,b} of water){
   block(scene,0x087aa3,(l+r)/2,.06,(t+b)/2,r-l,.09,b-t);
   for(const z of [t,b])block(scene,0x4ce3ee,(l+r)/2,.12,z,r-l,.08,.16,true);
   for(let i=0;i<18;i++){
     block(scene,i%3?0x3bacc8:0x92f4f3,l+1+(r-l-2)*((i*.618)%1),.115,t+.3+(i*2.43)%(b-t-.6),.4+i%5*.32,.02,.065,true);
   }
 }
 for(const [mid,xs] of channels)for(const x of xs){
   block(scene,ink,x,.09,mid,7.4,.15,6.6);
   for(let j=-4;j<=4;j++)block(scene,steel,x,.165,mid+j*.72,7,.055,.67);
   for(const k of [-1,1]){
     block(scene,gold,x+3.23*k,.21,mid,.14,.05,6.6,true);
     for(const z of [mid-3,mid,mid+3]){
       block(scene,ink,x+3.62*k,.46,z,.44,.92,.46);
       block(scene,cyan,x+3.62*k,.96,z,.36,.12,.38,true);
     }
   }
 }
 for(const {l,r,t,b,cave} of walls){
   if(cave)continue;
   const g=new T.Group();scene.add(g);g.position.set((l+r)/2,0,(t+b)/2);
   if(b-t>r-l)g.rotation.y=Math.PI/2;
   const w=Math.max(r-l,b-t)-.76;
   if(fortress)for(const k of [-1,1]){
     const x=k*(w/2-.5);
     block(g,ink,x,1.45,0,1.5,2.9,1.65);
     block(g,t<-7?red:cyan,x,2.8,0,1.55,.17,1.7,true);
     block(g,steel,x,3,0,1.65,.25,1.8);
   }
   block(g,ink,0,1,0,w,2,1);
   block(g,steel,0,2,0,w,.23,1.24);
   for(let j=0;j<Math.floor(w/2);j++){
     const dx=w/Math.floor(w/2),x=-w/2+(j+.5)*dx;
     block(g,0x557386,x,1.05,0,dx-.1,1.35,1.13);
     block(g,j%2?gold:ink,x,1.51,0,dx-.1,.17,1.17,true);
   }
 }
 const stars=new T.BufferGeometry(),pts=[];
 for(let i=0;i<1100;i++)pts.push(Math.random()*170-85,15+Math.random()*65,Math.random()*170-85);
 stars.setAttribute('position',new T.Float32BufferAttribute(pts,3));scene.add(new T.Points(stars,new T.PointsMaterial({size:.11,color:0x6698bc})));
 const pad=mesh(scene,new T.CylinderGeometry(4,4,.07,8),ink,0,.066,11,1,1,1);
 mesh(scene,new T.RingGeometry(3.72,3.83,32),cyan,0,.11,11,1,1,1,true).rotation.x=-Math.PI/2;
}
const shape=new T.RingGeometry(.74,.86,28);
const shadow=new T.CircleGeometry(.68,14);
export function model(u){
 const g=new T.Group(),body=new T.Group();g.add(body);
 const hero=u.kind==='hero',ship=u.kind==='ship',boss=u.kind==='boss',heavy=u.kind==='tank';
 const c=u.duel?(u.clan%2===0?0xff6b38:0xb789ff):u.ally?0x91ff76:hero?gold:ship?0xc790ff:u.b?color[u.b.tier]:boss?0xbb4dff:heavy?0xf47e47:u.kind==='runner'?0xff5579:0xef5963;
 const scale=boss?2:heavy||hero?1.24:ship?1.6:1;
 g.scale.setScalar(scale);
 mesh(g,shadow,0x203341,0,.06,0,1,1,1).rotation.x=-Math.PI/2;
 if(hero)mesh(g,shape,gold,0,.09,0,1,1,1,true).rotation.x=-Math.PI/2;
 if(u.sovereign){
   g.scale.setScalar(4);
   const halo=new T.Group();body.add(halo);halo.position.y=2.2;body.userData.halo=halo;
   for(let j=0;j<3;j++){
     const ring=mesh(halo,shape,[0xffaa24,0xff402e,0xffedbc][j],0,0,0,4.1,4.1,1,true);
     ring.rotation.set(.82,j*Math.PI/3,j);
   }
   mesh(body,orb,ink,0,2.2,0,1.55,1.65,1.55);
   mesh(body,orb,0xff4711,0,2.2,1.1,1.14,1.14,.84,true);
   mesh(body,orb,0x12091a,0,2.2,1.47,.94,.94,.7,true);
   mesh(body,orb,gold,0,2.2,2.1,.14,.54,.14,true);
   for(let i=-2;i<=2;i++){
     mesh(body,cone,gold,i*.58,3.94-Math.abs(i)*.16,0,.35,2.35-Math.abs(i)*.32,.35,true).rotation.z=-i*.24;
   }
   for(const sign of [-1,1])for(let i=0;i<5;i++){
     const x=sign*(1.6+i*.57),y=1.25+i*.52;
     block(body,0x422034,x,y,0,.6,2.92,.75).rotation.z=-sign*.36;
     block(body,gold,x,y,.43,.12,2.7,.14,true).rotation.z=-sign*.36;
     mesh(body,orb,0xff5226,x,y,.62,.28,.28,.28,true);
   }
 }else if(u.emperor){
   g.scale.setScalar(3);
   mesh(body,orb,0x291940,0,1.5,0,1.45,1.55,1.2);
   const halo=new T.Group();body.add(halo);halo.position.y=1.65;body.userData.halo=halo;
   mesh(halo,shape,0xd955ff,0,0,0,3.35,3.35,1,true);
   for(let j=0;j<12;j++){
     const a=j*Math.PI/6;
     mesh(halo,cone,j%3?0x9b57fa:gold,3*Math.sin(a),3*Math.cos(a),0,.23,j%3?.72:1.35,.24,true).rotation.z=-a;
   }
   for(const sign of [-1,1]){
     for(let i=0;i<4;i++){
       const x=sign*(1.3+i*.39);
       block(body,steel,x,1.65+i*.19,-.3,.42,2.5-.21*i,.66).rotation.z=-sign*.52;
       block(body,0xff70ed,x,1.8+i*.19,.12,.15,1.9-.21*i,.12,true).rotation.z=-sign*.52;
     }
     block(body,ink,sign*1.25,1.15,.74,.63,.63,2.3);
     block(body,0xff72f3,sign*1.25,1.15,1.92,.52,.52,.1,true);
   }
   mesh(body,orb,0xff51ee,0,1.66,1,.82,.82,.65,true);
   mesh(body,orb,0x190e36,0,1.66,1.42,.55,.55,.35,true);
   mesh(body,orb,gold,0,1.66,1.75,.11,.42,.1,true);
 }else if(u.titan){
   mesh(body,orb,ink,0,1.48,0,1.25,1.18,1);
   mesh(body,orb,gold,0,1.56,.85,.54,.54,.46,true);
   mesh(body,orb,red,0,1.56,1.18,.32,.32,.24,true);
   for(const side of [-1,1]){
     block(body,steel,side*1.32,1.4,0,.7,1.15,1.16).rotation.z=side*.25;
     block(body,ink,side*1.46,1.2,.62,.48,.48,1.74);
     block(body,gold,side*1.46,1.2,1.51,.38,.38,.12,true);
     for(let i=0;i<3;i++){
       mesh(body,cone,i===1?red:gold,side*(.48+i*.45),2.59-i*.22,0,.29,1.64,.3,true).rotation.z=-side*(.25+i*.23);
       block(body,steel,side*.91,.51,(i-1)*.64,.52,1,.49).rotation.z=side*.38;
     }
   }
   mesh(body,shape,gold,0,1.6,-.6,2.45,2.45,1,true);
 }else if(u.kind==='branch'){
   // Armoured mobile assembly plant
   block(body,ink,0,.62,0,3.6,.85,2.8);
   block(body,steel,0,1.68,0,3.4,1.8,2.6);
   block(body,ink,0,1.24,1.34,2.1,2,.2);
   for(let j=0;j<5;j++)block(body,0x59708a,0,2.14-j*.22,1.46,1.91,.18,.1);
   block(body,u.outpost?red:cyan,0,2.4,1.38,2.2,.14,.12,true);
   block(body,ink,0,2.74,0,3.8,.33,2.92);
   block(body,steel,0,3,0,1.9,.36,1.72);
   for(const sign of [-1,1]){
     block(body,ink,sign*1.78,.48,0,.69,.87,3.3);
     for(let j=-3;j<=3;j++)block(body,steel,sign*2.13,.5,j*.45,.14,.61,.29);
     block(body,gold,sign*1.43,1.64,1.34,.32,1.85,.2);
     block(body,cyan,sign*1.72,2.82,0,.11,.25,2.6,true);
     block(body,ink,sign*1.24,3.18,-.76,.42,1.25,.42);
     block(body,gold,sign*1.24,3.84,-.76,.45,.15,.45,true);
   }
   mesh(body,orb,cyan,0,3.55,0,.38,.38,.38,true);
 }else if(ship){
   block(body,ink,0,.42,0,1.25,.67,3.6);
   block(body,c,0,.8,.25,.8,.45,2.2);
   block(body,cyan,0,1,.6,.57,.3,.8,true);
   for(const s of [-1,1]){
     block(body,c,s*.98,.38,-.23,.8,.45,2.1).rotation.y=s*.31;
     block(body,cyan,s*.87,.36,-1.3,.45,.27,.33,true);
     block(body,steel,s*.63,.36,1.25,.27,.4,1.94);
   }
 }else if(u.kind==='partner'){
   const coat=[0x39bf89,0x488feb,0xd85a39,0x947ec8][u.village%4],skin=0xf3ba87;
   block(body,coat,0,1.04,0,.72,.8,.49);
   block(body,ink,0,.76,0,.76,.14,.52);
   block(body,skin,0,1.72,0,.61,.57,.56);
   block(body,u.job==='采矿'?gold:ink,0,2.04,0,.68,.22,.64);
   block(body,coat,0,1.96,.32,.7,.08,.21);
   block(body,0x744c31,0,1.14,-.37,.66,.62,.26);
   const limbs=body.userData.limbs=[];
   for(const k of [-1,1]){
     block(body,ink,k*.14,1.76,.29,.07,.095,.05);
     const leg=new T.Group(),arm=new T.Group();
     body.add(leg,arm);leg.position.set(k*.19,.72,0);arm.position.set(k*.49,1.34,0);
     block(leg,ink,0,-.31,0,.29,.62,.36);block(leg,0x533b25,0,-.63,.05,.33,.17,.46);
     block(arm,coat,0,-.23,0,.24,.52,.28);block(arm,skin,0,-.58,0,.22,.23,.23);
     limbs.push({arm,leg,k});
   }
   const tool=new T.Group();limbs[1].arm.add(tool);body.userData.tool=tool;
   tool.position.y=-.59;tool.rotation.x=Math.PI/2;
   if(u.job==='护卫')block(tool,ink,0,0,.36,.21,.26,.96);
   else{
     block(tool,0x754827,0,0,.23,.11,.11,.82);
     block(tool,steel,0,0,.65,.18,u.job==='采矿'?.82:.45,.18);
   }
 }else if(hero||u.b){
   block(body,c,0,.77,0,.86,.74,.56);
   mesh(body,orb,c,0,1.34,0,.49,.48,.48);
   block(body,ink,0,1.38,.38,.83,.31,.21);
   block(body,cyan,0,1.4,.5,.56,.1,.08,true);
   for(const s of [-1,1]){
     block(body,ink,s*.22,.28,0,.3,.5,.38);
     block(body,steel,s*.46,.8,.36,.25,.31,1);
     block(body,c,s*.46,.81,.85,.28,.33,.15,true);
     if(u.b?.tier>=5){
       const rank=u.b.tier;
       block(body,ink,s*.56,1.04,0,.43,.36,.66);
       block(body,c,s*.56,1.22,0,.46,.12,.7,true);
       if(rank>=9)mesh(body,cone,c,s*.35,1.83,0,.13,.58,.13,true).rotation.z=-s*.36;
       if(rank>=15)block(body,c,s*.68,1.42,-.3,.16,.24,1.32,true);
       if(rank>=19)block(body,steel,s*.73,1.38,-.3,.32,.39,1.08);
       if(rank>=24)block(body,c,s*.84,1.53,-.53,.23,1.5,.12,true).rotation.z=-s*.73;
       if(rank===29)block(body,gold,s*.22,2.12,0,.16,.62,.18,true).rotation.z=-s*.24;
       if(rank>=12)block(body,gold,s*.59,.95,-.47,.16,1.72,.22,true).rotation.z=-s*.48;
     }
     if(u.b?.wing)block(body,c,s*.8,1,-.3,1,.14,.6).rotation.z=s*.4;
   }
 }else{
   mesh(body,orb,c,0,.89,0,.92,.74,.77);
   mesh(body,orb,ink,0,1.12,.45,.69,.43,.5);
   mesh(body,orb,0xffda50,0,1.26,.8,.29,.24,.23,true);
   for(const s of [-1,1]){
     mesh(body,cone,c,s*.72,1.46,0,.25,.99,.23).rotation.z=-s*.56;
     for(const z of [-.34,.34])block(body,ink,s*.73,.4,z,.28,.84,.24).rotation.z=s*.49;
     if(boss||heavy)block(body,ink,s*.86,.97,.44,.41,.46,1.49);
   }
   if(boss)mesh(body,shape,0xff87dd,0,1.7,0,1.4,1.4,1.4,true).rotation.x=1.4;
 }
 return {g,body};
}
export function battleground(canvas,bars){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,wide?2100:260);
 const renderer=new T.WebGLRenderer({canvas,antialias:true}),ctx=bars.getContext('2d');
 field(scene);
 const v=new T.Vector3(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
 let yaw=0,pitch=.24;
 function turn(dx,dy){yaw+=dx;pitch=T.MathUtils.clamp(pitch+dy,-.14,.57);}
 function follow(hero,build){
   const byFactory=wide&&!build&&Math.abs(hero.x)<3&&hero.z>1&&hero.z<10&&Math.cos(yaw)>.7;
   const dist=byFactory?Math.max(2.8,Math.min(7.4,8.4-hero.z)):(build?9:7.4)*(cam.aspect<.68?1.22:1);
   const angle=build?.49:pitch;
   const height=1.42+dist*Math.tan(angle+.18);
   cam.position.set(hero.x-Math.sin(yaw)*dist,height,hero.z+Math.cos(yaw)*dist);
   cam.rotation.set(-angle,-yaw,0,'YXZ');cam.updateMatrixWorld();
 }
 function resize(){
   const w=innerWidth,h=innerHeight;
   cam.aspect=w/h;cam.fov=cam.aspect<.68?76:62;cam.updateProjectionMatrix();cam.updateMatrixWorld();
   renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);bars.width=w;bars.height=h;
 }
 resize();window.addEventListener('resize',resize);
 function pick(x,y){
   ray.setFromCamera({x:x/innerWidth*2-1,y:1-2*y/innerHeight},cam);
   const p=ray.ray.intersectPlane(ground,new T.Vector3());
   if(!p||Math.abs(p.x)>halfX||Math.abs(p.z)>halfZ)return null;
   return p;
 }
 const band=new T.RingGeometry(8,24,96);
 const veil=new T.MeshBasicMaterial({color:0xbb26ff,transparent:true,opacity:.36,depthWrite:false});
 const danger=new Map(),circle=new T.RingGeometry(.95,1,48);
 const live=new Map(),rays=[];
 function effect(e){
   const line=e.type==='beam',p=new T.Vector3(e.x,1,e.z);
   if(e.type==='ring'){
     const m=mesh(scene,band,e.tint,p.x,.4,p.z,1,1,1,true);m.rotation.x=-Math.PI/2;
     rays.push({line:true,m,t:.35});return;
   }
   if(e.type==='cross'){
     for(const m of [block(scene,gold,0,.85,e.z,100,1.6,4,true),block(scene,gold,e.x,.85,0,4,1.6,72,true)])
       rays.push({line:true,m,t:.25});
     return;
   }
   if(e.type==='strike'){
     const m=mesh(scene,box,e.tint,p.x,9,p.z,1.3,18,1.3,true);
     rays.push({line:true,m,t:.23});return;
   }
   const m=mesh(scene,line?box:orb,e.tint,p.x,1,p.z,.09,.09,.09,true);
   if(line){
     const q=new T.Vector3(e.toX,1,e.toZ);
     m.position.lerp(q,.5);m.lookAt(q);m.scale.z=p.distanceTo(q);
   }
   rays.push({line,m,t:line?.11:.23});
 }
 function render(s,dt){
   for(const [p,g] of danger)if(!s.strikes.includes(p)){scene.remove(g);danger.delete(p);}
   for(const p of s.strikes){
     if(!danger.has(p)){
       const g=new T.Group();g.position.set(p.x,.28,p.z);scene.add(g);
       if(p.ring){
         const area=new T.Mesh(band,veil);area.rotation.x=-Math.PI/2;g.add(area);
         for(const r of [8,24,8])mesh(g,circle,0xf980ff,0,.04,0,r,r,1,true).rotation.x=-Math.PI/2;
       }else if(p.cross){
         for(const side of [-2,2]){
           block(g,gold,-p.x,0,side,100,.08,.14,true);
           block(g,gold,side,0,-p.z,.14,.08,72,true);
         }
         block(g,red,-p.x,0,0,100,.06,.1,true);
         block(g,red,0,0,-p.z,.1,.06,72,true);
       }else for(const c of [0xff244b,0xff9b51])mesh(g,circle,c,0,0,0,5,5,1,true).rotation.x=-Math.PI/2;
       danger.set(p,g);
     }
     if(p.ring){
       const radius=24-16*p.time/2.4;
       danger.get(p).children[3].scale.set(radius,radius,1);continue;
     }
     if(p.cross){
       const bars=danger.get(p).children;
       bars[4].scale.z=bars[5].scale.x=4*(1-p.time/1.8);
       continue;
     }
     const r=5*(1-p.time/1.8);danger.get(p).children[1].scale.set(r,r,1);
   }
   const team=[s.hero,...s.branches,...s.friends,...s.enemies,...(s.realm?.returnees||[])],set=new Set(team);
   for(const [u,{g}] of live)if(!set.has(u)){scene.remove(g);live.delete(u);}
   for(const u of team){
     if(wide&&Math.hypot(u.x-s.hero.x,u.z-s.hero.z)>240){if(live.has(u))live.get(u).g.visible=false;continue;}
     if(!live.has(u)){const m=model(u);live.set(u,m);scene.add(m.g);}
     const {g,body}=live.get(u);g.visible=true;g.position.set(u.x,channels.some(([z])=>Math.abs(u.z-z)<3.3)?.19:0,u.z);g.rotation.y=u.kind==='branch'?0:u.yaw;
     body.position.y=u.kind==='branch'?0:(u.kind==='ship'?2.7:u.b?.wing?1.25:0)+.06*Math.sin(7*s.time+(u.id||0));
     if(u.kind==='partner'){
       const returning=u.goodbye!=null,wave=returning&&u.goodbye<1.5;
       const rig=body.userData;
       rig.tool.visible=!returning;
       rig.travel=(rig.travel||0)+Math.hypot(u.x-(rig.px??u.x),u.z-(rig.pz??u.z));
       rig.px=u.x;rig.pz=u.z;
       const swing=wave?0:.65*Math.sin((returning?u.stride:rig.travel)*2.25);
       body.position.y=Math.abs(swing)*.12;
       for(const {arm,leg,k} of rig.limbs){
         leg.rotation.x=k*swing;
         arm.rotation.x=returning?-k*swing:k===1?-Math.PI/2:-k*swing+.04;
         arm.rotation.z=wave&&k===1?(2.55+.42*Math.sin(u.goodbye*14))*Math.min(1,u.goodbye*5,(1.5-u.goodbye)*5):0;
       }
     }
     if(u.emperor)body.userData.halo.rotation.z=s.time*.65;
     body.rotation.z=u.flash?.19:0;
   }
   for(let i=rays.length-1;i>=0;i--){
     const r=rays[i];r.t-=dt;
     if(!r.line)r.m.scale.setScalar(r.t*5);
     if(r.t<=0){scene.remove(r.m);rays.splice(i,1);}
   }
   renderer.render(scene,cam);
   ctx.clearRect(0,0,bars.width,bars.height);
   const alerts=new Map();
   for(const u of [...team.filter(x=>x!==s.hero),s.base,s.hero]){
     if(wide&&Math.hypot(u.x-s.hero.x,u.z-s.hero.z)>130)continue;
     const hero=u===s.hero,base=u===s.base||u.kind==='branch',boss=u.kind==='boss';
     const y=base?4.8:u.sovereign?21:u.emperor?11:u.titan?7.4:boss?4.6:u.kind==='ship'?6:u.b?.wing?3.4:hero?2.6:2.1;
     v.set(u.x,y,u.z).project(cam);
     if(v.z>1||v.z<0||Math.abs(v.x)>1||Math.abs(v.y)>1){
       if(u.damage||base){
         const dx=u.x-s.hero.x,dz=u.z-s.hero.z;
         const side=dx*Math.cos(yaw)+dz*Math.sin(yaw)>0?'右':'左';
         const key=base?'厂':side;
         alerts.set(key,(alerts.get(key)||0)+1);
       }
       continue;
     }
     const w=base||boss?66:hero?39:Math.max(8,Math.min(29,innerWidth/52));
     const x=Math.round((1+v.x)*innerWidth/2-w/2),top=Math.round((1-v.y)*innerHeight/2);
     ctx.fillStyle='#061325';ctx.fillRect(x-1,top-1,w+2,w<15?4:7);
     ctx.fillStyle=hero?'#ffdf61':u.damage?'#ff4d66':'#54fadc';ctx.fillRect(x,top,w*u.hp/u.max,w<15?2:5);
     if(u.b?.tier>=5&&!u.repairing&&w>=15){
       ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#091423';ctx.fillRect(x-21,top-6,21,15);ctx.fillStyle=color[u.b.tier];ctx.fillText(u.b.tier+1,x-11,top+5);
     }
     if(hero||base||boss||u.goingHome||u.duel||u.repairing||u.kind==='partner'){
       ctx.font=innerWidth<540?'bold 10px system-ui':'bold 12px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#091423';
       const label=u.goingHome?s.realm.clans[u.ally-1].name.slice(0,2)+' · 回营':u.duel?s.realm.clans[u.clan].name.slice(0,2)+(u.retreat?' · 回撤':' · 争矿'):u.goodbye!=null?u.name+' · '+(u.goodbye<1.5?'挥手告别':'返回'+s.realm.clans[u.village].name):(u.kind==='partner'?u.name+' · '+Math.ceil(u.until-s.time)+'秒':u.repairing?'回厂维修':hero?(s.immune>0?'无敌 '+Math.ceil(s.immune)+'秒':'我'):u.outpost?'敌营':base?(u.slot?'副厂 '+u.slot:'主厂'):u.sovereign?'万星主宰':u.emperor?'噬星帝皇':u.titan?'裂星巨神':'母舰')+' '+Math.ceil(u.hp);
       ctx.strokeText(label,x+w/2,top-4);ctx.fillStyle='white';ctx.fillText(label,x+w/2,top-4);
     }
   }
   ctx.font='bold 13px system-ui';ctx.textAlign='center';
   for(const side of ['左','右'])if(alerts.has(side)){
     const x=side==='左'?39:innerWidth-39,y=innerHeight*.47;
     ctx.fillStyle='#371e2edb';ctx.fillRect(x-35,y-18,70,30);
     ctx.fillStyle='#ff9986';ctx.fillText(side==='左'?'◀ 敌 '+alerts.get(side):'敌 '+alerts.get(side)+' ▶',x,y+2);
   }
 }
 function aimAt(x,y,enemies){
   let best=null,error=55;
   for(const u of enemies){
     v.set(u.x,u.sovereign?9:u.emperor?5:u.kind==='boss'?2:1,u.z).project(cam);
     if(v.z>1||v.z<0)continue;
     const r=Math.hypot(x-(v.x+1)*innerWidth/2,y-(1-v.y)*innerHeight/2);
     if(r<error){best=u;error=r;}
   }
   return best||pick(x,y);
 }
 return {scene,cam,renderer,ctx,pick,render,effect,turn,follow,aimAt,reset(){yaw=0;pitch=.24;},get yaw(){return yaw;}};
}