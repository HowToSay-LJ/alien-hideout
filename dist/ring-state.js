import {ringSkill,castsComplete,restoreSkillProgress} from './ring-powers.js';
export const RING_SIZE=10;
export const BOARD='./rings.html?v=rings-8';
export const ringLink=id=>'./?v=rings-8&ring='+encodeURIComponent(id);
export const ringKey=id=>'alien-hideout:ring-run:'+id;
export const ringThemes=[
  ['萤光松林',0xc5e5de,0x87b989,0x397d62,['tree','rock','tree','bench'],['pinecone','wood','sprout']],
  ['月牙港湾',0xc2e6f0,0x9dc6b1,0x438990,['pool','platform','bench','car'],['shell','coil','machine']],
  ['琥珀矿谷',0xf9dfbc,0xd0a678,0xb47348,['rock','rock','platform','house'],['mineral','geode','machine']],
  ['云端茶园',0xe2efd6,0xb1ce87,0x6d983e,['tree','house','bench','fence'],['sprout','curledleaf','wood']],
  ['暮色营地',0xf8d2b8,0xc89982,0xb55d47,['tree','car','fence','rock'],['pinecone','mushroom','coil']],
  ['冰蓝海岸',0xd1eafb,0xaccadc,0x5f8baf,['rock','pool','platform','rock'],['iceblade','shell','mineral']],
  ['紫藤庭院',0xe2d7ef,0xbda8cd,0x8767aa,['house','bench','tree','platform'],['curledleaf','mushroom','humanoid']],
  ['流沙车站',0xffe4bc,0xe3c488,0xb88640,['car','platform','car','fence'],['machine','coil','mineral']],
  ['薄雾菌林',0xcfe0e5,0x8eb19e,0x54796d,['tree','bench','pool','rock'],['sprout','mushroom','geode']],
  ['青石古城',0xbdd4db,0x96aca0,0x49777d,['house','platform','rock','fence'],['humanoid','wood','geode']]
].map(([name,sky,ground,accent,props,visitors])=>({name,sky,ground,accent,props,visitors}));

