import {WALLET} from './save-store.js';
import {readRingWallet} from './ring-store.js';
import {trace,validSize,settleCanals,interval,lifetime,canalBends} from './canal-state.js';

export const draftKey='alien-hideout:canal-draft';
export function readDraft(){
 const p=JSON.parse(localStorage.getItem(draftKey)??'null');
 if(!p||!validSize(p.width,p.plots)||!Array.isArray(p.tiles)||p.tiles.length!==p.rows*p.plots||
   !Array.isArray(p.beds)||p.beds.length!==p.plots||!Array.isArray(p.route)||!Array.isArray(p.solution))return null;
 return p;
}
export function saveDraft(p){
 localStorage.setItem(draftKey,JSON.stringify(p));
}
export function collectCanals(finished=null){
 return navigator.locks.request(WALLET,()=>{
   const w=readRingWallet(),now=Date.now();
   const migrate=w.fruitCanals?.length;
   const due=settleCanals(w,now);
   let line;
   if(finished){
     const p=readDraft();
     if(p?.id!==finished.id||!trace(p).solved)throw Error('关卡进度已变化，请刷新页面');
     line=w.fruitFields?.find(l=>l.id===p.id);
     if(!line){
       if(!Number.isSafeInteger(p.finishedAt)||p.finishedAt>now||now-p.finishedAt>=lifetime)throw Error('水路已到期，请重新开渠');
       line={id:p.id,width:p.width,plots:p.plots,start:p.finishedAt,paid:0,fruit:p.fruit,bends:canalBends(p)};
       (w.fruitFields??=[]).push(line);
     }
   }
   if(due||finished||migrate){
     const newValue=JSON.stringify(w);
     localStorage.setItem(WALLET,newValue);
     if(typeof window!=='undefined')window.dispatchEvent(new StorageEvent('storage',{key:WALLET,newValue,storageArea:localStorage}));
   }
   return {line,due};
 });
}
export function watchCanals(){
 let timer,waiting=false;
 function check(){
   if(waiting)return;
   clearTimeout(timer);
   try{
     const w=readRingWallet(),lines=w.fruitFields;
     if(!lines?.length&&!w.fruitCanals?.length)return;
     const next=w.fruitCanals?.length?0:lines.reduce((t,l)=>Math.min(t,l.start+(l.paid+1)*interval),Infinity);
     if(!Number.isFinite(next))return;
     const delay=next-Date.now();
     if(delay>0){timer=setTimeout(check,Math.min(interval,delay+5));return;}
     waiting=true;
     collectCanals().then(({due})=>{
       if(due)window.dispatchEvent(new CustomEvent('canal-payment',{detail:due}));
       timer=setTimeout(check,100);
     }).catch(()=>{timer=setTimeout(check,interval);}).finally(()=>{waiting=false;});
   }catch{timer=setTimeout(check,interval);}
 }
 window.addEventListener('storage',e=>{if(!e.key||e.key===WALLET)check();});
 window.addEventListener('pageshow',check);
 document.addEventListener('visibilitychange',check);
 check();
}
