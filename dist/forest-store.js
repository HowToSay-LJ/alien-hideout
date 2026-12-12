import {WALLET} from './save-store.js';
import {readRingWallet} from './ring-store.js';
import {growTime,complete,score,duration} from './forest-state.js';

export const amountAt=(tree,now=Date.now())=>tree.rate*Math.max(0,Math.min(600,Math.floor((now-tree.at)/1000)));
export const treesIn=w=>Object.values(w.forestTrees??{}).sort((a,b)=>b.at-a.at);
export function settle(w,now){
 let due=0;
 for(const t of treesIn(w)){
   if(t.paid||now<t.at+growTime)continue;
   if(!Number.isSafeInteger(t.rate)||t.rate<1||t.rate>100||!Number.isSafeInteger(t.at))throw Error('树木记录损坏，已暂停结算。');
   due+=600*t.rate;t.paid=true;
 }
 if(!Number.isSafeInteger(w.coins+due))throw Error('金币超出上限，未写入存档。');
 w.coins+=due;return due;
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
   if(planted||due){
     const value=JSON.stringify(w);
     localStorage.setItem(WALLET,value);
     if(typeof window!=='undefined')window.dispatchEvent(new StorageEvent('storage',{key:WALLET,newValue:value,storageArea:localStorage}));
   }
   return {tree:run?w.forestTrees[run.id]:null,due};
 });
}
export function watchForest(){
 let timer,working=false;
 async function check(){
   if(working)return;
   clearTimeout(timer);
   try{
     const trees=treesIn(readRingWallet()).filter(t=>!t.paid);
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