export const ringTools=[
 ['lens','显形镜','隐形访客','照出隐形访客','隐形台',0x60d9ef],
 ['key','星门钥匙','星门访客','打开封闭的星门','星门',0xf3ba45],
 ['heat','暖阳石','冰封访客','融化冰晶','冰晶台',0x83ceff],
 ['vine','解藤铃','附身访客','唤出附在物件上的访客','附身物件',0x96d566],
 ['sun','引路灯','暗影访客','照亮暗影','暗影台',0xffb865],
 ['bridge','浮桥芯片','温室访客','看见通往云上温室的隐形门','浮桥入口',0x92a7fa],
 ['shell','潮汐螺','潜水访客','让水下访客浮出','潮汐池',0x44cfba],
 ['prism','折光棱镜','镜中访客','找出不同的镜子','镜阵',0xc197ef],
 ['crown','星环徽章','星核守卫','进入星核圣殿','星核之门',0xffb646]
].map(([id,name,visitor,effect,site,color])=>({id,name,visitor,effect,site,color}));
const toolNames=[
 ['月光透镜','回声眼','极光目镜'],['日冕钥匙','苍穹门卡','彗星密钥'],['熔雪琥珀','赤焰宝珠','小太阳'],
 ['萤火风铃','唤灵铃','翠羽响铃'],['巡夜提灯','寻踪火炬','明月灯'],['天梯芯片','云桥罗盘','浮空符'],
 ['珍珠海螺','海浪号角','深海贝笛'],['月虹镜','幻影魔方','破晓水晶'],['晨星勋章','太阳冠','银河徽记']
];
const chapters=['','晨曦','夜航','晴岚','落星','霜月','幻彩','天青'];
export function roundTool(round,index){
  if(index<0||index>=9)return;
  // Rotate within three difficulty bands. The item at a given stop always changes.
  const role=index-index%3+(index+round-1)%3;
  const template=ringTools[role],variant=(round-2)%3;
  const name=round===1?template.name:toolNames[role][variant];
  const id=round===1?template.id:round+'-'+template.id;
  return {...template,name,id,kind:role+2,role,round,skill:ringSkill(role+2)};
}
export const ringRooms={3:'星图密室',7:'云上温室',10:'星核圣殿'};
export function ringInstructions(s){
  const floor=s.floors+'F';
  if(s.need?.skill){
    const skill=s.need.skill;
    const step=s.kind===8?'，按水晶从少到多逐池使用':s.kind===9?'，每组选花纹不同的那面':'';
    return '到 '+floor+' 找到'+skill.site+step+'。按 F 使用'+s.need.name+'，再点现身的访客。';
  }
  switch(s.kind){
    case 1:return '找齐所有访客，拿到下关用的'+s.tool.name+'。';
    case 3:return '点击 '+floor+' 亮着金色星门的房子，进入独立地图「星图密室」寻找访客。';
    case 4:return '用'+s.need.name+'点一下 '+floor+' 的蓝色冰晶，融化后再找里面的访客。';
    case 7:return '在 '+floor+' 找到并点开全部 '+s.guarded+' 栋蓝顶小屋的隐形门，进入独立地图「云上温室」。';
    case 10:return '点击 '+floor+' 的金顶小屋进入独立地图「星核圣殿」。分别点亮 '+s.guarded+' 颗星，找到守卫。';
  }
}
export const ringJackpots=[
  ['coins',10000,'10,000 金币'],['fragments',3,'3 枚碎片'],['lotteryCoins',1000,'1,000 星彩币'],
  ['ingots',5,'5 个金元宝'],['explorerCoins',300,'300 探宝币']
];
export function ringRandom(seed){
  let x=seed>>>0;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
}
function newRound(old,seed){
  const round=(old?.round??0)+1,rng=ringRandom(seed),pick=a=>a[Math.floor(rng()*a.length)];
  const levels=[];
  const themes=ringThemes.map((_,i)=>i);
  for(let i=themes.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));[themes[i],themes[j]]=[themes[j],themes[i]];
  }
  // A derangement ensures the same numbered stop never repeats its old landscape.
  if(old){
    for(let i=0;i<RING_SIZE;i++)if(old.levels[i].theme===themes[i]){
      const j=(i+1)%RING_SIZE;[themes[i],themes[j]]=[themes[j],themes[i]];
    }
  }
  for(let i=0;i<RING_SIZE;i++){
    const last=old?.levels[i],before=levels.at(-1),stage=i+1;
    const select=(choices,key)=>pick(choices.filter(n=>n!==last?.[key]&&n!==before?.[key]));
    const floors=select(i<3?[1,2,3]:i<7?[2,3,4]:[3,4,5],'floors');
    // Keep the curve strictly increasing even when this round rolls fewer floors.
    const count=select(before?[before.count+1,before.count+2]:[4,5,6],'count');
    const layout=(Math.floor(rng()*0x100000000)^Math.imul(round,2654435761))>>>0;
    const guarded=i===0?0:i<4?1:i<8?2:3;
    const id=round+'-'+stage+'-'+layout.toString(36);
    levels.push({id,stage,theme:themes[i],floors,count,layout,guarded,coins:stage*50,
      seconds:count*(28-stage),ammo:count+8-Math.floor(stage/2),hints:i<3?4:i<7?3:2});
  }
  return {round,levels,cleared:0,tools:[]};
}
export function ringInfo(rings,id){
  const stage=rings?.levels.find(s=>s.id===id);
  if(!stage)return null;
  const need=roundTool(rings.round,stage.stage-2),tool=roundTool(rings.round,stage.stage-1);
  const original=ringThemes[stage.theme],chapter=chapters[(rings.round-1)%chapters.length];
  const theme=chapter?{...original,name:chapter+'·'+original.name}:original;
  const done=stage.stage<=rings.cleared;
  // Previously earned tools from the first release were stored by slot, without a round number.
  const prior=stage.stage-2,earned=rings.tools[prior];
  const legacy=rings.round>1&&earned&&earned===ringTools[prior]?.id;
  const blocked=!!need&&(rings.cleared<=prior||(!legacy&&earned!==need.id));
  return {...stage,cleared:rings.cleared,round:rings.round,kind:need?.kind??1,theme,need,tool,done,blocked};
}
export function ringTrade(wallet,action,random=Math.random){
  const seed=()=>Math.floor(random()*0x100000000);
  if(action.type==='openRings'){
    if(wallet.rings)return false;
    wallet.rings=newRound(null,seed());return true;
  }
  if(action.type!=='winRing')return false;
  const chain=wallet.rings,level=ringInfo(chain,action.id);
  if(!level||level.done||level.blocked||level.stage!==chain.cleared+1)return false;
  if(!castsComplete(level,action.ringCasts))return false;
  const found=action.found;
  if(!Array.isArray(found)||found.length!==level.count||new Set(found).size!==level.count||
      !found.every(n=>Number.isInteger(n)&&n>=0&&n<level.count))return false;
  const bonus=level.stage===RING_SIZE?ringJackpots[Math.floor(random()*ringJackpots.length)]:null;
  const awards={coins:level.coins};
  if(bonus)awards[bonus[0]]=(awards[bonus[0]]??0)+bonus[1];
  for(const [key,value] of Object.entries(awards))if(!Number.isSafeInteger((wallet[key]??0)+value))return false;
  const receipt={id:level.id,round:chain.round,stage:level.stage,coins:level.coins,tool:level.tool?.name,skill:level.tool?.skill?.name,bonus:bonus?.[2]};
  const next=bonus?newRound(chain,seed()):{...chain,cleared:level.stage,tools:[...chain.tools,level.tool.id]};
  receipt.next=next.levels[next.cleared].id;
  for(const [key,value] of Object.entries(awards))wallet[key]=(wallet[key]??0)+value;
  wallet.rings={...next,last:receipt};
  return receipt;
}
export function ringReceipt(r){
  return '第 '+r.round+' 轮 · 第 '+r.stage+' 关　+'+r.coins+' 金币'+(r.tool?'　获得「'+r.tool+'」':'　随机大奖　'+r.bonus+'。下一轮已刷新！')+
    (r.skill?'　解锁下关必用技能「'+r.skill+'」 · F 使用':'');
}
export function ringSave(id,storage=localStorage){
  try{
    const save=JSON.parse(storage.getItem(ringKey(id)));
    return save?.id===id&&Array.isArray(save.run?.found)?save:null;
  }catch{return null;}
}
export function saveRingRun(stage,run,storage=localStorage){
  if(stage.done)return;
  const old=ringSave(stage.id,storage);
  if((old?.run.status==='won'&&!old.blocked)||(stage.blocked&&old&&!old.blocked))return;
  const banked=stage.blocked?[...new Set([...(old?.banked??[]),...run.found])]:(old?.banked??[]);
  storage.setItem(ringKey(stage.id),JSON.stringify({id:stage.id,blocked:stage.blocked,banked,run,toolRules:1}));
}
export function ringResume(stage,fresh,saved){
  if(!saved||saved.id!==stage.id||stage.done)return fresh;
  if(saved.blocked||saved.run.status==='lost'){
    const found=(saved.banked??[]).filter(n=>Number.isInteger(n)&&n>=0&&n<stage.count-stage.guarded);
    if(!stage.blocked||saved.run.status!=='active'||saved.run.found.length<found.length){
      return {...fresh,found,status:stage.blocked&&found.length===stage.count-stage.guarded?'waiting':'active'};
    }
  }
  return restoreSkillProgress(stage,saved);
}
