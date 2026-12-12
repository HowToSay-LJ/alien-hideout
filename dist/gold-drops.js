import {ELITE_WEAPONS,SUPER_WEAPONS,FUSION_WEAPONS} from './elite-weapons.js';

// Keep the pools disjoint even when a store item appears under several tabs.
export const DROP_ODDS=[
  ['super','超级武器',5],['fusion','融合武器',5],['ordinary','普通武器',50],
  ['lasting','持续武器',15],['elite','百金武器',25]
];
export function buildIslandDraw(items,lasting){
  const pools=Object.fromEntries(DROP_ODDS.map(([key])=>[key,[]]));
  for(const id of Object.keys(items)){
    const tier=Object.hasOwn(SUPER_WEAPONS,id)?'super':Object.hasOwn(FUSION_WEAPONS,id)?'fusion':
      lasting(id)?'lasting':Object.hasOwn(ELITE_WEAPONS,id)?'elite':'ordinary';
    pools[tier].push(id);
  }
  return (main,random)=>{
    let ceiling=0;
    const roll=main?0:random();
    const [tier,category]=DROP_ODDS.find(([, ,weight])=>roll<(ceiling+=weight)/100);
    const pool=pools[tier],id=pool[Math.floor(random()*pool.length)];
    return {id,tier,category,label:items[id].name};
  };
}
