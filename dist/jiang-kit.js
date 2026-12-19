export const gearPrices=[0,5,15,30];
export const jiangGear={
 power:{slot:'手杖',names:['木杖','辉铜杖','雷光杖','日冕杖'],values:[40,50,70,100]},
 speed:{slot:'领结',names:['布领结','绸领结','疾风结','极光结'],values:[1.5,2,3,4]},
 life:{slot:'发条',names:['铜发条','银发条','金发条','永星轮'],values:[1000,1250,1750,2500]},
 range:{slot:'单片镜',names:['平光镜','水晶镜','追星镜','天穹镜'],values:[30,45,75,120]},
 mana:{slot:'怀表',names:['铁怀表','月光表','星砂表','时空表'],values:[100,140,200,300]},
 stride:{slot:'皮鞋',names:['礼鞋','轻履','疾步靴','闪星靴'],values:[3,3.5,4,4.5]}
};
export const slots=Object.keys(jiangGear);
export const gearName=(axis,cost)=>jiangGear[axis].names[gearPrices.indexOf(cost)];
export const school={
 special:['专属','#ffd678'],
 shot:['远程','#ffda72'],swarm:['群攻','#69f5ca'],blast:['爆炸','#ff8652'],
 chain:['连锁','#7cceff'],pierce:['穿透','#f39aff'],wave:['震波','#fff3b2']
};
// name, cost, cooldown, damage %, range multiplier, maximum targets, effect radius
const catalogue={
 shot:[['飞星弹',5,1.3,135,1.25,1],['快枪礼',8,.65,120,1.1,1],['远望之光',12,2.5,175,2,1],['破甲银弹',16,3,240,1.5,1],['追月狙击',22,2,200,3,1],['落日终章',30,1.5,300,4,1]],
 swarm:[['双燕',5,2,85,1,2],['三叶飞镖',8,2.8,95,1,3],['四角星',12,3,100,1.2,4],['蜂鸟齐鸣',16,1.8,70,1,6],['流星阵',22,4.5,135,1.5,7],['万花礼炮',30,6,150,2,12]],
 blast:[['脆响炮',5,2,130,1,3,4],['火花桶',8,2.5,120,1,5,7],['红莲弹',12,3,175,1.2,5,8],['重力焰火',16,4,140,1.5,8,14],['火山礼盒',22,5,210,1,10,12],['超新星',30,7,250,2,16,22]],
 chain:[['跳电',5,1.5,95,1,3,6],['蓝弧',8,2,110,1,4,9],['雷音',12,2.5,130,1,5,12],['闪电接力',16,3,100,1,9,16],['长空雷链',22,4,160,1.5,8,24],['风暴乐章',30,5,180,2,14,28]],
 pierce:[['银针',5,1.5,125,1.3,3,1.2],['流光箭',8,2,145,1.6,4,2],['破晓枪',12,2.5,175,2,5,3],['虹光束',16,3,150,2,8,5],['星轨炮',22,4,210,3,10,6],['天河贯日',30,5,250,4,15,9]],
 wave:[['踏地',5,1.5,140,1,4,6],['钟声',8,2,125,1,6,10],['回音壁',12,3,180,1,7,13],['音爆环',16,4,150,1,10,18],['金钟齐鸣',22,5,200,1,12,24],['大地谢幕',30,6,260,1.5,18,36]]
};
export const skills=Object.fromEntries(Object.entries(catalogue).flatMap(([type,rows])=>rows.map(([name,cost,cooldown,power,reach,limit,radius],i)=>{
 const id=type+i;
 return [id,{id,type,name,cost,mana:8+cost,cooldown,power,reach,limit,radius}];
})));
Object.assign(skills,{
 copies:{name:'分身术',cost:30,mana:40,cooldown:25,duration:20,description:'召出 5 个分身，持续 20 秒。继承攻击、攻速、移速与射程，独立追敌。'},
 surge:{name:'魔力爆发',cost:20,mana:20,cooldown:25,duration:10,description:'接下来 10 秒释放技能不消耗魔力，冷却照常计算。'},
 ruin:{name:'毁灭领域',cost:30,mana:60,cooldown:15,power:200,radius:100,description:'攻击同层 100 米内所有敌人，无视掩体，造成 200% 攻击伤害。'},
 valor:{name:'越战越勇',cost:20,passive:true,description:'被动 · 本体或分身每击败 1 个敌人，攻击力 +5%，本局持续叠加。'}
});
for(const id of ['copies','surge','ruin','valor'])Object.assign(skills[id],{id,type:'special',reach:1});
export const activeSkills=p=>p.skills.filter(id=>!skills[id].passive);
export const manaCost=(item,id,now=Date.now())=>!id||item.freeUntil>now?0:id==='control'?10:skills[id].mana;
export function countDefeats(run,item,n){
 if(item.kind!=='jiang'||!item.points.skills.includes('valor')||!n)return;
 const totals=run.jiangDefeats??={};
 totals[item.id]=(totals[item.id]??0)+n;
}
export function battlePower(item,run){
 const count=item.points.skills.includes('valor')?run.jiangDefeats?.[item.id]??0:0;
 return Math.round(item.power*(100+5*count))/100;
}
export const starter=()=>({power:0,speed:0,life:0,range:0,stride:0,mana:0,control:false,skills:[]});
export const kitStats=p=>Object.fromEntries(slots.map(k=>[k,jiangGear[k].values[gearPrices.indexOf(p[k])]]));
// Read the shoe selection so older summons also use the new walking speed.
export const moveSpeed=p=>jiangGear.stride.values[gearPrices.indexOf(p.stride)]??3;
export const controlCost=5;
export const kitCost=p=>(p.control?controlCost:0)+slots.reduce((n,k)=>n+p[k],0)+p.skills.reduce((n,id)=>n+skills[id].cost,0);
export function validKit(p,budget){
 if(!p||typeof p.control!=='boolean'||!slots.every(k=>gearPrices.includes(p[k]))||!Array.isArray(p.skills)||
    new Set(p.skills).size!==p.skills.length||!p.skills.every(id=>typeof id==='string'&&Object.hasOwn(skills,id)))return false;
 const cost=kitCost(p);
 return cost>0&&cost<=budget;
}
// Hotkeys are a window into the loadout, not a limit on equipped skills.
export const skillKeys=['Z','X','F'];
export function skillPage(ids,index){
 const count=Math.max(1,Math.ceil(ids.length/skillKeys.length));
 const page=((index%count)+count)%count;
 const start=page*skillKeys.length;
 return {page,count,list:ids.slice(start,start+skillKeys.length)};
}
export function manaLeft(item,now=Date.now()){
 const seconds=Math.max(0,(now-(item.manaAt??now))/1000);
 return Math.min(item.mana,(item.energy??item.mana)+seconds*5);
}
export function canCast(item,id,now=Date.now()){
 if(item?.kind!=='jiang'||item.durability<=0)return false;
 if(id==='control')return item.points.control&&manaLeft(item,now)>=manaCost(item,id,now);
 if(now<(item.nextHit??0))return false;
 if(!id)return true;
 return !!skills[id]&&!skills[id].passive&&item.points.skills.includes(id)&&manaLeft(item,now)>=manaCost(item,id,now)&&now>=(item.cooldowns?.[id]??0);
}
export function skillText(s,v){
 if(s.type==='special')return s.description+(s.passive?'':' '+s.mana+' 魔 · 冷却 '+s.cooldown+' 秒');
 const area={shot:'单体',swarm:'齐射',blast:'爆炸半径 '+s.radius+' 米',chain:'每跳 '+s.radius+' 米',pierce:'直线半宽 '+s.radius+' 米',wave:'自身周围'}[s.type];
 return Math.round(v.power*s.power/100)+' 伤害 · '+(s.type==='wave'?s.radius:Math.round(v.range*s.reach*10)/10)+' 米 · '+area+(s.limit>1?' · 最多 '+s.limit+' 个':'')+' · '+s.mana+' 魔 · '+s.cooldown+' 秒';
}
