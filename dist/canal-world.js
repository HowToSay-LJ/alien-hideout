import * as T from './vendor/three.module.js';
import {makeHiker} from './forest-world.js';
import {plantsPerRow} from './canal-state.js';

const clamp=T.MathUtils.clamp, TAU=2*Math.PI;
const grass=0x97cb60, soil=0x945633, edge=0xe5ab65, stream=0x25bed2;
const smooth=t=>t*t*(3-2*t);
export function farmPath(line){
 const length=line.plots*10,half=line.width/2;
 const bends=line.bends??Array.from({length:line.plots+1},(_,i)=>Math.sin(i*1.75)*1.65);
 function center(s){
   const a=clamp(s,0,length)/10,i=Math.min(line.plots-1,Math.floor(a));
   return T.MathUtils.lerp(bends[i],bends[i+1],smooth(a-i));
 }
 return {center,half,length};
}

// Positive distance follows the stream toward -Z. Each pair of banks shares the same curve.
export function buildFarm(line){
 const {length,half,center}=farmPath(line),root=new T.Group();
 const geometry={box:new T.BoxGeometry(),round:new T.DodecahedronGeometry(1),leaf:new T.OctahedronGeometry(1),
   pine:new T.ConeGeometry(1,1,7),post:new T.CylinderGeometry(1,1,1,10),ring:new T.TorusGeometry(1,.065,4,16)};
 const material=new T.MeshStandardMaterial({flatShading:true,roughness:.94});
 const batches={},dummy=new T.Object3D(),color=new T.Color();
 let seed=1657;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function put(shape,c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);
   dummy.updateMatrix();(batches[shape]??=[]).push([dummy.matrix.clone(),c]);
 }
 const box=(...args)=>put('box',...args),ball=(...args)=>put('round',...args);
 function band(a,b,y,c,from=-12,to=length+16){
   const positions=[],indices=[],n=Math.ceil((to-from)*2);
   for(let i=0;i<=n;i++){
     const s=from+(to-from)*i/n,x=center(s);
     positions.push(x+a,y,-s,x+b,y,-s);
     const j=i*2;
     if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
   const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,flatShading:true}));
   root.add(m);
 }
 box(grass,0,-.85,-length/2,330,1,360);
 band(-half,half,-.18,0xb57449);
 const wet=line.wet??Array(line.plots).fill(true);
 const ripples=[];
 for(let i=0;i<line.plots;i++){
   if(!wet[i])continue;
   const a=i?10*i:-12,b=i===line.plots-1?length+16:10*i+10;
   band(-half,half,-.135,stream,a,b);
   for(const side of [-1,1]){
     const x=side*half;
     band(x-.085,x+.085,-.126,0x93f5ed,a,b);
   }
   for(let j=0;j<(b-a)*1.65;j++)ripples.push({a,b,s:a+rand()*(b-a),x:(rand()-.5)*(line.width-.45),size:.15+rand()*.31});
 }
 const foam=new T.InstancedMesh(geometry.box,new T.MeshBasicMaterial({color:0xc6fff6}),ripples.length);
 foam.frustumCulled=false;root.add(foam);
 let plants=0;
 function fruit(x,s,melon){
   plants++;
   const scale=.88+rand()*.21,y=.24,z=-s;
   put('post',0x744125,x,.169,z,.53,.015,.42);
   for(let k=0;k<5;k++){
     const angle=k*TAU/5+rand()*.25;
     put('leaf',k%2?0x418e33:0x66b932,x+Math.sin(angle)*.32,y+.045,z+Math.cos(angle)*.32,.26,.13,.38,-.36,angle);
   }
   if(melon){
     ball(0x439f39,x,.51,z,.39*scale,.37*scale,.39*scale);
     for(let k=0;k<4;k++)put('ring',0x195f38,x,.51,z,.381*scale,.368*scale,.55*scale,0,k*Math.PI/4);
     put('post',0x588329,x,.88,z,.029,.15,.029,0,0,.44);
   }else{
     const r=.29*scale;
     ball(rand()<.25?0xff603c:0xe82035,x,.58,z,r,r*1.16,r);
     for(let k=0;k<4;k++){
       const a=k*TAU/4;
       put('leaf',0x3e8a34,x+Math.sin(a)*.12,.87,z+Math.cos(a)*.12,.11,.07,.21,.35,a);
       for(const h of [-1,1])ball(0xffdb72,x+Math.sin(a+h*.42)*r*.89,.58+h*.106,z+Math.cos(a+h*.42)*r*.89,.025,.041,.025);
     }
   }
 }
 for(const sign of [-1,1]){
   const x=half*sign;
   const strip=(near,far,y,c,a,b)=>band(Math.min(x+sign*near,x+sign*far),Math.max(x+sign*near,x+sign*far),y,c,a,b);
   strip(0,21,0,grass);
   strip(0,.25,.026,edge);
   strip(.25,2.25,.014,0xeccc8a);
   strip(2.25,2.45,.016,0xcfaa64);
   strip(5.6,5.9,.02,0x74aa46);
   for(let i=0;i<line.plots;i++){
     const from=i*10;
     strip(2.6,5.45,.069,edge,from+.7,from+9.3);
     strip(2.69,5.36,.082,soil,from+.8,from+9.2);
     for(const row of [3.36,4.69]){
       strip(row-.55,row+.55,.16,wet[i]?0xac6842:0xc2844e,from+.88,from+9.12);
       for(let j=0;j<plantsPerRow;j++){
         const s=from+1.53+j*6.94/(plantsPerRow-1);
         if(wet[i])fruit(center(s)+sign*(half+row),s,line.fruit==='melon');
       }
     }
   }
   for(let s=-5;s<length+6;s+=2.5){
     const px=center(s)+sign*(half+6.65),nx=center(s+2.5)+sign*(half+6.65);
     box(0x995a35,px,.54,-s,.16,1.08,.16);
     box(0xffdda0,px,1.09,-s,.2,.1,.2);
     for(const y of [.43,.81])box(0xe8b46d,(px+nx)/2,y,-s-1.25,.09,.122,Math.hypot(nx-px,2.5),0,-Math.atan2(nx-px,2.5));
   }
   for(let j=0;j<length*3;j++){
     const s=rand()*length;
     const px=center(s)+sign*(half+.3+rand()*1.92);
     ball(0xddba76,px,.018,-s,.036+rand()*.12,.012,.04);
     const gx=center(s)+sign*(half+5.9+rand()*.58);
     put('leaf',0x548f35,gx,.115,-s,.09,.19,.08,rand(),0,.4);
     if(j%3===0)ball(j%2?0xffdb36:0xfff8e6,gx,.29,-s,.086);
     if(j%5===0)ball(0xae9672,center(s)+x,.03,-s,.1,.12,.2);
   }
   for(let j=0;j<Math.ceil(length*.9)+22;j++){
     const s=rand()*(length+36)-18,px=sign*(half+10+rand()*28);
     if(sign>0&&Math.abs(s-19)<5&&px<half+17)continue;
     const k=1+rand()*1.8;
     put('post',0x795237,px,.72,-s,.18,2,.18);
     ball(0x73b44d,px,.018,-s,k,.022,k*.83);
     for(let f=0;f<3;f++)put('pine',[0x247858,0x379356,0x69b950][f],px,1.2+k*(.42+f*.47),-s,k*(.88-f*.13),k*1.42,k*(.88-f*.13));
   }
 }
 // Low wooden crossings leave a clear walking path on each bank.
 const crossings=[];
 for(let s=10;s<length;s+=20){
   crossings.push(s);
   const x=center(s),n=Math.ceil((line.width+1.4)/.31);
   for(let j=0;j<n;j++){
     const f=(j+.5)/n;
     box(j%2?0xb97643:0xd89450,x+(f-.5)*(line.width+1.4),.045+.13*Math.sin(Math.PI*f),-s,(line.width+1.4)/n-.012,.14,1.6);
   }
   for(const d of [-1,1]){
     for(const side of [-1,1])box(0x89522f,x+side*half,.47,-s+d*.77,.14,.97,.14);
     box(0xe4ad69,x,.83,-s+d*.77,line.width+.15,.11,.105);
   }
 }
 // A windmill beside the second plot and layered distant hills.
 const mx=half+10.8;
 put('post',0xffedc4,mx,2.42,-19,1.85,4.9,1.85);
 put('pine',0xc95237,mx,5.81,-19,2.3,2.3,2.3);
 box(0x573929,mx,.88,-17.17,.96,1.8,.16);
 const rotor=new T.Group();rotor.position.set(mx,4.46,-16.97);root.add(rotor);
 for(let i=0;i<4;i++){
   const spoke=new T.Group();spoke.rotation.z=i*Math.PI/2;rotor.add(spoke);
   for(const [x,y,w,h,c] of [[0,1.57,.105,3.14,0x80553a],[.32,2.17,.56,1.83,0xfff4cd]]){
     const m=new T.Mesh(geometry.box,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,0);m.scale.set(w,h,.11);spoke.add(m);
   }
 }
 ball(0xe68b35,mx,4.46,-16.82,.3);
 for(let i=0;i<58;i++){
   const x=rand()*170-85,z=i%2?-(length+27+rand()*33):23+rand()*35;
   ball(i%3?0x60a97e:0x468e7c,x,-2,z,14+rand()*15,7+rand()*22,12);
 }
 for(let i=0;i<31;i++){
   const x=rand()*150-75,z=rand()*(length+60)-length-30,y=12+rand()*14;
   for(let k=0;k<4;k++)ball(0xfffdf2,x+3*k,y+(k%3===1?1.3:0),z,3.7,1.8,3);
 }
 for(const [name,copies] of Object.entries(batches)){
   const mesh=new T.InstancedMesh(geometry[name],material,copies.length);
   copies.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(c));});
   root.add(mesh);
 }
 function update(t){
   rotor.rotation.z=t*.46;
   ripples.forEach((r,i)=>{
     const s=r.a+(r.s-r.a+t*1.55)%(r.b-r.a);
     dummy.position.set(center(s)+r.x,-.114,-s);dummy.rotation.set(0,0,0);
     dummy.scale.set(.038,.008,r.size*(.8+.3*Math.sin(i+t*2)));dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix);
   });
   foam.instanceMatrix.needsUpdate=true;
 }
 function dispose(){
   const resources=new Set(Object.values(geometry));
   root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.isInstancedMesh)o.dispose();}});
   for(const r of resources)r.dispose();
 }
 return {root,center,length,half,plants,crossings,dispose,update};
}

