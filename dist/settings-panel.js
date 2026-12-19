import {options,modes,modeRules,lootRules,setMode} from './game-settings.js';
export function setupLevels(){
 const host=document.getElementById('difficultySettings'),trigger=document.getElementById('difficultyBtn');
 if(!host||!trigger)return;
 const message=document.createElement('div');message.setAttribute('role','status');
 const cards={};
 for(const [group,title] of [['game','游戏难度'],['loot','材料难度']]){
   const card=document.createElement('section');
   card.innerHTML='<h3>'+title+'</h3><div role="group" aria-label="'+title+'"></div><p></p>';
   for(const [value,entry] of Object.entries(modes)){
     const b=document.createElement('button');b.textContent=entry.name;b.dataset.mode=value;
     b.onclick=()=>{
       try{setMode(group,value);render();message.textContent='已保存 · '+title+'已调为'+entry.name+'。材料在下次进关时刷新。';}
       catch{message.textContent='本机存储不可用，未能保存难度。';}
     };
     card.querySelector('div').append(b);
   }
   cards[group]=card;host.append(card);
 }
 host.append(message);
 function render(){
   const g=modeRules(),m=lootRules();
   trigger.textContent='★ 难度设置';
   for(const [group,card] of Object.entries(cards)){
     for(const b of card.querySelectorAll('button'))b.setAttribute('aria-pressed',String(options[group]===b.dataset.mode));
   }
   cards.game.querySelector('p').textContent='倒计时速度 ×'+g.clock+' · 非秒杀攻击 ×'+g.damage+' · 提示时长 ×'+g.hint+'。锻造 '+g.grace+' 秒内满分，解谜、种树和水路也会调整。';
   cards.loot.querySelector('p').textContent='镜心晶 '+m.rates[0]+'%～'+m.rates.at(-1)+'% · 拾取半径 '+m.radius+' 米。每批 '+m.steel+' 处星钢'+(m.extra?'，除镜心晶外每处多捡 1 个。':'，买卖价格不变。');
 }
 message.textContent='分别选择，自动保存。默认均为标准，地图星级仅供参考。';
 render();
}