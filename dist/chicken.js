import * as T from './vendor/three.module.js';
const V=T.Vector3,tau=2*Math.PI;
const yellow=0xffcf29,red=0xf33424,orange=0xff8223,black=0x341326;
let bird,mini;
// Combine the rubber body, comb, eyes, beak and feet once for the entire flock.
export function chickenModel(simple=false){
 if(simple?mini:bird)return (simple?mini:bird).clone();
 const positions=[],colors=[];
 function blob(color,x,y,z,w,h,d,tilt=0){
   const g=new T.IcosahedronGeometry(1,simple?0:1);
   g.scale(w,h,d);g.rotateX(tilt);g.translate(x,y,z);
   const p=g.attributes.position,c=new T.Color(color);
   for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));colors.push(c.r,c.g,c.b);}
   g.dispose();
 }
 blob(yellow,0,.06,.06,.34,.38,.4);
 blob(yellow,0,.45,-.12,.15,.47,.16,-.28);
 blob(yellow,0,.91,-.25,.27,.28,.26);
 blob(red,0,1.18,-.21,.086,.17,.17);
 blob(orange,0,.89,-.52,.19,.118,.15);
 blob(black,0,.89,-.62,.123,.082,.064);
 for(const s of [-1,1]){
   blob(0xffffef,s*.16,1,-.423,.101,.116,.097);
   blob(black,s*.17,1.02,-.495,.05,.07,.05);
   blob(orange,s*.15,-.37,0,.113,.089,.22);
   if(!simple){
     blob(0xffab13,s*.29,.12,.1,.125,.22,.31,.3);
     blob(orange,s*.15,-.24,.03,.06,.19,.06);
     blob(red,.03,1.145,-.21+s*.145,.084,.111,.1);
   }
 }
 if(!simple){
   blob(red,0,.67,-.38,.08,.139,.075);
   blob(red,0,.48,-.13,.165,.058,.18);
   blob(yellow,0,.22,.41,.16,.25,.12,.74);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 const model=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.6,flatShading:true,emissive:0x321400}));
 if(simple)mini=model;else bird=model;
 return model.clone();
}

export function squeaker(audio){
 const clips=new Map();
 let last=-1;
 return (pitch=0,loud=false)=>{
   if(!audio.enabled||(!loud&&performance.now()-last<135))return;
   audio.prepare();const ctx=audio.context;if(!ctx)return;
   last=performance.now();
   const key=pitch+(loud?10:0);
   if(!clips.has(key)){
     const duration=loud?.72:.29,rate=ctx.sampleRate;
     const clip=ctx.createBuffer(1,Math.ceil(rate*duration),rate),v=clip.getChannelData(0);
     let phase=0;
     for(let i=0;i<v.length;i++){
       const u=i/v.length,t=i/rate;
       const hz=(480+pitch*58)*(1+.94*Math.sin(Math.pow(u,.48)*Math.PI)-.52*u+.11*Math.sin(106*t));
       phase+=tau*hz/rate;
       v[i]=Math.tanh(1.8*Math.sin(phase)+.82*Math.sin(2*phase)+.25*Math.sin(3*phase))*Math.min(1,u*35,(1-u)*12)*(.81+.18*Math.sin(89*t));
     }
     clips.set(key,clip);
   }
   audio.play(clips.get(key),loud?.24:.14);
 };
}

