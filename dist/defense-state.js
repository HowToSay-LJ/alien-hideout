export const items=[
 ['穿刺地钉',35,'踩中时刺伤整格敌人',.74,34,0,0xffa44e],
 ['霜冻阵',45,'冻结附近敌人，解冻后减速',3.6,10,0,0x72eeff],
 ['回弹板',70,'把一群敌人弹回 4 格，首领减半',4.6,8,0,0x95fc69],
 ['连爆地雷',85,'范围爆炸，自动重新装填',3.1,115,0,0xff624e],
 ['速射塔',65,'快速点射最接近核心的敌人',.28,11,2.65,0x68ffdb],
 ['重炮塔',105,'炮击目标周围 1.6 格',1.7,68,3.2,0xffb858],
 ['电弧塔',120,'电流向附近敌人传导 4 次',.96,36,2.65,0xb8a0ff],
 ['星棱塔',150,'远程狙击血量最高的目标',1.9,175,5,0xff80bf]
];
export const path=[];
for(const [x,z] of [[0,1],[13,1],[13,4],[1,4],[1,7],[14,7]]){
 if(path.length){let a=path.at(-1);while(a.x!==x||a.z!==z){
 a={x:a.x+Math.sign(x-a.x),z:a.z+Math.sign(z-a.z)};path.push(a);
 }}else path.push({x,z});
}
export const last=path.length-1;
export function pos(p){
 const i=Math.max(0,Math.min(last-1,Math.floor(p))),a=path[i],b=path[i+1];
 return {x:a.x+(b.x-a.x)*(p-i),z:a.z+(b.z-a.z)*(p-i)};
}
export const road=(x,z)=>path.findIndex(a=>a.x===x&&a.z===z);
export const fresh=()=>({wave:0,coins:320,hp:20,kills:0,units:[],builds:[],left:0,wait:0,live:false,seq:0});
export const cost=b=>Math.ceil(items[b.type][1]*(.55+b.lv*.35));
export const reach=b=>items[b.type][5]?(items[b.type][5]+.22*(b.lv-1)):0;
export function allowed(s,x,z,type){
 const p=road(x,z);
 return !!items[type]&&Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<15&&z>=0&&z<9&&p!==0&&p!==last&&(type<4)===(p>=0)&&!s.builds.some(b=>b.x===x&&b.z===z);
}
export function place(s,x,z,type){
 if(!allowed(s,x,z,type)||s.coins<items[type][1])return false;
 const spent=items[type][1];s.coins-=spent;s.builds.push({x,z,type,spent,lv:1,cd:0});return true;
}
export function upgrade(s,b){
 if(!s.builds.includes(b)||b.lv>=5||s.coins<cost(b))return false;
 const n=cost(b);b.spent+=n;s.coins-=n;b.lv++;return true;
}
export function sell(s,b){
 if(!s.builds.includes(b))return;
 s.builds.splice(s.builds.indexOf(b),1);s.coins+=Math.floor(b.spent*.75);
}
export function start(s){
 if(!s.hp||s.live)return;
 s.wave++;s.live=true;s.left=Math.min(64,8+s.wave*2);s.wait=0;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function tick(s,dt,power=1,fx=()=>{}){
 if(!s.live||!s.hp)return;
 if(s.left&&(s.wait-=dt)<=0){
 const w=s.wave,boss=w%5===0&&s.left===1,heavy=w>=3&&s.left%5===0,fast=w>=2&&s.left%3===0;
 const kind=boss?'boss':heavy?'tank':fast?'runner':'grunt';
 const hp=Math.round((46+9*w)*1.105**(w-1)*(boss?10:heavy?2.6:fast?.72:1));
 s.units.push({id:++s.seq,p:0,...pos(0),kind,hp,max:hp,freeze:0,slow:0,immune:0,speed:boss?1.45:heavy?1.9:fast?4.4:2.55});
 s.left--;s.wait=Math.max(.32,.85-w*.022);
 }
 for(const u of s.units){
 u.freeze-=dt;u.slow-=dt;u.immune-=dt;
 if(u.freeze<=0)u.p+=u.speed*dt*(u.slow>0?.46:1);
 Object.assign(u,pos(u.p));
 }
 s.units.sort((a,b)=>b.p-a.p);
 for(const b of s.builds){
 b.cd=Math.max(0,b.cd-dt);if(b.cd>0)continue;
 const t=b.type,range=reach(b),near=s.units.filter(u=>u.hp>0&&dist(u,b)<=(range||.53)&&(t!==2||u.immune<=0));
 if(!near.length)continue;
 if(t===7)near.sort((a,b)=>b.hp-a.hp);
 const target=near[0];let victims=[target];
 if(t<4||t===5){
 const center=t===5?target:b,r=[.82,1.45,.95,1.8,0,1.6][t];
 victims=s.units.filter(u=>u.hp>0&&dist(u,center)<=r&&(t!==2||u.immune<=0));
 }
 if(t===6)while(victims.length<5){
 const next=s.units.find(u=>u.hp>0&&!victims.includes(u)&&dist(u,victims.at(-1))<=2.2);
 if(!next)break;victims.push(next);
 }
 b.cd=items[t][3]*(1-.055*(b.lv-1));
 let from=b;
 for(const u of victims){
 fx(t,from,u,b);if(t===6)from=u;
 const boss=u.kind==='boss';
 u.hp-=Math.round(power*items[t][4]*1.75**(b.lv-1));
 if(t===1){u.freeze=(.8+.24*b.lv)*(boss?.4:1);u.slow=u.freeze+2;}
 if(t===2){u.immune=3;u.p=Math.max(0,u.p-(3+b.lv)*(boss?.5:1));Object.assign(u,pos(u.p));}
 }
 }
 s.units=s.units.filter(u=>{
 if(u.hp<=0){s.coins+=u.kind==='boss'?70:u.kind==='tank'?10:5;s.kills++;return false;}
 if(u.p>=last){s.hp=Math.max(0,s.hp-(u.kind==='boss'?8:u.kind==='tank'?3:1));return false;}
 return true;
 });
 if(!s.left&&!s.units.length&&s.hp){s.live=false;s.coins+=65+5*s.wave;}
}
