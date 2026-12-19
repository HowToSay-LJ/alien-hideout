import {manaLeft,manaCost,canCast,skills} from './jiang-kit.js';
import {WALLET} from './save-store.js';
import {payMaterials,materials,stock,quote,missing,sellPrice} from './forge-materials.js';
import {readRingWallet} from './ring-store.js';
import {currentItem,createItem,selectItem,spendSwing,upgradeForgeLife} from './forge-state.js';

export function readForgeWallet(){
 const w=readRingWallet();
 upgradeForgeLife(w);
 for(const item of w.forge?.items??[])upgradeDragon(item);
 return w;
}
export function observeForge(callback){
 const read=e=>{if(!e.key||e.key===WALLET)callback(currentItem(readForgeWallet()));};
 window.addEventListener('storage',read);
 window.addEventListener('pageshow',read);
 read({});
}
function write(fn){
 return navigator.locks.request(WALLET,()=>{
   const w=readForgeWallet();
   const result=fn(w);
   if(result){
     const value=JSON.stringify(w);
     localStorage.setItem(WALLET,value);
     if(typeof window!=='undefined')window.dispatchEvent(new StorageEvent('storage',{key:WALLET,newValue:value,storageArea:localStorage}));
   }
   return result;
 });
}
export function buyMaterials(order,kind){
 const items={...order};
 return write(w=>{
   const total=quote(items);
   if(kind&&JSON.stringify(missing(w,kind))!==JSON.stringify(items))throw Error('所缺材料有变化，请重新确认。');
   if(total>w.coins)throw Error('金币不足。');
   w.coins-=total;
   w.forgeMaterials??={};
   for(const [k,n] of Object.entries(items))w.forgeMaterials[k]=stock(w,k)+n;
   return total;
 });
}
export function sellMaterials(key,amount){
 return write(w=>{
   if(!Object.hasOwn(materials,key)||!Number.isSafeInteger(amount)||amount<1)throw Error('请输入正整数数量。');
   if(stock(w,key)<amount)throw Error('材料不足，无法出售。');
   const total=sellPrice(key)*amount;
   if(!Number.isSafeInteger(w.coins+total))throw Error('金币数量超出上限。');
   w.forgeMaterials[key]-=amount;
   w.coins+=total;
   return total;
 });
}
import {lootRules} from './game-settings.js';
export function collectMaterials(key,valid){
 return write(w=>{
   if(!valid()||!Object.hasOwn(materials,key))return null;
   const amount=((key==='iron'||key==='wood')&&Math.random()<.5?2:1)+(key==='prism'?0:lootRules().extra);
   w.forgeMaterials??={};
   w.forgeMaterials[key]=stock(w,key)+amount;
   return amount;
 });
}
export function finishForge(draft){
 return write(w=>{
   if(w.lastForgeId===draft.id)throw Error('这次锻造已完成。');
   const item=createItem(w,draft);
   payMaterials(w,draft.kind);
   w.lastForgeId=draft.id;
   return item;
 });
}
export const equipItem=id=>write(w=>selectItem(w,id));
export async function useMirror(id,valid,plan){
 const result=await write(w=>{
   const live=currentItem(w);
   if(!live||live.id!==id||live.kind!=='mirror'||!valid())return null;
   const {wear,hits,commit}=plan(live);
   const item=spendSwing(w,id,wear);
   return item?{item,hits,commit}:null;
 });
 if(!result)return null;
 result.commit();
 return {item:result.item,hits:result.hits};
}
export function useJiang(id,skill,valid){
 return write(w=>{
   const item=currentItem(w),now=Date.now();
   if(item?.id!==id||!valid()||!canCast(item,skill,now))return null;
   if(skill){
     item.energy=manaLeft(item,now)-manaCost(item,skill,now);
     item.manaAt=now;
     if(skill==='control')return item;
     (item.cooldowns??={})[skill]=now+skills[skill].cooldown*1000;
     if(skill==='surge')item.freeUntil=now+skills.surge.duration*1000;
     if(skill==='copies')item.copiesUntil=now+skills.copies.duration*1000;
     if(skills[skill].duration)return item;
   }
   item.nextHit=now+1000/item.speed;
   return spendSwing(w,id);
 });
}
import {energy,spells} from './wand.js';
import {dragons,dragonEnergy,dragonWear,eclipseMana,upgradeDragon,exchangeDragonMana} from './dragons.js';
export function rechargeDragon(id,amount,valid){
 return write(w=>{
   const item=currentItem(w);
   if(item?.id!==id||!valid())return null;
   return exchangeDragonMana(item,amount,Date.now());
 });
}
export function spendEclipseMana(id,valid){
 return write(w=>{
   const item=currentItem(w),now=Date.now();
   if(item?.kind!=='dragon'||item.id!==id||!valid())return null;
   const energy=dragonEnergy(item,now);
   if(energy<eclipseMana)return null;
   item.energy=energy-eclipseMana;item.manaAt=now;
   return item;
 });
}
export function summonDragon(id,index,valid,wholeSet=false){
 return write(w=>{
   const item=currentItem(w),now=Date.now(),dragon=dragons[index];
   if(!dragon||item?.kind!=='dragon'||item.id!==id||!valid()||now<item.nextHit)return null;
   const available=dragonEnergy(item,now);
   const count=wholeSet?dragons.length:1;
   if(available<dragon.mana*count||item.durability<dragonWear*count)return null;
   item.energy=available-dragon.mana*count;item.manaAt=now;item.nextHit=now+1000/item.speed;
   let result;
   for(let i=0;i<count;i++)result=spendSwing(w,id,dragonWear);
   return result;
 });
}
export function useWand(id,index,valid){
 return write(w=>{
   const item=currentItem(w),now=Date.now();
   if(item?.kind!=='wand'||item.id!==id||!valid())return null;
   const s=spells(item.points)[index],available=energy(item,now);
   if(!s||available<s.mana||now<item.nextHit)return null;
   item.energy=available-s.mana;
   item.manaAt=now;
   item.nextHit=now+1000/item.speed;
   return spendSwing(w,id);
 });
}
export function useChicken(id,type,valid){
 return write(w=>{
   const item=currentItem(w),now=Date.now();
   if(item?.id!==id||item.kind!=='chicken'||!valid())return null;
   if(type==='storm'){
     if(item.stormUntil>now||item.durability<10)return null;
     item.stormUntil=now+90000;
     return spendSwing(w,id,10);
   }
   if(type==='rain'){
     if(item.flockUntil>now)return null;
     item.flockUntil=now+45000;
   }
   return spendSwing(w,id);
 });
}
export const useSwing=(id,valid)=>write(w=>valid()?spendSwing(w,id):null);
