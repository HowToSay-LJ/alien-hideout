export const types={
 mirror:{name:'镜像剑',title:'映月',pattern:'mirror',tag:'自动寻访 · 连锁分身',color:'#7fffea',power:2,speed:1,range:0,copies:2},
 spear:{name:'长矛',title:'逐星',pattern:'thrust',tag:'直线单体 · 超快攻速',color:'#6ce3d1',power:12,speed:6,range:3.7},
 sword:{name:'剑',title:'流光',pattern:'sweep',tag:'前方 180° · 快速横扫',color:'#a0afff',power:32,speed:3,range:2.8},
 great:{name:'大剑',title:'熔山',pattern:'sweep',tag:'前方 180° · 重剑横扫',color:'#ffac60',power:70,speed:1.4,range:3.1},
 orbit:{name:'回旋斩剑',title:'月环',pattern:'spin',tag:'周围 360° · 低攻低速',color:'#ee86ff',power:18,speed:1.1,range:5.6},
 comet:{name:'投掷剑',title:'飞星',pattern:'throw',tag:'穿墙穿箱 · 飞行下坠',color:'#6edfff',power:50,speed:.7,range:15},
 rain:{name:'随机落点剑',title:'星雨',pattern:'rain',tag:'多件入库 · 十剑齐落',color:'#ffd567',power:5,speed:.5,range:5}
};
export const axes=['power','speed','life','range'];
export const maxHealth=100;
const mirrorAxes=['power','speed','life','copies'];
export const emptyPoints=kind=>kind==='mirror'?{power:0,speed:0,life:0,copies:0}:{power:0,speed:0,life:0,range:0};
export const used=p=>(Object.hasOwn(p,'copies')?mirrorAxes:axes).reduce((v,k)=>v+p[k],0);
export const byCount=kind=>kind==='comet'||kind==='rain';
export const tunable=kind=>kind==='mirror'?mirrorAxes:kind==='rain'?['speed','life','range']:axes;
export const rainStock=w=>(w.forge?.items||[]).filter(x=>x.kind==='rain'&&x.quantity>0);
export function performanceScore(ms,errors,kind){
 if(!Number.isFinite(ms)||ms<0||!Number.isSafeInteger(errors)||errors<0)throw Error('成绩无效');
 const delay=Math.ceil(Math.max(0,ms-4000)/500);
 const points=kind==='rain'?Math.max(1,50-delay-errors*5):Math.max(10,100-delay-errors*5);
 return {ms,errors,delay,points};
}
export function beginTest(kind,now,r=Math.random){
 if(!Object.hasOwn(types,kind))throw Error('请选择装备');
 const targets=[];
 // Every round contains all three marks, with a freshly shuffled order.
 for(let i=0;i<10;i++)targets.push(i<3?i+1:1+Math.floor(r()*3));
 for(let i=9;i>0;i--){const j=Math.floor(r()*(i+1));[targets[i],targets[j]]=[targets[j],targets[i]];}
 return {kind,targets,start:now,next:0,errors:0};
}
export function press(s,number,now){
 if(!s||s.next>=10||![1,2,3].includes(number))return null;
 if(s.targets[s.next]!==number){s.errors++;return {wrong:true};}
 s.next++;
 return s.next===10?{result:performanceScore(Math.max(0,Math.round(now-s.start)),s.errors,s.kind)}:{ok:true};
}
export function stats(kind,p){
 const base=types[kind];
 if(kind==='mirror')return {power:base.power+p.power,speed:(100+p.speed)/100,life:100+9*p.life,copies:base.copies+(p.copies??0)};
 if(kind==='rain')return {power:5,speed:(100+p.speed)/200,life:3+p.life,range:(50+p.range)/10};
 return {power:Math.round(base.power*(100+p.power))/100,speed:Math.round(base.speed*(100+p.speed))/100,life:kind==='comet'?10+p.life:100+9*p.life,range:Math.round(base.range*100+(kind==='comet'?50:5)*(p.range??0))/100};
}
export function reachOf(item){
 // Earlier equipment uses the base reach for its type.
 return item.range??types[item.kind].range;
}
export function addPoints(p,axis,times,total){
 if(!(Object.hasOwn(p,'copies')?mirrorAxes:axes).includes(axis)||!Number.isInteger(times)||times<1)return 0;
 const count=Math.max(0,Math.min(total-used(p),times));
 p[axis]+=count;
 return count;
}
export function createItem(w,draft){
 const {id,kind,ms,errors,points:p}=draft;
 const budget=performanceScore(ms,errors,kind).points;
 if(kind==='rain'&&p.power!==0)throw Error('随机落点剑每把固定造成 5 点伤害。');
 if(!id||!Object.hasOwn(types,kind)||Object.hasOwn(p,'copies')!==(kind==='mirror')||!(kind==='mirror'?mirrorAxes:axes).every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||used(p)!==budget)throw Error('请用完本次锻造点再完成。');
 const bag=w.forge??={items:[],selected:null};
 if(bag.items.some(x=>x.id===id))throw Error('这件装备已经锻好了。');
 const values=stats(kind,p);
 const item={id,kind,...values,[byCount(kind)?'quantity':'durability']:values.life,budget,points:{...p},ms,errors};
 bag.items.unshift(item);bag.selected=id;return item;
}
export const usesLeft=item=>byCount(item.kind)?item.quantity:item.durability;
export function selectItem(w,id){
 const bag=w.forge;
 if(!bag||(id!==null&&!bag.items.some(x=>x.id===id&&usesLeft(x)>0)))return false;
 bag.selected=id;return true;
}
export function currentItem(w){
 const bag=w.forge;
 return bag?.items.find(x=>x.id===bag.selected&&usesLeft(x)>0&&Object.hasOwn(types,x.kind))??null;
}
export function spendSwing(w,id,count=1){
 const item=currentItem(w);
 if(!item||id!==item.id)return null;
 if(!Number.isSafeInteger(count)||count<1||count>usesLeft(item)||(count!==1&&item.kind!=='mirror'))return null;
 if(byCount(item.kind))item.quantity--;else item.durability-=count;
 const broken=usesLeft(item)===0;
 if(broken){
   w.forge.items=w.forge.items.filter(x=>x.id!==id);
   w.forge.selected=null;
 }
 return {...item,broken};
}
export const rifleDamage=third=>third?10:maxHealth;
export function visitorHealth(run,id){
 if(run.found?.includes(id))return 0;
 const damage=run.meleeDamage?.[id]??(run.machineHits?.[id]?50:0);
 return Math.round((maxHealth-damage)*100)/100;
}
export function hitVisitor(run,id,power){
 if(run.found?.includes(id))return 0;
 const before=visitorHealth(run,id);
 if(run.machineHits)delete run.machineHits[id];
 const damage=run.meleeDamage??={};
 const total=Math.round((maxHealth-before+power)*100)/100;
 if(total>=maxHealth){delete damage[id];return 0;}
 damage[id]=total;
 return Math.round((maxHealth-total)*100)/100;
}
export function restoreHits(values,total,found){
 const result={};
 for(const [key,v] of Object.entries(values??{})){
   const i=Number(key);
   if(Number.isInteger(i)&&i>=0&&i<total&&String(i)===key&&!found.includes(i)&&Number.isFinite(v)&&v>0&&v<maxHealth)result[key]=v;
 }
 return result;
}
