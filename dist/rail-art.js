import * as T from './vendor/three.module.js';
import {model} from './siege-art.js';
import {body,track,cars} from './rail-state.js?v=2';
export function sceneFor(canvas){
 const sc=new T.Scene(),cam=new T.OrthographicCamera(-17,17,10,-10,.1,140),renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 cam.position.set(0,33,24);cam.lookAt(0,0,0);
 function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight,r=w/h,a=Math.max(9.45,16.8/r);
 cam.left=-a*r;cam.right=a*r;cam.top=a;cam.bottom=-a;cam.updateProjectionMatrix();cam.updateMatrixWorld();renderer.setSize(w,h,false);
 }
 new ResizeObserver(resize).observe(canvas);resize();
 sc.background=new T.Color(0x112235);
 const sun=new T.DirectionalLight(0xffe1a4,2.45);sun.position.set(-6,16,9);sc.add(sun,new T.HemisphereLight(0xbbe6ff,0x866393,1.8));
 const box=new T.BoxGeometry(),crystal=new T.OctahedronGeometry(),round=new T.CylinderGeometry(1,1,1,10),materials=new Map();
 const ink=0x142334,steel=0x59738e,gold=0xffba4a,mint=0x53ffde;
 function mesh(g,c,x,y,z,w,h,d,geo=box,lit=false){
 const key=c+'-'+lit;
 if(!materials.has(key))materials.set(key,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,flatShading:true}));
 const o=new T.Mesh(geo,materials.get(key));g.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
 }
 function group(){const g=new T.Group();sc.add(g);return g;}
 const ground=mesh(sc,0x243d50,0,-.61,0,180,1,140);
 const rocks=[];
 for(let j=0;j<146;j++){
 const g=group(),k=j%2?1:-1,h=.48+Math.random()*2.8;
 g.position.set(Math.random()*60-30,0,k*(10.8+Math.random()*4.8));
 mesh(g,j%3?0x19304b:0x345376,0,0,0,h*.72,h,h*.63,crystal);
 if(j%5===0)mesh(g,j%2?0x298893:0x597fee,.43,.36,-.31,.43,h,.58,crystal).rotation.z=.24;
 rocks.push(g);
 }
 for(let i=0;i<90;i++){
 const m=mesh(sc,0x36576b,Math.random()*60-30,-.09,Math.random()*20-10,Math.random()*1.2+.1,.04,.06);
 rocks.push(m);
 }
 const world=group();
 for(let p=-26;p<150;p++){
 for(const r of p>=30&&p<96?[-1,1]:[1]){
 const z=track(p,r),next=track(p+1,r),g=new T.Group();world.add(g);g.position.set(p+.5,.01,(z+next)/2);g.rotation.y=-Math.atan(next-z);
 mesh(g,ink,0,0,0,1.06,.13,1.84);
 mesh(g,0x415771,0,.074,0,.27,.13,1.8);
 for(const k of [-1,1])mesh(g,0x899aaa,0,.17,k*.6,1.06,.12,.12);
 if(p%3===0)mesh(g,p>=30&&p<96?(r<0?mint:gold):0xa0b8ff,0,.17,0,.54,.04,.12,box,true);
 }
 }
 const crates=[];
 for(const k of [-1,1]){
 const g=new T.Group();world.add(g);g.position.set(62,.4,4*k);crates.push(g);
 const color=k<0?mint:gold;
 mesh(g,ink,0,.39,0,1.35,1.25,1.25);
 for(const x of [-.59,.59])mesh(g,color,x,.39,0,.12,1.35,1.35,box,true);
 mesh(g,color,0,1.91,0,.68,1,.68,crystal,true);
 for(let j=0;j<(k<0?2:1);j++)mesh(g,color,0,1.1,0,j?.17:.9,.13,j?.9:.17,box,true);
 }
 for(const p of [0,120])for(const k of [-1,1]){
 mesh(world,steel,p,0,2.3*k,16,.25,2.24);
 for(let x=-7;x<9;x+=2)mesh(world,gold,p+x,.15,1.4*k,1.5,.04,.12,box,true);
 mesh(world,ink,p+2,.95,3*k,.54,2,.52);
 mesh(world,mint,p+2,2,3*k,.58,.29,.56,box,true);
 }
 // Reuse straight track behind the departure platform as the camera moves.
 const extension=group(),ties=[];
 for(let i=0;i<90;i++){
 const g=new T.Group();extension.add(g);ties.push(g);
 mesh(g,ink,0,0,0,1.06,.13,1.84);
 mesh(g,0x415771,0,.074,0,.27,.13,1.8);
 for(const k of [-1,1])mesh(g,0x899aaa,0,.17,k*.6,1.06,.12,.12);
 if(i%3===0)mesh(g,0xa0b8ff,0,.17,0,.54,.04,.12,box,true);
 }
 const train=new Map(),aliens=new Map(),effects=[];
 function wagon(b){
 const g=group(),head=new T.Group();g.add(head);
 const c=b?cars[b.type][2]:gold;
 mesh(g,ink,0,.54,0,2.62,.32,1.4);
 mesh(g,b?steel:gold,0,.94,0,2.28,.62,1.55);
 for(const k of [-1,1]){
 for(const x of [-.72,.72])mesh(g,ink,x,.44,k*.71,.36,.23,.36,round).rotation.x=Math.PI/2;
 mesh(g,c,0,1,k*.79,2.22,.14,.07,box,true);
 }
 if(!b){
 mesh(g,ink,-.27,1.5,0,1.44,.71,1.48);
 mesh(g,mint,-.18,1.53,0,1.21,.29,1.5,box,true);
 mesh(g,gold,-.26,1.96,0,1.65,.18,1.65);
 mesh(g,0xffedba,1.15,1,0,.12,.4,1.12,box,true);
 mesh(g,steel,1.24,.56,0,.38,.26,1.74);
 }else{
 mesh(g,ink,0,1.33,0,.74,.25,.74,round);
 head.position.y=1.6;
 if(b.type===2||b.type===4){
 mesh(head,c,0,.3,0,.48,.84,.48,crystal,true);
 for(const k of [-1,1])mesh(head,c,0,.2*k,0,.66,.07,.66,round);
 }else{
 mesh(head,c,0,0,0,.86,.53,.87);
 const w=b.type===1?.5:.24;
 for(const x of b.type===0?[-.23,.23]:[0]){
 mesh(head,ink,x,0,.74,w,.32,1.18);
 mesh(head,c,x,0,1.34,w,.28,.1,box,true);
 }
 }
 for(let j=0;j<b.lv;j++)mesh(g,gold,-.81+j*.35,1.31,.68,.2,.06,.16,box,true);
 }
 return {g,head,b};
 }
 const ring=new T.RingGeometry(.89,1,44);
 function fx(a,b,c,r){
 const o=mesh(sc,c,a.x,a.id?1:1.62,a.z,.095,.095,1,box,true),v=new T.Vector3(b.x,.9,b.z);
 o.scale.z=o.position.distanceTo(v);o.lookAt(v);o.position.lerp(v,.5);effects.push({o,t:.16});
 if(r){
 const circle=mesh(sc,c,b.x,.37,b.z,1,1,1,ring,true);circle.rotation.x=-Math.PI/2;effects.push({o:circle,t:.32,r});
 }
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.85);
 function pick(e){
 const r=canvas.getBoundingClientRect(),p=new T.Vector3();
 ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);
 ray.ray.intersectPlane(plane,p);return {x:p.x,z:p.z};
 }
 const aim=mesh(sc,gold,0,.3,0,3.4,3.4,1,ring,true);aim.rotation.x=-Math.PI/2;
 function render(s,dt,mouse,active,watch=0){
 const focus=Math.min(0,body(s,watch).x);
 cam.position.x=focus;cam.updateMatrixWorld();
 ground.position.x=focus;
 extension.visible=focus-cam.right<5-s.p-26;
 if(extension.visible){
 const start=Math.floor((focus+s.p-5)/3)*3-45;
 extension.position.x=5-s.p;
 ties.forEach((g,i)=>{g.visible=start+i<-26;g.position.set(start+i+.5,.01,0);});
 }
 aim.visible=!!mouse&&!s.cd&&s.phase==='run';if(mouse)aim.position.set(mouse.x,.33,mouse.z);
 world.position.x=5-s.p;
 for(const o of rocks){o.position.x-=dt*(s.phase==='run'&&s.p<120?5:0);o.position.x=focus+((o.position.x-focus+30)%60+60)%60-30;}
 crates.forEach((o,i)=>{o.visible=!s.bonus||s.route!==i*2-1;o.children[3].rotation.y+=dt*2;});
 const first=Math.max(0,Math.floor((5-focus-cam.right)/2.55)-1);
 const end=Math.min(s.train.length,Math.ceil((5-focus+cam.right)/2.55)+1);
 for(const [i,m] of train)if(i<first||i>end||m.b!==s.train[i-1]){sc.remove(m.g);train.delete(i);}
 for(let i=first;i<=end;i++){
 const b=s.train[i-1],a=body(s,i);
 if(!train.has(i))train.set(i,wagon(b));
 const {g,head}=train.get(i);g.position.set(a.x,i===active+1&&s.phase==='dock'?.3:0,a.z);
 g.rotation.y=-Math.atan(track(s.p-i*2.55+.5,s.route)-track(s.p-i*2.55-.5,s.route));
 head.rotation.y=(b?.angle??Math.PI/2)-g.rotation.y;
 }
 for(const [u,m] of aliens)if(!s.units.includes(u)){sc.remove(m.g);aliens.delete(u);}
 for(const u of s.units){
 if(!aliens.has(u)){
 const m=model(u);sc.add(m.g);aliens.set(u,m);m.g.scale.multiplyScalar(.73);
 mesh(m.g,ink,0,2.72,0,2.3,.16,.23);
 m.bar=mesh(m.g,0xff505b,0,2.8,0,2,.19,.24,box,true);
 m.snow=mesh(m.g,mint,0,3.3,0,.2,.43,.2,crystal,true);
 }
 const m=aliens.get(u);m.g.position.set(u.x,.16,u.z);m.body.rotation.y=u.z>track(s.p,s.route)?Math.PI:0;
 m.snow.visible=u.slow>0;m.bar.scale.x=2.25*u.hp/u.max;
 }
 for(let i=effects.length-1;i>=0;i--){
 const e=effects[i];e.t-=dt;
 if(e.t<=0){sc.remove(e.o);effects.splice(i,1);}
 else if(e.r)e.o.scale.setScalar(e.r*(1-e.t/.32));
 else e.o.scale.x=e.o.scale.y=e.t*.65;
 }
 renderer.render(sc,cam);
 }
 return {pick,render,fx};
}
