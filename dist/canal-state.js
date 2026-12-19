import {modeRules} from './game-settings.js';
export const interval=50000, lifetime=300000, harvests=lifetime/interval;
export const plantsPerRow=6, plantsPerPlot=plantsPerRow*4;
export const harvestAmount=({width,plots})=>width*plots*plantsPerPlot;
export const validSize=(width,plots)=>Number.isInteger(width)&&width>=1&&width<=10&&Number.isInteger(plots)&&plots>=3&&plots<=12;
export const rotate=mask=>((mask<<1)&15)|(mask>>3);
export const sides=[1,2,4,8]; // north, east, south, west
export function createPuzzle(width,plots,random=Math.random){
 if(!validSize(width,plots))throw Error('水路尺寸无效');
 const rows=3+Math.floor(width/2),pick=n=>Math.floor(random()*n);
 const solution=Array.from({length:plots*rows},()=>[3,6,12,9,5,10][pick(6)]);
 const route=[],beds=[];
 const inlet=pick(rows);
 let y=inlet;
 // Each column has a stretch of the canal with a fruit bed on its bank.
 for(let x=0;x<plots;x++){
   const min=Math.max(1,Math.floor((rows-1)/2));
   const candidates=Array.from({length:rows},(_,i)=>i).filter(i=>Math.abs(i-y)>=min);
   const end=candidates[pick(candidates.length)],dir=Math.sign(end-y);
   beds.push(x+(Math.min(y,end)+pick(Math.abs(end-y)+1))*plots);
   for(let r=y;;r+=dir){
     const i=x+r*plots;
     route.push(i);
     solution[i]=(r===y?8:dir>0?1:4)|(r===end?2:dir>0?4:1);
     if(r===end)break;
   }
   y=end;
 }
 const tiles=solution.slice();
 // More turns are required on wider routes. Each bend has four orientations.
 const twists=Math.max(1,Math.round((plots+width-1)*modeRules().twists));
 const shuffled=route.flatMap(i=>[5,10].includes(solution[i])?[i]:[i,i,i]);
 for(let i=shuffled.length-1;i>0;i--){
   const j=pick(i+1);
   [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
 }
 for(const i of shuffled.slice(0,twists))tiles[i]=rotate(rotate(rotate(tiles[i])));
 return {width,plots,rows,inlet,outlet:y,tiles,solution,route,beds};
}
export function trace(p){
 const {tiles,plots,rows,beds}=p,wet=new Map();
 let i=p.inlet*plots,entry=8,out=false;
 while(!wet.has(i)&&(tiles[i]&entry)){
   wet.set(i,entry);
   const exit=tiles[i]^entry;
   if(exit===2&&i%plots===plots-1){out=Math.floor(i/plots)===p.outlet;break;}
   if((exit===8&&i%plots===0)||(exit===1&&i<plots)||(exit===4&&i>=(rows-1)*plots))break;
   i+=exit===1?-plots:exit===2?1:exit===4?plots:-1;
   entry=rotate(rotate(exit));
 }
 const watered=beds.filter(id=>wet.has(id)).length;
 return {wet,watered,out,solved:out&&watered===plots};
}
export const hintIndex=p=>p.route.find(i=>p.tiles[i]!==p.solution[i]);
export function canalBends(p){
 const bends=[p.inlet];
 for(const [index,entry] of trace(p).wet){
   if((p.tiles[index]^entry)===2)bends[1+index%p.plots]=Math.floor(index/p.plots);
 }
 return Array.from({length:p.plots+1},(_,i)=>((bends[i]??p.inlet)/(p.rows-1)-.5)*4);
}
// Keep payments from the 10-second version, accounting for full 50-second periods.
// Store the new records separately so older open pages cannot pay them again.
export function canalLines(w){
 const lines=w.fruitFields??[];
 if(!w.fruitCanals?.length)return lines;
 return lines.concat(w.fruitCanals.map(l=>({...l,paid:Math.floor(l.paid/5)})));
}
export const validLine=l=>l&&validSize(l.width,l.plots)&&Number.isSafeInteger(l.start)&&l.start>0&&
 Number.isInteger(l.paid)&&l.paid>=0&&l.paid<=lifetime/interval;
export const activeLines=(w,now=Date.now())=>canalLines(w).filter(l=>validLine(l)&&now<l.start+lifetime);
export function settleCanals(w,now){
 const lines=canalLines(w);
 if(!lines.length)return 0;
 let amount=0;
 const keep=[];
 for(const l of lines){
   if(!validLine(l))throw Error('果田记录异常，已暂停结算');
   const paid=Math.max(l.paid,Math.min(lifetime/interval,Math.floor((now-l.start)/interval)));
   amount+=(paid-l.paid)*harvestAmount(l);
   if(paid<lifetime/interval)keep.push({...l,paid});
 }
 if(!Number.isSafeInteger(w.coins+amount))throw Error('金币超出上限');
 w.coins+=amount;
 w.fruitFields=keep;
 delete w.fruitCanals;
 return amount;
}
