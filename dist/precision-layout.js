export const PRECISION_SUPPLY_SITES=[[0,-20],[-9,-20],[9,-20],[-34,-8],[34,-8],[-32,15],[32,15],[-6,1],[6,4]];
export const PRECISION_EXPANSION_PLANS={
 10:{stations:[[-41,-8],[-37,30],[0,35],[37,30],[41,-8],[0,0]],names:['断裂砂岩壁','废弃提升井','六角蒸馏场','晶砂洗选池','沉沙运输架','干涸绿洲'],colors:[[0xb99c7b,0xa5a58a,0xc4af8a],[0x9a9b87,0xb6a27d,0x83968c],[0xb6a58b,0x8e9b8c,0xc3b28f],[0xa7b4a1,0xb7a890,0x8baba5],[0xb69b77,0x9aa18b,0xa4a9a0],[0x889b6b,0xa6aa85,0x92a78e]]},
 11:{stations:[[-59,-8],[-57,33],[-31,57],[20,59],[56,49],[59,3],[22,16],[-21,13]],names:['沉船拆解滩','货运吊桥','封存冷库','潮汐钟楼','搁浅勘探艇','海缆修理台','盐沼浮岛','折叠光能场'],colors:[[0x9d9984,0x849b95,0xb0ab91],[0x8d9f95,0xb1b69c,0xa39c7e],[0x9dada9,0xb7c3b2,0x89a29c],[0xb2b7a2,0x8c9e99,0xa5aa96],[0xa5b5ae,0x91a6a0,0xb8b99e],[0x85a09a,0xadb7a1,0x8e9c89],[0x88a078,0xa5b28a,0x91aea1],[0x829f9c,0xabb6a2,0xc0b993]]}
};
export function precisionSupplySites(level){
 if(level===9)return PRECISION_SUPPLY_SITES;
 return [[0,-20],[-9,-20],[9,-20],...PRECISION_EXPANSION_PLANS[level].stations.map(([u,v])=>[u+(u<0?-11:11),v-5])];
}
