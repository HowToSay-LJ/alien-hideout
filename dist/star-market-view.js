import {SHOPS,SERVICE_USES} from './star-market.js';
import {createFairCounter,STAMP_SETS} from './street-fair.js';

export function createStarMarket(armory){
  const trigger=document.createElement('button');
  trigger.id='marketBtn';trigger.className='difficulty-overview';trigger.textContent='星港商店街';
  trigger.setAttribute('aria-haspopup','dialog');document.getElementById('customBtn').before(trigger);
  const panel=document.createElement('dialog');panel.id='starMarket';panel.setAttribute('aria-labelledby','marketTitle');
  panel.innerHTML=`<header><h2 id="marketTitle">星港商店街</h2><button data-close aria-label="关闭星港商店街">×</button></header>
    <input data-search type="search" aria-label="搜索店铺或商品" placeholder="搜索店铺或商品">
    <nav aria-label="选择店铺"></nav><p data-none hidden>没找到这个店名或商品，换个词试试。</p>
    <div data-store><h3 data-title></h3><p data-guide></p>
    <div class="market-purse"><strong data-balance></strong><label><span data-rate></span>
    <input aria-label="兑换数量" type="number" min="1" step="1" value="1"></label><button data-exchange></button></div>
    <div data-goods></div><section data-counter hidden aria-live="polite"></section><footer><span data-status role="status"></span></footer></div>`;
  document.body.append(panel);
  const el=key=>panel.querySelector('[data-'+key+']');
  const input=panel.querySelector('input[type=number]'),search=el('search');
  const counter=createFairCounter(el('counter'));
  panel.onclose=counter.clear;
  let shop='lens',busy=false;
  for(const [id,store] of Object.entries(SHOPS)){
    const button=document.createElement('button');button.dataset.shop=id;button.textContent=store.name;
    panel.querySelector('nav').append(button);
  }
  function render(){
    search.disabled=busy;
    const wallet=armory.wallet(),store=SHOPS[shop],balance=wallet.marketCoins?.[shop]??0;
    for(const b of panel.querySelectorAll('[data-shop]'))b.setAttribute('aria-pressed',String(b.dataset.shop===shop));
    el('title').textContent=store.name;el('guide').textContent=store.guide;
    el('balance').textContent=wallet.coins+' 金币 · '+balance+' '+store.coin;
    el('rate').textContent=store.rate+' 金币换 1 '+store.coin;
    const n=input.valueAsNumber,total=n*store.rate,valid=Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(total);
    el('exchange').textContent=valid?'用 '+total+' 金币兑换':'兑换';
    el('exchange').disabled=busy||!valid||total>wallet.coins;
    el('goods').replaceChildren();
    for(const [id,item] of Object.entries(store.goods)){
      const remaining=wallet.marketServices?.[id]??0;
      const row=document.createElement('article');row.style.setProperty('--ink',item.color);
      row.innerHTML='<i aria-hidden="true">'+item.mark+'</i><div><b>'+item.name+'</b><p>'+item.note+'</p></div>';
      if(item.official)row.querySelector('b').prepend('正式挑战 · ');
      if(SERVICE_USES[id])row.querySelector('p').append(' 每份 '+SERVICE_USES[id]+' 关。');
      const button=document.createElement('button');button.dataset.item=id;
      button.textContent=remaining?'还能开启 '+remaining+' 关':item.cost+' '+store.coin+'购买';
      button.disabled=busy||remaining>0||balance<item.cost;
      if(item.stamps){
        const marks=wallet.stampBook?.[id]??[],full=marks.length===STAMP_SETS[id].length;
        row.querySelector('p').append(' 已集 '+marks.length+'/4');
        const page=document.createElement('div');page.className='market-stamps';
        for(const name of STAMP_SETS[id]){
          const stamp=document.createElement('span'),owned=marks.includes(name);
          stamp.textContent=owned?item.mark+' '+name:'？';stamp.classList.toggle('collected',owned);
          page.append(stamp);
        }
        row.querySelector('div').append(page);
        button.textContent=full?'已集齐':'盖章 · '+item.cost+' '+store.coin;
        button.disabled=busy||full||balance<item.cost;
      }else if(item.play&&wallet.fairGames?.includes(id)){
        button.textContent='免费开玩';button.dataset.play=id;button.disabled=busy;
      }
      button.setAttribute('aria-label',item.name+'，'+button.textContent);
      row.append(button);el('goods').append(row);
    }
  }
  async function act(action,message){
    if(busy)return;
    busy=true;render();
    try{
      const ok=await armory.change(action);
      el('status').textContent=ok?message:'余额或物品已变化，请查看店内余额。';
      if(ok&&panel.open&&SHOPS[shop].goods[action.id]?.play)counter.play(action.id);
      if(ok&&SHOPS[shop].goods[action.id]?.stamps)el('status').textContent='盖到了「'+armory.wallet().stampBook[action.id].at(-1)+'」！';
    }
    catch{el('status').textContent='这次未能保存，请重试。';}
    finally{busy=false;render();}
  }
  function choose(id){
    counter.clear();shop=id;input.value='1';el('status').textContent='';render();
  }
  search.oninput=()=>{
    const term=search.value.trim();
    const matches=[];
    for(const b of panel.querySelectorAll('[data-shop]')){
      const id=b.dataset.shop,store=SHOPS[id];
      b.hidden=!(store.name.includes(term)||Object.values(store.goods).some(item=>item.name.includes(term)));
      if(!b.hidden)matches.push(id);
    }
    el('none').hidden=matches.length>0;el('store').hidden=!matches.length;
    if(!matches.length)counter.clear();
    else if(!matches.includes(shop))choose(matches[0]);
  };
  panel.onclick=e=>{
    const b=e.target.closest('button');if(!b||busy)return;
    if(b.hasAttribute('data-close')){panel.close();return;}
    if(b.dataset.shop){choose(b.dataset.shop);return;}
    if(b.dataset.play){counter.play(b.dataset.play);return;}
    if(b.hasAttribute('data-exchange'))act({type:'marketExchange',shop,amount:input.valueAsNumber},'已兑换 '+input.valueAsNumber+' '+SHOPS[shop].coin+'。');
    if(b.dataset.item){
      const item=SHOPS[shop].goods[b.dataset.item];
      act({type:'marketBuy',shop,id:b.dataset.item},item.name+(item.stock?'已放进武器库。':item.play?'已解锁，可以反复玩。':'已开通，进关自动生效。'));
    }
  };
  input.oninput=render;panel.onkeydown=e=>e.stopPropagation();
  function open(){el('status').textContent='';render();panel.showModal();}
  trigger.onclick=open;
  window.addEventListener('storage',()=>{if(panel.open)render();});
  const query=new URLSearchParams(location.search),view=query.get('view');
  if(view==='market'&&Object.hasOwn(SHOPS,query.get('shop')))shop=query.get('shop');
  if(view==='arcade')shop='arcade';
  if(view==='market'||view==='arcade')open();
}
