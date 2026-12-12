// Editorial first-clear ratings: search area, camouflage, pace and forgiveness.
// These describe the existing rules; they never alter mission resources.
export const DIFFICULTY_MAX=10;
export const DIFFICULTY=[
 {score:1,label:'入门',focus:'熟悉观察',reason:'范围最小，目标少，适合练习放大找破绽。'},
 {score:2,label:'轻松',focus:'细节辨认',reason:'货箱、船坞和岸边的遮挡更多，搜索范围略增。'},
 {score:3.5,label:'标准',focus:'分区搜索',reason:'外围区域增加，沙地与矿石同色，需要逐区检查。'},
 {score:4.5,label:'进阶',focus:'转动镜头',reason:'广域地图无法一眼看全，冰雪伪装更难辨认。'},
 {score:5.5,label:'挑战',focus:'复杂遮挡',reason:'植被与遗迹层叠，叶片、螺壳等伪装容易混淆。'},
 {score:6.5,label:'高难',focus:'大范围排查',reason:'矿区广阔，目标分散，矿石与机械类伪装难找。'},
 {score:8,label:'专家',focus:'双层随机',reason:'双层随机藏点，提示稀少，需要跨层规划搜索。'},
 {score:9,label:'严苛',focus:'搜索速度',reason:'同样的时间与提示，要搜索更大的双层空间和更多目标。'},
 {score:10,label:'极限',focus:'三层高压',reason:'三层共 90 位目标，十分钟内要兼顾排查速度和准确率。'},
 {score:8,label:'专家',focus:'短程零失误',reason:'地图较小，但只有两分钟、零提示，任何一枪打空即失败。'},
 {score:9,label:'严苛',focus:'限时零失误',reason:'仍是两分钟和零容错，区域更大、目标更多。'},
 {score:10,label:'极限',focus:'精准冲刺',reason:'两分钟找齐 24 位目标，零提示、零容错，平均仅 5 秒一位。'},
 {score:9,label:'高难',focus:'长程综合',reason:'十二层共 202 位目标，考验持续排查和道具分配；末三层共享 3 次容错。'}
];
export function difficultyBadge(index){
 const d=DIFFICULTY[index],stars='★'.repeat(DIFFICULTY_MAX);
 return '<span class="difficulty-badge difficulty-tier-'+Math.ceil(d.score/2)+'" aria-label="难度 '+d.score+' 星，满分 '+DIFFICULTY_MAX+' 星，'+d.label+'"><span class="difficulty-stars" aria-hidden="true">'+stars+'<span style="width:'+d.score/DIFFICULTY_MAX*100+'%">'+stars+'</span></span><span class="difficulty-score">'+d.score.toFixed(1)+' / '+DIFFICULTY_MAX+'</span><span class="difficulty-label">'+d.label+'</span></span>';
}
