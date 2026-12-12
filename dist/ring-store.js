import {WALLET} from './save-store.js';
import {newWallet} from './armory-state.js';
import {ringTrade} from './ring-state.js';

// Share the game's wallet and transaction lock, never its equipped abilities.
export function readRingWallet(){
  const raw=localStorage.getItem(WALLET);
  if(raw===null)return newWallet();
  const w=JSON.parse(raw);
  if(!Number.isSafeInteger(w?.coins)||w.coins<0)throw new Error('无法读取原存档，已停止写入。');
  return w;
}
export function ringChange(action){
  return navigator.locks.request(WALLET,()=>{
    const w=readRingWallet();
    const receipt=ringTrade(w,action);
    if(receipt)localStorage.setItem(WALLET,JSON.stringify(w));
    return receipt;
  });
}
export function createRingAccount(){
  const result=document.createElement('p');
  result.className='ring-reward';result.hidden=true;
  document.getElementById('winText').after(result);
  return {wallet:readRingWallet,change:ringChange,result};
}
