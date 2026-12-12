import * as T from './vendor/three.module.js';
import {createAlien,SPECIES} from './aliens.js';
import {layoutRandom} from './challenge.js';
export const PRACTICE_CONFIG={name:'技能试验场',en:'SKILL LAB',count:16,width:60,depth:50,height:10,wide:false,maxZoom:10,practice:true,sky:0xdce7e5,ground:0xb5c4b0,note:'T 补满十种技能，各 10 次；G 刷新全部访客。<br>在墙面、屋顶和斜墙上练习攀爬，离墙后会下落。时间和弹药无限，不发放通关奖励。'};
export function createPracticeWorld(seed=1){
 const group=new T.Group(),targets=[],materials=new Map();
 function material(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:1,flatShading:true}));return materials.get(color);}
 function box(x,y,z,w,h,d,color,rotation=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);m.rotation.y=rotation;m.castShadow=true;m.receiveShadow=true;m.userData.ownedMaterial=true;group.add(m);return m;}
 function sign(text,x,y,z,color){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d');c.fillStyle='#eff4e7';c.fillRect(0,0,512,128);c.fillStyle=color;c.font='bold 30px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,64);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(5.6,1.4),new T.MeshBasicMaterial({map:texture}));m.position.set(x,y,z);m.userData.walkDecoration=true;group.add(m);}
 box(0,-.5,0,60,1,50,0xb5c4b0);box(0,.015,8,4,.03,27,0xe0e6d3);
 for(const x of [-20,0,20]){box(x,.025,-11,15,.05,20,x<0?0xb9d4d0:x>0?0xc9bcdf:0xd7ceb4);}
 // Flat roof, thin wall, slanted wall and stepped platform provide distinct
 // places to test attachment, mantling and falling back to the ground.
 box(-15,2.5,-8,8,5,7,0xaabfc2);box(-15,5.15,-8,8.8,.3,7.8,0x7fa5ab);
 box(15,3.5,-9,8,7,7,0xb5a8c6);box(15,7.15,-9,8.8,.3,7.8,0x8d77aa);
 box(6,2,2,.25,4,8,0xc9b38b);box(-9,2,4,4,4,4,0x91afa7,Math.PI/4);
 for(let i=0;i<5;i++)box(8+i*2,.35*(i+1),11,1.9,.7*(i+1),3,0xc2bb9d);
 for(const [x,z]of [[-23,9],[-21,-18],[22,10],[24,-19],[3,-17],[-3,-5]]){box(x,.7,z,2,1.4,1.8,0xa9b88f);box(x,1.45,z,2.1,.1,1.9,0x7d9472);}
 sign('SCAN / HEAT / SWARM / MISSILE / DRONE',0,2.8,-22,'#456c6c');sign('CLIMB + LAND',-15,3.2,-4.45,'#456b73');sign('ROOFTOP TEST',15,4.4,-5.45,'#725b8e');
 const sites=[[-15,5.3,-8],[-18,5.3,-6],[-12,5.3,-9],[15,7.3,-9],[18,7.3,-7],[12,7.3,-9],[-23,1.5,9],[-21,1.5,-18],[22,1.5,10],[24,1.5,-19],[3,1.5,-17],[-3,1.5,-5],[-20,0,0],[20,0,1],[-8,0,-17],[8,0,-17],[0,0,-12],[-15,0,14],[24,0,3],[3,0,17],[-24,0,-6],[23,0,-11],[10,0,5],[-4,0,13]];
 const random=layoutRandom(seed^0x5af91c2d),order=sites.map((p,i)=>({p,i,key:random()})).sort((a,b)=>a.key-b.key).slice(0,16),types=Object.keys(SPECIES);
 order.forEach(({p,i},id)=>{const color=p[1]>6?0xb5a8c6:p[1]>4?0xaabfc2:p[1]>1?0xa9b88f:0x91a784;createAlien(group,targets,...p,color,.8,'试验场目标 · 地面、平台和屋顶都可以测试。',(random()-.5)*.8,types[id%types.length]);targets.at(-1).floor=0;});
 group.userData.walkAccess=true;group.updateMatrixWorld(true);return{group,targets,pickups:[],config:PRACTICE_CONFIG,activeFloor:0};
}
