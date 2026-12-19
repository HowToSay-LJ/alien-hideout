import {speciesOf} from './tree-species.js';
import {random,shuffle} from './puzzle-state.js';
import {riddles,trial,trialAct,trialGoal} from './forest-trials.js';

export const sigils=['太阳','月牙','星星','树叶','水滴','雪花','花朵','爱心'];
export const landscapes=['迷途森林','初露溪谷','萤光松林','金叶山径','星雾林海'];
export const roads=['青苔径','琥珀径','松风径','晚霞径','微光径','白桦径','蘑菇径','溪石径','月影径','星落径'];
export const growTime=600000;
function checkBranches(n){
 if(!Number.isInteger(n)||n<1||n>10)throw Error('分支数应为 1 到 10。');
}
export function widths(n){
 checkBranches(n);
 const w=[1];while(w.at(-1)<n)w.push(Math.min(n,w.at(-1)*2));return w;
}
export const puzzleCount=(n,species)=>widths(n).reduce((total,k)=>total+4+k+speciesOf(species).rank,0);
export const fullTime=(n,species)=>22*puzzleCount(n,species);
export function rewardRange(n){
 checkBranches(n);
 return {min:1+111*(n-1),max:100+1100*(n-1)};
}
export function score(n,seconds,mistakes){
 const {min,max}=rewardRange(n);
 const overtime=Math.ceil(Math.max(0,seconds-fullTime(n))/5);
 const points=Math.max(1,Math.min(100,100-overtime-5*mistakes));
 return min+Math.round((points-1)*(max-min)/99);
}
export const duration=s=>Math.max(0,Math.floor(((s.finishAt||Date.now())-s.started)/1000));
export function formatTime(t){
 return Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
}
const indices=n=>Array.from({length:n},(_,i)=>i);
function makeLayer(r,k,depth,rank){
 const all=shuffle(indices(8),r),good=all.slice(0,2);
 const intro=depth===0;
 const stumps=shuffle(intro?good:all.slice(0,3),r);
 const paths=shuffle(intro?good:[...good,...all.slice(3,4+Math.min(3,depth))],r);
 const list=()=>shuffle(indices(riddles.length),r);
 const jobs=[...list(),...list(),...list()];
 if(rank)jobs.push(...list());
 const challenge=(code,sign,amount)=>({code,sign,index:0,tests:Array.from({length:amount},()=>trial(jobs.shift(),r,depth+Math.floor(rank/2))),done:false});
 const sites=good.map((g,i)=>challenge(i?'dew':'seed',g,2+(i?Math.floor(rank/2):Math.ceil(rank/2))));
 const branches=indices(k).map(i=>challenge('path'+i,i,1));
 return {good,stumps,paths,chosen:[],sites,branches,planted:false};
}
export function newForest(n,seed,id,now=Date.now(),species='watch'){ 
 const r=random(seed),stages=widths(n);
 return {n,seed,id,species,started:now,finishAt:0,depth:0,room:'grove',current:null,misses:0,failed:false,
   layers:stages.map((k,i)=>makeLayer(r,k,i,speciesOf(species).rank))};
}
export const layer=s=>s.layers[s.depth];
export const allDone=jobs=>jobs.every(t=>t.done);
export const doneCount=jobs=>jobs.filter(t=>t.done).length;
export const test=s=>s.current?.tests[s.current.index];
export const complete=s=>s.finishAt>0&&!s.failed&&s.layers.every(l=>l.planted&&l.chosen.length===2&&allDone(l.sites)&&allDone(l.branches));
export const roomTitle=s=>{
 if(s.room==='grove')return landscapes[s.depth];
 if(s.room==='cross')return '回声岔口';
 if(s.room==='fork')return '千枝林道';
 if(s.room==='grown')return s.finishAt?speciesOf(s.species).name:'新生林地';
 const a=s.current;
 return a.code.startsWith('path')?roads[a.sign]:sigils[a.sign]+(a.code==='seed'?'种园':'露泉');
};
export function task(s){
 const l=layer(s);
 if(s.failed)return ['误入枯木','从迷途森林第一层重新出发。'];
 if(s.room==='grove'){
   if(l.chosen.length===2)return ['去回声岔口','记住刚才的两个图案，走进亮起的拱门。','gate'];
   const help=s.depth===0?(l.chosen.length?'再点亮另一个树桩，拱门就会打开。':'两个树桩都要点亮，先点哪一个都可以。'):'选中这两个图案的树桩。选错会回到第一层。';
   return ['记住「'+l.good.map(i=>sigils[i]).join('、')+'」',help,'stump'+l.stumps.indexOf(l.good.find(i=>!l.chosen.includes(i)))];
 }
 if(s.room==='cross'){
   if(allDone(l.sites))return ['两条路已相连','带上树种和露水，穿过中央的拱门。','gate'];
   const next=l.sites.find(a=>!a.done);
   return ['找相同图案的两条路　'+doneCount(l.sites)+'/2',s.depth===0?'两条路都要走。一边取树种，一边收集露水。':'找出树桩上那两个图案。想不起来可以回去再看。','site'+l.paths.indexOf(next.sign)];
 }
 if(s.room==='trial'){
   const a=s.current;
   if(a.done)return [a.code==='seed'?'拿到了树种':a.code==='dew'?'收集了露水':'这条支路解开了','从拱门返回，继续探索其他路。','return'];
   const [title,help,id]=trialGoal(test(s));return [title,help,'piece'+id];
 }
 if(s.room==='fork'){
   if(allDone(l.branches))return ['种下这棵树','所有支路已经接通。点击中央的土堆，把树种和露水放进去。','soil'];
   return ['解开每条支路　'+doneCount(l.branches)+'/'+l.branches.length,'走进有编号的林道，每条路有一道小谜。','path'+l.branches.findIndex(b=>!b.done)];
 }
 if(s.room==='grown')return s.finishAt?['种树成功','十分钟后剩余奖励会自动到账。']:['新路长出来了','穿过树后的拱门，进入下一层。','gate'];
}
function move(s,room,text){s.room=room;return {move:true,text};}
const message=text=>({text});
function wrong(s,text){s.misses++;return {text,wrong:true};}
function enter(s,a){
 if(a.done)return message('这里已经完成了。');
 s.current=a;return move(s,'trial','进入'+(a.code.startsWith('path')?roads[a.sign]:sigils[a.sign]+'林地'));
}
export function interact(s,id,now=Date.now()){
 if(s.failed||s.finishAt)return message('这一局已结束。');
 const l=layer(s);
 if(s.room==='grove'){
   if(id==='gate')return l.chosen.length===2?move(s,'cross','按记住的图案寻找两条路。'):message(s.depth===0?'点亮两边的树桩就能开门。':'先选中两个正确的树桩。');
   if(/^stump[0-2]$/.test(id)&&+id.at(-1)<l.stumps.length){
     const sign=l.stumps[+id.at(-1)];
     if(l.chosen.includes(sign))return message('这个树桩已经唤醒了。');
     if(!l.good.includes(sign)){
       s.failed=true;return {...wrong(s,'选错树桩，回到第一层。'),fail:true};
     }
     l.chosen.push(sign);return {update:true,text:l.chosen.length===2?'拱门打开了，记住两个图案！':'唤醒了'+sigils[sign]+'树桩。'};
   }
 }
 if(s.room==='cross'){
   if(id==='back')return move(s,'grove','回到原来的树桩。');
   if(id==='gate')return allDone(l.sites)?move(s,'fork','两片林地已经连通。'):message('需要树种和露水才能通行。');
   if(/^site[0-5]$/.test(id)&&+id.at(-1)<l.paths.length){
      const a=l.sites.find(t=>t.sign===l.paths[+id.at(-1)]);
      return a?enter(s,a):wrong(s,'这个图案不匹配，试试另一条路。');
   }
 }
 if(s.room==='trial'){
   const a=s.current;
   if(id==='return'){
     s.current=null;
     return move(s,a.code.startsWith('path')?'fork':'cross',a.done?'已完成，路线连通了。':'解谜进度保留在这条路上。');
   }
   if(!a.done&&/^piece[0-5]$/.test(id)){
     const result=trialAct(test(s),+id.at(-1));
     if(result.wrong)s.misses++;
     if(result.passed){
       a.index++;
       a.done=a.index===a.tests.length;
       return {move:true,passed:true,text:a.done?task(s)[0]:'解开了！下一谜 · '+riddles[test(s).kind]};
     }
     return result;
   }
 }
 if(s.room==='fork'){
   if(/^path[0-9]$/.test(id)&&l.branches[+id.at(-1)])return enter(s,l.branches[+id.at(-1)]);
   if(id==='soil'){
     if(!allDone(l.branches)||!allDone(l.sites))return message('还有路没有接通。');
     l.planted=true;s.room='grown';
     if(s.depth===s.layers.length-1)s.finishAt=Math.max(now,s.started+1);
     return {move:true,plant:true,finish:complete(s),text:s.finishAt?speciesOf(s.species).name+'长成了！':'树根铺出了一条新路。'};
   }
 }
 if(s.room==='grown'&&id==='gate'&&l.planted&&s.depth+1<s.layers.length){
   s.depth++;return move(s,'grove','第 '+(s.depth+1)+' 层 · '+landscapes[s.depth]);
 }
 return message(task(s)[1]);
}
