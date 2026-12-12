import {BOARD,ringInfo,ringKey,ringLink,ringReceipt,ringSave,ringResume,saveRingRun} from './ring-state.js';
import {castCount,castsComplete,skillBudget} from './ring-powers.js';
import {itemIcon} from './ring-art.js';
import {stageNote} from './ring-world.js';

const ui=id=>document.getElementById(id);
export function createRingPlay(stage){
  const {id,stage:index,need,blocked,tool}=stage;
  const task=stageNote(stage);
  let paid=stage.done,process=null,leave=false;
  const cleanup=()=>{try{localStorage.removeItem(ringKey(id));}catch{}};
  const nextURL=armory=>{
    const current=armory.wallet().rings;
    if(!current||current.round!==stage.round||stage.done)return BOARD;
    const next=blocked?current.levels[index-2]:current.levels[index];
    return next?ringLink(next.id):BOARD;
  };
  function install(armory,getRun,exitRoom){
    document.body.classList.add('ring-play');
    document.title='套环关 '+index+' · '+stage.theme.name+' · 隐星行动';
    ui('homePanel').querySelector('.eyebrow').textContent='套环关　/　第 '+stage.round+' 轮　·　'+index+' / 10';
    ui('homePanel').querySelector('.intro').textContent=task;
    if(need?.skill&&!blocked){
      const p=document.createElement('div');p.className='ring-ready';
      p.textContent='必用技能 · '+need.name+'「'+need.skill.name+'」　每局 '+skillBudget(stage).limit+' 次。按 F 或点道具立即释放。空放也会扣 1 次。';
      ui('homePanel').querySelector('.intro').after(p);
    }
    ui('homePanel').querySelector('.home-tags').textContent=stage.floors+' 层 · '+stage.count+' 位访客 · '+
      (stage.done?'已领取奖励，重玩不重复发放':'通关 +'+stage.coins+' 金币 · '+(tool?'获得'+tool.name:'随机大奖'));
    for(const key of ['backToMap','mapMenuBtn','practiceExitBtn']){
      const el=ui(key);el.textContent='返回套环关';el.setAttribute('aria-label','返回套环关');el.title='保留本关进度，返回套环关';
    }
    ui('abandonBtn').hidden=true;
    for(const id of ['abilityBtn','difficultyBtn','supplyLegend','toolBreakdown'])ui(id).hidden=true;
    for(const skill of ['radar','thermal','swarm','missile','drone','bomb','nuke','machine','turret','gravity']){
      const button=ui(skill+'Btn');
      button.hidden=true;button.disabled=true;
    }
    ui('supplyCount').textContent='范围技能已禁用 · H 提示单个访客';
    const help=ui('helpModal'),title=ui('helpTitle');
    title.textContent='套环关玩法';
    help.replaceChildren(help.querySelector('.modal-close'),title);
    const lines=[task,'十关都能提前进入。缺少道具时，先找到的普通访客会一直保留。通关奖励只发一次。带有「主动」标记的道具必须亲自使用，每次只让一位访客现身。',
      '按 F 或点道具立即向准星释放。也可先按「点选」，再点场景释放。空放、重复使用、选错藏点或顺序，每次都扣 1 次。次数用完时还有特殊访客未现身，本关立即失败。重试可补满次数。',
      '按 H 提示一位访客，按 Q / E 切换楼层。点击访客，滚轮缩放，右键看细节。第一人称下可以用 WASD 移动。',
      '套环关禁用范围技能。通过第十关会获得随机大奖，随后刷新十关和本轮道具。'];
    for(const line of lines){const p=document.createElement('p');p.textContent=line;help.append(p);}
    const marker=document.createElement('div');marker.className='ring-task';
    marker.textContent=blocked?'尚缺'+need.name+' · 第 '+(index-1)+' 关获得':need?need.name+' · '+stage.floors+'F '+need.site:'找齐访客 · 获得'+tool.name;
    marker.insertAdjacentHTML('afterbegin',itemIcon(need??tool));
    if(blocked)marker.classList.add('missing');
    ui('missionName').after(marker);
    const exit=document.createElement('button');
    exit.id='leaveRingRoom';exit.hidden=true;exit.textContent='← 返回原地图  B';
    exit.onclick=exitRoom;ui('playHud').append(exit);
    window.addEventListener('keydown',e=>{
      if(e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!exit.hidden){
        e.preventDefault();exitRoom();
      }
    });
    ui('nextBtn').addEventListener('click',async e=>{
      const run=getRun();
      if(run.status!=='won'&&run.status!=='waiting')return;
      e.stopImmediatePropagation();
      if(leave)return;leave=true;
      try{if(process)await process;location.assign(!blocked&&!paid?BOARD:nextURL(armory));}
      finally{leave=false;}
    },true);
    // A completed checkpoint is settled on the board after an interrupted page load.
    window.addEventListener('pageshow',event=>{
      if(!event.persisted)return;
      const current=ringInfo(armory.wallet().rings,id);
      if(!current||current.done!==stage.done||current.blocked!==blocked)location.replace(current?ringLink(id):BOARD);
    });
  }
  function settle(armory,run){
    armory.result.hidden=true;
    if(run.status!=='won'){
      if(run.reason==='ringSkill'){
        const {hidden}=skillBudget(stage,run);
        ui('resultEyebrow').textContent='套环关 · 第 '+index+' 关';
        ui('resultIcon').textContent='×';
        ui('winTitle').textContent=need.name+'次数用完了';
        ui('winText').textContent='还有 '+hidden+' 位'+need.visitor+'没有现身，本关失败。重新挑战可补满 '+skillBudget(stage).limit+' 次技能。';
      }else ui('winText').textContent='还有 '+(stage.count-run.found.length)+' 位访客。重试会补满时间、弹药、提示和技能次数。';
      ui('nextBtn').textContent='重新挑战本关';
      return;
    }
    ui('resultEyebrow').textContent='套环关　/　'+index+' · 共 10 关';
    if(blocked){
      run.status='waiting';
      ui('winModal').classList.remove('failed');
      ui('resultIcon').textContent='◇';ui('winTitle').textContent='普通访客已找齐';
      ui('winText').textContent='已保留 '+run.found.length+' 位访客。先通过第 '+(index-1)+' 关拿到'+need.name+'，回来就能找剩下的 '+stage.guarded+' 位'+need.visitor+'。';
      ui('nextBtn').textContent='前往第 '+(index-1)+' 关';
      return;
    }
    if(stage.done){
      ui('winText').textContent='这一关的奖励已经领过了。';
      ui('nextBtn').textContent='返回套环关';return;
    }
    ui('winTitle').textContent=tool?'第 '+index+' 关完成！':'十关全部完成！';
    ui('winText').textContent=tool?.skill?'获得'+tool.name+'，解锁主动技能「'+tool.skill.name+'」。下一关对准'+tool.skill.site+'按 F，'+tool.skill.effect+'。':
      tool?'下一关带上'+tool.name+'，就能'+tool.effect+'。':'本轮的道具已集齐，新一轮的场景和访客已经准备好了。';
    ui('nextBtn').textContent=tool?'进入第 '+(index+1)+' 关':'查看下一轮';
    armory.result.hidden=false;armory.result.textContent='正在保存奖励…';
    const next=ui('nextBtn');next.disabled=true;
    process=armory.change({type:'winRing',id,found:[...run.found],ringCasts:run.ringCasts}).then(result=>{
      const chain=armory.wallet().rings;
      const receipt=result||(chain?.last?.id===id?chain.last:null);
      paid=!!receipt||chain?.round!==stage.round||chain.cleared>=index;
      if(paid)cleanup();
      armory.result.textContent=receipt?ringReceipt(receipt):paid?'本关奖励已经发放。':'返回套环关继续结算。';
      if(receipt&&tool)armory.result.insertAdjacentHTML('afterbegin',itemIcon(tool));
    }).catch(()=>{armory.result.textContent='通关记录已保留，返回套环关时会重新结算。';})
      .finally(()=>{next.disabled=false;});
  }
  return {
    install,settle,task,
    update(world,run){
      const room=world.ringRoom,inside=!!room&&room.index===run.floor;
      ui('leaveRingRoom').hidden=!inside;
      ui('missionName').textContent=inside?room.name:stage.theme.name;
      const note=ui('supplyCount');
      if(need?.skill&&!blocked){
        const {left,hidden}=skillBudget(stage,run);
        note.textContent=castsComplete(stage,run.ringCasts)?'本关特殊访客已全部现身，找到它们就能收集。':
          left<=hidden?'还剩 '+left+' 次，另有 '+hidden+' 位未现身。空放也扣次数！':
          '已现身 '+castCount(stage,run.ringCasts)+' / '+stage.guarded+' · '+task;
      }else if(inside){
        const list=world.targets.filter(a=>a.floor===room.index);
        const left=list.filter(a=>!a.found).length;
        note.textContent=left?room.task+' · 还差 '+left+' 位':'房间访客已找齐，按 B 返回原地图';
      }else if(room&&stage.kind===7){
        note.textContent='隐形门已打开 '+(run.ringDoors?.length??0)+' / '+stage.guarded+' · 点击蓝色门';
      }else note.textContent=blocked?'范围技能已禁用 · H 提示单个访客':task;
      if(room){
        ui('floorPanel').hidden=inside||stage.floors===1;
        const b=ui('floorButtons').querySelector('[data-floor="'+room.index+'"]');
        if(b)b.hidden=true;
        if(inside)ui('viewMode').textContent=room.name+' · 独立地图';
      }
    },
    resume:fresh=>ringResume(stage,fresh,ringSave(id)),
    retry(fresh){
      const saved=ringSave(id);
      return {...fresh,found:saved?.banked??[]};
    },
    save(run){
      if(paid)return;
      try{saveRingRun(stage,run);}catch{ui('headerState').textContent='存档空间不足';}
    },
    start(run,armory){
      const current=ringInfo(armory.wallet().rings,id);
      if(!current||(!stage.done&&current.done&&!paid)){location.replace(BOARD);return false;}
      if(current.blocked!==blocked){location.replace(ringLink(id));return false;}
      if(run.status==='waiting'){location.assign(nextURL(armory));return false;}
      if(run.status==='won'&&!stage.done){location.assign(BOARD);return false;}
      return true;
    },
    label(run){
      if(run.status==='waiting')ui('startBtn').textContent='前往第 '+(index-1)+' 关取道具 ↗';
      else if(run.status==='won'&&!stage.done)ui('startBtn').textContent='返回套环关领取奖励 ↗';
    }
  };
}
