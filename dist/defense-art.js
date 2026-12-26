import * as T from './vendor/three.module.js';
import {model} from './siege-art.js';
import {items,path,road,last,reach} from './defense-state.js';
export function field(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-8,8,5,-5,.1,80);
 cam.position.set(7,24,17);cam.lookAt(7,0,4);
 const light=new T.DirectionalLight(0xffedd2,2.2);light.position.set(-6,14,9);scene.add(light,new T.HemisphereLight(0xdbfbff,0x899bd1,1.7));
 const resize=()=>{
 const w=canvas.clientWidth,h=canvas.clientHeight,r=w/h,half=Math.max(4.69,8.15/r);
 cam.left=-half*r;cam.right=-cam.left;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 renderer.setSize(w,h,false);
 };
 new ResizeObserver(resize).observe(canvas);resize();
 const box=new T.BoxGeometry(),oct=new T.OctahedronGeometry(),cyl=new T.CylinderGeometry(1,1,1,8),cone=new T.ConeGeometry(1,1,5);
 const mats=new Map();
 function add(parent,color,x,y,z,w,h,d,geo=box,lit=false){
 const key=color+':'+lit;
 if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,flatShading:true}));
 const o=new T.Mesh(geo,mats.get(key));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
 }
 const ink=0x132437,steel=0x628398,gold=0xffc459,cyan=0x45ffdb;
 add(scene,ink,7,-.49,4,15.3,.65,9.3);
 const tiles=[];
 for(let z=0;z<9;z++)for(let x=0;x<15;x++){
 const p=road(x,z),c=p>=0?0x9a5734:(x+z)%2?0x26516a:0x2b5972;
 const tile=add(scene,c,x,-.12,z,.969,.24,.969);
 tiles.push({tile,x,z,normal:tile.material});
 if(p>=0){
 for(let k of [-1,1])for(let j of [-1,1]){
 if(road(x+k,z)<0)add(scene,gold,x+.46*k,.016,z+.22*j,.035,.02,.31,box,true);
 if(road(x,z+k)<0)add(scene,gold,x+.22*j,.016,z+.46*k,.31,.02,.035,box,true);
 }
 if(p%2===1&&p<last){
 const g=new T.Group();scene.add(g);g.position.set(x,.016,z);g.rotation.y=Math.atan2(path[p+1].x-x,path[p+1].z-z);
 for(const k of [-1,1])add(g,0xffcf83,k*.085,0,0,.055,.02,.27,box,true).rotation.y=-k*.83;
 }
 }else for(const k of [-1,1])add(scene,0x457c91,x,.009,z,k===1?.2:.04,.01,k===1?.04:.2);
 }
 for(let j=0;j<80;j++){
 const x=j%2?(j%15):j%4?-1.1:15.1,z=j%2?(j%4===1?-1.1:9.1):j%9;
 const h=.25+(j*.437)%1;
 add(scene,j%4?0x1d495e:0x247681,x+Math.sin(j)*.36,-.58,z+Math.cos(j)*.33,.36,h,.45,oct);
 }
 const core=add(scene,cyan,14,.78,7,.43,.8,.43,oct,true);
 for(let k=0;k<3;k++)add(scene,k===1?cyan:ink,14,.07+.13*k,7,.62-k*.08,.14,.62-k*.08,cyl);
 for(let k of [-1,1]){
 add(scene,ink,0,.54,1+k*.45,.39,1.1,.26);
 add(scene,0xff4b44,.2,.54,1+k*.45,.04,.88,.14,box,true);
 }
 add(scene,0xff4b44,0,1.1,1,.33,.16,1.22,box,true);
 const effects=[],models=new Map(),built=new Map();
 const ringGeo=new T.RingGeometry(.97,1,64);
 function ring(color){
 const o=add(scene,color,0,.073,0,1,1,1,ringGeo,true);o.rotation.x=-Math.PI/2;return o;
 }
 const radius=ring(cyan),selected=ring(gold);
 const ok=new T.MeshBasicMaterial({color:0x2cac94}),bad=new T.MeshBasicMaterial({color:0xc84d41});
 function build(b){
 const g=new T.Group(),t=b.type,c=items[t][6];scene.add(g);g.position.set(b.x,0,b.z);
 const head=new T.Group();g.add(head);
 if(t<4){
 add(g,ink,0,.04,0,.88,.08,.88);
 for(let j of [-1,1])add(g,c,j*.395,.1,0,.05,.055,.8,box,true);
 if(!t)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)add(head,c,.24*i,.21,.24*j,.11,.38,.11,cone);
 if(t===1)for(let j=0;j<3;j++)add(head,c,0,.135,0,.09,.05,.79,box,true).rotation.y=j*Math.PI/3;
 if(t===2)for(let j=-1;j<=1;j++)add(head,c,0,.15+j*.035,j*.22,.56,.08,.13,box,true);
 if(t===3){add(head,steel,0,.17,0,.32,.18,.32,cyl);add(head,c,0,.3,0,.21,.12,.21,cyl,true);}
 }else{
 add(g,ink,0,.14,0,.47,.28,.47,cyl);
 add(g,c,0,.31,0,.41,.065,.41,cyl,true);
 add(g,steel,0,.5,0,.32,.35,.32,cyl);
 head.position.y=.82;
 if(t<6){
 add(head,ink,0,0,0,.63,.42,.58);
 for(let j of t===4?[-.16,.16]:[0]){
 add(head,steel,j,0,.4,t===4?.14:.36,.22,.66);
 add(head,c,j,0,.73,t===4?.14:.36,.23,.08,box,true);
 }
 add(head,c,0,.22,0,.39,.06,.36,box,true);
 }else{
 add(head,c,0,.24,0,.31,t===7?.63:.37,.31,oct,true);
 for(const k of [-1,1])add(head,ink,k*.32,.12,0,.14,t===7?.72:.54,.21).rotation.z=-k*.32;
 }
 }
 for(let j=0;j<b.lv;j++)add(g,gold,(j-(b.lv-1)/2)*.15,.18,.415,.105,.12,.08,box,true);
 return {g,head,lv:b.lv};
 }
 function fx(t,a,u,b){
 const c=items[t][6],o=t<4?ring(c):add(scene,c,a.x,a===b?.87:.56,a.z,.045,.045,1,box,true);
 if(t<4)o.position.set(a.x,.24,a.z);
 else{
 built.get(b)?.head.rotation.set(0,Math.atan2(u.x-b.x,u.z-b.z),0);
 const end=new T.Vector3(u.x,.58,u.z);
 o.scale.z=o.position.distanceTo(end);o.lookAt(end);o.position.lerp(end,.5);
 }
 effects.push({o,t,time:.22});
 if(t===5){const burst=ring(c);burst.position.set(u.x,.22,u.z);effects.push({o:burst,t:3,time:.22});}
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
 function pick(e){
 const r=canvas.getBoundingClientRect(),pt=new T.Vector3();
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
 ray.ray.intersectPlane(plane,pt);return {x:Math.round(pt.x),z:Math.round(pt.z)};
 }
 function render(s,dt,hover,focus){
 core.rotation.y+=dt*1.5;
 for(const q of tiles)q.tile.material=q.x===hover?.x&&q.z===hover?.z?(hover.ok?ok:bad):q.normal;
 radius.visible=!!focus&&reach(focus)>0;selected.visible=!!focus;
 if(focus){
 radius.position.set(focus.x,.08,focus.z);radius.scale.setScalar(reach(focus));
 selected.position.set(focus.x,.19,focus.z);selected.scale.setScalar(.58);
 }
 for(const [b,m] of built)if(!s.builds.includes(b)||m.lv!==b.lv){scene.remove(m.g);built.delete(b);}
 for(const b of s.builds){
 if(!built.has(b))built.set(b,build(b));
 const h=built.get(b).head;
 if(b.type<4)h.scale.y=b.cd>0?.36:1;
 if(b.type>=6)h.rotation.y+=dt;
 }
 for(const [u,m] of models)if(!s.units.includes(u)){scene.remove(m.g);models.delete(u);}
 for(const u of s.units){
 if(!models.has(u)){
 const m=model(u);models.set(u,m);scene.add(m.g);
 m.g.scale.setScalar(u.kind==='boss'?.55:u.kind==='tank'?.41:.32);
 add(m.g,ink,0,2.72,0,2.24,.15,.22);
 m.bar=add(m.g,0xff4b5e,0,2.76,0,2,.17,.24,box,true);
 m.ice=add(m.g,0x8affff,0,3.32,0,.3,.52,.3,oct,true);
 }
 const m=models.get(u);m.g.position.set(u.x,.15,u.z);
 const i=Math.floor(u.p);m.body.rotation.y=Math.atan2(path[i+1].x-path[i].x,path[i+1].z-path[i].z);
 m.body.position.y=.14*Math.sin(u.p*9);m.bar.scale.x=2.2*u.hp/u.max;m.ice.visible=u.slow>0;
 }
 for(let i=effects.length-1;i>=0;i--){
 const e=effects[i];e.time-=dt;
 if(e.time<=0){scene.remove(e.o);effects.splice(i,1);}
 else if(e.t<4)e.o.scale.setScalar(.25+(1-e.time/.22)*(e.t===3?1.65:1));
 else e.o.scale.x=e.o.scale.y=.009+.31*e.time;
 }
 renderer.render(scene,cam);
 }
 return {render,fx,pick};
}
