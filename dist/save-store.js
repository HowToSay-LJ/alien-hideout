// A backup holds only this game's persistent data. It never replaces the active save.
export const WALLET='alien-hideout-armory-v1';
const single=new Set([WALLET,'alien-hideout-v1','alien-hideout-walk-v1','alien-hideout-play-style','alien-hideout:explore-camera','alien-hideout:ring-style','alien-hideout-sound','alien-hideout:canal-draft']);
const prefixes=['alien-hideout:workshop:','alien-hideout:special-run:','alien-hideout:ring-run:','alien-hideout:weave:'];
export function capture(storage=localStorage){
  const keys=Object.keys(storage).filter(k=>single.has(k)||prefixes.some(prefix=>k.startsWith(prefix))).sort();
  const data=Object.fromEntries(keys.map(k=>[k,storage.getItem(k)]));
  if(!data[WALLET])return null;
  const wallet=JSON.parse(data[WALLET]);
  if(!Number.isSafeInteger(wallet?.coins)||wallet.coins<0)throw Error('当前存档格式不完整。');
  return data;
}
export function balances(wallet){
  return {
    '金币':wallet.coins+(wallet.saleQuarters??0)/4,'星彩币':wallet.lotteryCoins??0,'金元宝':wallet.ingots??0,
    '星铸币':wallet.starCoins??0,'探宝币':wallet.explorerCoins??0,'塔印币':wallet.towerCoins??0,
    '勘探券':wallet.storeTokens?.depot??0,'委托章':wallet.storeTokens?.guild??0,'碎片':wallet.fragments??0
  };
}
function openArchive(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('alien-hideout-archives',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('saves',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
export async function archiveList(){
  const db=await openArchive();
  try{
    return await new Promise((resolve,reject)=>{
      const req=db.transaction('saves').objectStore('saves').getAll();
      req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.created-a.created));
      req.onerror=()=>reject(req.error);
    });
  }finally{db.close();}
}
export async function archive(data,name='手动备份'){
  if(!data)throw Error('还没有可备份的存档。');
  const record={game:'alien-hideout',version:1,id:crypto.randomUUID(),created:Date.now(),name,data};
  const db=await openArchive();
  try{
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('saves','readwrite');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
      tx.objectStore('saves').add(record);
    });
  }finally{db.close();}
  const copy=(await archiveList()).find(item=>item.id===record.id);
  if(!copy||JSON.stringify(copy.data)!==JSON.stringify(record.data))throw Error('备份校验失败。');
  return copy;
}
