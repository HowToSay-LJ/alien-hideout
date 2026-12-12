import {ringInfo,ringLink,ringSave,ringKey,ringReceipt,ringRandom,ringInstructions} from './ring-state.js';
import {readRingWallet,ringChange} from './ring-store.js';
import {restoreSkillProgress,skillBudget} from './ring-powers.js';
import {itemIcon} from './ring-art.js';
import {WALLET} from './save-store.js';

const $=id=>document.getElementById(id);
const num=i=>String(i).padStart(2,'0'), hex=c=>'#'+c.toString(16).padStart(6,'0');
const points=[[68,110],[202,65],[336,110],[468,65],[602,110],[602,240],[468,285],[336,240],[202,285],[68,240]];
const segments=['C115 110 155 65 202 65','C248 65 292 110 336 110','C380 110 420 65 468 65','C516 65 554 110 602 110',
 'C700 110 700 240 602 240','C554 240 516 285 468 285','C420 285 380 240 336 240','C290 240 248 285 202 285','C155 285 115 240 68 240'];
const styleKey='alien-hideout:ring-style';
let viewStyle=(localStorage.getItem(styleKey)??localStorage.getItem('alien-hideout-play-style'))==='walk'?'walk':'observer';
let selection=null,levels=[],loading=false,refreshAgain=false;
function drawRoute(cleared){
  const rng=ringRandom(5780);
  const stars=Array.from({length:98},(_,i)=>{
    const x=Math.round(rng()*700),y=Math.round(rng()*360),r=.35+rng()*1.25;
    return i%9===0?'<path d="M'+x+' '+y+'l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="#a7d6d2" opacity=".55"/>':
      '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#b9dfda" opacity="'+(.18+.58*rng())+'"/>';
  }).join('');
  const paths=segments.map((d,i)=>'<path d="M'+points[i].join(' ')+' '+d+'" fill="none" stroke="'+(i<cleared?'#c7ee66':'#668990')+'" stroke-width="2.2" stroke-linecap="round" '+(i<cleared?'':'stroke-dasharray="2 7"')+'/>').join('');
  $('route').innerHTML=stars+paths;
}
// A miniature panorama in the colours of the selected map.
function panorama(s){
  const rand=ringRandom(s.layout),{sky,accent,ground}=s.theme;
  const dunes=(y,rough)=>Array.from({length:14},(_,i)=>(i*30-8)+','+(y-Math.floor(rand()*rough))).join(' ')+' 390,150 -8,150';
  const peaks=dunes(94,47),banks=dunes(111,32);
  const trees=Array.from({length:13},(_,i)=>{
    const x=rand()*390,y=96+rand()*36,h=12+rand()*34;
    return '<path d="M'+x+' '+y+'l-'+h*.36+' 0 '+h*.36+' -'+h+' '+h*.36+' '+h+'Z" opacity="'+(.3+rand()*.55)+'"/>';
  }).join('');
  return `<svg viewBox="0 0 380 145" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="vista">
    <rect width="380" height="145" fill="${hex(sky)}"/>
    <circle cx="287" cy="49" r="34" fill="#fff2c2"/><circle cx="287" cy="49" r="42" fill="none" stroke="#fffcde" opacity=".75"/>
    <g transform="rotate(-12 287 49)" fill="none" stroke="#fffde5" stroke-width="2"><path d="M253 42C184 49 247 62 287 60S386 48 320 42"/></g>
    <g fill="${hex(accent)}"><polygon points="${peaks}" opacity=".4"/><polygon points="${banks}" opacity=".78"/>${trees}</g>
    <path d="M0 109Q80 86 172 122T380 98V145H0" fill="${hex(ground)}"/>
    <g transform="translate(221 101) rotate(-12)">
     <path d="M-10 -21L-16 -37M10 -20L15 -35" stroke="#234640" stroke-width="3" stroke-linecap="round"/>
     <g fill="#d9fa6a" stroke="#234640" stroke-width="2"><circle cx="-16" cy="-37" r="4"/><circle cx="15" cy="-35" r="4"/>
     <path d="M-21 31C-22 9-33 4-29 -13C-25 -36 25 -36 29 -13C33 4 22 9 21 31Z"/></g>
     <g fill="#153d39"><ellipse cx="-12" cy="-5" rx="6" ry="8"/><ellipse cx="12" cy="-5" rx="6" ry="8"/></g>
     <g fill="white"><circle cx="-13" cy="-8" r="2"/><circle cx="11" cy="-8" r="2"/></g>
     <path d="M-4 6Q0 10 4 6" fill="none" stroke="#153d39" stroke-width="2" stroke-linecap="round"/>
    </g>
    <path d="M0 117Q90 141 174 125T380 118V145H0Z" fill="${hex(accent)}"/>
    <path d="M0 131Q80 111 190 133T380 120V145H0Z" fill="#17393c"/>
    <g fill="#f4ffbd"><path d="M174 56l2 7 6 2-6 2-2 7-2-7-6-2 6-2zm86 26 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/></g>
   </svg>`;
}
function choose(s){
  selection=s.id;
  for(const btn of $('levels').children)btn.setAttribute('aria-pressed',String(btn.dataset.id===s.id));
  const {stage:i,need,tool,done,blocked,guarded}=s;
  const lastRun=ringSave(s.id)?.run;
  const budget=skillBudget(s,lastRun?.status==='lost'?undefined:lastRun);
  const ready=savedCount(s),allOrdinary=blocked&&ready===s.count-guarded;
  const message=blocked?itemIcon(need)+'先过第 '+(i-1)+' 关拿到<b>'+need.name+'</b>。'+(s.kind===7?'没有它，看不见通往温室的门。':ringInstructions(s)):
    (need?itemIcon(need)+'<b>'+need.name+(need.skill?' · 主动必用 · '+(done?budget.limit+' 次':budget.left+'/'+budget.limit+' 次'):'已生效')+'</b> ':'')+ringInstructions(s);
  const reward=tool?tool.name:'随机大奖',power=tool?.skill;
  const flag=done?'已通关':blocked?'可先探索':'可通关';
  $('detail').innerHTML=`<div class="preview">${panorama(s)}<span class="tag">第 ${num(i)} 关</span></div>
    <div class="details">
     <div class="title"><h2>${s.theme.name}</h2><span class="${blocked?'wait':'ready'}">${flag}</span></div>
     <div class="stats">${s.floors} 层 <em>·</em> 普通访客 ${s.count-guarded} <em>·</em> 特殊访客 ${guarded}</div>
     <div class="stats time">限时 ${s.seconds} 秒 <em>·</em> 平均每位 ${Math.round(s.seconds/s.count)} 秒 <em>·</em> ${s.hints} 次提示</div>
     <p class="desc">${message}${need?.skill&&!blocked?' 空放也扣次数，耗尽时还有访客未现身就会失败。':''}</p>
     <div class="prize"><span>${done?'已领':'首通'}</span> +${s.coins} 金币 <em>·</em> ${itemIcon(tool)}${reward}
      ${power?'<div class="power-award">下关必用 · F '+power.name+'<small>'+power.effect+'。</small></div>':''}</div>
     <div class="saved">已发现 ${ready} / ${s.count} <span>${done?'重玩不重复发奖':allOrdinary?'普通访客已找齐':'进度自动保存'}</span></div>
     <div class="views" role="group" aria-label="游戏视角">
      <button data-view="observer" aria-pressed="${viewStyle==='observer'}">定点狙击</button>
      <button data-view="walk" aria-pressed="${viewStyle==='walk'}">第一人称探索</button>
     </div>
     <a class="enter" href="${ringLink(s.id)}">${done?'重玩':allOrdinary?'查看':ready?'继续':blocked?'提前探索':'进入'}第 ${i} 关 <span>↗</span></a>
     ${blocked?'<a class="previous" href="'+ringLink(levels[i-2].id)+'">去第 '+(i-1)+' 关拿'+need.name+' →</a>':''}
    </div>`;
  const views=$('detail').querySelectorAll('[data-view]');
  for(const button of views)button.onclick=()=>{
    viewStyle=button.dataset.view;
    localStorage.setItem(styleKey,viewStyle);
    for(const b of views)b.setAttribute('aria-pressed',String(b===button));
  };
}
function savedCount(s){
  if(s.done)return s.count;
  const save=ringSave(s.id);
  return save?.run.status==='lost'||save?.blocked?save.banked?.length??0:save?.run.found.length??0;
}
function draw(w){
  const {rings}=w;
  levels=rings.levels.map(l=>ringInfo(rings,l.id));
  $('balance').textContent=(w.coins+(w.saleQuarters??0)/4).toLocaleString('zh-CN')+' 金币';
  $('round').textContent='第 '+num(rings.round)+' 轮　/　独立挑战';
  $('score').textContent=rings.cleared+' / 10';
  const list=levels.filter(s=>s.done&&s.tool?.skill);
  $('powers').innerHTML=list.length?'<strong>已获得的主动技能</strong>'+list.map(s=>'<span title="'+s.tool.skill.effect+'"><b>'+(s.stage+1)+' 关</b> '+s.tool.name+'</span>').join(''):'<strong>主动技能</strong><span>通关获得道具，下一关对准藏点按 F 使用</span>';
  $('progress').innerHTML=levels.map(s=>'<i class="'+(s.done?'done':'')+'"></i>').join('');
  $('receipt').hidden=!rings.last;
  if(rings.last)$('receipt').textContent='✓ '+ringReceipt(rings.last);
  drawRoute(rings.cleared);
  const keepFocus=$('levels').contains(document.activeElement);
  $('levels').replaceChildren();
  for(const s of levels){
    const [x,y]=points[s.stage-1],btn=document.createElement('button');
    btn.type='button';btn.className='planet '+(s.done?'done':s.blocked?'later':'next');
    btn.style.left=x/7+'%';btn.style.top=y/3.6+'%';btn.style.setProperty('--tone',hex(s.theme.accent));
    btn.dataset.id=s.id;
    const status=s.done?'已通关':s.blocked?'可提前探索，缺少'+s.need.name:'可通关';
    btn.setAttribute('aria-label','第 '+s.stage+' 关 '+s.theme.name+'，'+status);
    btn.innerHTML='<span class="orb">'+num(s.stage)+'<i>'+(s.done?'✓':s.blocked?'◇':'✦')+'</i></span><span class="name">'+s.theme.name.replace(/^.*·/,'')+'</span>';
    btn.onclick=()=>choose(s);
    $('levels').append(btn);
  }
  choose(levels.find(s=>s.id===selection)??levels[rings.cleared]);
  if(keepFocus)$('levels').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
}
async function refresh(){
  if(loading){refreshAgain=true;return;}
  loading=true;
  try{
    if(!readRingWallet().rings)await ringChange({type:'openRings'});
    const chain=readRingWallet().rings;
    const current=chain.levels[chain.cleared],checkpoint=ringSave(current.id);
    if(checkpoint&&!checkpoint.blocked&&checkpoint.run.status==='won'){
      const run=restoreSkillProgress(ringInfo(chain,current.id),checkpoint);
      const receipt=await ringChange({type:'winRing',id:current.id,found:run.found,ringCasts:run.ringCasts});
      if(receipt)localStorage.removeItem(ringKey(current.id));
    }
    draw(readRingWallet());
  }catch(error){
    $('detail').textContent='暂时无法读取套环关。请检查浏览器存储空间，再刷新页面。';
    console.error(error);
  }finally{
    loading=false;
    if(refreshAgain){refreshAgain=false;refresh();}
  }
}
window.addEventListener('storage',e=>{
  if(!e.key||e.key===WALLET||e.key.startsWith('alien-hideout:ring-run:'))refresh();
});
window.addEventListener('pageshow',e=>{if(e.persisted){selection=null;refresh();}});
refresh();
