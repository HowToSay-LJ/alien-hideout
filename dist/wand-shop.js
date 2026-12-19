import {book,spell,fee,cost,wandStats,spells} from './wand.js';
export const summary=p=>'魔力上限 '+wandStats(p).mana+' · '+spells(p).map(s=>s.name).join('、');
export const catalog=()=>book.map(b=>'<p><b style="color:'+b.color+'">'+b.name+' · '+b.cost+' 点</b>　'+spell([b.id]).mana+' 魔力<br>'+spell([b.id]).desc+'</p>').join('');
export function wandPanel(el,draft,budget,busy,refresh){
 const p=draft.points,left=budget-cost(p),sel=draft.selection??=[];
 el.innerHTML='<div class="wandShop"></div>';
 const root=el.firstChild;
 function line(label){
   const row=document.createElement('div');root.append(row);
   if(label)row.textContent=label;else row.className='wandGrid';
   return row;
 }
 function button(row,label,fn,disabled=false,on=false,color=''){
   const b=document.createElement('button');row.append(b);b.disabled=disabled||busy;
   b.textContent=label;b.style.color=color;b.setAttribute('aria-pressed',on);
   b.onclick=()=>{fn();refresh();};
 }
 line('魔力 '+wandStats(p).mana+' / 320　每秒恢复 12　·　剩余点数完成后清零');
 const mana=line();
 button(mana,'−10 上限',()=>p.crystals--,!p.crystals||p.pairs.some(ids=>spell(ids).mana>wandStats(p).mana-10));
 button(mana,'+10 上限 · 5 点',()=>p.crystals++,left<5||p.crystals>=20);
 line('① 购买魔法 · 再点退回，相关融合也会退点');
 const tabs=line(),page=draft.page??0;
 for(let i=0;i<6;i++)button(tabs,book[i*6].name,()=>draft.page=i,false,page===i);
 const list=line();
 for(const b of book.slice(page*6,page*6+6)){
   const known=p.known.includes(b.id),s=spell([b.id]);
   button(list,(known?'✓ ':'')+b.name+' · '+b.cost+' 点\n'+s.desc+' · 耗魔 '+s.mana,()=>{
     if(!known)p.known.push(b.id);
     else{
       p.known=p.known.filter(i=>i!==b.id);
       p.pairs=p.pairs.filter(ids=>!ids.includes(b.id));
       draft.selection=sel.filter(i=>i!==b.id);
     }
   },!known&&left<b.cost,known,b.color);
 }
 line('② 任选两招或更多 · 已选 '+sel.length+' / '+p.known.length+' · 保留单招');
 const group=line();
 button(group,'全选 · 全部融合',()=>draft.selection=[...p.known].sort((a,b)=>a-b),p.known.length<2);
 button(group,'清空选择',()=>draft.selection=[],!sel.length);
 const owned=line();
 for(const i of p.known)button(owned,book[i].name,()=>{
   draft.selection=sel.includes(i)?sel.filter(x=>x!==i):[...sel,i].sort((a,b)=>a-b);
 },false,sel.includes(i));
 if(sel.length>=2){
   const s=spell(sel),price=fee(...sel),exists=p.pairs.some(ids=>String(ids)===String(sel));
   const extra=Math.max(0,Math.ceil((s.mana-wandStats(p).mana)/10));
   line(s.name+' · '+s.desc+' · 耗魔 '+s.mana);
   if(extra)line('需要提升魔力上限 '+extra*10+' 点，另需 '+extra*5+' 挑战点。');
   button(line(),exists?'已融合':'融合 · '+price+' 点'+(price>left?'（差 '+(price-left)+' 点）':''),()=>{
     p.pairs.push([...sel]);draft.selection=[];
   },exists||price>left||extra>0);
 }
 if(p.pairs.length)line('已融合 · 点击拆分退点');
 for(const [i,pair] of p.pairs.entries()){
   const s=spell(pair);
   button(line(),s.name+' · 退 '+fee(...pair)+' 点\n'+s.desc+' · 耗魔 '+s.mana,()=>p.pairs.splice(i,1),false,true);
 }
}