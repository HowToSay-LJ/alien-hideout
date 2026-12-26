// The factory network belongs to one forged item within a mission.
export const faces=[
 ['拳击兔','贴身出拳 · 75 伤害','#ff839f'],
 ['喇叭蛙','声波震到周围 7 米 · 32 伤害','#76f0bb'],
 ['吐司鲨','远射面包 · 每轮最多 3 个目标，各 28 伤害','#66dfff']
];
export const feet=[
 ['轮滑鞋','移动最快 · 每秒 16 米'],
 ['弹簧腿','落地蓄力 · 攻击 +50%'],
 ['飞碟','空中追敌 · 射程 +8 米']
];
export const interval=3,trainTime=8,rest=16;
export const petName=k=> (k>=9?'皇冠·':'')+feet[k%3][0]+faces[Math.floor(k%9/3)][0];
export const price=line=>1+Number(line.face>=0)+Number(line.foot>=0);
export const total=line=>line.counts.reduce((a,b)=>a+b,0);
export const kings=line=>line.counts.slice(9).reduce((a,b)=>a+b,0);
const slots=()=>Array(18).fill(0);
function lineFor(net,floor){
 const line=net.lines[floor]??={face:-1,foot:-1,elapsed:0,auto:true,merge:true,counts:slots(),arrivals:slots(),last:-1};
 if(!line.network)Object.defineProperties(line,{network:{value:net},floor:{value:floor},sites:{value:net.sites}});
 return line;
}
export function circus(run,item){
 const net=(run.capsules??={})[item.id]??={sites:{},lines:{},scrap:item.id==='capsule-demo'?60:12,seconds:0,train:0,rest:0,draws:0};
 return lineFor(net,run.floor??0);
}
function combine(line,k){
 if(!line.merge||line.counts[k]<3)return false;
 const n=Math.floor(line.counts[k]/3);
 line.counts[k]%=3;
 line.arrivals[k]=Math.min(line.counts[k],line.arrivals[k]);
 line.counts[k+9]+=n;
 return true;
}
export function mergeAll(line){
 for(let k=0;k<9;k++)if(combine(line,k))line.last=k+9;
}
export function spin(line,random=Math.random){
 const net=line.network;
 if(!line.sites[line.floor]||net.scrap<price(line))return -1;
 const pick=v=>v<0?Math.floor(random()*3):v;
 net.scrap-=price(line);net.draws++;
 const k=3*pick(line.face)+pick(line.foot);
 line.counts[k]++;
 line.last=combine(line,k)?k+9:k;
 return line.last;
}
export function advanceCapsules(run,item,dt,random=Math.random){
 const net=run.capsules?.[item.id];
 if(!net||!(dt>0)||!Number.isFinite(dt))return -1;
 net.train=Math.max(0,net.train-dt);net.rest=Math.max(0,net.rest-dt);
 const floors=Object.keys(net.sites);
 if(!floors.length)return -1;
 let last=-1;
 // Work in event order so a long frame produces the same rolls as many short ones.
 while(dt>1e-8){
   let step=Math.min(dt,5-net.seconds);
   const lines=floors.map(f=>lineFor(net,+f)).filter(l=>l.auto);
   for(const l of lines)if(l.elapsed<interval)step=Math.min(step,interval-l.elapsed);
   net.seconds+=step;dt-=step;
   if(net.seconds>=5-1e-8){net.seconds=0;net.scrap++;}
   const start=net.draws%Math.max(1,lines.length);
   for(let i=0;i<lines.length;i++){
     const l=lines[(i+start)%lines.length];
     l.elapsed=Math.min(interval,l.elapsed+step);
     if(l.elapsed<interval-1e-8)continue;
     const k=spin(l,random);
     if(k<0)continue;
     l.elapsed=0;
     if(l.floor===(run.floor??0))last=k;
   }
 }
 return last;
}
export function moveCapsules(run,item,to){
 if(item?.kind!=='capsule'||!run.capsules?.[item.id]||to===run.floor)return;
 const from=circus(run,item),dest=lineFor(from.network,to);
 for(let k=0;k<18;k++){
   dest.arrivals[k]=from.counts[k];
   dest.counts[k]+=from.counts[k];from.counts[k]=from.arrivals[k]=0;
 }
 mergeAll(dest);
 // All pets at the destination are already hatched.
 dest.arrivals=dest.counts.slice();
}
export function depart(line){
 const net=line.network;
 if(net.train>0)return '怪兽列车正在运行';
 if(net.rest>0)return '列车还有 '+Math.ceil(net.rest)+' 秒到站';
 if(total(line)<3)return '至少 3 只怪兽才能发车 · 可在厂内关闭合成';
 net.train=trainTime;net.rest=trainTime+rest;
 return '呜——怪兽小火车发车！';
}
export function restoreCapsules(raw){
 const out={};
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 const timer=(v,n)=>Number.isFinite(v)?Math.max(0,Math.min(n,v)):0;
 const lock=v=>[0,1,2].includes(v)?v:-1;
 for(const [id,s] of Object.entries(raw??{})){
   if(!/^[a-zA-Z0-9-]{1,80}$/.test(id)||!s?.lines||!s.sites)continue;
   const net=out[id]={lines:{},sites:{},scrap:count(s.scrap),draws:count(s.draws),seconds:timer(s.seconds,5),train:timer(s.train,trainTime),rest:timer(s.rest,trainTime+rest)};
   for(const [n,l] of Object.entries(s.lines)){
     if(!/^\d{1,3}$/.test(n)||!l)continue;
     const pos=s.sites[n];
     if(Array.isArray(pos)&&pos.length===4&&pos.every(Number.isFinite))net.sites[n]=pos.slice();
     const line=lineFor(net,+n);
     line.face=lock(l.face);line.foot=lock(l.foot);line.auto=l.auto!==false;line.merge=l.merge!==false;
     line.elapsed=timer(l.elapsed,interval);line.last=Number.isInteger(l.last)&&l.last>=0&&l.last<18?l.last:-1;
     for(let k=0;k<18;k++){
       line.counts[k]=Math.min(2000,count(l.counts?.[k]));
       line.arrivals[k]=Math.min(line.counts[k],count(l.arrivals?.[k]));
     }
   }
 }
 return out;
}