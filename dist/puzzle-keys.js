export const trials=['spire','trail','rings'];
export const chambers={spire:'高塔花庭',trail:'星桥棋室',rings:'叠环工坊',relic:'藏光宝室'};
export const marks=['☀','☾','✦'];
export const markNames=['太阳','月牙','星星'];
export const keyLabels=['赤铜','青玉','紫晶'];
export const keyCount=s=>s.keys.filter(Boolean).length;
export const insideChamber=s=>Object.hasOwn(chambers,s.room);
export const keyCode=s=>s.marks.map((m,i)=>s.keys[i]?marks[m]:'？').join('  ');
const paths=[[0,1,2,5,4,3,6,7,8],[0,3,6,7,8,5,2,1,4],[2,1,0,3,4,5,8,7,6],[4,3,6,7,8,5,2,1,0]];
export function prepareKeys(r,shuffle){
 const pick=n=>Math.floor(r()*n);
 const turn=pick(4);
 const path=paths[pick(paths.length)].map(i=>{
   for(let k=0;k<turn;k++)i=(i%3)*3+2-Math.floor(i/3);
   return i;
 });
 const seals=shuffle(Array.from({length:27},(_,i)=>[Math.floor(i/9),Math.floor(i/3)%3,i%3]),r).slice(0,5);
 const answer=pick(5),order=shuffle([0,1,2],r);
 return {keys:[false,false,false],doors:shuffle([0,1,2],r),marks:seals[answer],seals,answer,opened:false,
  rise:r()<.5,heights:shuffle([1,2,3,4,5],r),touched:[],
  first:path[0],last:path[8],trail:[],
  discs:[order[0],order[0],order[0]],destination:order[1],selected:-1};
}
const adjacent=(a,b)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3))===1;
function trace(path,end){
 if(path.at(-1)===end)return path.length===9?path:null;
 for(let i=0;i<9;i++){
   if(path.includes(i)||!adjacent(i,path.at(-1)))continue;
   const result=trace([...path,i],end);if(result)return result;
 }
 return null;
}
export function moveDisc(discs,from,to){
 const top=discs.indexOf(from),other=discs.indexOf(to);
 if(top<0||from===to||(other!==-1&&top>other))return null;
 const next=discs.slice();next[top]=to;return next;
}
// With three discs there are only 27 possible positions. Hints recover from arbitrary moves.
function ringHint(s){
 const queue=[[s.discs,null]],seen=new Set([s.discs.join('')]);
 for(const [discs,firstMove] of queue){
   if(discs.every(p=>p===s.destination))return firstMove;
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     const next=moveDisc(discs,i,j);
     if(!next||seen.has(next.join('')))continue;
     seen.add(next.join(''));queue.push([next,firstMove??[i,j]]);
   }
 }
}
export function chamberMission(s){
 const i=trials.indexOf(s.room);
 if(s.room==='vault'){
   if(keyCount(s)===3)return ['打开三钥门','点击对岸镶了三把钥匙的金门。','seal','拿齐了三把钥匙，去对岸的金门。'];
   const k=s.keys.indexOf(false);
   return ['收集三把钥匙','点击通往'+chambers[trials[k]]+'的门，解开机关。','door'+k,'左、右、身后三扇门各有一把钥匙。'];
 }
 if(s.room==='relic'){
   if(s.items.includes('sun'))return ['带棱镜返回日辉密室','点亮着星星的门，回去找太阳板。','return','回到日辉密室，选中棱镜再点太阳板。'];
   if(s.opened)return ['取出日光棱镜','点击正确石匣里升起的金色水晶。','crystal','金色菱形水晶就是日光棱镜。'];
   return ['找出藏棱镜的石匣','寻找标着 '+s.marks.map(m=>markNames[m]).join(' → ')+' 的石匣。','case'+s.answer,'从左到右核对三把钥匙的图案。'];
 }
 if(s.keys[i])return ['已得到'+keyLabels[i]+'钥匙','点击星门，带钥匙返回日辉密室。','return','这间已经解开，点击星门返回。'];
 if(i===0){
   const height=s.rise?s.touched.length+1:5-s.touched.length;
   return ['从'+(s.rise?'低到高':'高到低')+'点塔 '+s.touched.length+'/5','下一座有 '+height+' 层石块。','spire'+s.heights.indexOf(height),'看塔身的层数，点错会重新开始。'];
 }
 if(i===1){
   const n=s.trail.length,way=trace(n?s.trail:[s.first],s.last);
   return ['一笔连亮九格 '+n+'/9',way?'从绿星走到金星，下一步点标记的格子。':'这条路走不通了，点最后亮起的格子退一步。','tile'+(way?way[n]:s.trail.at(-1)),'从绿星到金星，只走上下左右。点最后一格可撤回。'];
 }
 const [from,to]=ringHint(s);
 const cancel=s.selected!==-1&&s.selected!==from;
 return ['把三枚环移到金柱',cancel?'再次点击选中的柱子取消选择。':'这一手从 '+(from+1)+' 号柱移到 '+(to+1)+' 号柱。','rod'+(cancel?s.selected:s.selected===-1?from:to),s.selected<0?'先选柱再选落点，只能小环叠大环。':'已选 '+(s.selected+1)+' 号柱，点击另一根柱子放下环。'];
}
function enter(s,room){
 s.room=room;return {move:true,text:room==='vault'?'返回日辉密室':'进入'+chambers[room]};
}
function giveKey(s,i){
 s.keys[i]=true;
 return {key:true,changed:true,text:'获得'+keyLabels[i]+'钥匙 '+marks[s.marks[i]]+'　·　'+keyCount(s)+' / 3，点星门返回。'};
}
export function chamberAction(s,id){
 const bad=text=>({text,wrong:true}),ok=text=>({text,changed:true});
 const i=trials.indexOf(s.room),k=Number(id.slice(-1));
 if(s.room==='vault'){
   if(/^door[0-2]$/.test(id))return enter(s,trials[k]);
   if(id==='seal')return keyCount(s)===3?enter(s,'relic'):bad('还缺 '+(3-keyCount(s))+' 把钥匙，先去另外三扇门。');
   return {text:'先解开三个房间，集齐钥匙去金门里找棱镜。'};
 }
 if(id==='return')return enter(s,'vault');
 if(s.room==='relic'&&keyCount(s)===3){
   if(s.items.includes('sun'))return {text:'棱镜已到手，点星门回去。'};
   if(s.opened&&id==='crystal')return {prism:true};
   if(!s.opened&&/^case[0-4]$/.test(id)){
     if(k!==s.answer)return bad('图案不匹配。对照钥匙上的图案，再试另一个石匣。');
     s.opened=true;return ok('石匣打开了，点击水晶取出日光棱镜。');
   }
   return {text:chamberMission(s)[1]};
 }
 if(i<0||s.keys[i])return {text:'点星门返回日辉密室。'};
 if(i===0&&/^spire[0-4]$/.test(id)){
   if(s.heights[k]!== (s.rise?s.touched.length+1:5-s.touched.length)){
     s.touched=[];return {...bad('次序不对，五座塔已重置。'),changed:true};
   }
   s.touched.push(k);return s.touched.length===5?giveKey(s,i):ok('已点亮 '+s.touched.length+' / 5 座塔');
 }
 if(i===1&&/^tile[0-8]$/.test(id)){
   const tail=s.trail.at(-1);
   if(k===tail){s.trail.pop();return ok('已撤回一步。');}
   if(tail==null&&k!==s.first)return bad('从绿星出发。');
   if(s.trail.includes(k)||tail!=null&&!adjacent(tail,k))return bad('只能走到相邻的空格。点最后一格可撤回。');
   if(k===s.last&&s.trail.length!==8)return bad('金星要留到最后一格。');
   s.trail.push(k);
   return s.trail.length===9?giveKey(s,i):ok('星桥已接通 '+s.trail.length+' / 9');
 }
 if(i===2&&/^rod[0-2]$/.test(id)){
   if(s.selected===k){s.selected=-1;return ok('已取消选择。');}
   if(s.selected===-1){
     if(!s.discs.includes(k))return bad('这根柱子上没有环。');
     s.selected=k;return ok('选中了 '+(k+1)+' 号柱最上面的环。');
   }
   const next=moveDisc(s.discs,s.selected,k);
   if(!next)return bad('大环不能放在小环上，换个位置。');
   s.selected=-1;s.discs=next;
   return next.every(p=>p===s.destination)?giveKey(s,i):ok('已移动一枚环。');
 }
 return {text:chamberMission(s)[1]};
}
