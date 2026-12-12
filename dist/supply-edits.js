import {layoutRandom} from './challenge.js';
import {STAGES} from './stages.js';

export const EDIT_COST=200, EDIT_LIMIT=15, EXCHANGE_RATE=10;
export const KIND_NAMES={radar:'区域扫描',thermal:'热成像',swarm:'巡光蜂群',missile:'框选导弹',drone:'辉光无人机',bomb:'子弹变炸弹',nuke:'原子弹',machine:'机关枪',turret:'固定炮台',gravity:'引力'};
export const contentsBonus=plan=>plan?.steps.filter(s=>s.op==='contents').length??0;

// Pending orders are editable. Already launched missions retain their original layout.
export function upgradeEditDrafts(wallet){
  let changed=false;
  for(const [key,plan] of Object.entries(wallet.editDrafts||{})){
    if(plan.bundlePaid)continue;
    const steps=plan.version===2?plan.steps:plan.steps.flatMap(s=>{
      if(s.op==='add')return [s];
      return s.op==='scanBonus'||s.op==='heatBonus'?[{op:'contents'}]:[];
    });
    const refund=plan.steps.length-(steps.length?1:0);
    wallet.starCoins=(wallet.starCoins||0)+refund*EDIT_COST;
    if(steps.length)wallet.editDrafts[key]={...plan,version:2,bundlePaid:true,steps};
    else delete wallet.editDrafts[key];
    changed=true;
  }
  for(const receipt of Object.values(wallet.editReceipts||{})){
    if(receipt.plan.bundlePaid)continue;
    const refund=Math.max(0,receipt.plan.steps.length-1);
    wallet.starCoins=(wallet.starCoins||0)+refund*EDIT_COST;
    receipt.plan={...receipt.plan,bundlePaid:true};
    changed=true;
  }
  return changed;
}
const skills=Object.keys(KIND_NAMES).filter(k=>k!=='radar'&&k!=='thermal');

function setKind(box,kind){
  for(const skill of skills)box[skill]=skill===kind;
  box.primary=kind;
  if(kind==='thermal'||kind==='radar')box.kind=kind;
}

// Start near authored supply sites. A seeded grid keeps crates spaced,
// within this deck's footprint and stable across reloads.
function extraSite(level,floor,original,boxes,random){
  const source=level===12?floor:level,stage=STAGES[source];
  const anchors=original.filter(box=>box.floor===floor);
  const candidates=[];
  for(const anchor of anchors){
    const [x,y,z]=anchor.position;
    for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){
      const px=x+3.3*dx,pz=z+3.3*dz;
      const zMin=anchor.survey?-25:-stage.depth/2;
      if(Math.abs(px)>stage.width/2-1.6 || pz<zMin+1.6 || pz>zMin+stage.depth-1.6)continue;
      if(boxes.some(b=>b.floor===floor&&b.sourceFloor===anchor.sourceFloor&&Math.hypot(px-b.position[0],pz-b.position[2])<3.2))continue;
      candidates.push({...anchor,position:[px,y,pz]});
    }
  }
  return candidates[Math.floor(random()*candidates.length)];
}

export function validEditPlan(plan,level,kinds){
  if(!plan || plan.level!==level || !STAGES[level] || !Number.isInteger(plan.seed) || plan.seed<=0 || plan.seed>0xffffffff ||
    !Array.isArray(plan.steps) || plan.steps.length>EDIT_LIMIT)return false;
  if(plan.version===2)return plan.steps.every(s=>s && (s.op==='contents' ||
    (s.op==='add' && Number.isInteger(s.floor) && s.floor>=0 && s.floor<(STAGES[level].floors||1) && (!s.kind||kinds.includes(s.kind)))));
  return plan.steps.every(s=>s && Number.isInteger(s.floor)&&s.floor>=0&&s.floor<(STAGES[level].floors||1) &&
    (s.op==='scanBonus'||s.op==='heatBonus'||(kinds.includes(s.kind)&&(s.op==='add'||
      (s.op==='swap'&&kinds.includes(s.from)&&s.from!==s.kind)))));
}

const editedCache=new WeakMap();
const lastLayout=new WeakMap();
export function editedBoxes(original,plan){
  const cached=editedCache.get(plan);
  if(cached?.original===original)return cached.boxes;
  // Autosave reads other missions from JSON. Reuse their identical layouts.
  const signature=JSON.stringify(plan),last=lastLayout.get(original);
  if(last?.signature===signature){
    editedCache.set(plan,{original,boxes:last.boxes});
    return last.boxes;
  }
  const boxes=original.map(b=>({...b}));
  const perFloor=new Map();
  for(const [i,step] of plan.steps.entries()){
    if(step.op==='contents')continue;
    const slot=perFloor.get(step.floor)||0;
    const index=plan.version===2 ? step.floor*EDIT_LIMIT+slot : i;
    const random=layoutRandom((plan.seed^Math.imul(index+1,0x9e3779b1))>>>0);
    if(step.op==='add'){
      const box=extraSite(plan.level,step.floor,original,boxes,random);
      if(!box)return null;
      box.id='edit-'+index;box.extra=true;
      if(step.kind)setKind(box,step.kind);
      boxes.push(box);perFloor.set(step.floor,slot+1);
    }else{
      const pool=boxes.filter(b=>b.floor===step.floor && (step.op!=='swap'||b.primary===step.from));
      const box=pool[Math.floor(random()*pool.length)];
      if(!box)return null;
      if(step.op==='swap')setKind(box,step.kind);
      else box[step.op]=(box[step.op]||0)+1;
    }
  }
  const bonus=contentsBonus(plan);
  if(bonus)for(const box of boxes)box.contentsBonus=bonus;
  editedCache.set(plan,{original,boxes});
  lastLayout.set(original,{signature,boxes});
  return boxes;
}
