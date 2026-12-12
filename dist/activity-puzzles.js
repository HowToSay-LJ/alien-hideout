export const puzzles={
 lamps({v,view,grid,button,end,rand}){
  const w=v?3:5,h=v?3:1,state=Array(w*h).fill(false);
  function flip(i){const x=i%w,y=Math.floor(i/w);for(const [a,b] of [[x,y],[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(a>=0&&a<w&&b>=0&&b<h)state[b*w+a]=!state[b*w+a];}
  for(let n=0;n<(v?5:3);n++)flip(rand(state.length));
  if(!state.some(Boolean))flip(0);
  let moves=0;const p=view('把灯全关上。● 是亮，○ 是灭。');const g=grid(w);
  const keys=state.map((_,i)=>button('',()=>{flip(i);moves++;
   if(!state.some(Boolean))return end('全部熄灭！共按 '+moves+' 次。');p.textContent='已按 '+moves+' 次。';update();},g));
  function update(){keys.forEach((b,i)=>{b.textContent=state[i]?'●':'○';b.setAttribute('aria-pressed',String(state[i]));b.setAttribute('aria-label','灯 '+(i+1));});}
  update();
 },
 colors({v,view,button,end,rand}){
  const labels=v?['红颜料','黄颜料','蓝颜料']:['红灯','绿灯','蓝灯'];
  const names=v?['空盘','红','黄','橙','蓝','紫','绿','深褐']:['无光','红','绿','黄','蓝','品红','青','白'];
  const options=v?[3,5,6]:[3,5,6,7],goal=options[rand(options.length)];let mask=0;
  const p=view('目标颜色：'+names[goal]+'。点击加入，再点可取出。');
  labels.forEach((l,i)=>{const b=button(l,()=>{mask^=1<<i;b.setAttribute('aria-pressed',String(!!(mask&(1<<i))));p.textContent='目标：'+names[goal]+'。现在：'+names[mask]+'。';});b.setAttribute('aria-pressed','false');});
  button('交付配色',()=>{if(mask===goal)end('调出了'+names[mask]+'色！');else p.textContent='现在是'+names[mask]+'，还要调成'+names[goal]+'。';});
 },
 math({v,view,button,end,rand,shuffled}){
  let turn=0,score=0;
  function ask(){
   const a=2+rand(v?8:18),b=1+rand(v?9:10),minus=!v&&rand(2)===1;
   const n=v?a*b:minus?Math.max(a,b)-Math.min(a,b):a+b;
   const question=v?a+' 桌，每桌 '+b+' 个，要做几个？':minus?Math.max(a,b)+' 个面包卖掉 '+Math.min(a,b)+' 个，还剩多少？':a+' 个面包再加 '+b+' 个，一共多少？';
   view('订单 '+(turn+1)+'/3 · '+question);
   for(const x of shuffled([n,n+2,n+5]))button(String(x),()=>{if(x===n)score++;turn++;
    if(turn===3)return end('三份订单答对 '+score+' 份。最后一题答案是 '+n+'。');
    view((x===n?'答对了！':'答案是 '+n+'。')+' 已完成 '+turn+' 份。');button('下一份订单',ask);});
  }ask();
 },
 lock({v,view,text,button,end,shuffled}){
  const length=v?3:2,secret=shuffled([...('0123456789')]).slice(0,length).join('');
  const p=view('密码有 '+length+' 位，数字不重复，首位可以是 0。最多猜 8 次。');
  const field=document.createElement('input');field.type='text';field.inputMode='numeric';field.maxLength=length;field.setAttribute('aria-label','猜测的密码');p.after(field);
  let tries=0;const history=text('');
  function guess(){const s=field.value.trim();if(s.length!==length||!/^[0-9]+$/.test(s)||new Set(s).size!==length){p.textContent='请输入 '+length+' 个不同数字。';return;}
   tries++;if(s===secret)return end('第 '+tries+' 次成功开锁！密码是 '+s+'。');
   if(tries===8)return end('机会用完，密码是 '+secret+'。');
   const exact=[...s].filter((x,i)=>x===secret[i]).length,misplaced=[...s].filter(x=>secret.includes(x)).length-exact;
   history.append(document.createTextNode(s+'：'+exact+' 个对位，'+misplaced+' 个错位。'),document.createElement('br'));
   p.textContent='还可以猜 '+(8-tries)+' 次。';field.value='';field.focus();
  }
  button('试开',guess);field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();guess();}};
 },
 weight({v,view,button,end,rand,shuffled}){
  const values=v?[3,5,8,11,16,20]:[1,2,3,5,7];
  const goal=shuffled(values).slice(0,2+rand(v?3:2)).reduce((s,x)=>s+x,0);
  const chosen=new Set();let sum=0;const p=view('目标 '+goal+' 克，目前 0 克。');
  for(const n of values){const b=button(n+' 克',()=>{if(chosen.delete(n))sum-=n;else{chosen.add(n);sum+=n;}
   b.setAttribute('aria-pressed',String(chosen.has(n)));p.textContent='目标 '+goal+' 克，目前 '+sum+' 克。';});}
  button('称重',()=>{if(sum===goal)end('正好 '+goal+' 克，配重完成！');else p.textContent='相差 '+Math.abs(goal-sum)+' 克，需要'+(sum<goal?'加重。':'减重。');});
 },
 order({v,view,grid,button,end,shuffled}){
  const max=v?9:6;let next=v?max:1,errors=0;
  const p=view('先点 '+next+'，再按'+(v?'从大到小':'从小到大')+'的顺序点。'),g=grid(3);
  for(const n of shuffled(Array.from({length:max},(_,i)=>i+1))){
   const b=button(String(n),()=>{if(next!==n){errors++;p.textContent='下一盏应当是 '+next+'。';return;}
    b.disabled=true;next+=v?-1:1;if(next===0||next>max)return end('航标全部点亮，点错 '+errors+' 次。');p.textContent='下一盏：'+next;},g);
  }
 },
 mirror({v,view,grid,button,end,rand}){
  const w=v?3:4,h=v?4:3,n=w*h;
  const known=i=>v?Math.floor(i/w)<2:i%w<2;
  const twin=i=>v?(h-1-Math.floor(i/w))*w+i%w:Math.floor(i/w)*w+w-1-i%w;
  const state=Array.from({length:n},(_,i)=>known(i)&&rand(2)===1);state[0]=true;
  const p=view((v?'上半边':'左半边')+'是样板，点另一半补出镜像。'),g=grid(w);
  state.forEach((lit,i)=>{const b=button(lit?'◆':'·',()=>{state[i]=!state[i];b.textContent=state[i]?'◆':'·';b.setAttribute('aria-pressed',String(state[i]));},g);
   b.disabled=known(i);b.setAttribute('aria-label','第 '+(i+1)+' 格');b.setAttribute('aria-pressed',String(lit));});
  button('检查折纸',()=>{const wrong=state.filter((s,i)=>!known(i)&&s!==state[twin(i)]).length;
   if(wrong) p.textContent='还有 '+wrong+' 格和镜像不同。';else end('两半严丝合缝，折纸完成！');});
 },
 words({v,view,button,end,rand,shuffled}){
  const phrases=v?[['准备起飞','飞船离港前的口令'],['欢迎回家','送给返航船员的话'],['请靠右行','走廊上的通行提示']]:
   [['守株待兔','抱着树桩等兔子'],['画龙点睛','给画好的龙添上眼睛'],['亡羊补牢','丢了羊，赶紧修羊圈']];
  const [goal,hint]=phrases[rand(phrases.length)];let letters=shuffled([...goal]);if(letters.join('')===goal)letters.reverse();
  const p=view('提示：'+hint+'。按顺序点字牌。');let entry='';
  for(const c of letters){const b=button(c,()=>{if(goal[entry.length]!==c){p.textContent='再想想：'+hint+'。已拼：'+entry;return;}
   b.disabled=true;entry+=c;if(entry===goal)return end('拼好了：「'+goal+'」！');p.textContent='已拼：'+entry;});}
 },
 weather({v,view,button,end,rand,shuffled}){
  const symbols=v?['↑','→','↓','←']:['晴','雨','阴','雪'];let correct=0;
  function ask(){
   const start=rand(4),dir=rand(2)?1:-1;
   const sample=v?Array.from({length:5},(_,i)=>symbols[(start+i*dir+8)%4]):(()=>{const [a,b,c]=shuffled(symbols);return[a,b,c,a,b];})();
   const answer=v?symbols[(start+5*dir+8)%4]:sample[2];
   const p=view('记录 '+(correct+1)+'/3：'+sample.join('　')+'　？');
   for(const x of symbols)button(x,()=>{if(x!==answer){p.textContent='留意重复或转向：'+sample.join('　')+'　？';return;}
    if(++correct===3)return end('三次预测都完成了！');ask();});
  }ask();
 }
};
