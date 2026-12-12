import {WALLET} from './save-store.js';
import {readRingWallet} from './ring-store.js';
import {prize,slotId,visitorsFor} from './puzzle-state.js';

export function stats(){
 const w=readRingWallet();
 return {balance:w.coins+(w.saleQuarters??0)/4,records:w.puzzleWins??{}};
}
export function awardPuzzle(s){
 if(!s.completed||s.waiting||s.caught!==visitorsFor(s.length)||s.solved!==s.length||s.plan.length!==s.length||!s.runId||s.length<3||s.length>10)throw Error('解谜还未完成。');
 return navigator.locks.request(WALLET,()=>{
   const w=readRingWallet(),amount=prize(s.length);
   const id=slotId(s.chapter,s.length);
   w.puzzleReceipts??={};w.puzzleWins??={};
   if(w.puzzleReceipts[s.runId])return w.puzzleReceipts[s.runId];
   if(!Number.isSafeInteger(w.coins+amount))throw Error('余额已达上限。');
   w.coins+=amount;
   w.puzzleWins[id]=(w.puzzleWins[id]??0)+1;
   w.puzzleReceipts[s.runId]=amount;
   localStorage.setItem(WALLET,JSON.stringify(w));
   return amount;
 });
}
