import {starter,kitStats,validKit} from './jiang-kit.js';
import {blank,valid,wandStats} from './wand.js';
import {dragonStats,dragonWear} from './dragons.js';
export const bowCount=item=>Math.min(18,6+Math.floor((item.life-item.durability)/2));
export const types={
 capsule:{name:'怪兽扭蛋厂',title:'出格',pattern:'capsule',tag:'扭出怪兽 · 全员发车',color:'#ff85ac',power:40,speed:3,range:40},
 factory:{name:'星铸兵工厂',title:'列阵',pattern:'factory',tag:'自动造兵 · 自选配装',color:'#ffbd59',power:52,speed:3,range:45},
 rush:{name:'无限加速剑',title:'破风',pattern:'rush',tag:'每剑加速 · 本局保留',color:'#5dffad',power:18,speed:5,range:7},
 magnet:{name:'万磁天兵锤',title:'铁潮',pattern:'magnet',tag:'吸附碎片 · 组装军团',color:'#58edff',power:64,speed:2,range:12,copies:8},
 chicken:{name:'疯狂尖叫鸡',title:'鸡不可失',pattern:'chicken',tag:'弹跳怪鸡 · 连环蛋雷',color:'#ffbf37',power:32,speed:2,range:4},
 bow:{name:'星轨神弓',title:'逐日',pattern:'bow',tag:'自动追踪 · 星轨齐射',color:'#68ecff',power:45,speed:4,range:100},
 dragon:{name:'五行龙杖',title:'御龙',pattern:'dragon',tag:'金木水火土 · 五龙降世',color:'#ffcb55',power:150,speed:2,range:100},
 wand:{name:'融合魔杖',title:'双星',pattern:'magic',tag:'多重融合 · 魔力施法',color:'#bb91ff',power:32,speed:1.25,range:16},
 jiang:{name:'笑笑蒋先生',title:'星绅',pattern:'summon',tag:'召唤伙伴 · 自动追击',color:'#ffcd68',power:40,speed:1.5,range:4},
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
export const emptyPoints=kind=>kind==='wand'?blank():kind==='jiang'?starter():['mirror','magnet'].includes(kind)?{power:0,speed:0,life:0,copies:0}:{power:0,speed:0,life:0,range:0};
export const used=p=>(Object.hasOwn(p,'copies')?mirrorAxes:axes).reduce((v,k)=>v+p[k],0);
export const byCount=kind=>kind==='comet'||kind==='rain';
export const tunable=kind=>['mirror','magnet'].includes(kind)?mirrorAxes:kind==='rain'?['speed','life','range']:axes;
export const rainStock=w=>(w.forge?.items||[]).filter(x=>x.kind==='rain'&&x.quantity>0);
export const scoreRange=kind=>kind==='dragon'?[100,500]:kind==='wand'?[50,300]:kind==='jiang'?[100,500]:kind==='rain'?[1,50]:[10,100];
import {modeRules,modes} from './game-settings.js';
export function performanceScore(ms,errors,kind,setting){
 const rule=Object.hasOwn(modes,setting)?modes[setting]:modeRules();
 if(!Number.isFinite(ms)||ms<0||!Number.isSafeInteger(errors)||errors<0)throw Error('成绩无效');
 const delay=Math.ceil(Math.max(0,ms-rule.grace*1000)/500)*(kind==='dragon'?10:1);
 const [min,max]=scoreRange(kind);
 const points=Math.max(min,max-delay-errors*(kind==='dragon'?25:5));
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
function maxUses(kind,points){
 return kind==='rain'?5+points:kind==='comet'?15+points:150+9*points;
}
// Only raise equipment with the old maximum. Keep all wear and allocated points.
export function upgradeForgeLife(w){
 let changed=false;
 for(const item of w.forge?.items??[]){
   const {kind,points}=item;
   if(['jiang','dragon','wand','bow'].includes(kind)||!Object.hasOwn(types,kind)||!Number.isSafeInteger(points?.life)||points.life<0)continue;
   const key=byCount(kind)?'quantity':'durability';
   const oldMax=kind==='rain'?3+points.life:kind==='comet'?10+points.life:100+9*points.life;
   if(item.life!==oldMax||!Number.isSafeInteger(item[key])||item[key]<=0||item[key]>oldMax)continue;
   item.life=stats(kind,points).life;
   item[key]+=item.life-oldMax;
   changed=true;
 }
 return changed;
}
export function stats(kind,p){
 if(kind==='dragon')return dragonStats(p.mana===undefined?500:p.mana/3);
 if(kind==='wand')return wandStats(p);
 if(kind==='jiang')return kitStats(p);
 const base=types[kind],life=maxUses(kind,p.life);
 if(kind==='capsule')return {power:40+p.power,speed:(300+3*p.speed)/100,range:40+p.range,life:800+9*p.life};
 if(kind==='factory')return {power:52+p.power,speed:3+p.speed*.03,range:45+p.range,life:800+9*p.life};
 if(kind==='bow')return {power:(4500+45*p.power)/100,speed:(400+4*p.speed)/100,range:100+p.range,life:600+9*p.life};
 if(kind==='magnet')return {power:64+p.power,speed:2+p.speed/50,life:800+9*p.life,copies:8+p.copies,range:12};
 if(kind==='mirror')return {power:base.power+p.power,speed:(100+p.speed)/100,life,copies:base.copies+(p.copies??0)};
 if(kind==='rain')return {power:5,speed:(100+p.speed)/200,life,range:(50+p.range)/10};
 return {power:Math.round(base.power*(100+p.power))/100,speed:Math.round(base.speed*(100+p.speed))/100,life,range:Math.round(base.range*100+(kind==='comet'?50:5)*(p.range??0))/100};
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
 const budget=performanceScore(ms,errors,kind,draft.setting).points;
 if(kind==='rain'&&p.power!==0)throw Error('随机落点剑每把固定造成 5 点伤害。');
 if(kind==='dragon'){
   if(!id)throw Error('锻造记录缺失');
 }else if(kind==='wand'){
   if(!id||!valid(p,budget))throw Error('请在预算内购买魔法并检查融合组合。');
 }else if(kind==='jiang'){
   if(!id||Object.hasOwn(p,'copies')||!validKit(p,budget))throw Error('请在点数预算内选购至少一件装备或技能。');
 }else if(!id||!Object.hasOwn(types,kind)||Object.hasOwn(p,'copies')!==(['mirror','magnet'].includes(kind))||!(['mirror','magnet'].includes(kind)?mirrorAxes:axes).every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||used(p)!==budget)throw Error('请用完本次锻造点再完成。');
 const bag=w.forge??={items:[],selected:null};
 if(bag.items.some(x=>x.id===id))throw Error('这件装备已经锻好了。');
 const values=kind==='dragon'?dragonStats(budget):stats(kind,p);
 const item={id,kind,...values,[byCount(kind)?'quantity':'durability']:values.life,budget,points:kind==='dragon'?{mana:values.mana}:kind==='wand'?structuredClone(p):kind==='jiang'?{...p,skills:[...p.skills]}:{...p},ms,errors};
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
 if(!Number.isSafeInteger(count)||count<1||count>usesLeft(item)||(item.kind==='dragon'?count!==dragonWear:count!==1&&item.kind!=='mirror'&&!(item.kind==='chicken'&&count===10)))return null;
 if(byCount(item.kind))item.quantity--;else item.durability-=count;
 const broken=usesLeft(item)<(item.kind==='dragon'?dragonWear:1);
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
