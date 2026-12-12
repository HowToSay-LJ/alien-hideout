import * as T from './vendor/three.module.js';
import {hasField} from './field-weapons.js';
export const JAM_CHANCE=.4;
export const JAM_SECONDS=60;
export function addJammers(world,level){
 if(level<8)return world;
 const eligible=world.targets.filter(a=>!a.phase),count=Math.min(3,eligible.length);
 for(let i=0;i<count;i++){
  const a=eligible[Math.floor((i+.5)*eligible.length/count)];a.jammer=true;a.speciesName='干扰访客';a.clue='头顶亮着一颗五角星；命中时有 '+Math.round(JAM_CHANCE*100)+'% 概率封锁提示、热成像和扫描 60 秒。';
  const shape=new T.Shape();for(let j=0;j<10;j++){const angle=Math.PI/2+j*Math.PI/5,r=j%2?.145:.32,x=Math.cos(angle)*r,y=Math.sin(angle)*r;j?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();
  const material=new T.MeshStandardMaterial({color:0xffe88a,emissive:0xffcc44,emissiveIntensity:1.5,roughness:.6,flatShading:true});
  const star=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false,steps:1}),material);star.position.set(0,a.height+.25,.04);star.userData={alien:a,clue:true,signalStar:true,ownedMaterial:true};a.group.add(star);a.parts.push(star);a.clueMeshes.push(star);a.signalStar=star;
 }
 return world;
}
export function tryJammerPulse(run,a,random=Math.random){
 if(!a.jammer||a.found||run.status!=='active'||run.timeLeft<=0||hasField(run,'chime',a.floor)||random()>=JAM_CHANCE)return false;
 // A second pulse refreshes the minute; lock durations never stack.
 run.jamLeft=JAM_SECONDS;return true;
}
