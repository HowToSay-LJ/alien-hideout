const key='alien-hideout-difficulty-v1';
export const modes={
 easy:{name:'轻松',clock:.7,damage:1.5,hint:1.6,grace:8,steps:-1,twists:.6},
 normal:{name:'标准',clock:1,damage:1,hint:1,grace:4,steps:0,twists:1},
 hard:{name:'困难',clock:1.35,damage:.8,hint:.65,grace:2,steps:1,twists:1.5}
};
export const lootModes={
 easy:{name:'轻松',rates:[15,18,21,24,27,30,34,38,42,46,50,55,60],radius:3.2,extra:1,steel:3},
 normal:{name:'标准',rates:[5,7,9,11,13,15,17,19,21,23,25,27,30],radius:1.6,extra:0,steel:2},
 hard:{name:'困难',rates:[2,3,4,5,6,7,8,9,10,11,12,13,15],radius:1,extra:0,steel:1}
};
const clean=v=>Object.hasOwn(modes,v)?v:'normal';
function read(){
 try{const p=JSON.parse(localStorage.getItem(key));return {game:clean(p?.game),loot:clean(p?.loot)};}
 catch{return {game:'normal',loot:'normal'};}
}
export const options=read();
export const modeRules=()=>modes[options.game];
export const lootRules=()=>lootModes[options.loot];
export const hitPower=base=>base>=100?base:Math.round(base*modeRules().damage*100)/100;
export function setMode(group,value){
 if(!['game','loot'].includes(group)||!Object.hasOwn(modes,value))return false;
 const next={...read(),[group]:value};
 localStorage.setItem(key,JSON.stringify(next));
 Object.assign(options,next);return true;
}