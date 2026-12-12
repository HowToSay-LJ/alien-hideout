import {skyRide} from './gold-sky.js';
import {AUTO_CHEST_RADIUS} from './gold-island.js';
import {islandSpec,islandProgress,chestOpened,islandSeed,islandClock} from './gold-state.js';

export function startTrip(panel,entry,g,onFind){
  const seed=islandSeed(entry),spec=islandSpec(entry.number);
  const big=spec.fee?'皇冠宝箱':'宝箱',small=spec.fee?'普通宝箱':'礼盒';
  const trip=skyRide(matchMedia('(prefers-reduced-motion: reduce)').matches,seed);
  const abort=new AbortController();
  const listen=(target,event,fn)=>target.addEventListener(event,fn,{signal:abort.signal});
  const ui=selector=>panel.querySelector(selector);
  panel.innerHTML=`
    <div class="island-view" aria-label="拖动转动视角，走近宝箱自动开启"></div>
    <div class="island-head"><div><b>${spec.name}</b><small>${spec.side} × ${spec.side} 米　·　<span data-reward></span></small></div>
      <div data-loot></div><span data-refresh hidden></span><button data-clue hidden>找宝箱线索</button><button data-close>返回本层</button></div>
    <div class="island-bearing" hidden></div>
    <div class="island-center" hidden>＋</div>
    <div class="island-actions"><p data-result role="status">${spec.fee?'已支付 '+spec.fee+' 金币 · 正在前往 D 岛':spec.beans?'已种下 '+spec.beans+' 颗魔豆，沿藤蔓升空中 · 背包还剩 '+g.beans+' 颗':'正在升空 · 飞毯会停在小岛南岸'}</p>
      <button data-open hidden></button>
      <div data-keys hidden>
        <button data-move="ArrowLeft" aria-label="向左转">↶</button>
        <button data-move="KeyW" aria-label="前进">↑</button>
        <button data-move="KeyS" aria-label="后退">↓</button>
        <button data-move="ArrowRight" aria-label="向右转">↷</button>
      </div>
      <small>WASD 行走　·　拖动转向　·　Shift 奔跑　·　宝箱 ${AUTO_CHEST_RADIUS} 米内自动开启${spec.fee?'':'　·　按 F 拾取礼盒'}</small>
    </div>`;
  const status=ui('[data-result]'),action=ui('[data-open]'),clue=ui('[data-clue]'),bearing=ui('.island-bearing');
  const clock=ui('[data-refresh]');
  let held=null,count=0,paid=false,focus=null,autoTarget=null,readyAt=0,second=-1;
  function sync(data,instant=false){
    const taken=islandProgress(data,entry.key);
    const opened=chestOpened(data,entry);
    if((paid&&!opened)||taken.length<count||(readyAt&&!data.islandReadyAt?.[entry.key])){
      trip.restock();autoTarget=null;focus=null;action.hidden=true;
      status.textContent='岛上的宝物已刷新，可以继续寻宝！';
    }
    readyAt=data.islandReadyAt?.[entry.key]??0;
    clock.hidden=!readyAt;
    if(readyAt)clock.textContent=islandClock(readyAt)+' 后刷新';
    ui('[data-reward]').textContent=spec.fee?'皇冠宝箱必出超级武器':spec.fragments?'碎片宝箱':
      data.collected[entry.key]?'黄金已收集 · 刷新后出碎片或游戏币':'黄金宝箱';
    for(const id of taken)trip.mark(id);
    count=taken.length;paid=opened;
    if(paid)trip.mark('chest',instant);
    ui('[data-loot]').textContent=big+(paid?' ✓':' 0/1')+'　'+small+' '+count+' / '+spec.boxes;
    clue.hidden=paid||!trip.arrived;
  }
  sync(g,true);
  const ask=item=>{
    if(!item||item.taken||!trip.arrived)return;
    onFind(item.id);
  };
  clue.onclick=()=>{status.textContent=big+'线索　'+trip.clue+'，绕到遮挡物背后看看。';};
  action.onclick=()=>ask(trip.target());
  const view=ui('.island-view');
  view.onpointerdown=e=>{
    if(!trip.arrived||e.button!==0)return;
    view.setPointerCapture(e.pointerId);
    held={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};
  };
  view.onpointermove=e=>{
    if(!held||held.id!==e.pointerId)return;
    const dx=e.clientX-held.x,dy=e.clientY-held.y;
    held.moved+=Math.hypot(dx,dy);held.x=e.clientX;held.y=e.clientY;
    if(held.moved>4)trip.look(dx,dy);
  };
  view.onpointerup=e=>{
    if(!held||held.id!==e.pointerId)return;
    if(held.moved<=4){
      const item=trip.target(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
      if(item)ask(item);else status.textContent='走到宝箱 '+AUTO_CHEST_RADIUS+' 米内就会自动开启。'+(spec.fee?'':'走近礼盒后点击或按 F。');
    }
    held=null;
  };
  view.onpointercancel=()=>held=null;
  for(const b of panel.querySelectorAll('[data-move]')){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);trip.press(b.dataset.move,true);};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>trip.press(b.dataset.move,false);
  }
  listen(window,'keyup',e=>trip.press(e.code,false));
  listen(window,'blur',()=>trip.clear());
  listen(document,'visibilitychange',()=>trip.clear());
  return {
    key(e){
      if(!trip.arrived)return;
      if(e.code==='KeyF'){e.preventDefault();if(!e.repeat)ask(trip.target());return;}
      if(/^(Key[WASD]|Arrow(Left|Right|Down|Up)|Shift(Left|Right)|Page(Up|Down))$/.test(e.code)){
        e.preventDefault();trip.press(e.code,true);
      }
    },
    sync,
    draw(renderer,dt){
      const arrived=trip.arrived;
      trip.draw(renderer,dt);
      if(!trip.arrived)return;
      if(readyAt){
        const now=Date.now(),left=Math.ceil((readyAt-now)/1000);
        if(left!==second){second=left;clock.textContent=islandClock(readyAt,now)+' 后刷新';}
      }
      if(!arrived){
        status.textContent=paid?big+'已开启，看看还有哪些'+small+'没找到。':spec.fee?'到达南岸 · 金色皇冠宝箱和蓝银色普通宝箱都会在靠近时自动开启。':'到达南岸 · 找到岛上的宝箱，走近后自动开启。';
        clue.hidden=paid;
        ui('[data-keys]').hidden=ui('.island-center').hidden=bearing.hidden=false;
      }
      if(bearing.textContent!==trip.location)bearing.textContent=trip.location;
      const next=trip.target();
      const automatic=!document.hidden&&trip.canAutoOpen(next);
      if(!automatic)autoTarget=null;
      else if(autoTarget!==next){
        // One request per approach, even while the wallet lock is pending.
        autoTarget=next;
        ask(next);
      }
      if(focus!==next){
        focus=next;action.hidden=!next;
        if(next)action.textContent='F　打开'+(next.id==='chest'?big:small);
      }
    },
    dispose(){abort.abort();trip.dispose();}
  };
}
