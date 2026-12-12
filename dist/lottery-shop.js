import {WEAPONS} from './armory-state.js';
import {WHEELS,LOTTERY_CURRENCIES,LOTTERY_EXCHANGE_RATE,EXPLORER_EXCHANGE_RATE,FRAGMENTS_NEEDED,FRAGMENT_PAYOUT} from './lottery.js';
import {PYRAMIDS,ROW_SIZES,GLASSES_CHANCE,chestCost,visibleHints} from './pyramids.js';

const colors=['#eed08a','#a6d5b6','#a0cbd7','#c6b7dd','#d9956b'];
const fmt=n=>n.toLocaleString('zh-CN');
const prizeName=p=>p.weapon?WEAPONS[p.item].name:LOTTERY_CURRENCIES[p.item];
const prizeText=p=>prizeName(p)+' ×'+p.amount;

function towerMessage(result){
  if(!result)return '';
  if(result.kind==='key')return '抽到钥匙！已登上第 '+(result.floor+1)+' 层。';
  if(result.kind==='restart')return '已回到第一层。';
  const reward=prizeText(result.prize)+(result.prize.weapon?' 已放入武器库。':' 已到账。');
  if(result.kind==='glasses')return '抽到真实眼镜！已登上第 '+(result.floor+1)+' 层。'+reward;
  if(result.kind==='summit')return '塔顶奖励　'+reward+(result.glasses?' 还找到一副真实眼镜，下次登塔可透视两层。':'');
  if(result.entryRefund)return reward+' 首层落空，退回 '+result.entryRefund+' 枚塔印币，已回到塔底。';
  return reward+' 回到第一层重新抽签。';
}

