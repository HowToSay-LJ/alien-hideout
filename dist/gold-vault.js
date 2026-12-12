import {SITES} from './gold-sites.js';
import {DROP_ODDS} from './gold-drops.js';
import {coinBalance} from './armory-state.js';
import {siteName,PIT_COUNT,catalog,GOLD_TOTAL,GOLD_PRICE,GOLD_TIERS,RESPONSE,tally,floorLoot,nextClaimIn,ISLANDS,chestOpened,islandProgress,islandClock} from './gold-state.js';

const glyphs={
  bean:'<path fill="#318548" d="M31 34Q1 37 5 10q29-1 26 24"/><path fill="#80bd43" d="M29 34Q26 4 57 3q1 27-28 31"/><path stroke="#d8ed8a" stroke-width="3" fill="none" d="M13 17q12 5 17 18 3-14 18-23"/><path fill="#67b542" stroke="#256241" stroke-width="3" d="M19 31Q29 16 42 24C57 34 43 54 23 51 8 49 7 37 19 31"/><path fill="none" stroke="#ffe698" stroke-width="5" stroke-linecap="round" d="M19 39q11 1 15-8"/><path fill="#edcf58" d="m49 27 2 6 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
  ore:'<path fill="#d6801a" d="M2 26 16 8l25-4 18 20-8 22-29 6z"/><path fill="#ffda53" d="m2 26 14-18 25-4-9 20z"/><path fill="#ffb328" d="m2 26 30-2-10 28z"/><path fill="#f1980a" d="m22 52 10-28 27 0-8 22z"/><path fill="#fff9be" d="m44 1 2 10 10 3-10 2-2 11-3-11-11-2 11-3z"/>',
  worm:'<path stroke="#924631" stroke-width="14" fill="none" stroke-linecap="round" d="M10 41q9 5 15-11t14 1q8 12 10-5l-2-8"/><path stroke="#ff9963" stroke-width="10" fill="none" stroke-linecap="round" d="M10 39q9 5 15-11t14 1q8 12 10-5l-2-8"/><circle cx="46" cy="14" r="10" fill="#f77d4d"/><circle cx="42" cy="12" r="2" fill="#48291e"/><circle cx="50" cy="12" r="2" fill="#48291e"/><path stroke="#48291e" fill="none" d="M43 17q3 3 6 0"/>',
  carpet:'<path d="m3 21 41-11 14 25-40 12z" fill="#9c3546" stroke="#c47722" stroke-width="3"/><path fill="#268584" stroke="#ffe083" stroke-width="2" d="m10 23 32-9 10 19-32 9z"/><path d="m31 19 13 6-12 12-13-6z" fill="#ffd468"/><path d="m31 24 6 3-5 5-6-3z" fill="#bc424a"/><path stroke="#bd6c23" stroke-width="2" d="m4 24-3 1m7 6-4 2m8 5-4 2m8 4-4 2m34-34 5-2m-1 9 5-2m-1 9 5-2m-1 9 5-2"/>'
};
const icon=k=>'<svg viewBox="0 0 64 56" aria-hidden="true">'+glyphs[k]+'</svg>';
function marks(g,entries){
  return entries.map(e=>{
    const progress=e.kind==='pad'?(e.number===3?' · 普通箱 ':' · 礼盒 ')+islandProgress(g,e.key).length+'/'+ISLANDS[e.number].boxes:'';
    const opened=chestOpened(g,e),at=g.islandReadyAt?.[e.key];
    const clock=at?' · <strong data-ready="'+at+'">'+islandClock(at)+'</strong> 后刷新':'';
    return '<span class="gold-mark '+(opened?'taken':'')+'">'+(opened?'✓ ':'◇ ')+siteName(e)+progress+clock+'</span>';
  }).join('');
}
function shelf(g,levels,level,floor){
  return SITES.map((rows,i)=>{
    const all=catalog.filter(e=>e.level===i),found=all.filter(e=>g.collected[e.key]).length;
    return '<details '+(level===i?'open':'')+'><summary>'+String(i+1).padStart(2,'0')+'　'+levels[i].name+'<strong>'+found+' / '+all.length+'</strong></summary>'+
      rows.map((_,f)=>'<div class="gold-line '+(level===i&&floor===f?'here':'')+'"><b>'+(f+1)+'F</b>'+marks(g,floorLoot(i,f))+'</div>').join('')+'</details>';
  }).join('');
}
function shopCard(item,g,coins){
  const worm=item==='worm',price=GOLD_PRICE[item];
  const [name,owned,help]={
    worm:['掘金虫',g.worms+' 条','在土坑里放 1 条虫子，等黄金钻出后拾取。'],
    carpet:['星纹飞毯',g.carpet?'已拥有':'未购买','永久使用。在 A 岛入口放下飞毯。'],
    bean:['魔豆',g.beans+' 颗','每次出发消耗。去 B 岛用 1 颗，去 C 岛用 2 颗。']
  }[item];
  const enough=worm?g.worms+Object.keys({...g.opened,...g.collected}).filter(k=>k.endsWith('/pit')).length>=PIT_COUNT:item==='carpet'&&g.carpet;
  const label=enough?(worm?'已备齐':'已购买'):price+' 金币购买';
  return '<article>'+icon(item)+'<div><h3>'+name+'</h3><small>'+owned+'</small></div>'+
    '<button data-buy="'+item+'" '+(enough||coins<price?'disabled':'')+'>'+label+'</button><p>'+help+'</p></article>';
}
function islands(){
  const d=ISLANDS[3];
  return '<div class="gold-islands">'+ISLANDS.slice(0,3).map(({name,side,prizes,fragments})=>
    '<div><b>'+name+'</b><span>'+side+' × '+side+' 米 · '+prizes.length+' 个礼盒</span>'+
    '<span>1 个'+(fragments?'碎片宝箱 · 碎片 ×'+fragments:'黄金宝箱')+'</span></div>').join('')+'</div>'+
    '<div class="gold-d"><b>'+d.name+'　'+d.side+' × '+d.side+' 米　·　每次 '+d.fee+' 金币</b>'+
    '<span>1 个皇冠宝箱必出超级武器，另有 '+d.boxes+' 个普通宝箱。靠近 3 米自动开启，奖励可在武器商店出售。</span>'+
    '<span>普通宝箱　'+DROP_ODDS.map(([,name,weight])=>name+' '+weight+'%').join('　')+'</span></div>';
}
export function vaultPanel({levels,context,buy,claim,close}){
  const trigger=document.createElement('button');
  trigger.id='goldBtn';trigger.title='打开黄金宝库（B）';trigger.setAttribute('aria-keyshortcuts','B');
  document.querySelector('.special-nav').prepend(trigger);
  const panel=document.createElement('section');panel.id='goldModal';panel.className='modal';panel.hidden=true;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','黄金宝库');
  document.getElementById('modalBackdrop').append(panel);
  let tab='shop',g;
  function badge(data){
    g=data;
    trigger.innerHTML=icon('ore')+'黄金宝库 <b>'+tally(g)+' / '+GOLD_TOTAL+'</b>';
    timer();
  }
  function timer(){
    const button=panel.querySelector('[data-fortune]');
    if(!button||panel.hidden)return;
    for(const clock of panel.querySelectorAll('[data-ready]'))clock.textContent=islandClock(Number(clock.dataset.ready));
    const sec=Math.ceil(nextClaimIn(g)/1000),ready=tally(g)===GOLD_TOTAL;
    button.disabled=!ready||sec>0;
    const clock=[Math.floor(sec/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':');
    const label=!ready?'还差 '+(GOLD_TOTAL-tally(g))+' 块':sec?clock+' 后可领':'领取 1,000 万金币';
    if(button.textContent!==label)button.textContent=label;
  }
  setInterval(timer,1000);
  function draw(message=''){
    const {level,floor,wallet}=context(),n=tally(g),next=GOLD_TIERS[Math.floor(n/5)];
    const items=floorLoot(level,floor);
    const note=next?'再找 '+(5-n%5)+' 块，获得 '+next[2]:n<GOLD_TOTAL?'已拿齐前 10 档奖励，继续寻找剩下的黄金。':'已集齐 100 块黄金，财富自由已解锁！';
    const tabs=[['shop','寻宝商店'],['maps','黄金图鉴'],['tiers','收集奖励']];
    const body=tab==='shop'?`
      <div class="gold-line here"><b>${levels[level].name} · ${floor+1}F</b>${marks(g,items)}</div>
      <div class="gold-buy">${Object.keys(GOLD_PRICE).map(item=>shopCard(item,g,wallet.coins)).join('')}</div>
      ${islands()}
      <div class="gold-guide">第一人称走到入口按 F。A 岛找金色菱形，B 岛找绿色豆苗，C 岛找紫色双豆，D 岛找带 D 的金币。<br>每座岛全部开完 5 分钟后刷新。A、B 岛每关仅首次出黄金，之后开出碎片或游戏币。</div>`:
      tab==='maps'?'<p class="gold-guide">同一关各楼层共用进度。✓ 表示本轮大宝箱已开启，收齐全岛宝物后 5 分钟刷新。黄金进度永久保留。点发光的物件让黄金弹出，野外黄金和背金蜘蛛可以直接点。</p><div class="gold-ledger">'+shelf(g,levels,level,floor)+'</div>':
      '<p class="gold-guide">前 50 块黄金每 5 块自动发奖。A、B 岛的宝箱首次各有 1 块黄金，刷新后只出碎片或游戏币。前 50 块中，A 岛有一半机会附送碎片或游戏币，B 岛必送双份。第 51～100 块只计进度。C 岛宝箱固定给 3 枚碎片。礼盒可分次寻找，重返 B、C 岛需再次使用魔豆。</p><div class="gold-tiers">'+
      GOLD_TIERS.map((a,i)=>'<div class="'+(n>=(i+1)*5?'earned':'')+'"><b>'+(i+1)*5+'</b> '+a[2]+'<span>'+(n>=(i+1)*5?'✓':'')+'</span></div>').join('')+'</div>';
    panel.innerHTML=`
      <button class="gold-close" data-close aria-label="关闭黄金宝库">×</button>
      <div class="gold-header">${icon('ore')}<div><h2>黄金宝库</h2><span>共 ${coinBalance(wallet).toLocaleString('zh-CN')} 金币</span></div><strong>${n}<small> / 100</small></strong></div>
      <div class="gold-bar"><i style="width:${n}%"></i></div>
      <div class="gold-note"><span>${note}</span><b>${n>=RESPONSE?'响应十已开启 · 10 米':'20 块解锁响应十'}</b></div>
      <nav>${tabs.map(([id,title])=>'<button data-tab="'+id+'" aria-pressed="'+(id===tab)+'">'+title+'</button>').join('')}</nav>
      ${body}
      <div class="gold-receipt" role="status">${message}</div>
      <footer><div><b>财富自由</b><p>集齐 100 块即可领取 1,000 万金币，之后每隔 10 分钟可再领一次。</p></div><button data-fortune></button></footer>`;
    timer();
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-close'))close();
    if(b.dataset.buy)buy(b.dataset.buy);
    if(b.hasAttribute('data-fortune'))claim();
    if(b.dataset.tab){tab=b.dataset.tab;draw();panel.querySelector('[data-tab="'+tab+'"]').focus();}
  });
  return {panel,trigger,badge,draw,reset(){tab='shop';draw();panel.scrollTop=0;}};
}
