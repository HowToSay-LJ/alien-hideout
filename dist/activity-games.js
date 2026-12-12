import {ACTIVITIES} from './activity-shops.js';
import {puzzles} from './activity-puzzles.js';

export const rand=n=>Math.floor(Math.random()*n);
export function shuffled(items){
 const result=[...items];
 for(let i=result.length-1;i>0;i--){const j=rand(i+1);[result[i],result[j]]=[result[j],result[i]];}
 return result;
}

export function openActivity(area,id){
 const {kind,title,variant:v,color}=ACTIVITIES[id];
 let timers=[],audio=null;
 function stop(){timers.forEach(clearTimeout);timers=[];if(audio){audio.close().catch(()=>{});audio=null;}}
 function text(value,parent=area){const el=document.createElement('p');el.textContent=value;parent.append(el);return el;}
 function view(message){
  area.replaceChildren();area.hidden=false;area.style.setProperty('--activity-color',color);
  const heading=document.createElement('h4');heading.textContent=title;area.append(heading);return text(message);
 }
 function button(name,fn,parent=area){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;parent.append(b);return b;}
 function grid(cols){const g=document.createElement('div');g.className='activity-grid';g.style.setProperty('--cols',cols);area.append(g);return g;}
 function end(message){stop();view(message);area.dataset.outcome='finished';button('再来一局',round);}
 function later(fn,ms){timers.push(setTimeout(fn,ms));}
 async function sound(notes){
  stop();
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return false;
  const ctx=audio=new Context();
  try{
   await ctx.resume();if(ctx!==audio)return false;
   for(const [i,f] of notes.entries()){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+.04+i*.27;
    osc.type=v?'triangle':'sine';osc.frequency.setValueAtTime(f,t);
    if(v)osc.frequency.exponentialRampToValueAtTime(f*.4,t+.12);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.16,t+.014);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.22);osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+.24);
   }
   later(stop,notes.length*270+300);return true;
  }catch{return false;}
 }
 const ui={v,view,text,button,grid,end,later,sound,rand,shuffled};
 function round(){stop();delete area.dataset.outcome;(games[kind]||puzzles[kind])(ui);}
 round();return ()=>{stop();delete area.dataset.outcome;area.style.removeProperty('--activity-color');};
}

