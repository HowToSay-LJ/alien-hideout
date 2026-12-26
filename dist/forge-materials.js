import {lootRules,lootModes} from './game-settings.js';
export const materials={
 wood:{name:'硬木',color:'#f1ad70'},
 iron:{name:'铁矿',color:'#b5cfdf'},
 steel:{name:'星钢',color:'#6fe3f6'},
 prism:{name:'镜心晶',color:'#db9aff'}
};
export const recipes={
 spear:{wood:2,iron:1},
 sword:{wood:1,iron:3},
 great:{wood:2,iron:4},
 orbit:{wood:4,iron:8,steel:2},
 comet:{wood:5,iron:10,steel:3},
 rain:{wood:6,iron:12,steel:4},
 chicken:{wood:8,iron:12,steel:3},
 jiang:{prism:2},
 mirror:{wood:40,iron:80,steel:24,prism:8},
 dragon:{steel:50,prism:3},
 wand:{wood:50,iron:100,steel:30,prism:3},
 rush:{wood:30,iron:90,steel:55,prism:6},
 bow:{wood:60,iron:80,steel:60,prism:8},
 magnet:{wood:60,iron:150,steel:90,prism:9},
 factory:{wood:45,iron:120,steel:75,prism:7},
 capsule:{wood:55,iron:88,steel:36,prism:3}
};
export const tier=kind=>['magnet','factory','capsule'].includes(kind)?'工厂':kind==='jiang'?'进阶':recipes[kind].prism?'传说':recipes[kind].steel?'进阶':'普通';
export function stock(w,key){
 const n=w.forgeMaterials?.[key];
 return Number.isSafeInteger(n)&&n>0?n:0;
}
export const affordable=(w,kind)=>Object.entries(recipes[kind]).every(([k,n])=>stock(w,k)>=n);
export function payMaterials(w,kind){
 if(!affordable(w,kind))throw Error('锻造材料不足，去普通关收集材料吧。');
 for(const [k,n] of Object.entries(recipes[kind]))w.forgeMaterials[k]-=n;
}
// One independent roll per ordinary mission entry, regardless of floor count.
export const prismRates=lootModes.normal.rates;
export function rollPrism(level,random=Math.random){
 return random()<(lootRules().rates[level]??0)/100;
}
export const prices={wood:50,iron:100,steel:2500,prism:100000};
export const sellPrice=key=>prices[key]/2;
export function quote(order){
 let total=0;
 for(const [key,amount] of Object.entries(order)){
   if(!Object.hasOwn(prices,key)||!Number.isSafeInteger(amount)||amount<1)throw Error('请输入正整数数量。');
   total+=prices[key]*amount;
 }
 if(!total||!Number.isSafeInteger(total))throw Error('请检查购买数量。');
 return total;
}
export const missing=(w,kind)=>Object.fromEntries(Object.entries(recipes[kind])
 .map(([key,n])=>[key,n-stock(w,key)]).filter(([,n])=>n>0));
export function drops(random=Math.random){
 const pool=[...Array(6).fill('wood'),...Array(8).fill('iron'),...Array(lootRules().steel).fill('steel')];
 for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [pool[i],pool[j]]=[pool[j],pool[i]];
 }
 return pool;
}
export const describe=bundle=>Object.entries(bundle).map(([k,n])=>materials[k].name+' ×'+n).join('　');
