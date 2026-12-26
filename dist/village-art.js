import * as T from './vendor/three.module.js';
import {layouts,villageStep} from './village-state.js';
const ink=0x243346,wood=0x884d34,gold=0xffbd4a,cream=0xffebbf;
export function villageView(view){
 const {cam,renderer,ctx}=view;
 const geo=new T.BoxGeometry(),peak=new T.ConeGeometry(1,1,7),rock=new T.DodecahedronGeometry(1),mats=new Map();
 const worlds=[];
 function add(g,c,x,y,z,w,h,d,shape=geo){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true}));
 const o=new T.Mesh(shape,mats.get(c));g.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
 }
 function group(g,x,y,z){const obj=new T.Group();obj.position.set(x,y,z);g.add(obj);return obj;}
 function person(sc,tint,guard,hero){
 const g=group(sc,0,0,0),body=group(g,0,0,0),limbs=[];
 add(body,tint,0,1.02,0,.7,.83,.47);
 add(body,ink,0,.78,0,.73,.12,.49);add(body,gold,0,.8,.26,.17,.13,.06);
 add(body,0xf2b381,0,1.68,0,.59,.56,.55);
 add(body,guard||hero?ink:0x512e2a,0,1.98,0,.65,.2,.63);
 add(body,guard?0x94b5c9:tint,0,2.1,0,.56,.12,.5);
 for(const k of [-1,1]){
 add(body,ink,k*.14,1.72,.28,.07,.09,.03);
 const leg=group(g,k*.185,.69,0),arm=group(body,k*.47,1.34,0);
 add(leg,ink,0,-.32,0,.29,.62,.36);add(leg,wood,0,-.61,.05,.32,.18,.43);
 add(arm,tint,0,-.21,0,.23,.5,.33);add(arm,0xf3b891,0,-.52,0,.21,.18,.23);
 limbs.push({leg,arm,k});
 }
 if(guard||hero){add(body,ink,.37,1.1,.53,.24,.26,.94);add(body,gold,.37,1.1,1.03,.2,.19,.1);}
 return {g,body,limbs};
 }
 function create(clan,people){
 const id=Number(clan===1);
 const sc=new T.Scene(),tint=[0x248265,0x297bac,0xb63b25,0x414762,0x00868d,0xab5429,0x675567,0x574581,0xc74932,0x4180a1][clan%10];
 sc.background=new T.Color([0xffd4a1,0x9adcf8,0xffbd83,0xb8c8da][clan%4]);sc.fog=new T.Fog(sc.background,27,69);
 const sun=new T.DirectionalLight(0xffecc4,2.05);sun.position.set(9,19,8);sc.add(sun,new T.HemisphereLight(0xffffff,0xcdac99,1.65));
 add(sc,id?0x167a9d:0x54804c,0,-.59,0,165,1,164);
 add(sc,[0x89a252,0xccad76,0xd78e51,0x888491][clan%4],id?-5:0,-.19,0,id?29:37,.38,36);
 for(let i=0;i<42;i++){
 const a=i*2.4,r=32+i%9;
 add(sc,id?0x56879b:0x477660,r*Math.sin(a),-2,r*Math.cos(a),9,8+i%13,9,peak);
 }
 if(!id){
 for(const x of [-7,6])add(sc,0xc69a68,x,.01,0,3,.038,32);
 for(const z of [-5,6])add(sc,0xd1aa73,0,.02,z,30,.04,3.5);
 for(let i=0;i<55;i++){
 const x=i<36?(i%2?1:-1)*(17.5+Math.sin(i)):i-45,z=i<36?i-18:-17;
 if(clan>1){add(sc,clan===2?0xa84e31:0x51556b,x,1,z,2,2+i%6,2,rock);continue;}
 add(sc,wood,x,1,z,.38,2,.38);
 for(let n=0;n<3;n++)add(sc,n===0?0x15514a:0x267355,x,2+n*1.19,z,1.52-n*.24,3+i%3*.42,1.52-n*.24,peak);
 }
 for(let i=0;i<16;i++)add(sc,i%3?0x465065:0x83e5dd,-13+Math.sin(i)*2,.6,-5+Math.cos(i)*1.1,1,1+(i%3)*.56,1,rock);
 }else{
 for(let i=0;i<130;i++)add(sc,0x60cbde,10+i*3.173%25,-.053,i*7.693%44-22,.34+i%4*.29,.03,.12);
 for(const z of [-7,5]){
 for(let i=0;i<24;i++)add(sc,i%2?0xa96942:0xb7784f,8+i*.44,.04,z,.415,.28,3.8);
 for(const k of [-1,1])for(let j=0;j<4;j++)add(sc,wood,9+j*2.7,.38,z+k*1.94,.3,1.4,.3);
 for(const dx of [0,9]){
 const boat=group(sc,14+dx,0,z-3.8);
 add(boat,wood,0,.28,0,5,.94,1.95);add(boat,tint,0,.68,0,5.1,.22,2);
 add(boat,wood,0,3,0,.16,6,.16);
 for(let i=0;i<11;i++)add(boat,0xfff7db,.87-.07*i,1.42+.4*i,0,1.89-i*.16,.41,.1);
 add(boat,0xe74848,.5,5.88,0,1,.41,.14);
 }
 }
 for(let j=0;j<6;j++)add(sc,wood,-16,1.2,-16+j*6,.38,2.4,5.8);
 }
 const houses=[];
 for(const [x,z,w,d] of layouts[id]){
 const g=group(sc,x,0,z);houses.push(g);
 add(g,id?cream:0xab6741,0,1.57,0,w,3.14,d);
 add(g,ink,0,1.1,d/2+.02,1.32,2.2,.14);
 for(let i=0;i<5;i++)add(g,i===0?ink:tint,0,3.2+i*.29,0,w+.85-i*.12,.32,d+.94-i*(d/5));
 for(const k of [-1,1]){
 add(g,wood,k*(w/2-.18),1.52,0,.35,3.04,d+.11);
 add(g,0xffce65,k*1.75,1.95,d/2+.08,.93,1,.08);
 add(g,wood,k*1.75,1.95,d/2+.16,.1,1,.08);
 add(g,0xffce65,k*w/2,1.9,0,.17,.95,1.25);
 }
 add(g,wood,1.5,4.61,0,.63,1.9,.65);
 }
 for(const k of [-1,1]){add(sc,wood,k*3,2.5,16,.5,5,.5);add(sc,gold,k*3,4.5,16,.79,.87,.79);}
 add(sc,tint,0,5,16,7.8,.62,1);
 const locals=people.map((u,i)=>person(sc,u.guard?ink:i%3?tint:0xb06a40,u.guard,false));
 return {houses,sc,locals,hero:person(sc,gold,false,true),rays:[]};
 }
 const pos=new T.Vector3();
 function frame(s,input,dt,notice){
 const v=s.realm.visit,c=s.realm.clans[v.id],world=worlds[v.id]??=create(v.id,c.locals),{sc,locals,hero,rays}=world;
 const project=u=>pos.set(u.x,1.32,u.z).project(cam);
 view.follow(v.hero,false);
 let best=48;
 if(input.fire)for(const u of c.locals){
 if(!u.hp||u.away)continue;
 const p=project(u),d=Math.hypot(p.x*innerWidth/2,p.y*innerHeight/2);
 if(p.z>0&&p.z<1&&d<best){best=d;input.aim=u;}
 }
 const beam=(a,b,color)=>{
 const ray=add(sc,color,a.x,1.18,a.z,.07,.07,1),end=new T.Vector3(b.x,1.27,b.z);
 ray.scale.z=ray.position.distanceTo(end);ray.lookAt(end);ray.position.lerp(end,.5);rays.push({ray,t:.16});
 };
 const result=dt?villageStep(s,dt,input,beam,notice):null;
 view.follow(v.hero,false);
 world.houses.forEach((g,i)=>{
 const [x,z,w,d]=layouts[v.id][i],h=v.hero;
 g.visible=true;
 for(let n=1;n<=20;n++){
 const t=n/20;
 if(Math.abs(h.x+(cam.position.x-h.x)*t-x)<w/2+.5&&Math.abs(h.z+(cam.position.z-h.z)*t-z)<d/2+.5){g.visible=false;break;}
 }
 });
 for(let j=rays.length-1;j>=0;j--)if((rays[j].t-=dt)<=0){sc.remove(rays[j].ray);rays.splice(j,1);}
 const draw=(m,u,moving,i)=>{
 m.g.visible=u.hp!==0&&!u.away;if(!m.g.visible)return;
 m.g.position.set(u.x,v.id===1&&u.x>9?.18:0,u.z);m.g.rotation.y=u.angle;
 const walk=moving?Math.sin(v.time*8+i)*.51:0;
 for(const {leg,arm,k} of m.limbs){leg.rotation.x=k*walk;arm.rotation.x=-k*walk;}
 m.body.position.y=Math.abs(walk)*.11;
 };
 draw(hero,v.hero,input.x||input.z,0);c.locals.forEach((u,i)=>draw(locals[i],u,u.moving,i));
 renderer.render(sc,cam);ctx.clearRect(0,0,innerWidth,innerHeight);
 ctx.textAlign='center';ctx.font='bold 12px Microsoft YaHei, sans-serif';
 for(const u of c.locals){
 if(!u.hp||u.away)continue;
 const p=pos.set(u.x,2.68,u.z).project(cam);
 if(p.z<=0||p.z>=1)continue;
 const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2;
 ctx.fillStyle='#0c1a29db';ctx.fillRect(x-35,y-14,70,21);ctx.fillStyle=c.ally?'#84ffd1':'#ff847d';
 ctx.fillText(c.name.slice(0,2)+' · '+u.name,x,y);ctx.fillRect(x-33,y+3,66*u.hp/u.max,3);
 }
 return result;
 }
 return frame;
}
