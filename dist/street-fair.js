import {ACTIVITIES} from './activity-shops.js';
import {openActivity} from './activity-games.js';

export const STAMP_SETS={
 moonStamps:['月海码头','环形山口','静海脚印','地出观景台'],
 cabinStamps:['驾驶舱','观星窗','温室舱','零重力厨房'],
 mimicStamps:['雨伞访客','树皮访客','矿石访客','燕鸦访客']
};

export const FAIR_SHOPS={
 stamps:{name:'银河集章社',coin:'印花票',rate:1,guide:'每次盖一枚没收过的新章。一套四枚，收齐后可以随时翻看。',goods:{
  moonStamps:{name:'月面旅行册',cost:1,stamps:true,note:'收集月面旅行的四处风景。',mark:'☾',color:'#5969a0'},
  cabinStamps:{name:'飞船值班册',cost:1,stamps:true,note:'收集四个飞船舱室的印章。',mark:'⚙',color:'#4a837d'},
  mimicStamps:{name:'伪装访客册',cost:2,stamps:true,note:'看看这次是哪位访客偷偷盖了章。',mark:'✣',color:'#9a587a'}
 }},
 riddles:{name:'星港猜谜馆',coin:'谜豆',rate:1,guide:'买下一本就能反复猜。答完可以翻到下一题。',goods:{
  skyQuiz:{name:'天上有什么',cost:2,play:true,note:'猜太阳、月亮和星星。',mark:'☼',color:'#9a7436'},
  objectQuiz:{name:'船舱里的谜语',cost:2,play:true,note:'用线索猜出日常物件。',mark:'?',color:'#477b85'},
  gameQuiz:{name:'观察员考场',cost:3,play:true,note:'考考你对这款游戏的了解。',mark:'◎',color:'#786a94'}
 }},
 arcade:{name:'轨道游戏厅',coin:'街机豆',rate:1,guide:'每台机器只买一次，之后可以免费再玩。',goods:{
  pulseGame:{name:'信号灯抢拍',cost:3,play:true,note:'等灯亮再按，看你的反应要多少毫秒。',mark:'●',color:'#36846d'},
  codeGame:{name:'星图记忆机',cost:3,play:true,note:'记住三个方向，等星图熄灭后按顺序输入。',mark:'↗',color:'#526aa1'},
  numberGame:{name:'舷窗猜大小',cost:2,play:true,note:'看第一张号码牌，猜第二张比它大还是小。',mark:'±',color:'#ab683a'}
 }},
 canteen:{name:'远航补给茶摊',coin:'茶筹',rate:2,guide:'买一壶，进关自动生效。补时最高到开局时长。',goods:{
  catchTea:{name:'回时薄荷茶',cost:5,uses:2,note:'普通单发直接抓到访客，补回 2 秒。',mark:'♧',color:'#4f824f'},
  crateRadar:{name:'探箱乌龙',cost:4,uses:2,note:'本层收到补给箱，免费扫描 6 秒。需要信号畅通。',mark:'◎',color:'#96662d'},
  radarLead:{name:'引路花茶',cost:6,uses:2,note:'手动扫描时，如果没有正在追踪的目标，标出本层最近的访客 5 秒。',mark:'✿',color:'#a25576'}
 }}
};

// The first answer is correct. Its displayed position rotates between questions.
const quizzes={
 skyQuiz:[
  ['白天把光和热送到地球的是谁？','太阳','月亮','北极星'],
  ['围着地球转，一月里看起来时圆时弯。','月亮','火星','太阳'],
  ['夜里常用来辨认北方的是哪颗星？','北极星','金星','太阳']
 ],
 objectQuiz:[
  ['有许多齿，却只会给头发排队。','梳子','尺子','牙刷'],
  ['越擦字，自己越变小。','橡皮','铅笔盒','毛巾'],
  ['两根指针绕圈跑，自己一步也不走。','挂钟','指南针','风车']
 ],
 gameQuiz:[
  ['分身跳跳星抓到访客后，会多出几只？','三只','一只','五只'],
  ['想在换层时自动扫描，要去哪家店？','楼层测绘局','疾行驿站','银河集章社'],
  ['命中访客时有机会收走附近箱子的服务是哪项？','命中牵箱','快速复频','高跳训练']
 ]
};

export function createFairCounter(area){
 let timer,stopActivity,quizIndex={};
 function clear(){
  stopActivity?.();stopActivity=null;clearTimeout(timer);delete area.dataset.activity;
  area.replaceChildren();area.hidden=true;
 }
 function line(value){const p=document.createElement('p');p.textContent=value;area.append(p);return p;}
 function button(label,click){const b=document.createElement('button');b.textContent=label;b.onclick=click;area.append(b);return b;}
 function play(id){
  clear();area.hidden=false;
  if(Object.hasOwn(ACTIVITIES,id)){
   area.dataset.activity=id;stopActivity=openActivity(area,id);area.scrollIntoView({block:'nearest'});return;
  }
  const again=(msg)=>{clear();area.hidden=false;line(msg);button(quizzes[id]?'下一题':'再玩一次',()=>play(id));};
  if(quizzes[id]){
   const i=quizIndex[id]??0,q=quizzes[id][i];quizIndex[id]=(i+1)%quizzes[id].length;
   line(q[0]);
   for(let j=0;j<3;j++){
    const answer=q[1+(i+j+1)%3];
    button(answer,()=>again(answer===q[1]?'答对了！':'答案是「'+q[1]+'」。'));
   }
  }else if(id==='numberGame'){
   const first=1+Math.floor(Math.random()*9);
   let second=1+Math.floor(Math.random()*8);if(second>=first)second++;
   line('第一张是 '+first+'。第二张也是 1 到 9，两张不同。');
   for(const larger of [true,false])button(larger?'猜大':'猜小',()=>again('第二张是 '+second+'，'+((second>first)===larger?'猜中了！':'这次没猜中。')));
  }else if(id==='pulseGame'){
   const signal=line('等绿灯……');let start=null;
   const key=button('抢拍',()=>again(start===null?'抢早了！':'反应时间 '+Math.round(performance.now()-start)+' 毫秒。'));
   timer=setTimeout(()=>{signal.textContent='绿灯亮了！';key.style.background='#b7eabc';start=performance.now();},1000+Math.random()*1700);
  }else if(id==='codeGame'){
   const arrows=['↑','→','↓','←'],code=Array.from({length:3},()=>arrows[Math.floor(Math.random()*4)]);
   const prompt=line('记住星图　'+code.join('　'));let index=0;
   timer=setTimeout(()=>{
    prompt.textContent='请按刚才的顺序输入。';
    for(const arrow of arrows)button(arrow,()=>{
     if(arrow!==code[index])return again('刚才的星图是 '+code.join('　')+'。');
     if(++index===3)return again('三个方向全记对了！');
     prompt.textContent='已记对 '+index+' 个方向。';
    });
   },1800);
  }
  area.scrollIntoView({block:'nearest'});
 }
 return {play,clear};
}

