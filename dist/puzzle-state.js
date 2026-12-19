import {chambers,insideChamber,prepareKeys,chamberMission,chamberAction} from './puzzle-keys.js';
import {annexes,prepareAnnex,annexHint,annexAction,activeRoute,routeInfo} from './puzzle-paths.js';
import {modeRules} from './game-settings.js';
export const chapters=[
 {name:'星门遗迹',short:'遗迹',tag:'找开关 · 探密室 · 用光开路',start:['switch','find','sun','rune','moon','dial']},
 {name:'潮汐花园',short:'花园',tag:'接水渠 · 称花果 · 听钟声',start:['water','weight','echo']},
 {name:'星轨钟塔',short:'钟塔',tag:'辨星轨 · 转镜面 · 翻灯阵',start:['orbit','mirror','grid']}
];
export const names=['零','一','二','三','四','五','六','七','八','九','十'];
export const symbols=['太阳','月牙','星星'];
export const directions=['北','东','南','西'];
export const rooms={
 yard:'苔石庭院',vault:'日辉密室',hall:'水幕大厅',study:'月影书库',
 water:'引水庭',weight:'平衡花房',echo:'回声水榭',orbit:'行星台',mirror:'折光长廊',grid:'九星殿',...chambers,...annexes
};
export const tasks={
 switch:['yard','打开所有开关'],find:['vault','找到日光棱镜'],sun:['vault','点亮太阳板'],
 rune:['hall','从书库取得月光石'],moon:['hall','解除大厅水幕'],dial:['hall','校准三座罗盘'],
 water:['water','让水流到花池'],weight:['weight','平衡果实的重量'],echo:['echo','重复钟声'],
 orbit:['orbit','按轨道顺序点亮行星'],mirror:['mirror','接通三面光镜'],grid:['grid','点亮九颗星']
};
export const tools={sun:'日光棱镜',moon:'月光石'};
export const prize=n=>50*n*(n-1);
export const slotId=(c,n)=>c+'-'+n;
export function random(seed){
  let v=seed>>>0;
  return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};
}
export function shuffle(items,r){
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export const visitorsFor=length=>Math.ceil(length/3);
export const nextVisitor=s=>Math.min(s.length,(s.caught+1)*3);
export const goal=s=>s.waiting?'visitor':s.plan[s.solved];
export const solved=(s,t)=>s.plan.slice(0,s.solved).includes(t);
export const neededRoom=s=>tasks[goal(s)]?.[0];
export const nextRoom=s=>!s.branch&&!s.small&&!s.waiting&&!insideChamber(s)&&goal(s)&&s.room!=='study'&&s.room!==neededRoom(s)?neededRoom(s):null;
export const totalWeight=s=>s.fruit.reduce((sum,n,i)=>sum+((s.picked>>i)&1)*n,0);
export function flip(mask,index){
  const x=index%3,y=Math.floor(index/3);
  for(let k=0;k<9;k++)if(Math.abs(k%3-x)+Math.abs(Math.floor(k/3)-y)<=1)mask^=1<<k;
  return mask;
}
export function gridSolution(mask){
  // Each light toggles its neighbours. Trying all 2^9 subsets also gives useful hints.
  let best=null;
  for(let subset=0;subset<512;subset++){
    let x=mask,move=[];
    for(let i=0;i<9;i++)if(subset&(1<<i)){x=flip(x,i);move.push(i);}
    if(x===511&&(!best||move.length<best.length))best=move;
  }
  return best;
}
export function makePuzzle(chapter,length,seed){
  if(!Number.isInteger(length)||length<3||length>10||!Number.isInteger(chapter)||!chapters[chapter])throw Error('请先选择章节和连数。');
  const r=random(seed),int=n=>Math.floor(r()*n);
  const blocks=[['switch','find','sun'],['rune','moon','dial'],['water'],['weight'],['echo'],['orbit'],['mirror'],['grid']];
  const start=chapters[chapter].start;
  const plan=[...start,...shuffle(blocks.filter(b=>!start.includes(b[0])),r).flat()].slice(0,length);
  const runeCode=shuffle([0,1,2],r),dials=[int(4),int(4),int(4)];
  const melody=Array.from({length:(length>=8?5:4)+modeRules().steps},()=>int(4));
  if(melody.every(x=>x===melody[0]))melody[1]=(melody[1]+1)%4;
  let grid=511;
  for(const i of shuffle([0,1,2,3,4,5,6,7,8],r).slice(0,(length>=8?5:3)+modeRules().steps))grid=flip(grid,i);
  const turns=()=>Array.from({length:4},()=>1+int(3));
  const weight=5+int(3);
  const mirrors=turns().slice(0,3).map(v=>v%2);
  if(!mirrors.some(Boolean))mirrors[int(3)]=1;
  return {chapter,length,seed,plan,room:tasks[plan[0]][0],solved:0,items:[],revision:0,
    switches:0,runeCode,runeStep:0,dials,needles:dials.map(x=>(x+1+int(3))%4),
    pipes:turns(),fruit:shuffle([1,2,3,4],r),weight,picked:0,melody,played:false,notes:0,
    orbits:shuffle([0,1,2,3],r),orbitStep:0,reverse:!!int(2),grid,mirrors,
    clues:[],waiting:false,caught:0,completed:false,...prepareKeys(r,shuffle),...prepareAnnex(r,shuffle),visits:{},branch:null};
}
export function roomClue(s){
  if(s.room==='hall')return '书库符印的启动顺序为 '+s.runeCode.map(i=>symbols[i]).join(' → ');
  if(s.room==='study')return '大厅三座罗盘从左到右依次指向 '+s.dials.map(i=>directions[i]).join(' → ');
  return '';
}
function remember(s){
  const text=roomClue(s);
  if(text&&!s.clues.includes(text))s.clues.push(text);
  return text;
}
const fruitChoice=s=>{
  for(let i=1;i<16;i++)if(totalWeight({...s,picked:i})===s.weight)return s.fruit.filter((_,k)=>i&(1<<k));
  return [];
};
export function mission(s){
  if(s.branch){
    if(s.branch.completed)return ['返回'+rooms[s.room],'点击房间尽头的星门，返回主地图。','return','已解开这处机关，点星门返回。'];
    return mission(s.branch);
  }
  if(s.small&&annexes[s.room])return annexHint(s);
  if(s.completed)return ['解谜成功','已找到这次挑战的全部外星人。',''];
  if(s.waiting)return ['找到第 '+(s.caught+1)+' 只外星人','外星人就在'+rooms[s.room]+'，找有金色天线的小访客，点击它。','visitor'];
  if(s.room==='study'&&goal(s)!=='rune')return ['回到水幕大厅','记下发光石碑上的罗盘方向，从门回大厅。','back'];
  if(nextRoom(s))return ['前往'+rooms[nextRoom(s)],s.room==='vault'?'沿新升起的桥，点桥另一头的门。':'点亮起的门，进入下一间。','next'];
  const t=goal(s);
  const route=activeRoute(s);
  if(route)return routeInfo(s,route);
  if(t==='rune'&&s.room==='hall')return ['找到书库里的月光石','先读石碑记下顺序，再点侧门去月影书库。',s.clues.includes(roomClue(s))?'study':'clue'];
  if(t==='rune')return ['依次点亮三个符印','按大厅石碑的顺序，下一枚是'+symbols[s.runeCode[s.runeStep]]+'。','rune'+s.runeCode[s.runeStep]];
  if(t==='switch')return ['打开庭院开关 '+countBits(s.switches)+' / 3','红柄是关闭的，点击让它亮绿灯。','lever'+[0,1,2].find(i=>!(s.switches&(1<<i)))];
  if(t==='find'||insideChamber(s))return chamberMission(s);
  if(t==='sun'||t==='moon')return [tasks[t][1],'先在下方选中'+tools[t]+'，再点'+(t==='sun'?'金色太阳板。':'蓝色月牙靶。'),'target'];
  if(t==='dial'){
    const i=s.needles.findIndex((v,j)=>v!==s.dials[j]);
    return ['按书库石碑调准罗盘','面向星门，左起第 '+(i+1)+' 座应朝'+directions[s.dials[i]]+'。红色小点标出北面。','dial'+i];
  }
  if(t==='water')return ['转动弯管，接通水渠','让四段弯管连成拱形，浅蓝色是已接通的部分。','pipe'+s.pipes.findIndex(v=>v!==0)];
  if(t==='weight')return ['选中果实，总重量 '+totalWeight(s)+' / '+s.weight,'一种可行组合是 '+fruitChoice(s).join(' + ')+'。再点一次可以放下。','fruit'+s.fruit.findIndex((v,i)=>!!(s.picked&(1<<i))!==fruitChoice(s).includes(v))];
  if(t==='echo')return [s.played?'重复钟声 '+s.notes+' / '+s.melody.length:'点唱片，听一段钟声',s.played?'下一口是 '+(s.melody[s.notes]+1)+' 号钟。':'点中间的唱片，按亮起的顺序点钟。',s.played?'bell'+s.melody[s.notes]:'listen'];
  if(t==='orbit')return ['按轨道从'+(s.reverse?'外到内':'内到外')+'点行星','从中心数起，下一颗在第 '+(s.reverse?4-s.orbitStep:s.orbitStep+1)+' 圈。','planet'+s.orbits.indexOf(s.reverse?3-s.orbitStep:s.orbitStep)];
  if(t==='mirror')return ['转动光镜，连接光路','从发光的水晶出发，调整光线中断处的镜面。','mirror'+s.mirrors.findIndex(Boolean)];
  if(t==='grid')return ['点亮全部星灯 '+countBits(s.grid)+' / 9','每次反转本灯和上下左右四邻。试试标记出的灯。','lamp'+gridSolution(s.grid)[0]];
}
export function countBits(n){let c=0;while(n){n&=n-1;c++;}return c;}
function startBranch(s,route,i){
  const {t,sites,types,label}=route;
  const branches=s.visits[t]??=[];
  if(branches[i]?.completed)return {text:'这处已经解开，去找另一个光环。'};
  const seed=(s.seed^Math.imul(871643,(s.solved+1)*7))>>>0;
  if(!branches[i]){
    const kind=shuffle(types,random(seed))[i];
    const branch=makePuzzle(s.chapter,3,(seed^Math.imul(i+2,1738467))>>>0);
    Object.assign(branch,{small:true,length:1,room:kind,plan:[kind],index:i,label,source:sites[i]});
    branches[i]=branch;
  }
  s.branch=branches[i];
  return {move:true,text:label+'机关 · '+rooms[s.branch.room]};
}
function branchAction(s,id,held){
  const b=s.branch;
  if(id==='return'){
    s.branch=null;
    if(!b.completed)return {move:true,text:'已保留机关状态，可以回来继续。'};
    if(goal(s)==='switch'){
      s.switches|=1<<b.index;
      if(s.switches===7)return {...pass(s,'三个开关全部打开，密室门已开。'),move:true};
    }
    return {move:true,text:'回到'+rooms[s.room]+' · '+(activeRoute(s)?'继续解开其余机关。':'三处机关都已解开！')};
  }
  if(b.completed)return {text:'机关已解开，点击星门返回。'};
  const result=act(b,id,held);
  if(!result.key&&!result.cleared&&!result.pass)return result;
  b.completed=true;b.solved=1;
  return {key:true,changed:true,text:b.label+'机关已解开！点击星门返回'+rooms[s.room]+'。'};
}
function pass(s,text){
  if(s.small)return {cleared:true};
  s.solved++;
  s.waiting=s.solved===nextVisitor(s);
  return {pass:true,text,appeared:s.waiting};
}
export function act(s,id,held=''){
  const t=goal(s);
  if(s.completed)return {text:'本次解谜已经完成。'};
  if(s.waiting){
    if(id!=='visitor')return {text:'先在这间房里找到刚出现的外星人。'};
    s.waiting=false;s.caught++;
    s.completed=s.solved===s.length&&s.caught===visitorsFor(s.length);
    return {caught:true,finish:s.completed,text:'已发现外星人 '+s.caught+' / '+visitorsFor(s.length)+(s.completed?'，全部找齐！':'，继续解谜吧！')};
  }
  if(id==='visitor')return {text:'还要解开 '+(nextVisitor(s)-s.solved)+' 谜，外星人才会现身。'};
  if(s.branch)return branchAction(s,id,held);
  if(s.small&&annexes[s.room])return annexAction(s,id);
  if(insideChamber(s)||(s.room==='vault'&&t==='find')){
    const interaction=chamberAction(s,id);
    if(!interaction.prism)return interaction;
    s.items.push('sun');
    return pass(s,'拿到了日光棱镜！点星门回日辉密室。');
  }
  if(id==='shield'||(/^dial[0-2]$/.test(id)&&s.room==='hall'&&!solved(s,'moon')))return {text:'水幕挡住了罗盘。去书库取月光石，再点亮月牙靶。'};
  if(id==='next'&&nextRoom(s)){s.room=nextRoom(s);return {move:true,text:'进入'+rooms[s.room]};}
  if(id==='study'&&s.room==='hall'){s.room='study';return {move:true,text:'进入月影书库'};}
  if(id==='back'&&s.room==='study'){s.room='hall';return {move:true,text:'回到水幕大厅'};}
  if(id==='clue'&&['study','hall'].includes(s.room))return {text:remember(s),clue:true};
  if(id==='gate')return {text:nextRoom(s)?'出口已打开。':'先解开这里的机关。'};
  const route=activeRoute(s);
  if(route){
    const i=route.sites.indexOf(id);
    return i<0?{text:route.help}:startBranch(s,route,i);
  }
  if(s.room!==(t==='rune'?'study':neededRoom(s)))return {text:mission(s)[1]};
  const i=Number(id.slice(-1));
  if((t==='sun'||t==='moon')&&id==='target'){
    if(!s.items.includes(t)||held!==t)return {text:'先选中下方的'+tools[t]+'。'};
    return pass(s,t==='sun'?'太阳板已点亮，断桥升起来了！':'月牙靶亮起，水幕已消退。');
  }
  if(t==='rune'&&/^rune[0-2]$/.test(id)){
    if(s.runeCode[s.runeStep]!==i){s.runeStep=0;return {text:'顺序不对，符印已重置。线索在大厅石碑上。',wrong:true};}
    if(++s.runeStep===3){s.items.push('moon');return pass(s,'月光石已出现，已放入背包。带回大厅试试。');}
    return {text:'符印已点亮 · '+s.runeStep+' / 3'};
  }
  if(t==='dial'&&/^dial[0-2]$/.test(id)){
    s.needles[i]=(s.needles[i]+1)%4;
    return s.needles.every((a,j)=>a===s.dials[j])?pass(s,'罗盘归位，齿轮开始转动。'):{text:'罗盘 '+(i+1)+' · '+directions[s.needles[i]]};
  }
  if(t==='water'&&/^pipe[0-3]$/.test(id)){
    s.pipes[i]=(s.pipes[i]+1)%4;
    return s.pipes.every(v=>!v)?pass(s,'水流已经抵达花池。'):{text:'弯管转动了四分之一圈。'};
  }
  if(t==='weight'&&/^fruit[0-3]$/.test(id)){
    s.picked^=1<<i;const total=totalWeight(s);
    return total===s.weight?pass(s,'重量刚刚好，花房恢复了平衡。'):{text:total>s.weight?'太重了，再点一下放回果实。':'目前重量 '+total+' / '+s.weight};
  }
  if(t==='echo'&&id==='listen'){s.played=true;s.notes=0;return {play:true,text:'记住亮起的顺序。'};}
  if(t==='echo'&&/^bell[0-3]$/.test(id)){
    if(!s.played)return {text:'先点一下唱片。'};
    if(s.melody[s.notes]!==i){s.notes=0;return {wrong:true,text:'声音不对，从第一声重新试。可以再听一次。'};}
    return ++s.notes===s.melody.length?pass(s,'回声完全一致！'):{text:'第 '+s.notes+' 声正确。'};
  }
  if(t==='orbit'&&/^planet[0-3]$/.test(id)){
    if(s.orbits[i]!== (s.reverse?3-s.orbitStep:s.orbitStep)){s.orbitStep=0;return {wrong:true,text:'轨道顺序不对，重新试一次。'};}
    return ++s.orbitStep===4?pass(s,'四颗行星连成了星轨。'):{text:'已点亮 '+s.orbitStep+' / 4 颗行星'};
  }
  if(t==='mirror'&&/^mirror[0-2]$/.test(id)){
    s.mirrors[i]^=1;
    return !s.mirrors.some(Boolean)?pass(s,'光线已抵达终点。'):{text:'镜面转向了。'};
  }
  if(t==='grid'&&/^lamp[0-8]$/.test(id)){
    s.grid=flip(s.grid,i);
    return s.grid===511?pass(s,'九颗星灯已全部点亮！'):{text:'已亮起 '+countBits(s.grid)+' / 9 盏灯'};
  }
  if(id==='target'&&!s.items.includes(s.room==='hall'?'moon':'sun'))return {text:'缺少'+(s.room==='hall'?'月光石。去旁边的月影书库找找。':'日光棱镜。先在房间里找到它。')};
  return {text:mission(s)[1]};
}
