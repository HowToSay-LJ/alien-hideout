import {specialInfo,readSpecialSave,specialSaveKey} from './special-missions.js';

export async function loadSpecialBoard(armory){
 if(!armory.wallet().specialBoard)await armory.change({type:'openSpecialBoard'});
 for(const job of armory.wallet().specialBoard??[]){
  if(!job.active)continue;
  const saved=readSpecialSave(job.id);
  if(saved?.status==='won'){
   const paid=await armory.change({type:'winSpecial',id:job.id,found:saved.found});
   if(paid)localStorage.removeItem(specialSaveKey(job.id));
  }
 }
}
export function drawSpecialRows(area,armory,levels,refresh,onlyActive=levels){
 area.replaceChildren();
 const w=armory.wallet(),jobs=(w.specialBoard??[]).filter(j=>!onlyActive||j.active);
 for(const job of jobs){
  const info=specialInfo(job),row=document.createElement('article'),title=document.createElement('h3'),desc=document.createElement('p'),line=document.createElement('small');
  row.dataset.special=job.id;title.textContent=info.name;
  line.textContent=(job.active?'已接单':'可接单')+' · 奖金 '+info.reward+' 金币';
  desc.textContent=info.rule+' · 找齐 '+info.floors+' 层里的 '+info.count+' 位访客。弹药 '+info.ammo+' 发，提示 '+info.hints+' 次，限时 '+info.seconds+' 秒。';
  const b=document.createElement('button');
  b.textContent=levels?'进入挑战':job.active?'去特殊关卡':'免费接单';
  b.onclick=async()=>{
   if(levels){location.assign('./?special='+encodeURIComponent(job.id));return;}
   if(job.active){location.assign('./?view=specials&mission='+encodeURIComponent(job.id));return;}
   b.disabled=true;
   try{await armory.change({type:'acceptSpecial',id:job.id});refresh();}
   catch{b.textContent='保存失败，点击重试';b.disabled=false;}
  };
  row.append(line,title,desc,b);area.append(row);
 }
 if(!jobs.length){const p=document.createElement('p');p.textContent='还没有接下特殊任务。';area.append(p);}
}
export function addSpecialNavigation(armory){
 const nav=document.createElement('nav');nav.className='special-nav';nav.setAttribute('aria-label','特殊挑战');
 const link=(name,url)=>{const a=document.createElement('a');a.textContent=name;a.href=url;return a;};
 nav.append(link('特殊任务','./?view=guild&section=special'),link('特殊关卡','./?view=specials'));
 const rings=link('套环关','./rings.html?v=rings-8');rings.className='ring-link';nav.prepend(rings);
 const puzzles=link('解谜关','./puzzles.html?v=puzzle-5');puzzles.className='puzzle-link';rings.after(puzzles);
 const forest=link('种树','./forest.html?v=forest-7');forest.className='forest-link';puzzles.after(forest);
 const forge=link('锻造','./forge.html?v=forge-50');forge.className='forge-link';forest.after(forge);
 const canal=link('疏通水路','./canal.html');canal.className='canal-link';forest.after(canal);
 const saves=link('我的存档','./save.html?v=rings-8');saves.className='save-link';nav.append(saves);
 document.querySelector('.topbar').append(nav);
 if(new URLSearchParams(location.search).get('view')!=='specials')return;
 const panel=document.createElement('dialog');panel.className='grand-store guild';panel.id='specialLevels';panel.setAttribute('aria-labelledby','specialLevelsTitle');
 panel.innerHTML='<header><h2 id="specialLevelsTitle">特殊关卡</h2><button aria-label="关闭">×</button></header><p data-last></p><div class="store-stock"></div>';
 panel.querySelector('header button').onclick=()=>panel.close();
 panel.onclose=()=>history.replaceState(history.state,'',location.pathname);
 panel.onkeydown=e=>e.stopPropagation();panel.append(link('前往委托大厅接特殊任务','./?view=guild&section=special'));document.body.append(panel);panel.showModal();
 function render(){
  const last=armory.wallet().lastSpecial;
  const next=last&&armory.wallet().specialBoard?.find(job=>job.id===last.next);
  panel.querySelector('[data-last]').textContent=last?'上次完成「'+last.name+'」，'+last.reward+' 金币已到账。'+(next?' 新任务「'+specialInfo(next).name+'」已刷新。':''):'接单后可在这里进入对应的独立地图。';
  drawSpecialRows(panel.querySelector('.store-stock'),armory,true,render);
  const focus=new URLSearchParams(location.search).get('mission');
  for(const row of panel.querySelectorAll('article'))if(row.dataset.special===focus)row.querySelector('button').focus();
 }
 loadSpecialBoard(armory).then(render).catch(()=>{panel.querySelector('[data-last]').textContent='任务读取失败，请刷新重试。';});
 window.addEventListener('storage',()=>{if(panel.open)render();});
}
