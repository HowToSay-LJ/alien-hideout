import {WALLET} from './save-store.js';
import {readRingWallet} from './ring-store.js';
import {growTime,complete,score,duration,rewardRange} from './forest-state.js?v=forest-5';

export const amountAt=(tree,now=Date.now())=>tree.rate*Math.max(0,Math.min(600,Math.floor((now-tree.at)/1000)));
// A legacy paid receipt without a running total means the full 600 seconds were paid.
export const claimed=t=>t.claimed??(t.paid?t.rate*600:0);
export const available=(t,now=Date.now())=>Math.max(0,amountAt(t,now)-claimed(t));
const hasBalance=t=>claimed(t)<600*t.rate;
export const treesIn=w=>Object.values(w.forestTrees??{}).sort((a,b)=>b.at-a.at);
// Keep payment receipts for duplicate protection and win totals, but never render them as trees.
export function gardenState(w,branches,now=Date.now()){
 const history=Object.entries(w.forestTrees??{}).sort(([,a],[,b])=>b.at-a.at);
 const rows=[];
 let wins=0;
 for(const [i,[id,t]] of history.entries()){
   if(t.n===branches)wins++;
   if(hasBalance(t)&&now<t.at+growTime)rows.push({...t,id,number:history.length-i});
 }
 return {rows,wins};
}
function payment(t,now){
 // Older trees keep the original 1–100 rate even on higher branches.
 const {min,max}=rewardRange(t.n),received=claimed(t);
 if(!Number.isSafeInteger(t.rate)||t.rate<1||t.rate>max||(t.rate>100&&t.rate<min)||!Number.isSafeInteger(t.at)
    ||!Number.isSafeInteger(received)||received<0||received>600*t.rate||received%t.rate!==0)
   throw Error('树木记录损坏，已暂停结算。');
 return available(t,now);
}
function credit(w,trees,now){
 const entries=trees.map(t=>[t,payment(t,now)]);
 const sum=entries.reduce((value,[,amount])=>value+amount,0);
 if(!Number.isSafeInteger(w.coins+sum))throw Error('金币超出上限，未写入存档。');
 for(const [t,amount] of entries){
   if(!amount)continue;
   t.claimed=claimed(t)+amount;
   // Older open tabs only check paid. Block their old full payout after a partial claim.
   t.paid=true;
 }
 w.coins+=sum;
 return sum;
}
export function settle(w,now){
 return credit(w,treesIn(w).filter(t=>hasBalance(t)&&now>=t.at+growTime),now);
}
function saveWallet(w){
 const value=JSON.stringify(w);
 localStorage.setItem(WALLET,value);
 if(typeof window!=='undefined')window.dispatchEvent(new StorageEvent('storage',{key:WALLET,newValue:value,storageArea:localStorage}));
}
export function claimTree(id,now){
 return navigator.locks.request(WALLET,()=>{
   const w=readRingWallet(),trees=w.forestTrees;
   if(!trees||!Object.hasOwn(trees,id))return 0;
   const amount=credit(w,[trees[id]],now??Date.now());
   if(amount)saveWallet(w);
   return amount;
 });
}
export function harvest(run=null,now=Date.now()){
 if(run&&(!complete(run)||!run.id||run.finishAt>now))throw Error('本局还没有种完树。');
 return navigator.locks.request(WALLET,()=>{
   const w=readRingWallet();
   let planted=false;
   if(run&&!w.forestTrees?.[run.id]){
     const seconds=duration(run);
     w.forestTrees??={};
     w.forestTrees[run.id]={at:run.finishAt,rate:score(run.n,seconds,run.misses),seconds,misses:run.misses,n:run.n,paid:false};
     planted=true;
   }
   const due=settle(w,now);
   if(planted||due)saveWallet(w);
   return {tree:run?w.forestTrees[run.id]:null,due};
 });
}
export function watchForest(){
 let timer,working=false;
 async function check(){
   if(working)return;
   clearTimeout(timer);
   try{
     const trees=treesIn(readRingWallet()).filter(hasBalance);
     if(!trees.length)return;
     const wait=trees.at(-1).at+growTime-Date.now();
     if(wait>0){timer=setTimeout(check,Math.min(wait+10,growTime));return;}
     working=true;
     const {due}=await harvest();
     if(due)window.dispatchEvent(new CustomEvent('forest-payment',{detail:due}));
     timer=setTimeout(check,50);
   }catch{timer=setTimeout(check,15000);}
   finally{working=false;}
 }
 window.addEventListener('storage',e=>{if(e.key===WALLET||e.key===null)check();});
 window.addEventListener('pageshow',check);
 document.addEventListener('visibilitychange',check);
 check();
}