export function makeFarmView(canvas,pad){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.06,185);
 scene.background=new T.Color(0xa8e1f6);
 scene.fog=new T.FogExp2(0xc5eafa,.016);
 const sun=new T.DirectionalLight(0xfff0cc,2.1);
 sun.position.set(-14,22,9);
 scene.add(sun,new T.HemisphereLight(0xfffefa,0xccdb9a,1.64));
 const hiker=makeHiker(),keys=new Set(),walk={distance:0,speed:0,grounded:true};
 const shadow=new T.Mesh(new T.CircleGeometry(.46,18),new T.MeshBasicMaterial({color:0x412915,opacity:.22,transparent:true,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;scene.add(hiker.body,shadow);
 const hat=new T.MeshStandardMaterial({color:0xe8aa45,flatShading:true});
 for(const [r,h,y,m] of [[.43,.058,1.86,hat],[.26,.17,1.95,hat],[.27,.055,1.9,new T.MeshStandardMaterial({color:0xc35328})]]){
   const piece=new T.Mesh(new T.CylinderGeometry(r*.91,r,h,14),m);
   piece.position.y=y;hiker.body.add(piece);
 }
 const pos=hiker.body.position,target=new T.Vector3();
 let farm,yaw,pitch,zoom,jump=0,lift=0,frame=0,last=0,drag,stick,axisX=0,axisY=0;
 function respawn(){
   const s=2;
   pos.set(farm.center(s)-farm.half-1.37,.025,-s);
   yaw=.23;pitch=.43;zoom=5.1;lift=jump=0;
   hiker.body.rotation.y=0;
 }
 function release(){
   keys.clear();drag=stick=null;axisX=axisY=0;pad.firstElementChild.style.transform='';
 }
 function hop(){if(walk.grounded){jump=5.7;walk.grounded=false;}}
 function draw(now){
   if(!frame)return;
   const dt=Math.min(.08,Math.max(0,(now-last)/1000));last=now;
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h){pause();return;}
   if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())){
     renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
   }
   const time=now/1000;
   const along=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-axisY;
   const across=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+axisX;
   const scale=(keys.has('ShiftLeft')||keys.has('ShiftRight')?8:4.8)*dt/Math.max(1,Math.hypot(along,across));
   const dx=(Math.sin(yaw)*along+Math.cos(yaw)*across)*scale;
   const dz=(-Math.cos(yaw)*along+Math.sin(yaw)*across)*scale;
   const beforeX=pos.x,beforeZ=pos.z;
   let s=clamp(-pos.z-dz,-1,farm.length+1);
   let x=clamp(pos.x+dx-farm.center(s),-farm.half-6.35,farm.half+6.35);
   const bridge=farm.crossings.find(n=>Math.abs(s-n)<.84);
   if(bridge!==undefined&&Math.abs(x)<farm.half+.14&&Math.abs(s-bridge)>.57&&lift<.89){
     if(Math.abs(-pos.z-bridge)<.6)s=bridge+Math.sign(s-bridge)*.57;
     else s=bridge+Math.sign(s-bridge)*.85;
   }
   pos.x=farm.center(s)+x;pos.z=-s;
   const inBridge=bridge!==undefined&&Math.abs(s-bridge)<.84&&Math.abs(x)<farm.half+.7;
   const ground=inBridge?.115+.13*Math.cos(x*Math.PI/(2*farm.half+1.4)):Math.abs(x)<farm.half?-.26:Math.abs(x)>farm.half+2.6&&Math.abs(x)<farm.half+5.45?.17:.025;
   jump-=14*dt;lift=Math.max(0,lift+jump*dt);
   if(lift===0)jump=0;
   walk.grounded=lift===0;pos.y=ground+lift;
   shadow.position.set(pos.x,Math.max(-.105,ground+.009),pos.z);
   const travel=Math.hypot(pos.x-beforeX,pos.z-beforeZ);
   walk.distance+=travel;walk.speed=travel/Math.max(dt,.001);
   if(travel>.0001)hiker.body.rotation.y=Math.atan2(beforeX-pos.x,beforeZ-pos.z);
   hiker.pose(time,walk);
   const distance=zoom*(camera.aspect<1?1.24:1),back=distance*Math.cos(pitch);
   camera.position.set(pos.x-Math.sin(yaw)*back,1.32+pos.y+distance*Math.sin(pitch),pos.z+Math.cos(yaw)*back);
   camera.lookAt(target.set(pos.x+Math.sin(yaw)*1.42,pos.y+1.18,pos.z-Math.cos(yaw)*1.42));
   farm.update(time);
   renderer.render(scene,camera);
   frame=requestAnimationFrame(draw);
 }
 function pause(){
   cancelAnimationFrame(frame);frame=0;release();
 }
 function show(line){
   pause();
   if(farm){scene.remove(farm.root);farm.dispose();}
   farm=buildFarm(line);scene.add(farm.root);respawn();
   last=performance.now();frame=requestAnimationFrame(draw);
 }
 canvas.addEventListener('pointerdown',e=>{
   canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};
 });
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.id)return;
   yaw+=(e.clientX-drag.x)*.006;pitch=clamp(pitch+(e.clientY-drag.y)*.005,.1,1.28);
   drag.x=e.clientX;drag.y=e.clientY;
 });
 canvas.addEventListener('lostpointercapture',()=>drag=null);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.005,3.3,12);},{passive:false});
 function moveStick(e){
   if(e.pointerId!==stick)return;
   const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
   const d=Math.max(26,Math.hypot(dx,dy));axisX=dx/d;axisY=dy/d;
   pad.firstElementChild.style.transform='translate('+axisX*26+'px,'+axisY*26+'px)';
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick=e.pointerId;moveStick(e);};
 pad.onpointermove=moveStick;
 pad.onlostpointercapture=()=>{stick=null;axisX=axisY=0;pad.firstElementChild.style.transform='';};
 window.addEventListener('keydown',e=>{
   if(!frame||e.target.tagName==='INPUT'||document.querySelector('dialog[open]')||e.metaKey||e.altKey||e.ctrlKey)return;
   if(!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/.test(e.code))return;
   if(e.code==='Space'&&e.target.tagName==='BUTTON')return;
   e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)hop();
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',release);
 return {show,pause,release,respawn,hop};
}
