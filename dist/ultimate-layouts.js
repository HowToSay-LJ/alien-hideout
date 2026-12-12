// Survey coordinates for two deliberately different deck plans.
export const ULTIMATE_PLANS={
 7:{stations:[[-99,0],[-98,45],[-76,96],[-27,105],[29,102],[81,94],[102,43],[99,-1],[-18,12],[32,32]],names:['潮汐船坞','海上能源港'],colors:[[0x859da3,0xb9b6a0,0x709392,0xa0ac98],[0xa7b9aa,0xd0c5a2,0x8ca399,0xa0b18a]]},
 8:{stations:[[-124,0],[-123,57],[-96,125],[-37,132],[41,130],[106,122],[126,57],[124,-1],[-18,12],[31,34]],names:['熔岩锻造层','冰封档案层','星环控制层'],colors:[[0xa99482,0xc0aa88,0x8e9190,0xa98b77],[0xa9bcc3,0xd0d6c8,0x93aeb7,0xb1bab3],[0xa5acb5,0xd3c8ac,0x8f9fa9,0xb8ad93]]}
};
export function ultimateSupplySites(level,floor){
 const p=ULTIMATE_PLANS[level];
 return [[0,-15],[-9,-17],[12,-19],...p.stations.map(([u,v])=>[u+Math.sign(u)*15,v-10])];
}
