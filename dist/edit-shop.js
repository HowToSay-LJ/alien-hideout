import {missionStarted} from './mission.js';
import {newLayoutSeed} from './challenge.js';
import {getSupplies,SUPPLY_VERSION} from './supplies.js';
import {EDIT_COST,EDIT_LIMIT,EXCHANGE_RATE,KIND_NAMES,contentsBonus} from './supply-edits.js';

export function createEditShop({armory,levels,selected,mission,start}){
  const trigger=document.createElement('button');
  trigger.id='editShopBtn';trigger.className='difficulty-overview';trigger.textContent='编辑商店';
  trigger.setAttribute('aria-haspopup','dialog');
  document.getElementById('customBtn').before(trigger);
  const panel=document.createElement('dialog');
  panel.id='editShop';panel.setAttribute('aria-labelledby','editShopTitle');
  panel.innerHTML=`<header><h2 id="editShopTitle">编辑商店</h2><button data-edit-close aria-label="关闭编辑商店">×</button></header>
    <div class="edit-wallet"><strong data-edit-balance></strong><label>兑换星铸币 <input data-edit-amount type="number" min="1" step="1" value="1"></label><button data-edit-exchange></button></div>
    <p>10 金币兑换 1 星铸币。本关所有楼层共用 15 次调整。开局前按减号可收回次数。</p>
    <div class="edit-controls"><label>关卡<select data-edit-level></select></label><label>楼层<select data-edit-floor></select></label></div>
    <button data-edit-unlock>用 ${EDIT_COST} 星铸币购买 ${EDIT_LIMIT} 次调整</button>
    <section><h3 data-edit-count></h3><p data-edit-contents></p></section>
    <div class="edit-step" role="group" aria-labelledby="editBoxLabel">
      <div><b id="editBoxLabel">增加箱子</b><small>在所选楼层随机摆放</small></div>
      <div><button data-edit-box-minus aria-label="减少箱子">−</button><output data-edit-box-count></output><button data-edit-box-plus aria-label="增加箱子">＋</button></div>
    </div>
    <div class="edit-step" role="group" aria-labelledby="editLootLabel">
      <div><b id="editLootLabel">增加箱内道具</b><small>全关每个箱子，原有道具各加几份</small></div>
      <div><button data-edit-loot-minus aria-label="减少箱内道具">−</button><output data-edit-loot-count></output><button data-edit-loot-plus aria-label="增加箱内道具">＋</button></div>
    </div>
    <footer><b data-edit-uses></b><button data-edit-start></button></footer>
    <p data-edit-status role="status"></p><p>方案用于这张地图的下一局。中途返回可以续玩，胜利、失败或重开后恢复普通配置。</p>`;
  document.body.append(panel);
  const el=name=>panel.querySelector('[data-edit-'+name+']');
  const addOptions=(select,entries)=>{
    const old=select.value;
    select.replaceChildren(...entries.map(([value,label])=>new Option(label,value)));
    if(entries.some(([value])=>String(value)===old))select.value=old;
  };
  addOptions(el('level'),levels.map((l,i)=>[i,'第 '+(i+1)+' 关 · '+l.name]));
  let previewSeed=1,busy=false;
  function chooseLevel(){
    const i=Number(el('level').value);
    const run=mission(i);
    previewSeed=(run.status==='active'&&!missionStarted(i,run)&&run.supplySeed)||newLayoutSeed();
    addOptions(el('floor'),Array.from({length:levels[i].floors||1},(_,f)=>[f,'第 '+(f+1)+' 层']));
    el('floor').value='0';el('status').textContent='';render();
  }
  function render(){
    const wallet=armory.wallet(),level=Number(el('level').value),floor=Number(el('floor').value);
    const plan=wallet.editDrafts?.[level],uses=plan?.steps.length||0,stars=wallet.starCoins||0;
    const seed=level<6?0:(plan?.seed??previewSeed);
    const boxes=getSupplies(level,seed,SUPPLY_VERSION,plan).filter(b=>b.floor===floor);
    const counts=new Map();
    for(const b of boxes)counts.set(b.primary,(counts.get(b.primary)||0)+1);
    el('balance').textContent=wallet.coins+' 金币 · '+stars+' 星铸币';
    const amount=el('amount').valueAsNumber,valid=Number.isSafeInteger(amount)&&amount>0&&Number.isSafeInteger(amount*EXCHANGE_RATE);
    el('exchange').textContent=valid?'用 '+amount*EXCHANGE_RATE+' 金币兑换':'兑换';
    el('exchange').disabled=busy||!valid||wallet.coins<amount*EXCHANGE_RATE;
    el('unlock').disabled=busy||!!plan||stars<EDIT_COST;
    el('unlock').textContent=plan?'已购买本关 '+EDIT_LIMIT+' 次调整':'用 '+EDIT_COST+' 星铸币购买 '+EDIT_LIMIT+' 次调整';
    el('count').textContent='本层补给 · '+boxes.length+' 箱';
    el('contents').textContent=[...counts].map(([k,n])=>KIND_NAMES[k]+' ×'+n).join('　');
    const extras=plan?.steps.filter(s=>s.op==='add'&&s.floor===floor).length||0;
    const bonus=contentsBonus(plan);
    el('box-count').textContent=extras+' 个箱子';
    el('loot-count').textContent='各加 '+bonus+' 份';
    el('box-minus').disabled=busy||extras===0;
    el('loot-minus').disabled=busy||bonus===0;
    el('box-plus').disabled=el('loot-plus').disabled=busy||!plan||uses>=EDIT_LIMIT;
    el('uses').textContent='本关已调 '+uses+' / '+EDIT_LIMIT+' 次'+(plan?' · 剩余 '+(EDIT_LIMIT-uses)+' 次':'');
    const current=mission(level);
    el('start').textContent=missionStarted(level,current)&&current.status==='active'&&!current.editPending?'重开本关并使用方案':'使用方案开始本关';
    el('start').disabled=busy||uses===0;
  }
  async function buy(action){
    if(busy)return;
    busy=true;render();
    try{
      const ok=await armory.change(action);
      let message='余额或方案已变化，请查看当前配置。';
      if(ok){
        if(action.type==='exchange')message='已兑换 '+action.amount+' 枚星铸币。';
        else if(action.type==='buyEditBundle')message='已购买 '+EDIT_LIMIT+' 次调整。';
        else message=action.delta<0?'已收回 1 次调整额度。':'已使用 1 次调整额度。';
      }
      el('status').textContent=message;
    }catch{el('status').textContent='未能保存，请重试。';}
    finally{busy=false;render();}
  }
  for(const [row,op] of [['box','add'],['loot','contents']]){
    for(const [button,delta] of [['minus',-1],['plus',1]]){
      el(row+'-'+button).onclick=()=>{
        const step=op==='add'?{op,floor:Number(el('floor').value)}:{op};
        buy({type:'supplyEdit',level:Number(el('level').value),step,delta});
      };
    }
  }
  el('unlock').onclick=()=>buy({type:'buyEditBundle',level:Number(el('level').value),seed:previewSeed});
  el('exchange').onclick=()=>buy({type:'exchange',amount:el('amount').valueAsNumber});
  el('start').onclick=()=>{if(!busy){panel.close();start(Number(el('level').value));}};
  el('close').onclick=()=>panel.close();
  el('level').onchange=chooseLevel;
  el('floor').onchange=()=>{el('status').textContent='';render();};
  el('amount').oninput=render;
  trigger.onclick=()=>{el('level').value=String(selected());chooseLevel();panel.showModal();};
  panel.onkeydown=e=>e.stopPropagation();
  window.addEventListener('storage',()=>{if(panel.open)render();});
}