export function createLotteryShop(armory){
  const trigger=document.createElement('button');
  trigger.className='difficulty-overview';trigger.id='lotteryShopBtn';trigger.textContent='抽奖箱店';
  trigger.setAttribute('aria-haspopup','dialog');
  document.getElementById('customBtn').before(trigger);
  const panel=document.createElement('dialog');
  panel.id='lotteryShop';panel.setAttribute('aria-labelledby','lotteryTitle');
  panel.innerHTML=`<header><h2 id="lotteryTitle">抽奖箱店</h2><button data-close aria-label="关闭抽奖箱店">×</button></header>
    <div class="lottery-wallet"></div>
    <div class="lottery-exchange"><label><span data-currency-name></span> <input type="number" min="1" step="1" value="50" data-amount></label>
      <span data-rate></span><button data-exchange></button></div>
    <div class="lottery-tabs" role="group" aria-label="选择抽奖玩法"><button data-wheel="star">星彩转盘</button><button data-wheel="ingot">元宝转盘</button><button data-pyramid="firstTower">第一金字塔</button><button data-pyramid="secondTower">第二金字塔</button></div>
    <div class="lottery-play"><div class="lottery-rim" aria-hidden="true"><div class="lottery-disc"></div><i>✦</i></div>
      <div><ul class="lottery-prizes" aria-label="奖品和概率"></ul><button data-spin></button></div></div>
    <section class="pyramid-play" hidden>
      <h3 data-summit></h3><p data-tower-rules></p>
      <aside class="pyramid-sight" aria-label="真实眼镜透视" hidden><strong></strong><ul></ul></aside>
      <div class="pyramid-board" aria-label="从底层到塔顶的宝箱"></div>
      <p data-floor-reward></p><button data-new-climb hidden>再登一次</button>
    </section>
    <p class="lottery-status" role="status"></p>
    <footer><strong data-shards></strong><button data-redeem>${FRAGMENTS_NEEDED} 碎片兑换 ${fmt(FRAGMENT_PAYOUT)} 金币</button></footer>`;
  document.body.append(panel);
  const el=selector=>panel.querySelector(selector);
  const disc=el('.lottery-disc'),legend=el('.lottery-prizes'),status=el('.lottery-status');
  let active='star',busy=false,rotation=0,animation=null,centers=[];

  function renderTower(wallet,tower){
    const run=wallet.pyramids?.[active],floor=run?.picks.length??0,cost=chestCost(tower,run);
    el('[data-summit]').textContent='塔顶奖励 · '+prizeText(tower.prizes[4]);
    const fee=tower.cost+' '+LOTTERY_CURRENCIES[tower.currency];
    const price=tower.perChest?'每抽 '+fee+'。':'每次入塔收 '+fee+'。第一层只抽到普通宝物时退回 '+tower.firstFloorRefund+' 枚。往上开箱免费。';
    el('[data-tower-rules]').textContent=price+' 每层选一箱。拿到钥匙或真实眼镜都能上楼，只抽到普通宝物就带着奖励回到底层。每层有 '+(GLASSES_CHANCE*100)+'% 的机会在宝物箱里藏一副眼镜，可看透接下来两层的钥匙和各一件宝物。';
    const board=el('.pyramid-board'),rows=[],readings=[];
    for(let f=4;f>=0;f--){
      const hint=visibleHints(run,f);
      if(hint){
        const entry=document.createElement('li');
        entry.textContent='第 '+(f+1)+' 层　'+(hint.key+1)+' 号是钥匙，'+(hint.treasure+1)+' 号藏有 '+prizeText(tower.prizes[f])+'。';
        readings.unshift(entry);
      }
      const row=document.createElement('div');row.className='pyramid-row';
      row.setAttribute('role','group');row.setAttribute('aria-label','第 '+(f+1)+' 层');
      const label=document.createElement('small');label.textContent=(f+1)+' 层';row.append(label);
      for(let slot=0;slot<ROW_SIZES[f];slot++){
        const b=document.createElement('button'),picked=run?.picks[f]===slot;
        b.type='button';b.className='pyramid-chest';b.classList.toggle('picked',picked);
        b.classList.toggle('unlocked',f===floor);b.classList.toggle('summit',f===4);
        let mark='';
        if(hint?.key===slot){mark='钥匙';b.classList.add('sight-key');}
        if(hint?.treasure===slot){mark='宝物';b.classList.add('sight-treasure');}
        const opened=run?.layout?.glasses[f]===slot?'眼镜':'钥匙';
        b.textContent=picked?(f===4?'已领':opened):(mark||(f===4?'领取':String(slot+1)));
        const name=f===4?'领取塔顶奖励':'第 '+(f+1)+' 层第 '+(slot+1)+' 个箱子';
        b.setAttribute('aria-label',mark?name+'，'+(mark==='钥匙'?mark:prizeText(tower.prizes[f])):name);
        b.disabled=busy||f!==floor||(wallet[tower.currency]??0)<cost;
        b.onclick=()=>transact({type:'openPyramidChest',tower:active,round:run?.round??1,floor:f,slot});
        row.append(b);
      }
      rows.push(row);
    }
    board.replaceChildren(...rows);
    const sight=el('.pyramid-sight');
    sight.hidden=!run?.sightLeft;
    if(!sight.hidden){
      sight.querySelector('strong').textContent='真实眼镜 · 剩余 '+run.sightLeft+' 层透视';
      if(readings.length<run.sightLeft){
        const carry=document.createElement('li');
        carry.textContent='余下 '+(run.sightLeft-readings.length)+' 层透视留到下次挑战这座塔。';
        readings.push(carry);
      }
      sight.querySelector('ul').replaceChildren(...readings);
    }
    let instruction='本轮塔顶奖励已领取。';
    if(floor===4)instruction='第五层已解锁，点塔顶宝箱直接领取。';
    else if(floor<4){
      let payment='本抽免费';
      if(cost)payment=(tower.perChest?'本抽 ':'入塔 ')+fee;
      if((wallet[tower.currency]??0)<cost)payment+='（余额不足）';
      instruction='第 '+(floor+1)+' 层 · '+payment+' · '+ROW_SIZES[floor]+' 箱中有 1 把钥匙，其余为 '+prizeText(tower.prizes[floor])+'。';
    }
    el('[data-floor-reward]').textContent=instruction;
    const restart=el('[data-new-climb]');restart.hidden=floor!==5;restart.disabled=busy;
    restart.onclick=()=>transact({type:'restartPyramid',tower:active,round:run?.round});
  }

  function renderControls(){
    const wallet=armory.wallet(),wheel=WHEELS[active],tower=PYRAMIDS[active],amount=el('[data-amount]').valueAsNumber;
    const rate=tower?EXPLORER_EXCHANGE_RATE:LOTTERY_EXCHANGE_RATE;
    const cost=amount*rate,valid=Number.isSafeInteger(amount)&&amount>0&&Number.isSafeInteger(cost);
    const currencies=tower?['coins','explorerCoins','towerCoins']:['coins','lotteryCoins','ingots','starCoins'];
    el('.lottery-wallet').textContent=currencies.map(k=>LOTTERY_CURRENCIES[k]+' '+fmt(wallet[k]??0)).join('　');
    el('.lottery-exchange').hidden=active==='secondTower';
    const currency=tower?'探宝币':'星彩币';
    el('[data-currency-name]').textContent='兑换'+currency;
    el('[data-rate]').textContent=rate+' 金币换 1 枚';
    el('[data-shards]').textContent='持有碎片 '+fmt(wallet.fragments??0);
    el('[data-exchange]').textContent=valid?'用 '+fmt(cost)+' 金币兑换':'兑换'+currency;
    el('[data-exchange]').disabled=busy||!valid||wallet.coins<cost;
    el('.lottery-play').hidden=!!tower;el('.pyramid-play').hidden=!tower;
    if(tower)renderTower(wallet,tower);
    else{
      el('[data-spin]').textContent=wheel.cost+' '+LOTTERY_CURRENCIES[wheel.currency]+' · 抽一次';
      el('[data-spin]').disabled=busy||(wallet[wheel.currency]??0)<wheel.cost;
    }
    el('[data-redeem]').disabled=busy||(wallet.fragments??0)<FRAGMENTS_NEEDED;
    for(const tab of panel.querySelectorAll('.lottery-tabs button')){
      tab.setAttribute('aria-pressed',String((tab.dataset.wheel||tab.dataset.pyramid)===active));tab.disabled=busy;
    }
  }

  function showGame(id){
    if(!!PYRAMIDS[active]!==!!PYRAMIDS[id])el('[data-amount]').value=PYRAMIDS[id]?1:50;
    active=id;centers=[];disc.replaceChildren();legend.replaceChildren();
    if(PYRAMIDS[id]){
      status.textContent=towerMessage(armory.wallet().pyramids?.[id]?.last);
      renderControls();return;
    }
    const wheel=WHEELS[id],stops=[];
    let percent=0;
    for(const [i,p] of wheel.prizes.entries()){
      const center=(percent+p.chance/2)*3.6,color=colors[i];
      centers.push(center);stops.push(color+' '+percent+'% '+(percent+p.chance)+'%');percent+=p.chance;
      if(p.chance>=5){
        const mark=document.createElement('b'),angle=center*Math.PI/180;
        mark.textContent=p.glyph;mark.style.left=(50+35*Math.sin(angle))+'%';mark.style.top=(50-35*Math.cos(angle))+'%';disc.append(mark);
      }
      const row=document.createElement('li'),label=document.createElement('span'),odds=document.createElement('strong');
      row.style.setProperty('--prize-color',color);label.textContent=prizeName(p)+' ×'+p.amount;
      odds.textContent=p.chance+'%';row.append(label,odds);legend.append(row);
    }
    disc.style.background='conic-gradient('+stops.join(',')+')';
    const index=armory.wallet().lastDraws?.[id],last=wheel.prizes[index];
    rotation=last?(360-centers[index])%360:0;disc.style.transform='rotate('+rotation+'deg)';
    status.textContent=last?'上次抽中 '+prizeName(last)+' ×'+last.amount:'';
    renderControls();
  }

  async function transact(action){
    if(busy)return;
    busy=true;renderControls();
    try{
      const result=await armory.change(action);
      if(!result){status.textContent='余额或进度已变化，请查看当前状态。';return;}
      if(action.type==='openPyramidChest'||action.type==='restartPyramid')status.textContent=towerMessage(result);
      else if(action.type==='spinWheel'){
        const prize=WHEELS[active].prizes[result.index],stop=(360-centers[result.index])%360;
        if(panel.open&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          status.textContent='转盘转动中…';
          const end=rotation+1080+(stop-rotation+360)%360;
          animation=disc.animate([{transform:'rotate('+rotation+'deg)'},{transform:'rotate('+end+'deg)'}],{duration:1550,easing:'cubic-bezier(.15,.62,.15,1)'});
          await animation.finished.catch(()=>{});animation=null;
        }
        rotation=stop;disc.style.transform='rotate('+stop+'deg)';
        status.textContent='抽中 '+prizeName(prize)+' ×'+prize.amount+(prize.weapon?'，已放入武器库。':'，已到账。');
      }else if(action.type==='exchangeExplorerCoins')status.textContent='已兑换 '+fmt(action.amount)+' 枚探宝币。';
      else if(action.type==='exchangeLotteryCoins')status.textContent='已兑换 '+fmt(action.amount)+' 枚星彩币。';
      else status.textContent='已用 '+FRAGMENTS_NEEDED+' 碎片兑换 '+fmt(FRAGMENT_PAYOUT)+' 金币。';
    }catch{status.textContent='无法读取或保存抽奖箱店，请重新打开查看余额。';}
    finally{busy=false;renderControls();}
  }
  trigger.onclick=()=>{showGame(active);panel.showModal();};
  el('[data-close]').onclick=()=>panel.close();
  panel.onclose=()=>animation?.cancel();
  panel.onkeydown=e=>e.stopPropagation();
  for(const tab of panel.querySelectorAll('.lottery-tabs button'))tab.onclick=()=>showGame(tab.dataset.wheel||tab.dataset.pyramid);
  el('[data-amount]').oninput=renderControls;
  el('[data-exchange]').onclick=()=>transact({type:active==='firstTower'?'exchangeExplorerCoins':'exchangeLotteryCoins',amount:el('[data-amount]').valueAsNumber});
  el('[data-spin]').onclick=()=>transact({type:'spinWheel',wheel:active});
  el('[data-redeem]').onclick=()=>transact({type:'redeemFragments'});
  window.addEventListener('storage',e=>{if(panel.open&&!busy&&(e.key===null||e.key==='alien-hideout-armory-v1'))showGame(active);});
}
