export const dragons=[
 ['金龙','万剑归宗','#ffda54','百米内召来金剑，追斩最多 12 个目标',100],
 ['木龙','万果穿心','#6dff91','催生七棵果树，尖果穿刺林中 24 米内的敌人',85],
 ['水龙','洪水滔天','#54d9ff','洪水朝目标涌去，席卷半径 65 米的区域',65],
 ['火龙','天火陨落','#ff6841','召来五颗火陨石，每颗炸开 12 米',95],
 ['土龙','地裂山崩','#eaa267','岩刺锁定敌人破土，横扫 85 米长、30 米宽的地带',85]
].map(([name,skill,color,detail,range],index)=>({name,skill,color,desc:skill+' · '+detail,range,index,mana:100}));
export const dragonEnergy=(item,now)=>Math.min(item.mana,(item.energy??item.mana)+Math.max(0,now-(item.manaAt??now))*.002);
const dragonLife=3000;
export const dragonStats=score=>({mana:score*3,power:150,range:100,speed:2,life:dragonLife});
export const dragonWear=25;
export const eclipseMana=30;
export function exchangeDragonMana(item,amount,now){
 if(item?.kind!=='dragon'||![1,10,'quick'].includes(amount))return null;
 const energy=dragonEnergy(item,now);
 if(amount==='quick'){
   const credit=item.manaCredit??0;
   const gained=Math.min(500,item.mana-Math.floor(energy),3*(item.durability-dragonWear)+credit);
   if(gained<=0)return null;
   const spent=Math.max(0,Math.ceil((gained-credit)/3));
   item.durability-=spent;
   item.energy=Math.min(item.mana,energy+gained);
   item.manaCredit=credit+spent*3-gained;
   item.manaAt=now;
   return {spent,gained};
 }
 const spent=Math.min(amount,item.durability-dragonWear,Math.floor((item.mana-energy)/3));
 if(spent<1)return null;
 item.durability-=spent;
 item.energy=energy+spent*3;
 item.manaAt=now;
 return {spent,gained:spent*3};
}
export function upgradeDragon(item){
 if(item?.kind!=='dragon')return;
 if(item.life===1500&&Number.isInteger(item.durability)&&item.durability>0&&item.durability<=item.life){
   item.durability+=dragonLife-item.life;
   item.life=dragonLife;
 }
 if(!Number.isInteger(item.budget)||item.mana!==item.budget)return;
 const extra=item.budget*2;
 if(Number.isFinite(item.energy))item.energy+=extra;
 item.mana+=extra;
 item.points={mana:item.mana};
}