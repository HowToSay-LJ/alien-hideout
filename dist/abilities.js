// Reference demands for a first clear, based on the current map rules.
// These are map characteristics, not measurements of the player's skill.
export const ABILITY_AXES=[
 {name:'眼力',description:'识别同色伪装，发现细小的身体破绽。'},
 {name:'搜索速度',description:'在限时内覆盖各个区域，减少重复搜索。'},
 {name:'射击准确率',description:'命中小目标，并适应关卡的失误容错。'},
 {name:'耐心',description:'持续观察、反复检查，完成长程或跨层搜索。'},
 {name:'资源分配',description:'安排弹药、提示与搜索道具的使用时机。'}
];
// Eye, speed, accuracy, patience, resource management. Half points allowed.
export const ABILITY_SCORES=[
 [2,1,1.5,1,1],
 [3,2,2,2,1.5],
 [4,3,2.5,3.5,2.5],
 [5.5,4,3.5,4.5,3.5],
 [6.5,4.5,4.5,6,4],
 [7,5.5,5,7,4.5],
 [8,7,7.5,7.5,8],
 [8.5,8.5,8,8.5,8.5],
 [9,10,9,9,9],
 [6.5,7.5,10,6,8.5],
 [7.5,9,10,7.5,9],
 [8.5,10,10,8.5,9.5],
 [9,8.5,9,9,9]
];
export function abilityOrder(axis=-1){
 const order=ABILITY_SCORES.map((_,i)=>i);
 if(Number.isInteger(axis)&&axis>=0&&axis<ABILITY_AXES.length)order.sort((a,b)=>ABILITY_SCORES[b][axis]-ABILITY_SCORES[a][axis]||a-b);
 return order;
}
