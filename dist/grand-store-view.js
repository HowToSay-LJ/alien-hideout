import {STORES,instrumentLeft} from './grand-stores.js';
import {drawSpecialRows,loadSpecialBoard} from './special-missions-view.js';

export function createGrandStores(armory){
 const link=document.createElement('link');link.rel='stylesheet';link.href='./grand-stores.css';document.head.append(link);
 for(const [key,store] of Object.entries(STORES)){
  const gear=key==='depot',items=Object.values(store.items);
  const trigger=document.createElement('button');trigger.className='difficulty-overview';trigger.id=key+'Btn';
  trigger.textContent=store.name;trigger.setAttribute('aria-haspopup','dialog');document.getElementById('customBtn').before(trigger);
  const panel=document.createElement('dialog');panel.className='grand-store '+key;panel.id=key+'Store';panel.setAttribute('aria-labelledby',key+'Title');
  panel.innerHTML=`<header><h2 id="${key}Title">${store.name}</h2><button data-close aria-label="关闭">×</button></header>
   <p>${store.guide}</p><div class="store-purse"><b data-balance></b><label>兑换数量 <input type="number" min="1" step="1" value="1"></label><button data-exchange></button></div>
   <nav aria-label="选择柜台"></nav><p role="status" data-notice></p><div class="store-stock"></div>`;
  document.body.append(panel);
  const q=s=>panel.querySelector(s),stock=q('.store-stock'),nav=q('nav'),input=q('input'),notice=q('[data-notice]');
  const params=new URLSearchParams(location.search);
  let section=!gear&&params.get('view')==='guild'&&['expert','special'].includes(params.get('section'))?params.get('section'):'all',busy=false;
  function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;}
  for(const [id,label] of new Map([['all','全部'],...items.map(i=>[i.group,i.section]),...(!gear?[['special','特殊任务']]:[]),['mine',gear?'我的仪器':'我的委托']])){
   const b=button(label,()=>{section=id;notice.textContent='';render();});b.dataset.section=id;nav.append(b);
  }
  function purse(w){
   q('[data-balance]').textContent=w.coins+' 金币 · '+(w.storeTokens?.[key]??0)+' '+store.coin;
   const n=input.valueAsNumber,cost=n*store.rate,valid=n>0&&Number.isSafeInteger(n)&&Number.isSafeInteger(cost);
   q('[data-exchange]').textContent=valid?'用 '+cost+' 金币换 '+n+' '+store.coin:'兑换';
   q('[data-exchange]').disabled=busy||!valid||cost>w.coins;
  }
  function render(){
   const w=armory.wallet(),balance=w.storeTokens?.[key]??0,owned=w.instruments??[],active=w.commissions??{};
   purse(w);stock.replaceChildren();
   for(const b of nav.children)b.setAttribute('aria-pressed',String(section===b.dataset.section));
   panel.querySelector('.store-purse').hidden=section==='special';
   panel.querySelector('header+p').textContent=section==='special'?'免费接单后，从上方「特殊关卡」进入同名地图。找齐访客即可获得金币，并生成新任务。':store.guide;
   if(section==='special'){
    if(w.specialBoard)drawSpecialRows(stock,armory,false,render);
    else{stock.textContent='正在生成特殊任务……';loadSpecialBoard(armory).then(render).catch(()=>{notice.textContent='任务读取失败，请重新打开。';});}
    return;
   }
   for(const item of items){
    const has=gear?owned.includes(item.id):!!active[item.id];
    if(section==='mine'?!has:section!=='all'&&section!==item.group)continue;
    const row=document.createElement('article'),title=document.createElement('h3'),desc=document.createElement('p'),detail=document.createElement('small');
    row.dataset.product=item.id;title.textContent=item.name;desc.textContent=item.note;
    detail.textContent=gear?item.section+' · '+(has?'剩 '+instrumentLeft(w,item.id)+' 次':'可用 2 次'):item.section+' · 奖金 '+item.reward+' 金币'+(has?' · 进度 '+active[item.id].progress+'/'+item.goal:'');
    if(!gear&&has&&item.rule.levels){
     const left=item.rule.levels.filter(n=>!active[item.id].levels?.includes(n));
     if(left.length)desc.textContent+=' 还需通关：第 '+left.join('、')+' 关。';
    }
    row.append(detail,title,desc);const actions=document.createElement('div');actions.className='store-actions';
    let type='grandBuy',label='',disabled=false;
    if(gear&&has){type='grandEquip';disabled=w.instrument===item.id;label=disabled?'已携带':'携带这件';}
    else if(has){type='grandClaim';disabled=active[item.id].progress<item.goal;label=disabled?'进行中':'领取 '+item.reward+' 金币';}
    else{label=(item.price?item.price+' '+store.coin:'免费')+(gear?(item.price?'购买':'领取'):'接单');disabled=balance<item.price||(!gear&&Object.keys(active).length>=3);}
    const b=button(label,()=>trade(type,item.id));b.disabled=busy||disabled;actions.append(b);
    if(!gear&&has&&disabled){
     const drop=button('放弃',()=>{if(window.confirm('放弃「'+item.name+'」？本单进度会清空。'+(item.price?'接单费用已使用。':'')))trade('grandDrop',item.id);});
     drop.disabled=busy;actions.append(drop);
    }
    row.append(actions);stock.append(row);
   }
   if(!gear&&section==='mine'&&w.specialBoard?.some(j=>j.active)){
    const rows=document.createDocumentFragment();drawSpecialRows(rows,armory,false,render,true);stock.append(rows);
   }
   if(!stock.childElementCount)stock.textContent=gear?'背包里没有仪器，可以去声呐柜台免费领取口袋声呐。':'还没有委托，可以先接免费的庭院投递。';
  }
  async function trade(type,id){
   if(busy)return;busy=true;render();
   try{
    const ok=await armory.change({type,id,store:key,amount:input.valueAsNumber});
    const msg={grandExchange:'兑换成功。',grandBuy:gear?'已放入我的仪器，可用两次。':'已接单，进入正式挑战即可开始。',grandEquip:'已携带这件仪器。',grandClaim:'委托奖金已到账。',grandDrop:'已放弃这份委托。'};
    notice.textContent=ok?msg[type]:'余额或库存已变化，请查看当前状态。';
   }catch{notice.textContent='未能保存，请重试。';}finally{busy=false;render();}
  }
  q('[data-exchange]').onclick=()=>trade('grandExchange');
  input.oninput=()=>purse(armory.wallet());q('[data-close]').onclick=()=>panel.close();
  panel.onclose=()=>{
   const url=new URL(location.href);
   if(url.searchParams.get('view')===key){url.searchParams.delete('view');url.searchParams.delete('section');history.replaceState(history.state,'',url);}
  };
  panel.onkeydown=e=>e.stopPropagation();
  const open=()=>{notice.textContent='';render();panel.showModal();};
  trigger.onclick=open;
  const refresh=()=>{if(panel.open&&!busy)render();};
  window.addEventListener('storage',refresh);window.addEventListener('challenge-reward',refresh);
  if(new URLSearchParams(location.search).get('view')===key)open();
 }
}
