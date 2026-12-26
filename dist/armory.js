import {WEAPONS, REWARDS, CAPTURES_PER_COIN, newWallet, applyArmory, armed, clearsNeeded, upgradeWallet, weaponUseMs, loadoutUseMs, loadoutCounts, stackedCapacity, nextStackWeapon, canStack, weaponReturnPlan, saleCount, saleValue, coinBalance} from './armory-state.js';
import {ELITE_WEAPONS,SUPER_WEAPONS,FUSION_WEAPONS} from './elite-weapons.js';
import {LESSONS} from './star-academy.js';

import {dragonEnergy,dragonWear,upgradeDragon} from './dragons.js';
import {bowCount,rainStock,upgradeForgeLife,types} from './forge-state.js';
import {equipItem} from './forge-store.js';
import {icon} from './forge-art.js';
import {migrateInstruments} from './grand-stores.js';

const key = 'alien-hideout-armory-v1';
const rawWallet = () => {
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : newWallet();
};
function upgradeStoredWallet(wallet){
 const upgradedForge=upgradeForgeLife(wallet);
 const changed=upgradeWallet(wallet)||upgradedForge;
 if(wallet.instrumentCharges||!wallet.instruments?.length)return changed;
 const saves=['alien-hideout-v1','alien-hideout-walk-v1'].flatMap(k=>{
  try{const s=JSON.parse(localStorage.getItem(k));return Array.isArray(s)?s:[];}catch{return [];}
 });
 return migrateInstruments(wallet,saves)||changed;
}
export const readWallet=()=>{const wallet=rawWallet();upgradeStoredWallet(wallet);return wallet;};
function stackTimeText(counts){
  const duration=loadoutUseMs(counts);
  return duration===null?'':' · 总时长 '+duration/60000+' 分钟';
}
export function createArmory({open, close, playing, canSwap, toast, showForge=false}) {
  const requestedTab=new URLSearchParams(location.search).get('view');
  let wallet = newWallet(), tab = ['elite','lasting','super','fusion','sell','bag'].includes(requestedTab) ? requestedTab : 'shop', pending = false, expiring = false;
  const trigger = document.createElement('button');
  trigger.className = 'map-menu armory-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  document.querySelector('.header-actions').prepend(trigger);
  trigger.onclick = open;
  const panel = document.createElement('section');
  panel.id = 'armoryModal'; panel.className = 'modal armory'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'armoryTitle');
  panel.innerHTML = `<button class="modal-close" aria-label="关闭武器商店">×</button>
    <header class="armory-head"><h2 id="armoryTitle">武器商店</h2><strong data-coins></strong></header>
    <nav aria-label="商店分类"><button data-tab="shop">全部武器</button><button data-tab="elite">百金武器</button><button data-tab="lasting">持续武器</button><button data-tab="super">超级武器</button><button data-tab="fusion">融合武器</button><button data-tab="bag">武器库</button><button data-tab="sell">出售</button><button data-tab="rules">金币奖励</button></nav>
    <p class="armory-info"></p><div class="armory-return" hidden><span></span><button type="button">取消本次使用</button></div><div class="armory-list"></div><p class="armory-notice" role="status"></p>`;
  document.getElementById('modalBackdrop').append(panel);
  panel.querySelector('.modal-close').onclick = close;
  const list = panel.querySelector('.armory-list'), notice = panel.querySelector('.armory-notice');
  const hud = document.createElement('div');
  hud.className = 'armory-hud'; hud.hidden = true;
  const swap=document.createElement('button');
  swap.className='field-mode';swap.hidden=true;
  const hudReturn=document.createElement('button'),bagReturn=panel.querySelector('.armory-return');
  hudReturn.className='field-mode';hudReturn.hidden=true;
  document.querySelector('.zoom-panel').append(hud,swap,hudReturn);
  const describeReturn=plan=>plan.filter(row=>row.units||row.remainder).map(({id,units,remainder})=>
    WEAPONS[id].name+' '+units+' 件'+(remainder?'（存余弹 '+remainder+' 发）':'')).join('、');
  async function returnWeapon(fromBag){
    const a=active(),valid=fromBag?()=>!panel.hidden&&tab==='bag':canSwap;
    if(pending||!a||weaponUseMs(a.id)!==null||!valid())return;
    pending=true;
    try{
      const plan=await change({type:'returnWeapon',token:a.token},valid);
      const message=plan?'已取消本次使用。已入库：'+describeReturn(plan)+'。':'武器状态已更新，请查看武器库。';
      if(fromBag)notice.textContent=message;else toast(message,4000);
    }catch{
      const message='返还未能保存，请重试。';
      if(fromBag)notice.textContent=message;else toast(message);
    }finally{pending=false;render();}
  }
  hudReturn.onclick=()=>returnWeapon(false);
  bagReturn.querySelector('button').onclick=()=>returnWeapon(true);
  async function swapWeapon(){
    const a=active();
    if(!nextStackWeapon(a) || !canSwap())return;
    try{await change({type:'swap',token:a.token,nextToken:crypto.randomUUID()},canSwap);}
    catch{toast('切换未保存，请重试。');}
  }
  swap.onclick=swapWeapon;
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing)swapWeapon();
    if(e.code==='KeyU'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&!e.target.closest?.('input,textarea,[contenteditable=true]'))returnWeapon(false);
  });
  const result = document.createElement('p');
  result.className = 'armory-reward'; result.hidden = true;
  document.getElementById('winText').after(result);
  const countText = n => n + ' 金币';
  let displayKey = '';
  function active() { return armed(wallet); }
  function refreshHud() {
    const a = active(), visible = !!a && playing();
    const timeText=a?.until==null?'不限时':Math.max(0,Math.ceil((a.until-Date.now())/1000))+' 秒';
    const next=nextStackWeapon(a);
    const state = [coinBalance(wallet), a?.id, next, a?.rounds, a?.capacity, a?.spoolShotParity, timeText, visible].join('/');
    if (displayKey === state) return;
    displayKey = state;
    trigger.textContent = '武器商店 · ' + coinBalance(wallet);
    hud.hidden = !visible;
    hudReturn.hidden=!(visible && weaponUseMs(a.id)===null);
    if(!hudReturn.hidden){
      const plan=weaponReturnPlan(wallet);
      const units=plan.reduce((sum,row)=>sum+row.units,0);
      hudReturn.textContent='取消本次使用 · U · 可退 '+units+' 件';
      hudReturn.title=describeReturn(plan);
    }
    swap.hidden=!(visible && next);
    if(!swap.hidden)swap.textContent='切换至'+WEAPONS[next].name+' · B';
    if (visible) hud.textContent = WEAPONS[a.id].name + (a.stack?' · 共享 ':' · ') + a.rounds + ' 发 · ' + timeText;
    if (visible && a.spoolShotParity) hud.textContent+=' · 普通枪已开 1/2 枪';
  }
  function renderSales(){
    let editing=null;
    for(const [id,item] of Object.entries(WEAPONS)){
      const stock=wallet.stock[id]??0;
      if(!stock)continue;
      const available=saleCount(wallet,id);
      const row=document.createElement('article');row.className='armory-card armory-sale';
      row.style.setProperty('--weapon-color',item.color);
      row.innerHTML='<span class="armory-glyph" aria-hidden="true">'+item.glyph+'</span>'+
        '<div><h3>'+item.name+'</h3><small>原价 '+countText(item.price)+' · 库存 '+stock+' · 可售 '+available+'</small>'+
        '<p>每件可得 <b>'+countText(saleValue(id))+'</b></p></div>'+
        '<button data-sell>'+ (available?'出售':'已携带')+'</button>';
      const sell=row.querySelector('[data-sell]');
      sell.disabled=pending||!available;sell.setAttribute('aria-label','出售'+item.name);
      sell.onclick=()=>{
        if(pending||!available)return;
        editing?.remove();notice.textContent='';
        const form=document.createElement('form');form.className='armory-sale-confirm';
        form.innerHTML='<label>数量 <input aria-label="出售数量" type="number" step="1" min="1" max="'+available+'" required value="1"></label>'+
          (available>1?'<button type="button" data-all>全部</button>':'')+
          '<button type="button" data-cancel>取消</button><button type="submit"></button>';
        editing=form;row.append(form);
        const quantity=form.querySelector('input'),confirm=form.querySelector('[type=submit]');
        const update=()=>{
          confirm.disabled=!quantity.validity.valid||pending;
          confirm.textContent=confirm.disabled?'请选择数量':'确认出售 · +'+countText(saleValue(id,quantity.valueAsNumber));
        };
        quantity.oninput=update;
        const all=form.querySelector('[data-all]');
        if(all)all.onclick=()=>{quantity.value=String(available);update();};
        form.querySelector('[data-cancel]').onclick=()=>{form.remove();sell.focus();};
        form.onsubmit=async e=>{
          e.preventDefault();
          if(pending||!quantity.validity.valid)return;
          pending=true;confirm.disabled=true;
          try{
            const result=await change({type:'sell',id,quantity:quantity.valueAsNumber});
            notice.textContent=result?'已出售「'+item.name+'」×'+result.quantity+'，获得 '+countText(result.amount)+'。':'库存已变动，请重新选择。';
          }catch{notice.textContent='出售未能保存，请重试。';}
          finally{pending=false;render();}
        };
        update();form.scrollIntoView({block:'nearest'});quantity.focus({preventScroll:true});
      };
      list.append(row);
    }
    if(!list.children.length){
      const empty=document.createElement('p');empty.className='armory-empty';
      empty.textContent='暂无可出售的武器。去 D 岛寻找宝箱，获得的武器可以在这里出售。';list.append(empty);
    }
  }
  const dragonMeters=new Map();
  function updateDragonMeters(){
    const now=Date.now();
    for(const [node,item] of dragonMeters){
      const info='魔力 '+Math.floor(dragonEnergy(item,now))+' / '+item.mana+' · 耐久 '+item.durability+' / '+item.life+' · 还能召 '+Math.floor(item.durability/dragonWear)+' 条';
      if(node.textContent!==info)node.textContent=info;
    }
  }
  function renderForgeStock(kind){
    const chicken=kind==='chicken',bow=kind==='bow',mirror=kind==='mirror',dragon=kind==='dragon',name=types[kind].name;
    const items=kind==='rain'?rainStock(wallet):(wallet.forge?.items??[]).filter(x=>x.kind===kind&&x.durability>0);
    if(dragon)items.forEach(upgradeDragon);
    if((mirror||chicken)&&!items.length)return;
    const title=document.createElement('div');
    title.className='rain-stock-title';
    const total=items.reduce((n,item)=>n+(kind==='rain'?item.quantity:item.durability),0);
    title.innerHTML='<b>'+name+' · '+items.length+' 件</b><span>共剩 '+total+(kind==='rain'?' 次':' 耐久')+'</span><a href="./forge.html?v=forge-63&kind='+kind+'">继续锻造 ↗</a>';
    list.append(title);
    if(!items.length)return;
    const group=document.createElement('div');
    group.className='rain-stock-list';
    group.setAttribute('role','group');
    group.dataset.stock=kind;
    group.setAttribute('aria-label',name+'，普通关探索可用');
    list.append(group);
    items.forEach((item,index)=>{
      const selected=wallet.forge.selected===item.id;
      const row=document.createElement('article');
      row.className='armory-card rain-stock-item';
      row.classList.toggle('equipped',selected);
      row.innerHTML='<span class="armory-glyph">'+icon(kind)+'</span><div><h3>'+types[kind].title+' · '+name+' '+(items.length-index)+'</h3><small></small><p>普通关探索可用 · '+(kind==='capsule'?'F 建厂或配对 · 左键扭蛋炮 · G 怪兽列车':kind==='factory'?'F 选址建厂 · 厂门旁按 F 配置 · 左键追踪炮 · G 光晶 / Shift+G 星核原子弹':kind==='rush'?'按住左键或 K 自动追击 · 每挥一剑攻速 +0.1 · 每秒消耗 1 耐久':kind==='magnet'?'左键震击 · [ ] 选兵 · K 造兵 · B 自动 · G 合体 · Y 驾驶 · F 风暴 · T 集火':chicken?'按住左键充气 · 右键下蛋 · T 千鸡雨 · Shift+T 万鸡雨 · Y 骑鸡 · F 轰炸机':bow?'自动追踪 · 每轮最多 '+bowCount(item)+' 箭 · J 暂停':dragon?'[ ] 换龙，K 召唤，Y 选龙骑乘，空格升、X 降，Shift+K 召五龙，G 合体，Shift+G 五行太阳':mirror?'自动寻访，按 J 暂停':'每次十剑，10 秒后落地')+'</p></div>';
      if(dragon)dragonMeters.set(row.querySelector('small'),item);
      else if(kind==='factory'||kind==='capsule')row.querySelector('small').textContent='耐久 '+item.durability+' / '+item.life+' · 主炮 '+item.power+' · 射程 '+item.range+' 米';
      else if(kind==='rush')row.querySelector('small').textContent='耐久 '+item.durability+' / '+item.life+' · 单剑 '+item.power+' · 初始每秒 '+item.speed+' 剑 · '+item.range+' 米';
      else if(kind==='magnet')row.querySelector('small').textContent='耐久 '+item.durability+' / '+item.life+' · 攻击 '+item.power+' · 每次击败 +'+item.copies+' 碎片';
      else if(chicken)row.querySelector('small').textContent='耐久 '+item.durability+' / '+item.life+' · 攻击 '+item.power+' · 蛋雷半径 '+item.range+' 米';
      else if(bow)row.querySelector('small').textContent='耐久 '+item.durability+' / '+item.life+' · 单箭 '+item.power+' · 每秒 '+item.speed+' 轮 · '+item.range+' 米';
      else row.querySelector('small').textContent=mirror?'耐久 '+item.durability+' / '+item.life+' · 攻击 '+item.power+' · 攻速 '+item.speed+' / 秒 · 分身 '+item.copies+' 个':'剩余 '+item.quantity+' / '+item.life+' 次 · 攻速 '+item.speed+' / 秒 · 碎裂半径 '+item.range+' 米';
      const button=document.createElement('button');
      button.textContent=selected?'已装备 · 卸下':'装备';
      button.disabled=pending;
      button.onclick=async()=>{
        if(pending)return;
        pending=true;button.disabled=true;
        const offset=group.scrollTop,outer=list.scrollTop;
        try{
          const ok=await equipItem(selected?null:item.id);
          notice.textContent=!ok?'该件已用完，请重新选择。':selected?'已卸下'+name+'。':kind==='capsule'?'已装备怪兽扭蛋厂，按 F 找空地开工！':kind==='factory'?'已装备星铸兵工厂，按 F 选址建厂。':kind==='rush'?'已装备无限加速剑，按住左键连斩。':kind==='magnet'?'已装备万磁天兵锤！':chicken?'疯狂尖叫鸡已装备！':bow?'已装备星轨神弓，进入探索后自动追踪。':dragon?'已装备五行龙杖，返回探索后按 K 召龙。':mirror?'已装备镜像剑，进入普通关探索自动开始。':'已装备随机落点剑，剩余 '+item.quantity+' 次。进入普通关探索即可使用。';
        }catch{notice.textContent='保存失败，请再试一次。';}
        finally{
          pending=false;read();
          const next=list.querySelector('[data-stock="'+kind+'"]');
          if(next)next.scrollTop=offset;
          list.scrollTop=outer;
        }
      };
      row.append(button);group.append(row);
    });
  }
  function render() {
    refreshHud();
    if (panel.hidden) return;
    const focusData=document.activeElement?.dataset;
    panel.querySelector('[data-coins]').textContent = countText(coinBalance(wallet));
    for (const b of panel.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
    const a = active();
    const first=a?.id??wallet.selected,counts=loadoutCounts(wallet),stacked=!!(a?.stack||wallet.selectedStack);
    const loadout=Object.entries(counts).map(([id,n])=>WEAPONS[id].name+' ×'+n).join(' ＋ ');
    panel.querySelector('.armory-info').textContent = tab === 'rules' ? '正式关和自定义关的捕获数跨局累计。正式关通关还能另外领金币。'
      : tab === 'sell' ? '按原价的 25% 出售，零头自动凑成整币。已携带的份数会保留。'
      : tab === 'bag' ? stacked ? loadout+' · 共享 '+(a?a.rounds+' / '+a.capacity:stackedCapacity(counts))+' 发'+stackTimeText(counts)
        : first ? (a?'使用中：':'已携带：')+WEAPONS[first].name+(weaponUseMs(first)===null?'。可叠加持续武器，满两件后共享弹量加成 40%。':'。可叠加普通武器，满两件后共享弹量加成 40%，时长直接相加。')
        : '选一件武器带进关卡。普通武器可叠加普通武器，持续武器可叠加持续武器。满两件后共享弹量加成 40%，普通武器的时长直接相加。'
      : '持续武器可用到弹药耗尽。其他武器从入场开始计时，满弹达到 100 发可用 3 分钟，其余可用 1 分钟。';
    const plan=tab==='bag'&&a?weaponReturnPlan(wallet):null;
    bagReturn.hidden=!plan;
    if(plan){
      bagReturn.querySelector('span').textContent='取消后返还：'+describeReturn(plan)+'。余弹留到下次退同款时凑整。';
      bagReturn.querySelector('button').disabled=pending;
    }
    list.replaceChildren();dragonMeters.clear();
    if(tab==='sell'){renderSales();return;}
    if (tab === 'rules') {
      const bonus = document.createElement('div'); bonus.className = 'armory-rule';
      bonus.innerHTML = '<b>捕获奖励</b><span>每捕获 ' + CAPTURES_PER_COIN + ' 位访客</span><strong>+1 金币</strong><small>本轮 ' +
        (wallet.captureRemainder ?? 0) + ' / ' + CAPTURES_PER_COIN + '</small>';
      list.append(bonus);
      for (const [i, reward] of REWARDS.entries()) {
        const row = document.createElement('div'); row.className = 'armory-rule';
        const every = clearsNeeded(i);
        row.innerHTML = '<b>第 ' + (i + 1) + ' 关</b><span>每通关 ' + every + ' 次</span><strong>+' + reward + ' 金币</strong><small>' +
          (every > 1 ? '本轮 ' + wallet.wins[i] % every + ' / ' + every : '已通关 ' + wallet.wins[i] + ' 次') + '</small>';
        list.append(row);
      }
      return;
    }
    if(showForge&&tab==='bag'){
      renderForgeStock('dragon');updateDragonMeters();renderForgeStock('bow');renderForgeStock('chicken');renderForgeStock('rush');renderForgeStock('magnet');renderForgeStock('factory');renderForgeStock('capsule');
      renderForgeStock('rain');renderForgeStock('mirror');
    }
    for (const [id, w] of Object.entries(tab==='fusion'?FUSION_WEAPONS:WEAPONS)) {
      const stock = wallet.stock[id] || 0, selected = wallet.selected === id;
      const superWeapon=Object.hasOwn(SUPER_WEAPONS,id);
      const fusionWeapon=Object.hasOwn(FUSION_WEAPONS,id);
      if (tab === 'elite' && (!Object.hasOwn(ELITE_WEAPONS,id)||superWeapon||fusionWeapon)) continue;
      if (tab === 'super' && !superWeapon) continue;
      const duration=weaponUseMs(id);
      if (tab === 'lasting' && duration!==null) continue;
      const savedAmmo=wallet.returnAmmo?.[id]||0;
      if (tab === 'bag' && !stock && !counts[id] && !savedAmmo) continue;
      const row = document.createElement('article'); row.className = 'armory-card';
      row.style.setProperty('--weapon-color', w.color);
      row.innerHTML = '<span class="armory-glyph" aria-hidden="true">' + w.glyph + '</span><div><h3>' + w.name +
        '</h3><small>' + w.rounds + ' 发 · ' + (duration===null?'不限时':duration/60000+' 分钟') + '</small><p>' + w.note + '</p></div>';
      if(tab==='fusion'){
        const kind=duration!==null?'普通融合':['clockskiff','splithopper'].includes(id)?'移动持续融合':'固定持续融合';
        row.querySelector('small').prepend(kind+' · ');
      }
      if(tab==='bag'&&savedAmmo){
        const balance=document.createElement('small');
        balance.textContent='已存余弹 '+savedAmmo+' / '+w.rounds+' 发';
        row.querySelector('div').append(balance);
      }
      if(id==='academy'){
        const info=row.querySelector('div'),steps=document.createElement('ol');
        for(const tip of [
          '移动准星，看到光圈就开枪。外星人躲在墙后也能打中。',
          '再打中一个外星人。两个打中的地方会连成一条线，自动收走线旁的技能箱。',
          '再打中一个，武器就沿线找同伴。比如前两枪打中过假装成鸟的外星人，这次就有机会把线旁的假鸟也抓住。',
        ]){
          const step=document.createElement('li');step.textContent=tip;steps.append(step);
        }
        const miss=document.createElement('p');
        miss.textContent='打偏了？只用掉一发子弹，接着刚才那一步打就行。零失误关也一样。';
        info.append(steps,miss);
        const details=document.createElement('details'),title=document.createElement('summary');
        title.textContent='能多抓几个？用到了哪些武器？';details.append(title);
        const example=document.createElement('p');
        example.textContent='第二枪最多收 5 个箱子。收 0 箱，第三枪最多多抓 2 个。每多收 1 箱，就能再多抓 2 个。比如收了 2 箱，最多就能多抓 6 个。第三枪打中还会补回一点时间。';
        details.append(example);
        for(const [i,lesson] of LESSONS.entries()){
          const desc=document.createElement('p');
          desc.textContent=(i+1)+' · '+lesson.name+'　'+lesson.parts.map(key=>WEAPONS[key].name).join('、');
          details.append(desc);
        }
        info.append(details);
      }
      const action = document.createElement('button'); action.dataset.weapon = id;
      const buying = tab !== 'bag';
      action.textContent = buying ? countText(w.price) + ' 购买' : a?.id === id ? '使用中' : a?.stack?.[id]?'已叠加':(selected ? '取消携带' : '携带') + ' · ' + stock + ' 件';
      action.disabled = pending || (buying ? wallet.coins < w.price : !!a||!stock);
      action.setAttribute('aria-label', w.name + '，' + action.textContent);
      action.onclick = async () => {
        if (pending) return;
        pending = true;
        try {
          const ok = await change(buying ? {type:'buy', id} : {type:'select', id:selected ? null : id});
          notice.textContent = !ok ? '状态已更新，请重新选择。' : buying ? w.name + ' 已放入武器库。' : selected ? '已取消携带。' : '已选择' + w.name + '。';
        } catch { notice.textContent = '本机未能保存，请重试。'; }
        finally { pending = false; render(); }
      };
      const removeExtra=!a && (counts[id]||0)>(id===first?1:0);
      if(!buying&&(removeExtra||canStack(wallet,id))){
        const buttons=document.createElement('div');buttons.className='armory-actions';
        buttons.append(action);
        const addControl=(type,label)=>{
          const button=document.createElement('button');button.dataset[type]=id;button.textContent=label;
          button.setAttribute('aria-label',w.name+'，'+label);button.disabled=pending;
          button.onclick=async()=>{
            if(pending)return;pending=true;
            try{
              const ok=await change({type,first,id,token:a?.token});
              notice.textContent=ok?(type==='stack'?'已叠加一件。':'已移出一件。'):'库存或携带状态已更新，请重新选择。';
            }catch{notice.textContent='本机未能保存，请重试。';}
            finally{pending=false;render();}
          };
          buttons.append(button);
        };
        if(canStack(wallet,id)){
          const preview={...counts,[id]:(counts[id]||0)+1};
          addControl('stack','叠加 1 件 · 共 '+stackedCapacity(preview)+' 发'+stackTimeText(preview));
        }
        if(removeExtra)addControl('unstack','移出 1 件');
        row.append(buttons);
      }else row.append(action);
      list.append(row);
    }
    if (!list.children.length) {
      const empty = document.createElement('p'); empty.className = 'armory-empty'; empty.textContent = '武器库还是空的。通关赚到金币后，就能在商店购买第一件武器。'; list.append(empty);
    }
    for(const key of ['weapon','stack','unstack'])if(focusData?.[key])list.querySelector('[data-'+key+'="'+focusData[key]+'"]:not(:disabled)')?.focus();
  }
  async function change(action, valid = () => true, onCommit) {
    return navigator.locks.request(key, () => {
      const current = rawWallet();
      if (!valid()) return false;
      const upgraded=upgradeStoredWallet(current);
      const previous = current.active;
      const alreadyPaid = action.type === 'win' && Object.hasOwn(current.claims, action.runId);
      const value = action.type==='upgradeWallet'?upgraded:applyArmory(current, action);
      if (upgraded || (value && !alreadyPaid) || previous !== current.active) localStorage.setItem(key, JSON.stringify(current));
      wallet = current; render();
      if(value&&action.type==='win'&&!alreadyPaid)window.dispatchEvent(new Event('challenge-reward'));
      if(value && onCommit)onCommit(value);
      return value;
    });
  }
  async function activate() {
    if (!wallet.selected) return;
    await change({type:'activate', token:crypto.randomUUID()}, playing);
  }
  // One blast can capture several visitors before the next screen update.
  const queuedCaptures = new WeakSet();
  function creditCaptures(mission) {
    if (!mission.armoryRunId || !mission.rewardCaptures?.length || queuedCaptures.has(mission)) return;
    queuedCaptures.add(mission);
    queueMicrotask(() => {
      queuedCaptures.delete(mission);
      change({type:'captures', runId:mission.armoryRunId, ids:[...mission.rewardCaptures]})
        .then(receipt => {
          if (receipt?.coins && playing()) toast('捕获奖励　+' + countText(receipt.coins));
        })
        .catch(() => toast('捕获奖励待领取，打开武器商店可重试。'));
    });
  }
  function read() {
    try {
      wallet=rawWallet();
      if(upgradeStoredWallet(wallet))change({type:'upgradeWallet'}).catch(()=>{});
      render();
    } catch { notice.textContent = '本机存储暂时不可用。'; }
  }
  panel.querySelector('nav').onclick = e => {
    const next = e.target.closest('[data-tab]'); if (!next) return;
    tab = next.dataset.tab; notice.textContent = ''; render(); list.scrollTop = 0;
  };
  panel.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    if (e.key !== 'Tab') return;
    const buttons = [...panel.querySelectorAll('button:not(:disabled)')];
    const i = buttons.indexOf(document.activeElement);
    e.preventDefault(); e.stopPropagation(); buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
  };
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) read(); });
  setInterval(() => {
    refreshHud();
    if(!panel.hidden&&dragonMeters.size)updateDragonMeters();
    if (!expiring && wallet.active && !active()) {
      expiring = true;
      change({type:'expire'}).catch(() => {}).finally(() => { expiring = false; });
    }
  }, 250);
  read();
  return {
    wallet:readWallet,change, hasService:(runId,id)=>wallet.marketRuns?.[runId]?.includes(id)===true,
    panel, trigger, active, result, creditCaptures, open() { notice.textContent = ''; read(); },
    activate: () => activate().catch(() => toast('武器未能启用，请重试。')),
    fire: (token, valid) => change({type:'fire', token}, valid),
    reward: (level, runId, mission) => change({type:'win', level, runId,stats:mission&&{
      visitors:mission.found.length,boxes:mission.picked.length,hint:mission.hints,radar:mission.items.radar,heat:mission.items.thermal
    }}),
  };
}
