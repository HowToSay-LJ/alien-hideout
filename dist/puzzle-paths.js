// Three seals per major puzzle. A side room can use one simple mechanism, never another set of seals.
export const routes={
 switch:['开关',['lever0','lever1','lever2'],['pairs','spire','relay'],'解开三处开关','点击分散的红柄，解开各自的机关室。'],
 sun:['光束',['door0','door1','door2'],['mirror','trail','mosaic'],'校准三道光束','重新进入三扇侧门，校准棱镜光路。'],
 rune:['符印',['rune0','rune1','rune2'],['rings','orbit','echo'],'唤醒书库符印','解开三个符印里的谜，再按石碑顺序点亮。'],
 moon:['光珠',['pearl0','pearl1','pearl2'],['water','pairs','weight'],'为月光石集齐光珠','点击水幕前的光珠，解开三处封印。'],
 dial:['齿轮',['dial0','dial1','dial2'],['spire','trail','relay'],'修复罗盘齿轮','分别解开三座罗盘里的机关，再转动指针。'],
 water:['水源',['pipe0','pipe1','pipe3'],['echo','pairs','spire'],'找回三处水源','点有光环的弯管，进入地下水室。'],
 weight:['砝码',['fruit0','fruit1','fruit2'],['mosaic','rings','mirror'],'找回天平砝码','先点带光环的果盘，拿到三枚砝码。'],
 echo:['音符',['bell0','bell1','bell3'],['relay','orbit','trail'],'找回三枚音符','点有光环的钟，进入钟里的回声室。'],
 orbit:['星核',['planet1','planet2','planet3'],['water','mosaic','weight'],'唤醒行星星核','进入带光环的行星，找回三颗星核。'],
 mirror:['镜片',['mirror0','mirror1','mirror2'],['pairs','spire','grid'],'拼回三面镜片','进入三面光镜，解开镜子里的机关。'],
 grid:['星火',['lamp0','lamp4','lamp8'],['rings','relay','echo'],'收集三团星火','从带光环的星灯进入，点燃星火。']
};
export const annexes={pairs:'双子石阵',mosaic:'彩石阶梯',relay:'轮转星盘'};
export function prepareAnnex(r,shuffle){
 const tiles=shuffle([1,2,3,4,5,6],r);
 if(tiles.every((n,i)=>n===i+1))tiles.reverse();
 return {faces:shuffle([0,1,2,3,0,1,2,3],r),turned:[],matched:[],tiles,choice:-1,
   pattern:shuffle([0,1,2],r),rolls:[0,1,2].map(()=>1+Math.floor(r()*2))};
}
export function annexHint(s){
 if(s.room==='pairs'){
   const single=s.turned.length===1?s.turned[0]:-1;
   const i=s.faces.findIndex((value,k)=>!s.matched.includes(k)&&k!==single&&(single===-1||s.faces[single]===value));
   return ['翻出相同的宝石 '+s.matched.length/2+' / 4','两块相同颜色的宝石可以配成一对。','pair'+i,'每次翻两块，找齐四对。'];
 }
 if(s.room==='mosaic'){
   const i=s.tiles.findIndex((v,j)=>v!==j+1),j=s.tiles.indexOf(i+1);
   const k=s.choice===-1||s.choice===j?i:s.choice===i?j:s.choice;
   return ['按宝石数量排列石盘','从后排左端开始，按 1 到 6 排列。先把 '+(i+1)+' 颗宝石换回原位。','swap'+k,'点击两个石盘互换，后排 1 到 3，前排 4 到 6。'];
 }
 const i=s.rolls.findIndex(Boolean);
 return ['让每一列颜色一致','让每一列的颜色和后方的三颗样石相同。','row'+i,'点任意一排，三颗宝石会一起向右移一格。'];
}
export function annexAction(s,id){
 const k=Number(id.slice(-1)),step=text=>({text,changed:true}),done={cleared:true};
 if(s.room==='pairs'&&/^pair[0-7]$/.test(id)){
   if(s.matched.includes(k))return {text:'这一对已经找到了。'};
   if(s.turned.length===2)s.turned=[];
   if(s.turned.includes(k))return {text:'再翻另一块。'};
   s.turned.push(k);
   if(s.turned.length===1)return step('记住颜色，再找一块相同的宝石。');
   if(s.faces[k]!==s.faces[s.turned[0]])return step('颜色不同，再翻一块试试。');
   s.matched.push(...s.turned);s.turned=[];
   return s.matched.length===8?done:step('找到一对！');
 }
 if(s.room==='mosaic'&&/^swap[0-5]$/.test(id)){
   if(s.choice===-1){s.choice=k;return step('再点另一个石盘交换位置。');}
   const j=s.choice;s.choice=-1;
   [s.tiles[j],s.tiles[k]]=[s.tiles[k],s.tiles[j]];
   return s.tiles.every((v,i)=>v===i+1)?done:step(j===k?'取消选择。':'两个石盘已经交换。');
 }
 if(s.room==='relay'&&/^row[0-2]$/.test(id)){
   s.rolls[k]=(s.rolls[k]+1)%3;
   return s.rolls.every(v=>!v)?done:step('这一排向右移动了一格。');
 }
 return {text:annexHint(s)[1]};
}
export const activeRoute=s=>{
 if(s.small||s.waiting||s.completed)return null;
 const t=s.plan[s.solved],route=routes[t];
 if(!route||s.room!==({switch:'yard',sun:'vault',rune:'study',moon:'hall',dial:'hall'})[t]&&s.room!==t)return null;
 const count=s.visits[t]?.filter(b=>b?.completed).length||0;
 return count===3?null:{t,count,label:route[0],sites:route[1],types:route[2],objective:route[3],help:route[4]};
};
export function routeInfo(s,route){
 const id=route.sites.find((_,i)=>!s.visits[route.t]?.[i]?.completed);
 return [route.objective+' '+route.count+' / 3',route.help,id,route.help];
}
