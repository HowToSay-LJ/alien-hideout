import {itemIcon} from './ring-art.js';

// Active tools are obtained from the preceding stage. Each cast affects exactly one hiding spot.
const skills={
  2:['显形','蓝色隐形台','照亮隐形台，显出藏在上面的访客','隐形访客现身了！'],
  5:['唤灵','发绿光的物件','让附身访客从发光物件中跳出来','附身访客跳出来了！'],
  6:['照影','脚印尽头的黑影','沿着脚印找黑影，用灯照出访客','影子里的访客现身了！'],
  8:['唤潮','潮汐池','按水晶数量从少到多，逐池吹响海螺','海螺响了，潜水访客浮上来了！'],
  9:['破幻','花纹不同的镜子','对每组三面镜子中花纹不同的那面破幻','幻象散开了，镜中访客现身了！']
};
export function ringSkill(kind){
  const spec=skills[kind];if(!spec)return null;
  const [name,site,effect,success]=spec;return {name,site,effect,success};
}
export function castCount(stage,casts){
  if(!stage.need?.skill)return 0;
  let n=0;
  for(let i=stage.count-stage.guarded;i<stage.count;i++)if(casts?.[i]===stage.need.id)n++;
  return n;
}
export function skillBudget(stage,run={}){
  if(!stage.need?.skill||stage.blocked)return {limit:0,left:0,hidden:0};
  const limit=8+stage.guarded*4;
  const done=castCount(stage,run.ringCasts);
  const misses=Number.isSafeInteger(run.ringMisses)?Math.max(0,run.ringMisses):0;
  return {limit,hidden:stage.guarded-done,left:Math.max(0,limit-done-misses)};
}
// Count successes by unique reveal and every unsuccessful cast as a miss.
// Resolve after the cast so the very last use can reveal the final hidden visitor.
export function finishRingCast(stage,run,result){
  if(!result.revealed)run.ringMisses=(run.ringMisses??0)+1;
  const {left,hidden}=skillBudget(stage,run);
  if(left===0&&hidden>0){
    run.status='lost';run.reason='ringSkill';
  }
  return {...result,spent:true,text:result.text+' 剩余 '+left+' 次。'};
}
export function castsComplete(stage,casts){
  return !stage.need?.skill||(!stage.blocked&&castCount(stage,casts)===stage.guarded);
}
export function restoreSkillProgress(stage,save){
  const run=save.run;
  if(save.toolRules===1)return run;
  // Keep special visitors already collected in v4. Uncollected ones still require a cast.
  const migrated={...run};delete migrated.ringPowers;
  if(stage.need?.skill&&!stage.blocked&&!save.blocked){
    migrated.ringCasts={};
    for(const id of run.found)if(id>=stage.count-stage.guarded&&id<stage.count)migrated.ringCasts[id]=stage.need.id;
    delete migrated.ringReveals;
  }
  return migrated;
}

export function installRingSkill(stage,trigger){
  const {need,blocked}=stage,skill=need?.skill;
  if(!skill)return null;
  const tray=document.createElement('div');tray.className='ring-powers';
  const btn=document.createElement('button');btn.type='button';btn.id='ringSkill';
  btn.innerHTML='<kbd>F</kbd>'+itemIcon(need)+'<span></span><b></b>';
  const label=btn.querySelector('span'),count=btn.querySelector('b');
  btn.title=blocked?'先完成第 '+(stage.stage-1)+' 关获得'+need.name:'按 F 或点此立即向准星释放，空放也扣 1 次。';
  const pick=document.createElement('button');pick.id='pickRingSkill';pick.type='button';
  pick.title='点选后点击场景释放，点空也会扣 1 次。按 Esc 取消选点。';
  tray.append(btn,pick);document.getElementById('playHud').append(tray);
  let armed=false;
  function select(on){
    armed=!!on&&!btn.disabled;
    pick.setAttribute('aria-pressed',String(armed));
    pick.classList.toggle('running',armed);
    pick.textContent=armed?'取消选点':'点选';
    document.body.classList.toggle('ring-casting',armed);
    label.textContent=blocked?'缺少'+need.name:need.name+' · '+skill.name;
  }
  function update(run){
    const {left,limit,hidden}=skillBudget(stage,run);
    btn.disabled=blocked||run.status!=='active'||!hidden||!left;
    pick.hidden=btn.disabled;
    btn.classList.toggle('low',!btn.disabled&&left<=hidden+1);
    count.textContent=blocked?'第 '+(stage.stage-1)+' 关':!hidden?'已全部现身':'剩 '+left+' / '+limit+' 次';
    if(btn.disabled)select(false);
  }
  select(false);
  btn.onclick=()=>trigger(true);
  pick.onclick=()=>trigger(false);
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,[contenteditable=true]'))return;
    if(document.getElementById('playHud').hidden)return;
    if(armed&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();select(false);return;}
    if(e.code==='KeyF'||e.key?.toLowerCase()==='f'){e.preventDefault();trigger(true);}
  },true);
  return {select,update,get armed(){return armed;}};
}
