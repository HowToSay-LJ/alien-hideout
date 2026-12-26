// Cargo: salvage, crystal, plate, circuit, reactor, torpedo.
export const goods=['废铁','蓝晶','钢板','电路','动力核','鱼雷'];
export const colors=['#ffc978','#7cf1ff','#d7e7fc','#a6f8b1','#dfadff','#ff9791'];
export const plants=[
 ['熔炼炉',{0:5},{0:3},2,2,2,1],
 ['电路台',{0:6,2:1},{0:1,1:2},3,1,3,1],
 ['聚能炉',{2:4,3:2},{1:3,3:1},4,1,5,2],
 ['鱼雷厂',{2:3,3:1},{0:2,1:1},5,4,3,1],
 ['护盾阵',{2:5,3:3},null,0,0,0,2]
];
export const hulls=[
 ['打捞艇',{0:5},3,85,5.6,0,0,0,'运回残骸和蓝晶'],
 ['快炮艇',{2:2},4,135,5,8,6,.48,'快速拦截近敌'],
 ['雷击舰',{2:3,3:1},6,230,4,93,12,2.2,'范围爆炸，每发用 1 鱼雷'],
 ['维修舰',{2:3,3:2},7,175,4,24,7,1.2,'自动修复附近友舰'],
 ['巡洋舰',{2:7,3:2,4:1},10,760,2.8,72,11,1.15,'重甲双炮，攻击两个目标'],
 ['风暴航母',{2:12,3:5,4:3},14,1450,2,95,18,1.35,'舰载机突击 4 个目标']
];
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const have=(s,c)=>Object.entries(c).every(([i,n])=>s.stock[i]>=n);
function pay(s,c){if(!have(s,c))return false;for(const [i,n] of Object.entries(c))s.stock[i]-=n;return true;}
export const power=s=>s.plants.reduce((n,p,i)=>n+(p.on?p.count*plants[i][6]:0),s.slips.length);
export const maxPower=s=>4+s.generators*3;
export const capacity=s=>s.plants[4].on?180*s.plants[4].count:0;
export const costs=s=>[{2:3+2*s.generators,3:1+s.generators},{2:5+3*s.slips.length,3:2*s.slips.length},{2:4+2*s.armor},{2:3,3:2+s.guns,4:1+s.guns},{2:2}];
const slot=type=>({type,work:null,auto:true,time:0});
function ship(s,type){
 const id=++s.seq,angle=id*2.4;
 s.fleet.push({type,id,x:s.base.x+Math.cos(angle)*4.7,z:s.base.z+Math.sin(angle)*4.7,hp:hulls[type][3],max:hulls[type][3],cd:0,load:null,target:0});
}
function cargo(s,x,z,iron,blue){
 s.nodes.push({id:++s.seq,x,z,iron,blue});
}
export const bounds={x:51,z:30};
export function expandSea(s){
 if(s.version>=2)return s;
 for(const [x,z,iron,blue] of [[-43,-22,64,9],[-29,-12,30,18],[-36,6,56,0],[-43,22,20,32],[-18,23,36,8],[-10,-24,32,14],[17,-23,6,36],[36,-18,32,18],[44,-4,65,8],[32,13,8,36],[45,23,45,21],[10,24,36,9]])cargo(s,x,z,iron,blue);
 s.version=2;return s;
}
export function fresh(){
 const s={version:1,wave:1,phase:'prep',timer:50,seq:0,time:0,stock:[19,4,2,0,0,0],fleet:[],enemies:[],nodes:[],strikes:[],kills:0,
 base:{x:0,z:4,hp:900,max:900,cd:0},shield:0,plants:plants.map((_,i)=>({count:i?0:1,on:!i,jobs:[]})),slips:[slot(1)],generators:0,armor:0,guns:0,stance:0,focus:0,priority:0,goal:null,blast:0,boost:0};
 ship(s,0);ship(s,0);ship(s,1);
 cargo(s,-12,6,36,0);cargo(s,12,5,6,19);cargo(s,-5,-7,19,10);cargo(s,14,-9,24,8);
 return expandSea(s);
}
export function construct(s,i){
 const p=s.plants[i];
 if(!p||p.on&&power(s)+plants[i][6]>maxPower(s)||!pay(s,plants[i][1]))return false;
 p.count++;
 if(p.on&&power(s)>maxPower(s))p.on=false;
 else if(!p.on&&power(s)+p.count*plants[i][6]<=maxPower(s))p.on=true;
 return true;
}
export function toggle(s,i){
 const p=s.plants[i];if(!p?.count)return false;
 p.on=!p.on;if(power(s)>maxPower(s)){p.on=false;return false;}
 return true;
}
export function improve(s,i){
 if(i===1&&power(s)>=maxPower(s)||i===4&&s.base.hp===s.base.max||!costs(s)[i]||!pay(s,costs(s)[i]))return false;
 if(i===0)s.generators++;
 if(i===1)s.slips.push(slot(1));
 if(i===2){s.armor++;s.base.max+=350;s.base.hp+=350;}
 if(i===3)s.guns++;
 if(i===4)s.base.hp=Math.min(s.base.max,s.base.hp+240);
 return true;
}
export function order(s,i,type){
 if(!s.slips[i]||!hulls[type])return;
 s.slips[i].type=type;s.slips[i].auto=true;
}
function production(s,dt){
 s.plants.forEach((p,i)=>{
 if(!p.on)return;
 const [,,recipe,out,amount,seconds]=plants[i];
 if(!recipe){s.shield=Math.min(capacity(s),s.shield+dt*14*p.count);return;}
 for(let j=0;j<p.count;j++){
 if(!p.jobs[j]&&pay(s,recipe))p.jobs[j]=seconds;
 if(p.jobs[j]&&(p.jobs[j]-=dt)<=1e-6){s.stock[out]+=amount;p.jobs[j]=0;}
 }
 });
 for(const d of s.slips){
 if(d.work===null&&d.auto&&pay(s,hulls[d.type][1])){d.work=d.type;d.time=hulls[d.type][2];}
 if(d.work!==null&&(d.time-=dt)<=1e-6){ship(s,d.work);d.work=null;d.time=0;}
 }
}
export function start(s){
 if(s.phase!=='prep')return;
 s.phase='fight';s.left=5+s.wave*2;s.spawn=0;s.timer=0;
}
const choose=(a,list,score=u=>distance(a,u))=>{
 let best=null,m=Infinity;
 for(const u of list){const n=score(u);if(n<m){best=u;m=n;}}
 return best;
};
function move(u,v,speed,dt,stop=0){
 const d=distance(u,v);if(d<=stop+.001)return;
 const f=Math.min(d-stop,speed*dt)/d;
 u.angle=Math.atan2(v.x-u.x,v.z-u.z);u.x+=(v.x-u.x)*f;u.z+=(v.z-u.z)*f;
}
export const clamp=(x,r)=>Math.max(-r,Math.min(r,x));
export const point=p=>({x:clamp(p.x,bounds.x),z:clamp(p.z,bounds.z)});
export function command(s,p){
 const e=choose(p,s.enemies);
 if(e&&distance(p,e)<1.5){s.focus=e.id;return '集火目标已锁定';}
 const n=choose(p,s.nodes);
 if(n&&distance(p,n)<1.35){s.priority=s.priority===n.id?0:n.id;return s.priority?'打捞艇优先收集此处':'已恢复自动打捞';}
 s.goal=point(p);return '';
}
function salvage(s,u,dt){
 const home=s.base;
 if(u.load){
 move(u,home,5.6,dt,2);
 if(distance(u,home)<2.2){s.stock[0]+=u.load.iron;s.stock[1]+=u.load.blue;u.load=null;}
 return;
 }
 const node=s.nodes.find(n=>n.id===s.priority)||s.nodes.find(n=>n.id===u.target)||choose(u,s.nodes,n=>distance(u,n)+s.fleet.filter(v=>v.target===n.id).length*8);
 if(!node){move(u,home,5,dt,3);return;}
 u.target=node.id;move(u,node,5.6,dt,.7);
 if(distance(u,node)<.8){
 const blue=Math.min(3,node.blue),iron=Math.min(5-blue,node.iron);
 node.blue-=blue;node.iron-=iron;u.load={iron,blue};u.target=0;
 if(!node.blue&&!node.iron)s.nodes.splice(s.nodes.indexOf(node),1);
 }
}
function spawn(s){
 const boss=s.wave%5===0&&s.left===1,raider=!boss&&s.left%4===0,tank=!boss&&!raider&&s.wave>=2&&s.left%5===0;
 const hp=Math.round((53+s.wave*9)*1.112**(s.wave-1)*(boss?15:tank?2.4:raider?.8:1));
 // Approach from different bearings without spawning on top of the fleet.
 const angle=Math.random()*Math.PI*2,range=boss?25:20+s.left%6;
 let dx=Math.cos(angle)*range,dz=Math.sin(angle)*range;
 if(Math.abs(s.base.x+dx)>bounds.x)dx=-dx;
 if(Math.abs(s.base.z+dz)>bounds.z)dz=-dz;
 s.enemies.push({x:s.base.x+dx,z:s.base.z+dz,id:++s.seq,boss,tank,raider,hp,max:hp,cd:1});
 s.left--;s.spawn=Math.max(.44,1.66-s.wave*.085);
}
function damage(s,u,n){
 if(u===s.base){const shield=Math.min(s.shield,n);s.shield-=shield;n-=shield;}
 u.hp=Math.max(0,u.hp-n);
}
export function fire(s,p,power,fx){
 if(s.phase==='lost'||s.blast>0)return;
 s.blast=4;fx(s.base,p,0xffce58,3.7);
 for(const e of s.enemies)if(distance(e,p)<=3.7)damage(s,e,(115+s.guns*32)*power);
}
export function dash(s){
 if(s.boost<=0)s.boost=10;
}
function attack(s,u,dt,power,fx){
 const base=u===s.base,repair=u.type===3;
 const [,,,,,dmg,range,cd]=base?['',{},0,0,0,17,8,.6]:hulls[u.type];
 const radius=base?0:4.7+Math.floor((u.id%36)/12)*1.85;
 const rally=base?s.base:point({x:s.base.x+Math.sin(u.id*2.4)*radius,z:s.base.z+Math.cos(u.id*2.4)*radius});
 const enemies=s.enemies.filter(e=>e.hp>0);
 const target=repair?choose(u,[s.base,...s.fleet].filter(v=>v!==u&&v.hp>0&&v.hp<v.max),v=>v.hp/v.max):enemies.find(e=>e.id===s.focus)||choose(u,enemies);
 if(!base){
 const escort=s.stance===2&&s.fleet.find(v=>v.type===0&&v.hp>0);
 const dest=escort||rally;
 if(target&&(repair||s.stance===1||distance(target,dest)<range+3))move(u,target,hulls[u.type][4],dt,range*.7);
 else move(u,dest,hulls[u.type][4],dt,1.1);
 }
 const victim=target&&distance(u,target)<=range?target:repair?null:choose(u,enemies);
 if(!victim||distance(u,victim)>range||(u.cd-=dt)>0)return;
 if(repair){victim.hp=Math.min(victim.max,victim.hp+dmg);fx(u,victim,0x69ff96);u.cd=cd;return;}
 if(u.type===2){if(!s.stock[5])return;s.stock[5]--;}
 u.cd=cd;
 const targets=u.type===2?enemies.filter(v=>distance(v,victim)<3):[victim,...enemies.filter(e=>e!==victim&&distance(e,u)<=range).slice(0,u.type===5?3:u.type===4?1:0)];
 for(const e of targets){
 damage(s,e,dmg*(1+s.guns*.25)*power);
 if(u.type!==2||e===victim)fx(u,e,u.type===5?0xe3afff:0x56fff0,u.type===2?3:0);
 }
}
export function step(s,dt,input={},power=1,fx=()=>{}){
 if(s.phase==='lost')return;
 s.time+=dt;s.blast=Math.max(0,s.blast-dt);s.boost=Math.max(0,s.boost-dt);
 if(!s.fleet.some(u=>u.type===0)&&s.stock[0]<5&&!s.slips.some(d=>d.work===0)){
 s.emergency=(s.emergency||0)+dt;
 if(s.emergency>=5){ship(s,0);s.emergency=0;}
 }else s.emergency=0;
 s.shield=Math.min(s.shield,capacity(s));production(s,dt);
 if(s.phase==='prep'&&(s.timer-=dt)<=0)start(s);
 if(s.phase==='fight'&&s.left&&(s.spawn-=dt)<=0)spawn(s);
 const b=s.base;
 if(input.x||input.z)s.goal=point({x:b.x+input.x*4,z:b.z+input.z*4});
 if(s.goal){move(b,s.goal,s.boost>8?10:4.4,dt);if(distance(b,s.goal)<.1){b.x=s.goal.x;b.z=s.goal.z;s.goal=null;}else if(input.x||input.z)s.goal=null;}
 for(const u of s.fleet)if(u.type===0)salvage(s,u,dt);else attack(s,u,dt,power,fx);
 attack(s,b,dt,power,fx);
 // Keep hulls apart even when several ships converge on one target.
 const bins=new Map();
 for(const v of [b,...s.fleet]){
 const x=Math.floor(v.x/5),z=Math.floor(v.z/5);
 for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
 const group=bins.get(i+32*j);if(!group)continue;
 for(const a of group){
 const d=distance(a,v),min=a===b?(v.type===0?2.1:3.9):v.type>=4||a.type>=4?2.55:1.58;
 if(d>=min)continue;
 const f=Math.min(1,dt*6)*(min-d),angle=d>0?Math.atan2(v.x-a.x,v.z-a.z):v.id;
 v.x=clamp(v.x+Math.sin(angle)*f,bounds.x);v.z=clamp(v.z+Math.cos(angle)*f,bounds.z);
 }
 }
 const k=x+32*z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(v);
 }
 for(const u of s.fleet)Object.assign(u,point(u));
 const team=[b,...s.fleet];
 for(const e of s.enemies){
 if(e.hp<=0)continue;
 e.cd-=dt;
 const node=e.raider&&!e.loot&&choose(e,s.nodes.filter(n=>distance(e,n)<14));
 if(node){
 move(e,node,3.25,dt,.6);
 if(distance(e,node)<.9){
 const iron=Math.min(6,node.iron),blue=Math.min(4,node.blue);
 e.loot={iron,blue};node.iron-=iron;node.blue-=blue;
 if(!node.iron&&!node.blue)s.nodes.splice(s.nodes.indexOf(node),1);
 }
 continue;
 }
 const nearest=choose(e,team.filter(v=>v.hp>0));
 const v=e.boss||!nearest||distance(e,nearest)>6?b:nearest;
 const range=e.boss?10:e.tank?6:4;
 move(e,v,e.boss?1.55:e.tank?1.85:2.65,dt,range*.84);
 if(distance(e,v)<=range&&e.cd<=0){
 e.cd=e.boss?3.8:e.tank?1.6:1.3;
 if(e.boss)s.strikes.push({x:b.x,z:b.z,life:2.15,damage:200+s.wave*12});
 else{damage(s,v,(e.tank?28:13)*(1+s.wave*.09));fx(e,v,0xff645d);}
 }
 }
 s.strikes=s.strikes.filter(p=>{
 if((p.life-=dt)>0)return true;
 for(const u of team)if(distance(p,u)<4)damage(s,u,p.damage);
 fx(p,p,0xff594c,4);return false;
 });
 s.fleet=s.fleet.filter(u=>{
 if(u.hp>0)return true;
 cargo(s,u.x,u.z,2+(u.load?.iron||0),u.load?.blue||0);return false;
 });
 s.enemies=s.enemies.filter(e=>{
 if(e.hp>0)return true;
 s.kills++;cargo(s,e.x,e.z,(e.boss?15:3)+(e.loot?.iron||0),(e.boss?12:1)+(e.loot?.blue||0));
 if(s.focus===e.id)s.focus=0;fx(e,e,0xff9f4f,e.boss?3:1);return false;
 });
 if(!s.nodes.some(n=>n.id===s.priority))s.priority=0;
 if(!b.hp){s.phase='lost';return;}
 if(s.phase==='fight'&&!s.left&&!s.enemies.length&&!s.strikes.length){
 s.wave++;s.phase='prep';s.timer=25;s.stock[0]+=12;s.stock[1]+=5;s.stock[2]+=2;
 const drop=point({x:b.x+Math.random()*26-13,z:b.z+(b.z>0?-11:11)});
 cargo(s,drop.x,drop.z,12,8);
 }
}