export function createFlock(scene,resolve,burst,squeak){
 const source=chickenModel(true),pose=new T.Object3D(),birds=[],eggs=[];
 const flock=new T.InstancedMesh(source.geometry,source.material,5200);
 const clutch=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshStandardMaterial({color:0xfff2c7,emissive:0x441b02}),130);
 for(const m of [flock,clutch]){
   m.frustumCulled=false;m.userData.walkDecoration=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);
 }
 let storm=null,run,world,floor,area,age=0,squawk=0;
 const hurt=new Map(),toward=new V();
 function reset(){
   birds.length=eggs.length=flock.count=clutch.count=0;storm=null;hurt.clear();age=0;run=null;
 }
 function launch(type,item,mission,map,walker,camera,charge=0){
   if(run!==mission||world!==map||floor!==mission.floor)reset();
   run=mission;world=map;floor=run.floor;area=walker.scene;
   const dir=camera.getWorldDirection(new V()),start=walker.eye.clone();
   if(type==='storm'){
     storm={start:age,sent:0,item};
     squeak(1,true);return;
   }
   if(type==='bomb'){
     eggs.push({p:start.addScaledVector(dir,.5),v:new V(0,-16,0),born:age,item,bomb:true});
     squeak(2);return;
   }
   if(type==='rain'){
     const max=area.bounds.max,min=area.bounds.min;
     for(let i=0;i<1000;i++){
       const a=i*2.3999632,r=23*Math.sqrt((i+.5)/1000);
       const x=T.MathUtils.clamp(start.x+Math.cos(a)*r,min.x+.2,max.x-.2),z=T.MathUtils.clamp(start.z+Math.sin(a)*r,min.z+.2,max.z-.2);
       const y=area.ground(x,z,start.y+14)??area.baseY;
       birds.push({p:new V(x,y+10+Math.random()*7,z),v:new V(Math.sin(a)*6,-6,Math.cos(a)*6),born:age+Math.random()*4,scale:.47,base:y,rain:true,bounces:0,item});
     }
     squeak(1,true);return;
   }
   if(type==='egg'){
     const p=start.addScaledVector(dir,.83);
     eggs.push({p,v:dir.multiplyScalar(12).addScaledVector(new V(0,1,0),2.7),born:age,item});
     squeak(3);return;
   }
   const scale=.54+charge*.23;
   birds.push({p:start.addScaledVector(dir,.45),v:dir.multiplyScalar(32+charge*2),born:age,bounces:0,scale,item,gun:type==='gun',charge,struck:new Set()});
   if(type==='gun')squeak(2);else squeak(-1,true);
 }
 const ray=new T.Raycaster(),step=new V(),normal=new V();
 function move(b,dt,egg){
   b.v.y-=dt*18;
   step.copy(b.v).multiplyScalar(dt);
   const length=step.length(),radius=egg?.16:b.scale*.38;
   if(!b.rain&&length>.00001){
     ray.set(b.p,step.normalize());ray.far=length+radius;
     const walls=area.near(b.p.x,b.p.z,ray.far).filter(e=>!e.object.userData.nukeDestroyed).map(e=>e.object);
     const hit=ray.intersectObjects(walls,false).find(h=>h.face&&normal.copy(h.face.normal).transformDirection(h.object.matrixWorld).dot(b.v)<0);
     if(hit){
       b.p.copy(hit.point).addScaledVector(normal,radius+.02);
       if(egg){b.rest=true;return;}
       b.v.reflect(normal);if(normal.y>.6)b.v.y=Math.max(b.v.y,5);
       b.bounces++;squeak(b.bounces%4);return;
     }
   }
   b.p.addScaledVector(b.v,dt);
   if(b.rain){
     if(b.p.y<=b.base+radius&&b.v.y<0){
       b.p.y=b.base+radius;b.v.y=6+Math.random()*6;b.bounces++;
       if(!b.storm)b.base=area.ground(b.p.x,b.p.z,b.p.y+1)??area.baseY;
       if(age>=squawk){squeak(b.bounces%4);squawk=age+.14;}
     }
   }
   for(const axis of ['x','z']){
     const lo=area.bounds.min[axis],hi=area.bounds.max[axis];
     if(b.p[axis]<lo||b.p[axis]>hi){
       b.p[axis]=T.MathUtils.clamp(b.p[axis],lo,hi);b.v[axis]*=-1;b.bounces++;
     }
   }
   if(b.p.y<area.baseY+radius){
     b.p.y=area.baseY+radius;b.v.y=Math.max(6,-b.v.y);b.bounces++;if(egg)b.rest=true;
   }
 }
 function chase(b,targets){
   let best=Infinity,lock=null;
   const speed=b.v.length(),chain=b.struck.size>0;
   for(const t of targets){
     if(b.struck.has(t.a))continue;
     toward.subVectors(t.point,b.p);
     const d=toward.length();
     if(d<.001||d>(chain?12:b.gun?65:30)+b.charge*2)continue;
     const dot=toward.dot(b.v)/(d*speed||1);
     if(!chain&&dot<(b.gun?.42:.78))continue;
     const score=d+(1-dot)*(chain?2:18);
     if(score<best){best=score;lock=t;}
   }
   if(lock)b.v.subVectors(lock.point,b.p).setLength(32+b.charge*2);
 }
 function frame(dt,mission,map,playing){
   if(!run)return;
   if(run!==mission||map!==world||floor!==mission.floor||mission.status!=='active'){reset();return;}
   if(!playing)return;
   age+=dt;flock.count=clutch.count=0;
   const targets=world.targets.filter(a=>!a.found&&!a.phaseUntil&&a.floor===floor&&a.group.visible)
     .map(a=>({a,point:a.group.localToWorld(a.focus.clone())}));
   if(storm){
     const elapsed=age-storm.start,limit=Math.min(10000,Math.floor(elapsed*10000/12));
     const {min,max}=area.bounds;
     while(storm.sent<limit){
       const i=storm.sent++,a=i*2.3999632;
       const target=targets.length&&i%3===0?targets[(i/3)%targets.length].point:null;
       const x=target?target.x+Math.sin(a)*3:min.x+(max.x-min.x)*Math.random();
       const z=target?target.z+Math.cos(a)*3:min.z+(max.z-min.z)*Math.random();
       const base=target?target.y-.6:area.ground(x,z,area.baseY+35)??area.baseY;
       birds.push({p:new V(x,base+11+Math.random()*5,z),v:new V(-Math.sin(a)*4,-9,-Math.cos(a)*4),born:storm.start+i*.0012,scale:.53,base,rain:true,storm:true,bounces:0,item:storm.item});
     }
     if(elapsed>=15)storm=null;
   }
   // Only check birds against nearby targets.
   const cells=new Map(),empty=[];
   for(const t of targets){
     const {x,z}=t.point;
     for(let i=Math.floor((x-2.4)/6);i<=Math.floor((x+2.4)/6);i++)
       for(let j=Math.floor((z-2.4)/6);j<=Math.floor((z+2.4)/6);j++){
         const key=i*65536+j;
         if(!cells.has(key))cells.set(key,[]);
         cells.get(key).push(t);
       }
   }
   const hits=new Map();
   function hit(t,damage,rain=false){
     if(rain){
       if((hurt.get(t.a)??0)>age)return;
       hurt.set(t.a,age+.2);
     }
     hits.set(t.a,{...t,damage:damage+(hits.get(t.a)?.damage??0)});
   }
   for(let i=birds.length-1;i>=0;i--){
     const b=birds[i],life=age-b.born;
     if(life<0)continue;
     if(b.bounces>=30||life>(b.storm?3:b.rain?7:b.gun?3:18)){birds.splice(i,1);continue;}
     if(!b.rain)chase(b,targets);
     const steps=b.rain?1:Math.max(1,Math.ceil(dt/.012));
     for(let j=0;j<steps;j++){
       move(b,dt/steps,false);
       const radius=b.rain?2.4:1.1+b.scale;
       const nearby=b.rain?cells.get(Math.floor(b.p.x/6)*65536+Math.floor(b.p.z/6))??empty:targets;
       for(const t of nearby){
         if(t.point.distanceToSquared(b.p)>radius*radius)continue;
         if(b.rain){hit(t,25,true);continue;}
         if(b.struck.has(t.a))continue;
         b.struck.add(t.a);
         hit(t,Math.round(b.item.power*(3.25+b.charge*.6)));
         if(b.struck.size>=3+Math.floor(b.charge))break;
       }
       if(!b.rain&&b.struck.size>=3+Math.floor(b.charge))break;
     }
     if(!b.rain&&b.struck.size>=3+Math.floor(b.charge)){birds.splice(i,1);continue;}
     pose.position.copy(b.p);pose.rotation.set(life*9,i*2.4,Math.sin(life*6));pose.scale.setScalar(b.scale);pose.updateMatrix();
     if(flock.count<5200)flock.setMatrixAt(flock.count++,pose.matrix);
   }
   for(let i=eggs.length-1;i>=0;i--){
     const e=eggs[i],life=age-e.born;
     if(!e.rest)move(e,dt,true);
     if(life>10||e.bomb&&e.rest||targets.some(t=>t.point.distanceToSquared(e.p)<3**2)){
       eggs.splice(i,1);burst(e.p,0xffbb37,9,.72);
       for(const t of targets)if(t.point.distanceToSquared(e.p)<(e.item.range+(e.bomb?2:0))**2)hit(t,Math.round(e.item.power*(e.bomb?3.5:1.75)));
       continue;
     }
     pose.position.copy(e.p);pose.rotation.set(0,0,e.rest?.22:life*7);pose.scale.set(.17,.23,.17);pose.updateMatrix();
     clutch.setMatrixAt(clutch.count++,pose.matrix);
   }
   flock.instanceMatrix.needsUpdate=clutch.instanceMatrix.needsUpdate=true;
   if(!storm&&!birds.length&&!eggs.length)reset();
   if(hits.size)resolve({kind:'chicken'},[...hits.values()]);
 }
 return {launch,frame,reset};
}