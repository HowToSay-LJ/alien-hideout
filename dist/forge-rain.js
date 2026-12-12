import * as T from './vendor/three.module.js';

export const count=10,wait=10;
export function rollRain(area,eye,floor,item,rng=Math.random){
 const surfaces=area.platforms.length?area.platforms.map(p=>p.box):[area.bounds];
 const weights=surfaces.map(b=>(b.max.x-b.min.x)*(b.max.z-b.min.z));
 const weight=weights.reduce((a,b)=>a+b,0),points=[];
 const top=Math.max(area.bounds.max.y,area.baseY)+2;
 for(let attempt=0;points.length<count&&attempt<400;attempt++){
   let r=rng()*weight,i=0;
   while(i<surfaces.length-1&&(r-=weights[i])>0)i++;
   const box=surfaces[i];
   const x=box.min.x+rng()*(box.max.x-box.min.x);
   const z=box.min.z+rng()*(box.max.z-box.min.z);
   const y=area.ground(x,z,top);
   if(y==null||!Number.isFinite(y)||y<area.baseY-2)continue;
   if(points.some(p=>Math.hypot(x-p[0],z-p[2])<.2))continue;
   points.push([x,y,z]);
 }
 if(points.length!==count)throw Error('本层未找到十个有效落点，请再试一次。');
 return {origin:eye.toArray(),floor,points,remaining:wait,radius:item.range,power:item.power};
}
export function restoreRain(list,floors){
 const position=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<5000);
 return (Array.isArray(list)?list:[]).filter(s=>s&&Number.isInteger(s.floor)&&s.floor>=0&&s.floor<floors&&
   Number.isFinite(s.remaining)&&s.remaining>0&&s.remaining<=wait&&position(s.origin)&&
   Number.isFinite(s.power)&&s.power===5&&Number.isFinite(s.radius)&&s.radius>=5&&s.radius<=10&&
   Array.isArray(s.points)&&s.points.length===count&&s.points.every(position)).slice(-12);
}
export function rainHits(s,targets){
 const hits=[];
 for(const a of targets){
   if(a.found||a.floor!==s.floor||a.phaseUntil||!a.group.visible)continue;
   const point=a.group.localToWorld(a.focus.clone());
   let n=0;
   for(const [x,y,z] of s.points)if(Math.hypot(x-point.x,y-point.y,z-point.z)<=s.radius)n++;
   if(n)hits.push({a,point,damage:Math.round(s.power*n*100)/100});
 }
 return hits;
}
export function advanceRain(run,dt){
 const pending=[],landed=[];
 for(const s of run.rains||[]){
   s.remaining-=dt;
   if(s.remaining<=1e-8)landed.push(s);else pending.push(s);
 }
 if(landed.length)run.rains=pending;
 return landed;
}

// Recycle ten sword models and landing circles for each concurrent cast.
export function makeRainView(scene,model){
 const ring=new T.RingGeometry(.96,1,48);
 const mark=new T.RingGeometry(.25,.34,4);
 const beam=new T.CylinderGeometry(.026,.075,1,6);
 const active=new Map(),pool=[];
 function make(){
   const group=new T.Group();
   const tint=new T.MeshBasicMaterial({color:0xffcf59,side:T.DoubleSide,transparent:true,opacity:.72,depthWrite:false});
   const parts=Array.from({length:count},()=>{
     const sword=model.clone(),circle=new T.Mesh(ring,tint),diamond=new T.Mesh(mark,tint),pillar=new T.Mesh(beam,tint);
     circle.rotation.x=diamond.rotation.x=-Math.PI/2;
     group.add(sword,circle,diamond,pillar);
     return {sword,circle,diamond,pillar};
   });
   return {group,parts,tint};
 }
 function release(s){
   const view=active.get(s);if(!view)return;
   view.group.removeFromParent();active.delete(s);pool.push(view);
 }
 function clear(){for(const s of active.keys())release(s);}
 function draw(rains,floor){
   for(const s of active.keys())if(!rains?.includes(s)||s.floor!==floor)release(s);
   for(const s of rains||[]){
     if(s.floor!==floor)continue;
     let v=active.get(s);
     if(!v){v=pool.pop()||make();active.set(s,v);scene.add(v.group);}
     const left=s.remaining,age=wait-left;
     v.tint.opacity=.55+.25*Math.cos(left*(left<2?13:5));
     v.tint.color.set(left<1.2?0xff8642:0xffcf59);
     v.parts.forEach(({sword,circle,diamond,pillar},i)=>{
       const [x,y,z]=s.points[i],angle=i*Math.PI*.2;
       circle.position.set(x,y+.06,z);circle.scale.setScalar(s.radius);
       diamond.position.set(x,y+.085,z);diamond.rotation.z=age*1.6;
       pillar.scale.y=.65+Math.min(1,age)*1.35;
       pillar.position.set(x,y+pillar.scale.y/2,z);
       sword.visible=age<1||left<=1.25;
       if(age<1){
         sword.position.fromArray(s.origin);
         sword.position.x+=Math.cos(angle)*(.42+age*2.3);
         sword.position.z+=Math.sin(angle)*(.42+age*2.3);
         sword.position.y+=age*24;
         sword.rotation.set(0,angle+age*6,0);sword.scale.setScalar(.47);
       }else if(left<=1.25){
         const t=1-left/1.25;
         sword.position.set(x,y+1.24+22*(1-t*t),z);
         sword.rotation.set(0,angle+t*5,Math.PI);sword.scale.setScalar(.94);
       }
     });
   }
 }
 return {draw,clear};
}
