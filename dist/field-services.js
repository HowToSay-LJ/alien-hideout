// Each activity shop stocks one service for two official challenges.
const reports = {
 board: ['落单访客表','看看本层有几位访客躲得特别远，周围 12 米内没有第二位。'],
 stones: ['高低藏身尺','比较本层有多少访客藏在离地 3 米以上，多少藏在低处。'],
 maze: ['人多楼层指南','查出已解锁楼层里，哪一层剩下的访客最多。'],
 pairs: ['同伴辨认卡','查出本层还有哪些伪装至少出现两次。'],
 math: ['余弹算盘','按剩余访客每位用一发普通弹算算，还能多打几发。'],
 lock: ['特殊访客名册','分别数出本层还没找到的跃迁访客和干扰访客。'],
 weight: ['箱边探测秤','看看本层还有几个未开的箱子，周围 12 米内藏着访客。'],
 pixel: ['九格搜索图','把本层地图分成九格，显示每格还有几位访客。'],
 order: ['扫尾楼层单','列出还有访客的已解锁楼层，从最容易清空的一层开始。'],
 voyage: ['补给航线图','找出已解锁楼层中，哪一层剩下的补给箱最多。'],
 words: ['藏身便签','读一条本层未发现访客的藏身线索。抓到它后便签会换人。']
};
const automatic = {
 beat: ['命中回声','普通单发直接抓到访客，会自动扫描本层画面 3 秒。'],
 watch: ['清层加时表','抓到一层的最后一位访客，补回 15 秒，最多补到开局时间。'],
 lamps: ['热像长明灯','每次手动开启热成像，额外亮 5 秒。'],
 colors: ['暖色追踪镜','手动开启热成像时，标出本层离镜头最近的访客 4 秒。已有标记时保留原标记。'],
 music: ['抗干扰音叉','被访客封锁信号时，把这次封锁缩短一半。'],
 mirror: ['扫描余像镜','每次手动开启扫描，额外显示区域人数 5 秒。'],
 garden: ['寻邻孢子','普通单发直接抓到访客，会标出它周围 20 米内最近的同层访客 3 秒。'],
 dice: ['补给续时券','倒计时只剩 60 秒或更少时，开一个箱子补回 8 秒，最多补到开局时间。'],
 weather: ['复频晴雨钟','信号封锁倒计时结束时，自动开启 6 秒区域扫描。']
};
export const fieldId = shop => 'field_'+shop;
export const FIELD_GOODS=Object.fromEntries([...Object.entries(reports),...Object.entries(automatic)].map(([shop,[name,note]])=>[
 shop,{name,note:note+(reports[shop]?' 进正式关后按 M 打开楼层地图查看。':''),cost:reports[shop]?2:3,uses:2,official:true}
]));
const floorName=i=>'第 '+(i+1)+' 层';
function ranges(counts,subject,lowest=false){
 const ranked=counts.map((n,i)=>({n,i})).filter(row=>row.n>0).sort((a,b)=>(lowest?1:-1)*(a.n-b.n)||a.i-b.i);
 if(!ranked.length)return subject==='个补给箱'?'已解锁楼层的补给箱都已清空。':'已解锁楼层的访客都已找完。';
 if(lowest)return ranked.map(({i,n})=>floorName(i)+'（'+n+' 位）').join(' → ');
 const max=ranked[0].n;
 const leaders=ranked.filter(row=>row.n===max);
 return leaders.map(row=>floorName(row.i)).join('、')+(leaders.length===1?'最多，有 ':'并列最多，每层有 ')+max+' '+subject+'。';
}
export function readFieldReports({world,run,lastFloor,ammo,has},floor,plan){
 const owned=Object.keys(reports).filter(shop=>has(fieldId(shop)));
 if(!owned.length)return [];
 if(run.jamLeft>0)return [['信号封锁','等信号恢复后再查看侦察报告。']];
 const counts=Array(lastFloor+1).fill(0),boxes=counts.slice(),targets=[],crates=[];
 for(const a of world.targets){
  const f=a.floor??0;if(a.found||f>lastFloor)continue;counts[f]++;
  if(f===floor)targets.push({a,p:a.group.localToWorld(a.focus.clone())});
 }
 for(const box of world.pickups){
  const f=box.floor??0;if(box.picked||box.destroyed||f>lastFloor)continue;boxes[f]++;
  if(f===floor)crates.push(box.group.getWorldPosition(box.group.position.clone()));
 }
 const n=targets.length,base=world.floors?.[floor]?.baseY??0;
 const describe={
  board(){const lone=targets.filter(({p},i)=>!targets.some(({p:q},j)=>j!==i&&q.distanceToSquared(p)<=144)).length;return '本层有 '+lone+' 位落单，还有 '+(n-lone)+' 位附近有同伴。';},
  stones(){const high=targets.filter(({p})=>p.y-base>=3).length;return '离地至少 3 米有 '+high+' 位，低处有 '+(n-high)+' 位。';},
  maze:()=>ranges(counts,'位访客'),
  pairs(){const types=new Map();for(const {a} of targets)types.set(a.speciesName,(types.get(a.speciesName)||0)+1);
   return [...types].filter(([,k])=>k>=2).map(([name,k])=>name+' ×'+k).join('、')||'本层没有重复出现的伪装。';},
  math(){const left=world.targets.filter(a=>!a.found).length,diff=ammo-left;
   return '全关剩 '+left+' 位，普通弹 '+ammo+' 发。每位一发，'+(diff>=0?'还多 '+diff+' 发。':'还差 '+(-diff)+' 发。');},
  lock:()=> '跃迁访客 '+targets.filter(({a})=>a.phase).length+' 位，干扰访客 '+targets.filter(({a})=>a.jammer).length+' 位。',
  weight:()=> '本层还有 '+crates.length+' 个箱子，其中 '+crates.filter(b=>targets.some(({p})=>p.distanceToSquared(b)<=144)).length+' 个箱子旁藏着访客。',
  pixel(){const cells=Array(9).fill(0);
   const third=(v,min,max)=>Math.max(0,Math.min(2,Math.floor((v-min)/(max-min)*3)));
   for(const {p} of targets)cells[third(p.x,plan.xMin,plan.xMax)+3*third(p.z,plan.zMin,plan.zMax)]++;
   const summary=['上','中','下'].map((s,i)=>s+'排（左到右） '+cells.slice(i*3,i*3+3).join(' / ')).join('\n');
   return [summary,cells];},
  order:()=>ranges(counts,'访客',true),
  voyage:()=>ranges(boxes,'个补给箱'),
  words(){const a=targets[0]?.a;if(!a)return '本层已经找完了。';
   return run.gravityMoves?.[a.id]?'寻找「'+a.speciesName+'」。它已被引力移动，留意原藏身处周围。':a.hint;}
 };
 return owned.map(shop=>{
  const result=describe[shop]();
  return [reports[shop][0],...(Array.isArray(result)?result:[result])];
 });
}
