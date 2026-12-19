import {WALLET} from './save-store.js';
import {readRingWallet} from './ring-store.js';
import {growTime,complete,score,duration,rewardRange,fullTime} from './forest-state.js?v=forest-7';
import {isFruit,fruitRounds,weapons,yieldSize,rewardText} from './tree-species.js';
import {treasure} from './gold-state.js';

export const treeTotal=t=>isFruit(t)?fruitRounds*t.batch:t.rate*600;
export const amountAt=(t,now=Date.now())=>{
 const elapsed=Math.max(0,Math.min(growTime,now-t.at));
 if(!isFruit(t))return t.rate*Math.floor(elapsed/1000);
 // Ripen one unit at the midpoint of each interval, including the last one before expiry.
 return Math.floor((elapsed*treeTotal(t)+growTime/2)/growTime);
};
export function nextFruitAt(t,now=Date.now()){
 const grown=amountAt(t,now);
 if(grown>=treeTotal(t))return null;
 return t.at+Math.ceil((grown+.5)*growTime/treeTotal(t));
}
// A legacy paid receipt without a running total means the full 600 seconds were paid.
export const claimed=t=>t.claimed??(t.paid?treeTotal(t):0);
export const available=(t,now=Date.now())=>Math.max(0,amountAt(t,now)-claimed(t));
const hasBalance=t=>claimed(t)<treeTotal(t);
export const treesIn=w=>Object.values(w.forestTrees??{}).sort((a,b)=>b.at-a.at);
// Keep payment receipts for duplicate protection and win totals, but never render them as trees.
export function gardenState(w,branches,now=Date.now(),species='watch'){
 const history=Object.entries(w.forestTrees??{}).sort(([,a],[,b])=>b.at-a.at);
 const rows=[];
 let wins=0;
 for(const [i,[id,t]] of history.entries()){
   if(t.n===branches&&(t.species??'watch')===species)wins++;
   if((isFruit(t)||hasBalance(t))&&now<t.at+growTime)rows.push({...t,id,number:history.length-i});
 }
 return {rows,wins};
}
function payment(t,now){
 // Older trees keep the original 1–100 rate even on higher branches.
 const {min,max}=rewardRange(t.n),received=claimed(t);
 if(isFruit(t)){
   if(![yieldSize(t.species,t.n,0),yieldSize(t.species,t.n,1)].includes(t.batch)||
      !Number.isSafeInteger(t.at)||!Number.isSafeInteger(received)||received<0||received>treeTotal(t)||
      (t.species==='weapon'&&!Object.hasOwn(weapons,t.gun)))throw Error('树木奖励记录损坏，已暂停结算。');
   return available(t,now);
 }
 if(!Number.isSafeInteger(t.rate)||t.rate<1||t.rate>max||(t.rate>100&&t.rate<min)||!Number.isSafeInteger(t.at)
    ||!Number.isSafeInteger(received)||received<0||received>600*t.rate||received%t.rate!==0)
   throw Error('树木记录损坏，已暂停结算。');
 return available(t,now);
}
function add(target,key,amount){
 const next=(target[key]??0)+amount;
 if(!Number.isSafeInteger(next)||next<0)throw Error('奖励超出库存上限。');
 target[key]=next;
}
function deliver(w,t,amount){
 switch(t.species){
   case 'bean': add(w.gold=treasure(w),'beans',amount);break;
   case 'skill':
     w.forestSkills??={};
     add(w.forestSkills,'radar',amount);add(w.forestSkills,'thermal',amount);break;
   case 'weapon': add(w.stock??={},t.gun,amount);break;
   case 'rainbow':add(w,'lotteryCoins',amount);break;
   case 'forge':add(w,'starCoins',amount);break;
   case 'ingot':add(w,'ingots',amount);break;
   default:add(w,'coins',amount);
 }
}
function credit(w,trees,now,receipts=[]){
 const entries=trees.map(t=>[t,payment(t,now)]);
 let sum=0;
 for(const [t,amount] of entries){
   if(!amount)continue;
   deliver(w,t,amount);
   receipts.push(rewardText(t,amount));
   t.claimed=claimed(t)+amount;t.paid=true;sum+=amount;
 }
 return sum;
}
export function settle(w,now,receipts){
 return credit(w,treesIn(w).filter(t=>hasBalance(t)&&now>=t.at+growTime),now,receipts);
}
function saveWallet(w){
 const value=JSON.stringify(w);
 localStorage.setItem(WALLET,value);
 if(typeof window!=='undefined')window.dispatchEvent(new StorageEvent('storage',{key:WALLET,newValue:value,storageArea:localStorage}));
}
export function spendTreeSkill(kind,valid){
 return navigator.locks.request(WALLET,()=>{
   const w=readRingWallet();
   if(!['radar','thermal'].includes(kind)||!valid()||!(w.forestSkills?.[kind]>0))return false;
   w.forestSkills[kind]--;saveWallet(w);return true;
 });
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
     const t=w.forestTrees[run.id]={at:run.finishAt,rate:score(run.n,seconds,run.misses),seconds,misses:run.misses,n:run.n,paid:false};
     if(isFruit(run)){
       const quality=(100-run.misses*5-Math.ceil(Math.max(0,seconds-fullTime(run.n,run.species))/5))/100;
       // Legacy clients ignore zero-rate records. Only the new ledger credits these fruit.
       t.rate=0;t.species=run.species;t.batch=yieldSize(run.species,run.n,quality);
       if(t.species==='weapon')t.gun=Object.keys(weapons)[run.seed>>>0 & 3];
     }
     planted=true;
   }
   const receipts=[],due=settle(w,now,receipts);
   if(planted||due)saveWallet(w);
   return {tree:run?w.forestTrees[run.id]:null,due,receipts};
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
     const {due,receipts}=await harvest();
     if(due)window.dispatchEvent(new CustomEvent('forest-payment',{detail:receipts.join('、')}));
     timer=setTimeout(check,50);
   }catch{timer=setTimeout(check,15000);}
   finally{working=false;}
 }
 window.addEventListener('storage',e=>{if(e.key===WALLET||e.key===null)check();});
 window.addEventListener('pageshow',check);
 document.addEventListener('visibilitychange',check);
 check();
}
