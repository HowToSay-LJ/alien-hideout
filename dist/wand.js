const families=[
 ['远程 星矢 追月 穿云 极光 天际线','#66eaff'],
 ['连击 双闪 三叠 四重奏 流光舞 六芒阵','#bd99ff'],
 ['爆炸 火花雷 炎环 熔岩弹 日冕 星核爆','#ff9356'],
 ['闪电 电弧 雷链 风暴网 万钧雷 雷暴云','#ffe076'],
 ['散射 双子 扇羽 星簇 孔雀屏 流星群','#64ffbb'],
 ['重击 晶锤 裂岩 破甲 龙息 陨星','#ff88bf']
];
export const book=families.flatMap(([names,color],school)=>names.split(' ').map((name,i)=>{
 const rank=[2,1,3,4,5,6][i];
 const attrs=[
  {range:24+rank*16},{hits:rank+1},{radius:3+rank*3},
  {chain:rank+1},{count:rank+1},{bonus:20*rank}
 ][school];
 return {id:school*6+i,name,color,school,rank,cost:rank*5+[0,5,5,4,3,2][school],...attrs};
}));
export const blank=()=>({known:[],pairs:[],crystals:0});
function pairFee(a,b){
 const schools=[book[a].school,book[b].school].sort().join('');
 return (schools==='12'?110:['13','14','23','24'].includes(schools)?70:schools.includes('1')||schools.includes('2')?35:15)+book[a].cost+book[b].cost;
}
export function fee(...ids){
 let base=0;
 for(let i=1;i<ids.length;i++)for(let j=0;j<i;j++)base=Math.max(base,pairFee(ids[i],ids[j]));
 return base+3*(ids.length-2);
}
export function spell(ids){
 const parts=ids.map(i=>book[i]).sort((a,b)=>a.school-b.school||a.id-b.id);
 const total=k=>parts.reduce((s,x)=>s+(x[k]||0),0);
 const hits=1+total('hits')-parts.filter(x=>x.hits).length;
 const radius=total('radius'),count=1+total('count')-parts.filter(x=>x.count).length;
 const chain=total('chain'),range=total('range')||16;
 const power=32+total('bonus')+parts.reduce((s,x)=>s+(x.school===0?x.rank*4:x.rank*2),0);
 const mana=6+total('rank')*3+4*(hits-1)+Math.ceil(radius/2)+chain+count-1+12*(ids.length-1);
 const name=ids.length===2&&parts[0].id===6&&parts[1]?.id===12?'连续爆炸':parts.map(x=>x.name).join('');
 const desc=[power+' 伤害',range+' 米',hits>1&&(radius?'连续爆炸 '+hits+' 次':hits+' 连击'),radius&&'爆炸半径 '+radius+' 米',chain&&'弹射 '+chain+' 次',count>1&&'齐射 '+count+' 个目标'].filter(Boolean).join(' · ');
 return {name,desc,range,power,mana,hits,radius,count,chain,color:parts.at(-1).color};
}
export const spells=p=>[...p.pairs,...p.known.map(i=>[i])].map(spell);
export const cost=p=>p.crystals*5+p.known.reduce((s,i)=>s+book[i].cost,0)+p.pairs.reduce((s,pair)=>s+fee(...pair),0);
export function valid(p,budget){
 return Array.isArray(p.known)&&p.known.length>0&&new Set(p.known).size===p.known.length&&p.known.every(i=>Number.isInteger(i)&&book[i])&&
 Array.isArray(p.pairs)&&p.pairs.every(pair=>Array.isArray(pair)&&pair.length>=2&&pair.every((i,j)=>p.known.includes(i)&&(!j||pair[j-1]<i))&&spell(pair).mana<=wandStats(p).mana)&&new Set(p.pairs.map(String)).size===p.pairs.length&&Number.isInteger(p.crystals)&&p.crystals>=0&&p.crystals<=20&&cost(p)<=budget;
}
export const wandStats=p=>({power:32,speed:1.25,range:16,life:500,mana:120+p.crystals*10});
export const energy=(item,now)=>Math.min(item.mana,(item.energy??item.mana)+Math.max(0,now-(item.manaAt??now))*.012);
export function chooseHits(s,targets){
 const centers=targets.filter(t=>t.distance<=s.range&&t.dot>=.5).sort((a,b)=>b.dot-a.dot||a.distance-b.distance).slice(0,s.count);
 const hits=new Set(centers);
 let last=centers[0];
 for(let i=0;last&&i<s.chain;i++){
   const d=t=>last.point.distanceTo(t.point);
   last=targets.filter(t=>!hits.has(t)&&d(t)<=14).sort((a,b)=>d(a)-d(b))[0];
   if(last)hits.add(last);
 }
 const direct=[...hits];
 if(s.radius)for(const c of direct)for(const t of targets)if(c.point.distanceTo(t.point)<=s.radius)hits.add(t);
 return {direct,hits:[...hits]};
}