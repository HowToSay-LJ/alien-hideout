import {modeRules} from './game-settings.js';
import {shuffle} from './puzzle-state.js';

export const riddles=['萤火回声','蘑菇高低','松果天平','唤醒花灯','藏叶配对','四季转盘'];
export const times=['春','夏','秋','冬'];
export function toggle(mask,i){
 return mask^(((1<<i)|((1<<i)>>1)|(2<<i))&31);
}
function firstBit(n){for(let i=0;i<5;i++)if(n&(1<<i))return i;return -1;}
export function lightsHint(mask){
 for(let presses=1;presses<32;presses++){
   let m=mask;
   for(let i=0;i<5;i++)if(presses&(1<<i))m=toggle(m,i);
   if(m===31)return firstBit(presses);
 }
 return -1;
}
export function trial(kind,r,depth){
 const int=n=>Math.floor(r()*n), values=shuffle([1,2,3,4,5],r);
 const song=shuffle([0,1,2,3,4],r).slice(0,(depth<2?3:depth<4?4:5)+modeRules().steps);
 const seasons=shuffle([0,1,2,3],r);
 let mask=31;
 for(const i of shuffle([0,1,2,3,4],r).slice(0,2+depth%3+modeRules().steps))mask=toggle(mask,i);
 if(mask===31)mask=toggle(mask,1);
 const order=r()<.5?[...values].sort((a,b)=>a-b):[5,4,3,2,1];
 return {kind,values,song,order,played:false,n:0,mask,total:0,basket:0,want:6+int(4),
   pairs:shuffle([0,0,1,1,2,2],r),peek:[],fixed:[],seasons,wheels:seasons.map(v=>(v+1+int(3))%4),
   size:kind===4?6:kind===5?4:5};
}
export function trialGoal(q){
 const {kind,n}=q;
 switch(kind){
 case 0:return [q.played?'按刚才的顺序点萤火灯 '+n+' / '+q.song.length:'点任意萤火灯，记住顺序',q.played?'按发光顺序点击，点「重听」可再看一次。':'每盏灯会依次发光，屏幕也会显示编号。',q.played?q.song[n]:2];
 case 1:return [(q.order[0]===1?'从矮到高':'从高到矮')+'点蘑菇 '+n+' / 5','棕色环越多，蘑菇越高。底座是位置编号，点错要重新排。',q.values.indexOf(q.order[n])];
 case 2:{
   let answer=0;
   for(let m=1;m<32;m++)if(q.values.reduce((a,v,i)=>a+((m>>i)&1)*v,0)===q.want){answer=m;break;}
   return ['正好选出 '+q.want+' 颗松果 · 已选 '+q.total,'每盘有不同数量的松果，再点一次可放回。',firstBit(answer^q.basket)];
 }
 case 3:return ['让五盏花灯同时亮起','点击一朵花会一起翻转它和左右两朵花。',lightsHint(q.mask)];
 case 4:{
   const one=q.peek.length===1?q.peek[0]:-1;
   return ['找出三对相同的叶印 '+q.fixed.length/2+' / 3','每次翻两片叶子，图案相同就能留下。',q.pairs.findIndex((v,i)=>!q.fixed.includes(i)&&i!==one&&(one===-1||q.pairs[one]===v))];
 }
 case 5:return ['从左到右转成 '+q.seasons.map(i=>times[i]).join(' · '),'点击转盘按春、夏、秋、冬循环换季。',q.wheels.findIndex((v,i)=>v!==q.seasons[i])];
 }
}
export function trialAct(q,i){
 const step=text=>({text,update:true}),wrong=text=>({text,wrong:true,update:true}),done={passed:true};
 if(!Number.isInteger(i)||i<0||i>=q.size)return {text:'点场景中的机关。'};
 switch(q.kind){
 case 0:
   if(!q.played){q.played=true;q.n=0;return {play:true,text:'注意看萤火灯！'};}
   if(q.song[q.n]!==i){q.n=0;return wrong('这一声不对，从第一声重新试。');}
   return ++q.n===q.song.length?done:step('这一声正确。');
 case 1:
   if(q.values[i]!==q.order[q.n]){q.n=0;return wrong('顺序不对，从头再试。');}
   return ++q.n===5?done:step('蘑菇亮了！');
 case 2:
   q.basket^=1<<i;q.total+=q.values[i]*(q.basket&(1<<i)?1:-1);
   return q.total===q.want?done:step(q.total>q.want?'太多了，点一下放回。':'篮中有 '+q.total+' 颗。');
 case 3:
   q.mask=toggle(q.mask,i);return q.mask===31?done:step('花灯改变了。');
 case 4:
   if(q.fixed.includes(i))return {text:'这对已经找到了。'};
   if(q.peek.length===2)q.peek=[];
   if(q.peek.includes(i))return {text:'再翻另一片叶子。'};
   q.peek.push(i);
   if(q.peek.length===1)return step('记住这个图案。');
   if(q.pairs[q.peek[0]]!==q.pairs[i])return wrong('图案不同，继续翻一片。');
   q.fixed.push(...q.peek);q.peek=[];
   return q.fixed.length===6?done:step('配对成功。');
 case 5:
   q.wheels[i]=(q.wheels[i]+1)%4;
   return q.wheels.every((v,j)=>v===q.seasons[j])?done:step('转到了'+times[q.wheels[i]]+'季。');
 }
}
