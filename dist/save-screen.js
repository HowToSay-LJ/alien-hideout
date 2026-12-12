import {WALLET,balances,capture,archive,archiveList} from './save-store.js?v=rings-8';
const el=id=>document.getElementById(id),fmt=n=>n.toLocaleString('zh-CN');
const notify=(message,error=false)=>{el('status').className=error?'error':'';el('status').textContent=message;};
function update(){
  const data=capture();
  el('purse').replaceChildren();
  el('backup').disabled=!data;
  if(!data){
    el('amount').textContent='—';
    el('progress').textContent='此浏览器还没有本机存档。';
    return;
  }
  const w=JSON.parse(data[WALLET]),money=balances(w);
  el('amount').textContent=fmt(money['金币']);
  const gold=Object.keys(w.gold?.collected??{}).length;
  const count=Object.values(w.stock??{}).reduce((sum,n)=>sum+n,0);
  const wins=(w.wins??[]).filter(n=>n>0).length;
  el('progress').textContent='已通关 '+wins+' / 13　 ·　黄金 '+gold+' / 100　 ·　库存 '+fmt(count)+' 件';
  for(const [name,n] of Object.entries(money).slice(1)){
    const row=document.createElement('div'),label=document.createElement('small'),value=document.createElement('b');
    label.textContent=name;value.textContent=fmt(n);row.append(label,value);el('purse').append(row);
  }
}
function download(record){
  const blob=new Blob([JSON.stringify(record)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='隐星行动-'+record.name+'-'+record.created+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function list(){
  const history=await archiveList(),box=el('records');
  box.replaceChildren();
  if(!history.length)box.textContent='还没有备份。';
  for(const record of history){
    const row=document.createElement('div'),about=document.createElement('div'),title=document.createElement('strong');
    const meta=document.createElement('small'),button=document.createElement('button');
    const w=balances(JSON.parse(record.data[WALLET]));
    row.className='row';
    title.textContent=record.name;
    meta.textContent=new Date(record.created).toLocaleString('zh-CN',{hour12:false})+'　·　'+fmt(w['金币'])+' 金币　·　'+fmt(w['星铸币'])+' 星铸币';
    button.textContent='下载备份';button.setAttribute('aria-label','下载备份 · '+record.name);button.onclick=()=>download(record);
    about.append(title,meta);row.append(about,button);box.append(row);
  }
}
el('backup').onclick=async()=>{
  el('backup').disabled=true;
  try{
    await navigator.locks.request(WALLET,()=>archive(capture()));
    await list();notify('已经保存并核对当前进度。');
  }catch(error){notify('本机备份未完成。'+error.message,true);}
  finally{update();}
};
window.addEventListener('storage',update);
window.addEventListener('pageshow',update);
try{update();await list();}catch(error){notify('读取存档时遇到问题。'+error.message,true);}

