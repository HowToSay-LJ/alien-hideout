import {wide} from './siege-terrain.js';
import {dist,betray} from './tribe-state.js';
import {parts,profile} from './factory-state.js';
export function chances(c){
 const trust=Math.min(100,Math.max(0,c.trust));
 const help=c.ally?55+Math.round(.45*trust):8+Math.round(.31*trust);
 return {help,join:help-5};
}
export function nearby(s){
 const v=s.realm.visit;
 if(!v||v.fighting)return [];
 return s.realm.clans[v.id].locals.filter(u=>u.hp&&!u.away&&dist(v.hero,u)<=6&&clearShot(v.id,v.hero,u)).sort((a,b)=>dist(v.hero,a)-dist(v.hero,b));
}
export function role(u){
 if(u.guard||['猎人','巡林员'].includes(u.name))return '护卫';
 if(['药师','渔民'].includes(u.name))return '治疗';
 if(u.name==='矿工')return '采矿';
 if(['铁匠','船匠'].includes(u.name))return '锻造';
 return '补给';
}
export const tasks={护卫:'跟随你射击附近敌人',治疗:'每 5 秒恢复 35 生命',采矿:wide?'在矿机旁每 5 秒帮忙加速 2 秒':'你在矿脉旁时，每 5 秒自动采一批矿',锻造:'每 5 秒打造 2 个零件',补给:'每 5 秒送来 1 份钢'};
export const clock=s=>s.time+(s.realm.talkTime||0);
export function speak(s,d,u,join,random=Math.random){
 if(!nearby(s).includes(u))return '靠近居民才能交谈';
 const v=s.realm.visit,c=s.realm.clans[v.id],i=c.locals.indexOf(u),job=role(u);
 const key=join?'inviteAt':'chatAt',now=clock(s);
 const partner=s.friends.find(a=>a.kind==='partner');
 if(join&&partner)return '已经有一位同行者了。';
 if(u[key]>now)return '等我忙完手里的活再来吧。';
 u[key]=now+30;
 if(random()*100>=chances(c)[join?'join':'help'])return join?'我还得留在村里，这次不能跟你走。':'今天没什么能帮你的，改天再来吧。';
 if(join){
 const hp=u.guard?650:360;
 s.friends.push({kind:'partner',village:v.id,local:i,name:u.name,job,until:s.time+60,work:5,b:profile(2,0),id:++s.seq,hp,max:hp,x:s.hero.x,z:s.hero.z,cool:0,yaw:0});
 return '成交！回河谷后我跟你走一分钟。';
 }
 if(job==='治疗'){
 const n=Math.min(150,s.hero.max-s.hero.hp);
 if(!n){delete u[key];return '你身体好得很，不用治疗。';}
 s.hero.hp+=n;return '包扎好了，恢复 '+Math.ceil(n)+' 点生命。';
 }
 const k=job==='采矿'?[40,41,42][Math.floor(random()*3)]:job==='锻造'?2:job==='护卫'?0:3,n=k===0?8:k>=40?5:3;
 d.stock[k]+=n;return '这些给你带上吧！获得 '+parts[k]+' × '+n+'。';
}
export const layouts=[
 [[-12,-10,6,5],[-3,-13,6,4],[10,-11,7,5],[-13,1,6,5],[12,1,6,6],[-11,11,5,5],[12,11,6,4]],
 [[-11,-11,7,5],[0,-13,6,4],[-12,0,6,5],[0,-3,5,4],[-12,10,6,5],[1,11,6,4]]
];
layouts.push(layouts[0],layouts[0]);
const jobs=[['矿工','伐木工','铁匠','巡林员','药师','矿工','木匠','猎人','卫兵','卫兵'],['水手','渔民','商人','船匠','码头工','渔民','水手','领航员','卫兵','卫兵']];
const routes=[
 [[-7,13],[-7,6],[4,6],[5,-5],[5,-11],[5,-5],[-7,-5],[-7,6],[7,6],[7,14]],
 [[-6,14],[-6,5],[7,5],[13,5],[7,5],[7,-7],[13,-7],[7,-7],[-6,-7],[-6,5],[6,5],[6,14]]
];
jobs.push(['木匠','矿工','药师','铁匠','猎人','矿工','商人','药师','卫兵','卫兵'],['药师','铁匠','矿工','木匠','矿工','铁匠','猎人','商人','卫兵','卫兵']);
routes.push(routes[0],routes[0]);
for(let i=4;i<50;i++){
 layouts.push(layouts[0]);routes.push(routes[0]);jobs.push(jobs[i%2?2:3]);
}
// Separate patrol lanes around the enemy market square.
const lanes=[4,5.5,7].map((w,i)=>{
 const z=3.4+i*1.25;
 const loop=[[-w,-z],[w,-z],[w,z],[-w,z]];
 return i===1?loop.reverse():loop;
});
function residents(id,ally){
 const people=jobs[id].map((name,i)=>{
 const [x,z]=routes[id][i],max=i<8?100:260;
 return {name,x,z:i===7?z+1:z,hp:max,max,guard:i>=8,step:i,wait:i*.18,angle:0,cool:0};
 });
 if(!ally)lanes.forEach((loop,lane)=>{
 for(let i=0;i<10;i++){
 const offset=i*loop.length/10,step=Math.floor(offset),t=offset-step;
 const [x,z]=loop[step],[nx,nz]=loop[(step+1)%loop.length];
 const guard=i>=8,max=guard?260:100;
 people.push({name:jobs[id][i],guard,hp:max,max,lane,step,x:x+t*(nx-x),z:z+t*(nz-z),wait:0,angle:0,cool:0});
 }
 });
 return people;
}
export function enterVillage(s,id){
 const c=s.realm.clans[id];if(!c?.hp||s.realm.visit)return false;
 c.locals??=residents(id,c.ally);
 s.realm.visit={id,hero:{x:id===1?-5:-3,z:7,angle:Math.PI},time:0,cool:0};
 return true;
}
function free(id,x,z){
 if(Math.abs(x)>17||Math.abs(z)>16)return false;
 if(id===1&&x>9&&Math.min(Math.abs(z-5),Math.abs(z+7))>1.5)return false;
 return !layouts[id].some(([a,b,w,d])=>Math.abs(x-a)<w/2+.45&&Math.abs(z-b)<d/2+.45);
}
function walk(id,u,dx,dz){
 if(free(id,u.x+dx,u.z))u.x+=dx;
 if(free(id,u.x,u.z+dz))u.z+=dz;
}
export function clearShot(id,a,b){
 const n=Math.ceil(dist(a,b)*3);
 for(let i=1;i<n;i++)if(layouts[id].some(([x,z,w,d])=>Math.abs(a.x+(b.x-a.x)*i/n-x)<w/2&&Math.abs(a.z+(b.z-a.z)*i/n-z)<d/2))return false;
 return true;
}
export function villageStep(s,dt,input,beam,note){
 const v=s.realm.visit,{id,hero:h}=v,c=s.realm.clans[id];
 s.realm.talkTime=(s.realm.talkTime||0)+dt;v.time+=dt;v.cool-=dt;
 const scale=dt*6/Math.max(1,Math.hypot(input.x,input.z));
 walk(id,h,input.x*scale,input.z*scale);h.angle=Math.PI-input.yaw;
 if(v.cool<=0&&(input.fire||input.auto)){
 const visible=c.locals.filter(u=>u.hp&&!u.away&&dist(h,u)<26&&clearShot(id,h,u));
 const u=input.fire?visible.find(u=>u===input.aim):visible.sort((a,b)=>dist(a,h)-dist(b,h))[0];
 if(u){
 if(c.ally)c.friendlyHits=(c.friendlyHits??0)+1;
 if(c.ally&&c.friendlyHits<3){
 note(c.name+(c.friendlyHits===1?'：这次算你手滑，小心点！':'：再信你一次。再打中人就翻脸！'));
 }else{
 v.fighting=true;
 s.friends=s.friends.filter(t=>t.village!==id);
 if(betray(s,id))note(c.name+'已转为敌对！援军倒戈，外交中止');
 }
 u.hp=Math.max(0,u.hp-48);beam(h,u,0xffdd62);
 }else if(input.fire)beam(h,{x:h.x+Math.sin(h.angle)*18,z:h.z+Math.cos(h.angle)*18},0xffdd62);
 v.cool=.27;
 }
 for(const [i,u] of c.locals.entries()){
 if(!u.hp||u.away)continue;
 u.cool-=dt;u.moving=false;
 const r=dist(h,u);
 if(s.friends.some(t=>t.village===id&&t.local===i)){
 if(r>1.8){u.angle=Math.atan2(h.x-u.x,h.z-u.z);u.moving=true;walk(id,u,Math.sin(u.angle)*dt*6.6,Math.cos(u.angle)*dt*6.6);}
 continue;
 }
 if(v.fighting&&clearShot(id,u,h)&&r<(u.guard?16:6)){
 u.angle=Math.atan2(h.x-u.x,h.z-u.z);
 if(u.cool<=0){
 s.hero.hp=Math.max(0,s.hero.hp-(u.guard?22:6));beam(u,h,0xff5544);u.cool=u.guard?1.1:2;
 }
 continue;
 }
 if((u.wait-=dt)>0)continue;
 const path=lanes[u.lane]??routes[id],next=(u.step+1)%path.length,[x,z]=path[next],d=Math.hypot(x-u.x,z-u.z);
 if(d<.15){u.step=next;u.wait=u.lane==null?.3+(i%3)*.32:0;continue;}
 u.angle=Math.atan2(x-u.x,z-u.z);u.moving=true;
 const l=Math.min(d,(u.lane==null?1.25+(i%4)*.23:1.3+u.lane*.2)*dt);
 walk(id,u,Math.sin(u.angle)*l,Math.cos(u.angle)*l);
 }
 if(!s.hero.hp){s.hero.hp=s.hero.max;s.immune=4;return 'defeated';}
}
