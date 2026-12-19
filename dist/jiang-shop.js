import {slots,school,jiangGear,kitCost,kitStats,gearName,gearPrices,skills,skillText,controlCost} from './jiang-kit.js';

const labels={power:'攻击',speed:'攻速',life:'攻击上限',range:'技能射程',stride:'移动速度',mana:'魔力上限'};
const units={power:'',speed:'/秒',life:'次',range:'米',stride:'米/秒',mana:''};
export function kitSummary(p){
 const names=slots.filter(k=>p[k]).map(k=>gearName(k,p[k]));
 if(p.control)names.push('心灵操控');
 names.push(...p.skills.map(id=>skills[id].name));
 return names.join(' · ');
}
export function kitPanel(area,draft,budget,busy,refresh){
 const p=draft.points,v=kitStats(p),left=budget-kitCost(p);
 let section=area.dataset.section||'gear',filter=area.dataset.school||'special';
 area.innerHTML='';
 function row(parent,cls){
   const div=document.createElement('div');div.className=cls;parent.append(div);return div;
 }
 function button(parent,label,selected,disabled,click){
   const b=document.createElement('button');b.innerHTML=label;
   b.setAttribute('aria-pressed',String(selected));b.disabled=busy||disabled;
   b.onclick=()=>{click();refresh();};parent.append(b);
 }
 const tabs=row(area,'kitTabs');
 button(tabs,'装备调整',section==='gear',false,()=>area.dataset.section='gear');
 button(tabs,'技能商店 · '+Object.keys(skills).length+' 种',section==='skill',false,()=>area.dataset.section='skill');
 const load=row(area,'loadout');
 load.textContent='已花 '+kitCost(p)+' / '+budget+' 点　·　已装备 '+p.skills.length+' 个战斗技能，数量不限';
 if(section==='gear'){
   for(const k of slots){
     const block=row(area,'gearLine');
     const {slot,values}=jiangGear[k];
     block.innerHTML='<div><b>'+slot+'</b><small>'+labels[k]+' '+v[k]+units[k]+'</small></div>';
     for(const [i,n] of gearPrices.entries()){
       button(block,gearName(k,n)+'<small>'+values[i]+units[k]+' · '+(n?n+'点':'免费')+'</small>',p[k]===n,n>left+p[k],()=>p[k]=n);
     }
   }
   return;
 }
 const control=row(area,'controlOffer');
 button(control,'<b>心灵操控　'+(p.control?'已学 · 退回':'5 点')+'</b><small>U 接管消耗 10 魔力 · [ 和 ] 翻页 · Z / X / F 施放</small>',p.control,!p.control&&left<controlCost,()=>p.control=!p.control);
 if(p.skills.length){
   const equipped=row(area,'kitSlots');
   let active=0;
   p.skills.forEach((id,i)=>{
     button(equipped,(skills[id].passive?'被动':++active)+' · '+skills[id].name+' ×',true,false,()=>p.skills.splice(i,1));
   });
   equipped.scrollTop=equipped.scrollHeight;
 }
 const kinds=row(area,'kitSchools');
 for(const [type,[tag,color]] of Object.entries(school)){
   button(kinds,'<span style="color:'+color+'">'+tag+'</span>',filter===type,false,()=>area.dataset.school=type);
 }
 const list=row(area,'skillList');
 for(const s of Object.values(skills).filter(s=>s.type===filter)){
   const i=p.skills.indexOf(s.id),on=i>=0;
   button(list,'<b>'+s.name+'</b><strong>'+(on?'退回 ':'')+s.cost+' 点</strong><small>'+skillText(s,v)+'</small>',on,!on&&s.cost>left,()=>on?p.skills.splice(i,1):p.skills.push(s.id));
 }
}
