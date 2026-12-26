export const cars=[
 ['速射炮',75,0x62ffdc,'连续射击最近的目标',.23,12,9],
 ['榴弹炮',110,0xffad51,'爆炸波及周围 3 米',1.55,64,12],
 ['霜电塔',95,0x84bcff,'连锁减速 3 个目标',.94,22,9],
 ['重型光矛',150,0xff83bd,'优先攻击血量最高的目标',1.9,162,18],
 ['护盾舱',105,0xbd9aff,'每秒补充 6 点护盾，最多 100 点',1,6,0]
];
export const fresh=()=>({stage:1,phase:'dock',hp:500,shield:0,cash:195,train:[{type:0,lv:1,cd:0}],units:[],p:0,route:-1,kills:0,cd:0,pulse:0,spawn:0,seq:0,bonus:false,boss:false});
export const track=(p,route)=>route*4*Math.min(1,Math.max(0,(p-30)/16),Math.max(0,(96-p)/16));
export const body=(s,i)=>({x:5-2.55*i,z:track(s.p-2.55*i,s.route)});
export const price=b=>Math.ceil(cars[b.type][1]*(.5+.32*b.lv));
export function fit(s,i,t){
 if(s.phase!=='dock'||!Number.isInteger(i)||!Number.isInteger(t)||i<0||i>s.train.length||!cars[t])return;
 const b=s.train[i],same=b?.type===t;
 if(same&&b.lv>=5)return;
 const cost=same?price(b):cars[t][1];
 if(s.cash<cost)return;
 s.cash-=cost;s.train[i]={type:t,lv:same?b.lv+1:1,cd:0};
 s.shield=Math.min(s.shield,capacity(s));return true;
}
export const capacity=s=>s.train.reduce((n,c)=>n+(c.type===4?100*c.lv:0),0);
export function repair(s){
 if(s.phase!=='dock'||s.hp>=500||s.cash<40)return;
 s.cash-=40;s.hp=Math.min(500,s.hp+160);
}
export function switchTrack(s,r){
 if(s.p<30&&Math.abs(r)===1)s.route=r;
}
export function depart(s){
 if(s.phase!=='dock')return;
 Object.assign(s,{phase:'run',bonus:false,spawn:0,cd:0,pulse:0,boss:false,p:0,shield:capacity(s)});
 for(const c of s.train)c.cd=0;
}
function spawn(s,kind){
 const id=++s.seq,boss=kind==='boss',tank=kind==='tank',fast=kind==='runner';
 const max=Math.round((42+s.stage*6)*1.107**(s.stage-1)*(boss?15:tank?2.8:fast?.72:1));
 s.units.push({id,kind,max,hp:max,x:boss?14:13-Math.random()*Math.max(26,12+2.55*s.train.length),z:boss?-7:(id%2?1:-1)*9.5,cd:.7,slow:0});
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function hit(s,u,n,power){
 if(u.hp<=0)return;
 u.hp=Math.max(0,u.hp-Math.round(n*power));
 if(!u.hp){s.kills++;s.cash+=u.kind==='boss'?80:u.kind==='tank'?8:4;}
}
export function blast(s,point,power,fx){
 if(s.phase!=='run'||s.cd>0)return;
 s.cd=2.4;fx(body(s,0),point,0xffd35b,3.4);
 for(const u of s.units)if(dist(u,point)<=3.4)hit(s,u,115+8*s.stage,power);
}
export function pulse(s){
 if(s.phase!=='run'||s.pulse>0)return;
 s.pulse=12;
 for(const u of s.units){u.z+=Math.sign(u.z-body(s,0).z||1)*(u.kind==='boss'?1:4);u.slow=3;}
}
export function tick(s,dt,power=1,fx=()=>{}){
 if(s.phase!=='run')return;
 s.p=Math.min(120,s.p+dt*5);
 s.cd=Math.max(0,s.cd-dt);s.pulse=Math.max(0,s.pulse-dt);
 if(s.p>=62&&!s.bonus){
 s.bonus=true;
 if(s.route<0)s.hp=Math.min(500,s.hp+140);
 else{s.cash+=90;for(let i=0;i<5;i++)spawn(s,i%2?'tank':'runner');}
 }
 if(s.p>=99&&!s.boss&&s.stage%5===0){s.boss=true;spawn(s,'boss');}
 if(s.p<108&&(s.spawn-=dt)<=0){
 const n=1+Math.floor(Math.min(16,s.stage)/4);
 for(let j=0;j<n;j++)spawn(s,s.stage>1&&s.seq%5===4?'tank':s.seq%3===2?'runner':'grunt');
 s.spawn=Math.max(.63,1.55-.055*s.stage);
 }
 const shieldMax=capacity(s);
 const train=Array.from({length:s.train.length+1},(_,i)=>body(s,i));
 s.train.forEach((c,i)=>{
 if((c.cd=Math.max(0,c.cd-dt))>0)return;
 const [,,tint,,delay,dmg,range]=cars[c.type],a=train[i+1];
 if(c.type===4){s.shield=Math.min(shieldMax,s.shield+6*c.lv);c.cd=1;return;}
 const targets=s.units.filter(u=>u.hp>0&&dist(a,u)<=range+.45*(c.lv-1)).sort((u,v)=>c.type===3?v.hp-u.hp:dist(a,u)-dist(a,v));
 if(!targets.length)return;
 c.cd=delay;const first=targets[0];c.angle=Math.atan2(first.x-a.x,first.z-a.z);
 const victims=c.type===1?s.units.filter(u=>dist(first,u)<=3):targets.slice(0,c.type===2?3:1);
 for(const v of victims){
 if(c.type===2)v.slow=1.55;
 if(c.type!==1||v===first)fx(a,v,tint,c.type===1?3:0);
 hit(s,v,dmg*1.65**(c.lv-1),power);
 }
 });
 s.units=s.units.filter(u=>u.hp>0);
 for(const u of s.units){
 u.slow-=dt;u.cd-=dt;
 // Only nearby cars can be closest on these shallow bends.
 const center=Math.max(0,Math.min(s.train.length,Math.round((5-u.x)/2.55)));
 let a=train[center];
 for(let i=Math.max(0,center-3);i<=Math.min(s.train.length,center+3);i++)if(dist(u,train[i])<dist(u,a))a=train[i];
 const d=dist(u,a),boss=u.kind==='boss';
 if(d>(boss?6:1.48)){
 const step=Math.min(d,dt*(u.kind==='runner'?5.3:boss?2:2.8)*(u.slow>0?.37:1));
 u.x+=(a.x-u.x)*step/d;u.z+=(a.z-u.z)*step/d;
 }else if(u.cd<=0){
 u.cd=boss?1.7:1.25;fx(u,a,0xff4554,0);
 const n=Math.ceil((boss?64:u.kind==='tank'?24:11)*(1+s.stage*.055)),blocked=Math.min(n,s.shield);
 s.shield-=blocked;s.hp=Math.max(0,s.hp-n+blocked);
 }
 }
 if(!s.hp)s.phase='lost';
 else if(s.p===120&&!s.units.length){s.cash+=80+s.stage*6;s.stage++;s.phase='dock';s.p=0;s.route=-1;s.bonus=false;s.boss=false;}
}
