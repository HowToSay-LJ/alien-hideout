import {bounds,clamp} from './tide-state.js?v=2';
import * as T from './vendor/three.module.js';

export function ocean(canvas,labels,chart){
 const radar=chart.getContext('2d'),tilt=42/Math.hypot(42,26);
 let overview=false,zoom=1.24;
 function zoomBy(amount){zoom=clamp(zoom+amount-1.45,.65)+1.45;overview=false;resize();}
 function toggleMap(){overview=!overview;resize();}
 function radarPoint(e){
 const r=chart.getBoundingClientRect();
 return {x:((e.clientX-r.left)/r.width*2-1)*bounds.x,z:((e.clientY-r.top)/r.height*2-1)*bounds.z};
 }
 function drawRadar(s,cx,cz){
 chart.hidden=overview;if(overview)return;
 const w=chart.width,h=chart.height,scale=w/(2*bounds.x);
 radar.setTransform(1,0,0,1,0,0);radar.clearRect(0,0,w,h);
 radar.fillStyle='#031827e6';radar.fillRect(0,0,w,h);
 radar.setTransform(scale,0,0,scale,w/2,h/2);
 radar.strokeStyle='#215066';radar.lineWidth=.2;
 for(let j=-50;j<=50;j+=10){radar.strokeRect(j,-30,10,60);radar.strokeRect(-51,j,102,10);}
 radar.fillStyle='#63d6ff18';radar.strokeStyle='#91def6';radar.lineWidth=.45;
 const rect=[cx-cam.right,cz-cam.top/tilt,cam.right*2,cam.top*2/tilt];
 radar.fillRect(...rect);radar.strokeRect(...rect);
 function dot(u,c,n){radar.fillStyle=c;radar.beginPath();radar.arc(u.x,u.z,n,0,Math.PI*2);radar.fill();}
 for(const n of s.nodes)dot(n,n.blue?'#72cdff':'#ffbf66',1);
 for(const u of s.fleet)dot(u,'#48dab6',.8);
 for(const u of s.enemies)dot(u,u.boss?'#ff74e3':'#ff485d',u.boss?2.3:1.45);
 if(s.goal){radar.strokeStyle='#d5ffec';radar.beginPath();radar.moveTo(s.base.x,s.base.z);radar.lineTo(s.goal.x,s.goal.z);radar.stroke();dot(s.goal,'white',1.3);}
 dot(s.base,'white',2.2);dot(s.base,'#09d298',1.3);
 }
 const renderer=new T.WebGLRenderer({canvas,antialias:true}),ctx=labels.getContext('2d');
 const sc=new T.Scene(),cam=new T.OrthographicCamera(-21,21,14,-14,.1,140);
 cam.position.set(0,42,26);cam.lookAt(0,0,0);sc.background=new T.Color(0x072b43);
 function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight,r=w/h,a=overview?Math.max(30*tilt+3.5,56/r):Math.max(11.65,20/r)*zoom;
 cam.left=-a*r;cam.right=a*r;cam.top=a;cam.bottom=-a;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 const d=Math.min(devicePixelRatio,1.75);renderer.setPixelRatio(d);renderer.setSize(w,h,false);
 labels.width=w*d;labels.height=h*d;ctx.scale(d,d);
 }
 new ResizeObserver(resize).observe(canvas);resize();
 const sun=new T.DirectionalLight(0xffe8bc,2.5);sun.position.set(-8,14,4);sc.add(sun,new T.HemisphereLight(0xe0fcff,0x4a7ca3,2));
 const water=new T.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:`
 varying vec3 v;
 void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform float time;
 void main(){
 float a=v.x*.65+sin(v.y*.72+time*.44),b=v.y*1.5+sin(v.x*.5+time*.6);
 float w=sin(a+b+time)*.38+sin(a*1.3-b*.62+time*.65)*.26;
 vec3 c=mix(vec3(.012,.12,.22),vec3(.025,.41,.5),.48+w*.26+.21*sin(v.y*.24));
 float foam=sin(b*6.+sin(a*4.+time)+time*1.7)*.5+.5;
 c+=vec3(.16,.32,.32)*smoothstep(.4,.63,w)*smoothstep(.81,.99,foam);
 c*=1.-.45*smoothstep(47.,55.,max(abs(v.x),abs(v.y)*1.7));
 gl_FragColor=vec4(c,1.);}`});
 const sea=new T.Mesh(new T.PlaneGeometry(460,380),water);sea.rotation.x=-Math.PI/2;sc.add(sea);
 const box=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1),gem=new T.OctahedronGeometry(),tube=new T.CylinderGeometry(1,1,1,8),circle=new T.RingGeometry(.955,1,48),mats=new Map();
 const ink=0x152d44,white=0xc1d8e4,steel=0x47647d,mint=0x42ffe0,gold=0xffb343,red=0xff475f;
 function add(parent,c,x,y,z,w,h,d,geo=box,lit=false){
 const k=c+':'+lit;
 if(!mats.has(k))mats.set(k,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,flatShading:true}));
 const m=new T.Mesh(geo,mats.get(k));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 function ring(c,r){const o=add(sc,c,0,.09,0,r,r,1,circle,true);o.rotation.x=-Math.PI/2;return o;}
 for(let i=0;i<182;i++){
 const a=i*2.4,x=(i%2?1:-1)*(54+Math.sin(a)*.58),z=Math.sin(i*.17)*34,h=.5+.9*(1+Math.cos(a*3));
 add(sc,0x193d52,x,-.17,z,h*.73,h,h,stone).rotation.y=a;
 if(i%4===0)add(sc,0x4aa9a0,x,h*.72,z,.4,.86,.48,gem);
 }
 for(let i=-52;i<=52;i+=2)for(const k of [1,-1])add(sc,k>0?0x58cabe:0xff9685,i,.03,k*31.7,.6,.06,.09,box,true);
 const objects=new Map(),fxs=[],aim=ring(gold,3.7),target=ring(mint,1.46),dest=ring(white,.55);
 function group(){const g=new T.Group();sc.add(g);return g;}
 function model(u,kind){
 const g=group(),bad=kind==='enemy',base=kind==='base',t=u.type;
 if(kind==='strike'){g.add(ring(red,4));return g;}
 if(kind==='node'){
 add(g,ink,0,.12,0,1.3,.32,1.05);add(g,gold,0,.4,0,1.08,.4,.75);
 for(const x of [-.38,.38])add(g,steel,x,.42,0,.16,.43,.81);
 if(u.blue)add(g,0x68eaff,0,1,0,.46,.77,.46,gem,true);
 return g;
 }
 const c=base?gold:bad?u.boss?0xff45b0:u.raider?0xff9439:red:[gold,mint,0xb2acff,0x78ff87,0x8ac9ff,0xec9cff][t];
 const size=base?1.65:bad?u.boss?1.76:u.tank?1:.69:t===5?1.23:t===4?1:.69;
 g.scale.setScalar(size);
 add(g,ink,0,.24,0,1.4,.52,2.68);add(g,ink,0,.24,1.32,.72,.36,.84,tube);
 add(g,bad?0x784757:white,0,.53,0,1.32,.18,2.62);
 for(const k of [-1,1]){
 add(g,c,k*.68,.49,0,.12,.22,2.47,box,true);
 add(g,0x8fdadf,k*.61,.032,-1.57,.1,.04,1.21,box,true).rotation.y=-k*.24;
 if(base||u.boss){add(g,steel,k*.86,.39,-.16,.51,.68,2.7);add(g,c,k*.86,.76,-.13,.3,.1,2,box,true);}
 }
 if(t===5||base){
 add(g,steel,0,.72,0,1.52,.21,2.85);
 for(let j=-1;j<=1;j++)add(g,white,.26,.85,j*.75,.09,.04,.44);
 for(const k of [-1,1])add(g,c,k*.66,.85,0,.07,.04,2.7,box,true);
 }
 const side=base||t===5?-.35:0;
 add(g,steel,side,.89,-.4,.81,.64,.91);
 add(g,c,side,1.18,-.37,.84,.17,.94,box,true);
 add(g,ink,side,1.36,-.4,.78,.16,.78);
 if(base||u.boss||t===5){
 add(g,white,side,1.79,-.4,.09,.96,.09);add(g,c,side,2.27,-.4,.72,.11,.15,box,true);
 }
 if(t===0){add(g,0xf5a13e,0,.89,.65,.86,.6,.96);add(g,ink,0,1.2,.65,.15,.06,.97);}
 else if(t===3){for(const k of [-1,1])add(g,c,0,1,.66,k===1?.85:.25,.16,k===1?.25:.85,box,true);}
 else if(t!==5){
 add(g,ink,0,.94,.76,.45,.48,.45,tube);
 for(const x of [-.19,.19])add(g,c,x,1.14,1.27,.14,.18,1.12);
 }
 return g;
 }
 function fx(a,b,c,r=0){
 if(a!==b){
 const o=add(sc,c,a.x,1,a.z,.085,.085,1,box,true),end=new T.Vector3(b.x,.8,b.z);
 o.scale.z=o.position.distanceTo(end);o.lookAt(end);o.position.lerp(end,.5);fxs.push({o,t:.16});
 }
 if(r){const o=ring(c,r);o.position.set(b.x,.24,b.z);fxs.push({o,r,t:.39});}
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.48);
 function pick(e){
 const r=canvas.getBoundingClientRect(),p=new T.Vector3();ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);ray.ray.intersectPlane(plane,p);return p;
 }
 function render(s,dt,mouse,armed){
 const cx=overview?0:clamp(s.base.x,Math.max(0,bounds.x+3-cam.right));
 const cz=overview?0:clamp(s.base.z,Math.max(0,bounds.z+3-cam.top/tilt));
 cam.position.set(cx,42,26+cz);cam.updateMatrixWorld();
 drawRadar(s,cx,cz);
 water.uniforms.time.value=s.time;
 const w=canvas.clientWidth,h=canvas.clientHeight;ctx.clearRect(0,0,w,h);
 const seen=new Set();target.visible=false;
 function draw(u,kind){
 seen.add(u);
 if(!objects.has(u))objects.set(u,model(u,kind));
 const g=objects.get(u);g.position.set(u.x,.048*Math.sin(s.time*3+(u.id||0)),u.z);
 g.rotation.y=u.angle??(kind==='node'?.55:kind==='enemy'?0:Math.PI);
 const big=u.boss||u===s.base;
 if(u.id&&(s.focus===u.id||s.priority===u.id)){target.visible=true;target.position.set(u.x,.15,u.z);}
 const p=new T.Vector3(u.x,big?5.65:kind==='node'?1.48:1.74,u.z).project(cam),x=(p.x+1)*w/2,y=(1-p.y)*h/2;
 ctx.font='bold 11px system-ui';ctx.textAlign='center';
 if(kind==='node'){
 if((!overview&&u.iron+u.blue>=8)||s.priority===u.id){
 const txt=[u.iron?'铁'+u.iron:'',u.blue?'晶'+u.blue:''].filter(Boolean).join(' ');
 ctx.fillStyle='#071e32b8';ctx.fillRect(x-31,y-11,62,16);ctx.fillStyle='#fff1bd';ctx.fillText(txt,x,y+1);
 }return;
 }
 if(kind==='strike'){g.children[0].position.y=.22;ctx.fillStyle='#ffdddd';ctx.fillText('⚠ '+u.life.toFixed(1),x,y);return;}
 const len=big?54:22;
 ctx.fillStyle='#051926';ctx.fillRect(x-len/2-1,y-1,len+2,6);ctx.fillStyle=kind==='enemy'?'#ff6269':u.load?'#ffcd56':'#64ffda';ctx.fillRect(x-len/2,y,len*u.hp/u.max,4);
 if(big){ctx.fillStyle='white';ctx.fillText(u.boss?'裂海巨鲸':'母舰',x,y-4);}
 }
 for(const u of s.nodes)draw(u,'node');
 for(const u of s.fleet)draw(u,'ship');
 draw(s.base,'base');for(const u of s.enemies)draw(u,'enemy');for(const u of s.strikes)draw(u,'strike');
 for(const [u,g] of objects)if(!seen.has(u)){sc.remove(g);objects.delete(u);}
 aim.visible=!!mouse&&armed;if(mouse)aim.position.set(mouse.x,.14,mouse.z);
 dest.visible=!!s.goal;if(s.goal)dest.position.set(s.goal.x,.15,s.goal.z);
 for(let i=fxs.length-1;i>=0;i--){
 const e=fxs[i];e.t-=dt;if(e.t<=0){sc.remove(e.o);fxs.splice(i,1);}
 else if(e.r)e.o.scale.setScalar(e.r*(1-e.t/.39));else e.o.scale.x=e.o.scale.y=e.t*.65;
 }
 renderer.render(sc,cam);
 }
 return {pick,fx,render,toggleMap,zoomBy,radarPoint,get overview(){return overview;}};
}
