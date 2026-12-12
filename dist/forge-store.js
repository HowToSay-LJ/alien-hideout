import {WALLET} from './save-store.js';
import {readRingWallet} from './ring-store.js';
import {currentItem,createItem,selectItem,spendSwing} from './forge-state.js';

export {readRingWallet as readForgeWallet};
export function observeForge(callback){
 const read=e=>{if(!e.key||e.key===WALLET)callback(currentItem(readRingWallet()));};
 window.addEventListener('storage',read);
 window.addEventListener('pageshow',read);
 read({});
}
function write(fn){
 return navigator.locks.request(WALLET,()=>{
   const w=readRingWallet();
   const result=fn(w);
   if(result){
     const value=JSON.stringify(w);
     localStorage.setItem(WALLET,value);
     if(typeof window!=='undefined')window.dispatchEvent(new StorageEvent('storage',{key:WALLET,newValue:value,storageArea:localStorage}));
   }
   return result;
 });
}
export function finishForge(draft){
 return write(w=>{
   if(w.lastForgeId===draft.id)throw Error('这次锻造已完成。');
   const item=createItem(w,draft);
   w.lastForgeId=draft.id;
   return item;
 });
}
export const equipItem=id=>write(w=>selectItem(w,id));
export const useMirror=(id,valid,plan)=>write(w=>{
 const live=currentItem(w);
 if(!live||live.id!==id||live.kind!=='mirror'||!valid())return null;
 const {count,hits}=plan(live);
 const item=spendSwing(w,id,count);
 return item?{item,hits}:null;
});
export const useSwing=(id,valid)=>write(w=>valid()?spendSwing(w,id):null);