const games={
 beat({v,view,button,end}){
  const target=v?420:600,taps=[];
  const p=view('连续敲四下。每两下相隔 '+target+' 毫秒。');
  button('敲一拍',()=>{taps.push(performance.now());if(taps.length<4){p.textContent='第 '+taps.length+' 拍，继续。';return;}
   const error=taps.slice(1).reduce((s,t,i)=>s+Math.abs(t-taps[i]-target),0)/3;
   end('四拍完成！平均每拍偏差 '+Math.round(error)+' 毫秒。');});
 },
 watch({v,view,button,end}){
  const goal=v?5:2;view('按开始，心里数 '+goal+' 秒，再停表。');
  button('开始计时',()=>{view('计时中……');const t=performance.now();button('停表',()=>{
   const elapsed=(performance.now()-t)/1000;end('实际 '+elapsed.toFixed(2)+' 秒，与目标相差 '+Math.abs(elapsed-goal).toFixed(2)+' 秒。');});});
 },
 board({v,view,grid,button,end}){
  const size=v?4:3,b=Array(size*size).fill('');let turn=0;
  const p=view('双人轮流落子，横、竖、斜连三枚就赢。先手 ○。'),g=grid(size);
  b.forEach((_,i)=>{const cell=button('·',()=>{
   const token=turn%2?'×':'○',x=i%size,y=Math.floor(i/size);cell.textContent=b[i]=token;cell.disabled=true;
   cell.setAttribute('aria-label','第 '+(i+1)+' 格，'+token);
   const check=(dx,dy)=>{let n=0;for(let j=-2;j<=2;j++){const a=x+j*dx,c=y+j*dy;
    n=a>=0&&a<size&&c>=0&&c<size&&b[c*size+a]===token?n+1:0;if(n===3)return true;}return false;};
   if([[1,0],[0,1],[1,1],[1,-1]].some(([dx,dy])=>check(dx,dy)))return end(token+' 连成三枚，获胜！');
   if(++turn===b.length)return end('棋盘下满了，平局。');p.textContent='轮到 '+(turn%2?'×':'○')+'。';
  },g);cell.setAttribute('aria-label','第 '+(i+1)+' 格');});
 },
 stones({v,view,button,end}){
  let left=v?17:13,player=1;
  function draw(){view('还剩 '+left+' 颗。玩家 '+player+' 取石，拿到最后一颗的人'+(v?'输。':'赢。'));
   for(let n=1;n<=Math.min(3,left);n++)button('取 '+n+' 颗',()=>{left-=n;if(!left)return end('玩家 '+(v?3-player:player)+' 获胜！');player=3-player;draw();});}
  draw();
 },
 maze({v,view,grid,button,end}){
  const map=v?['...#..','.##.#.','....#.','###...','....#.']:['....','##.#','....','.##.'];
  let x=0,y=0,steps=0;const width=map[0].length;
  function draw(){view('从飞船 ◆ 走到旗子 ⚑。已走 '+steps+' 步。');const g=grid(width);
   map.forEach((row,j)=>[...row].forEach((c,i)=>{const t=document.createElement('span');t.textContent=i===x&&j===y?'◆':i===width-1&&j===map.length-1?'⚑':c==='#'?'■':'·';g.append(t);}));
   for(const [key,dx,dy] of [['↑',0,-1],['←',-1,0],['↓',0,1],['→',1,0]]){
    const nx=x+dx,ny=y+dy;const b=button(key,()=>{x=nx;y=ny;steps++;if(y===map.length-1&&x===width-1)return end('用 '+steps+' 步抵达终点！');draw();});
    b.disabled=map[ny]?.[nx]!=='.';
   }
  }draw();
 },
 pairs({v,view,grid,button,end,later,shuffled}){
  const icons=v?['猫','兔','鹿','羊','鲸','狐']:['桃','梨','橙'];const deck=shuffled([...icons,...icons]);
  let first=null,locked=false,matched=0,tries=0;const p=view('翻开两张，找到相同的一对。'),g=grid(v?4:3);
  deck.forEach((icon,i)=>{const b=button('？',()=>{if(locked)return;b.textContent=icon;b.disabled=true;
   b.setAttribute('aria-label','第 '+(i+1)+' 张，'+icon);
   if(!first){first={b,icon};return;}tries++;const prev=first;first=null;
   if(prev.icon===icon){matched++;if(matched===icons.length)return end('全部配对，用了 '+tries+' 次！');p.textContent='已找到 '+matched+' 对。';}
   else{locked=true;later(()=>{for(const c of [prev.b,b]){c.disabled=false;c.textContent='？';c.setAttribute('aria-label',c.dataset.back);}locked=false;},650);}
  },g);b.dataset.back='翻第 '+(i+1)+' 张';b.setAttribute('aria-label',b.dataset.back);});
 },
 music({v,view,text,button,sound}){
  const names=v?['低鼓','小鼓','金属音']:['哆','来','咪','嗦','啦'],freq=v?[105,245,920]:[262,294,330,392,440];
  let notes=[];view('点音符排成最多 12 拍，再按播放。');const p=text('还没有音符。');
  function show(){p.textContent=notes.length?notes.map(i=>names[i]).join(' · '):'还没有音符。';}
  for(const [i,n] of names.entries())button(n,()=>{if(notes.length<12)notes.push(i);show();});
  button('撤回一拍',()=>{notes.pop();show();});button('播放',async()=>{if(!notes.length){p.textContent='先加一个音符。';return;}if(!await sound(notes.map(i=>freq[i])))p.textContent='请检查浏览器声音后再点播放。';});
 },
 pixel({v,view,text,grid,button}){
  const colors=v?['白','橘','紫','粉']:['白','蓝','青','绿'];
  const values=v?['#fffdf2','#ffac67','#8664a8','#e486a0']:['#fffdf2','#416b9d','#61c5c4','#6b9b65'];
  const key='alien-hideout:weave:'+v;let cells=Array(25).fill(0),ink=1;
  try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.length===25&&a.every(n=>Number.isInteger(n)&&n>=0&&n<4))cells=a;}catch{}
  const p=view('选择颜色，再点格子绘制。当前颜色是'+colors[ink]+'。');
  colors.forEach((s,i)=>button(s,()=>{ink=i;p.textContent='当前颜色是'+s+'。';}));
  const g=grid(5);
  cells.forEach((val,i)=>{const b=button('',()=>{cells[i]=ink;b.style.background=values[ink];b.setAttribute('aria-label','格 '+(i+1)+' '+colors[ink]);},g);
   b.style.background=values[val];b.setAttribute('aria-label','格 '+(i+1)+' '+colors[val]);});
  button('保存织物',()=>{try{localStorage.setItem(key,JSON.stringify(cells));p.textContent='已保存，下次进来可接着画。';}catch{p.textContent='保存失败，请重试。';}});
 },
 voyage({v,view,button,end}){
  const goal=v?18:12,cap=v?4:6;let fuel=cap,dist=0,days=0;
  function draw(){view('航程 '+dist+' / '+goal+'，油量 '+fuel+' / '+cap+'，第 '+(days+1)+' 天。限 '+(v?9:6)+' 天送到。');
   for(const [name,use,travel] of [['巡航：1 油走 2 格',1,2],['快航：3 油走 4 格',3,4],['进港：加 3 油',-3,0]]){
    const b=button(name,()=>{fuel=Math.min(cap,fuel-use);dist+=travel;days++;if(dist>=goal)return end('第 '+days+' 天，货物顺利送达！');
     if(days===(v?9:6))return end('船期结束，距离终点还差 '+(goal-dist)+' 格。');draw();});b.disabled=use>fuel||(use<0&&fuel===cap);
   }
  }draw();
 },
 garden({v,view,button,end,rand}){
  let step=0;const actions=v?['浇水','遮阴']:['浇水','晒太阳'];
  function draw(){const need=rand(2),p=view(['幼苗','生长','舒展','成熟前'][step]+' · '+(need===0?'土壤干了。':v?'阳光太强。':'枝叶正寻找阳光。'));
   actions.forEach((s,i)=>button(s,()=>{if(i!==need){p.textContent='再看看它的需要，试试另一个动作。';return;}if(++step===4)return end(v?'蘑菇可以采收了！':'向日葵开花了！');draw();}));}
  draw();
 },
 dice({v,view,button,end,rand}){
  const goal=v?21:12;let sum=0;
  function draw(last){view('目标 '+goal+' 点，目前 '+sum+' 点。'+(last?'刚掷出 '+last+'。':''));
   button('掷一颗',()=>{const n=1+rand(6);sum+=n;if(sum>=goal)return end(sum===goal?'刚好 '+goal+' 点，完美靠岸！':'共 '+sum+' 点，超过目标，翻船了。');draw(n);});
   button('收手靠岸',()=>end('以 '+sum+' 点靠岸，离目标差 '+(goal-sum)+' 点。')).disabled=!sum;
  }draw(0);
 }
};
