import {faces,feet,interval,price,total,kings,spin,mergeAll,petName} from './capsule-state.js';

function portrait(head,foot,crown){
 const color=faces[head]?.[2]??'#ccbfff';
 const ears=[
   '<rect x="-30" y="-68" width="18" height="52" rx="9" transform="rotate(-13 -21 -42)"/><rect x="12" y="-68" width="18" height="52" rx="9" transform="rotate(13 21 -42)"/>',
   '<circle cx="-23" cy="-28" r="15"/><circle cx="23" cy="-28" r="15"/>',
   '<path d="M-53 18L-24-13L-7-35L-23-59Q13-55 16-27L53 18L26 14H-29Z"/>'
 ][head]??'';
 const mouth=[
   '<circle cx="-39" cy="9" r="14" fill="#ff486b"/><circle cx="39" cy="9" r="14" fill="#ff486b"/><path d="M-5 0L0 5L5 0Z" fill="#402749"/>',
   '<ellipse cy="6" rx="17" ry="14" fill="#ffc449"/><ellipse cy="6" rx="11" ry="8" fill="#523443"/>',
   '<path d="M-17 7V-3Q-23-12 0-11Q23-12 17-3V12H-17Z" fill="#ffe5a6" stroke="#b55931"/>'
 ][head]??'<text y="10" text-anchor="middle" font-size="42" fill="#352848" stroke="none" font-weight="900">?</text>';
 const legs=[
   '<rect x="-29" y="22" width="58" height="14" rx="6" fill="#aa81f4"/><circle cx="-18" cy="40" r="8" fill="#ffcb4c"/><circle cx="18" cy="40" r="8" fill="#ffcb4c"/>',
   '<path d="M-12 24L12 29L-12 34L12 39L-12 44" fill="none" stroke="#ffe66e" stroke-width="6"/><rect x="-21" y="45" width="42" height="8" rx="4" fill="#f9b744"/>',
   '<ellipse cy="28" rx="47" ry="12" fill="#7d7eff"/><path stroke="#74ffde" d="M-28 29H28M-18 43H18M-9 50H9"/>'
 ][foot]??'<path d="M-38 27A38 30 0 0 0 38 27Z" fill="#f5f1ff"/>';
 return `<svg viewBox="-60 -74 120 134" aria-hidden="true"><g stroke="#281d41" stroke-width="3.4" stroke-linejoin="round" fill="${color}">${legs}${ears}<ellipse cy="-4" rx="40" ry="33"/><ellipse cy="9" rx="29" ry="16" fill="#fff6db" stroke="none"/>${head<0?'':'<path stroke-width="7" stroke-linecap="round" d="M-18-15v4M18-15v4"/>'}${mouth}${crown?'<path d="M-18-35L-23-55L-10-49L0-65L10-49L23-55L18-35Z" fill="#ffd35a"/>':''}</g></svg>`;
}
export function capsulePanel(save,resume,arrived){
 const el=document.createElement('section');
 el.id='capsuleModal';el.className='modal';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','怪兽扭蛋厂');
 document.getElementById('modalBackdrop').append(el);
 let line,showResult=false;
 const choices=(key,label,options)=>'<div class="egg-options"><strong>'+label+'</strong>'+[['随机','不加价'],...options].map(([name,hint,c],i)=>{
   const active=line[key]===i-1;
   return `<button data-key="${key}" data-i="${i-1}" style="--tone:${c??'#ffe08b'}" aria-pressed="${active}"><b>${name}</b><small>${hint}</small></button>`;
 }).join('')+'</div>';
 function draw(){
   const d=line,net=d.network,k=d.last,n=total(d);
   const result=showResult&&k>=0,head=result?Math.floor(k%9/3):d.face,foot=result?k%3:d.foot;
   const preview=result?petName(k):(feet[foot]?.[0]??'随机底盘')+' × '+(faces[head]?.[0]??'随机怪兽');
   const pets=d.counts.map((qty,j)=>qty?`<div>${portrait(Math.floor(j%9/3),j%3,j>=9)}<span>${petName(j)}</span><b>× ${qty}</b></div>`:'').join('');
   const y=el.scrollTop;
   el.innerHTML=`<div class="egg-head"><div><small>第 ${d.floor+1} 层　 /　已扭 ${net.draws} 颗</small><h2>怪兽扭蛋厂</h2></div>
    <div><b>零件　${net.scrap}</b><small>击败 +3　每 5 秒 +1</small></div><button data-key="exit">返回战场　F</button></div>
    <div class="egg-deck">
     <div class="egg-bay"><small>${result?(k>=9?'合成成功！':'刚刚扭出'):'下颗扭蛋'}</small>${portrait(head,foot,result&&k>=9)}<b>${preview}</b>
     <button data-key="spin" ${net.scrap<price(d)?'disabled':''}>${net.scrap<price(d)?'零件不足':'立刻扭一颗'}　−${price(d)}</button></div>
     <div class="egg-combos"><p>锁定配件</p><small>基础费用 1 零件，每锁一项再加 1。选择后自动保存。</small>
     ${choices('face','头部',faces)}${choices('foot','底盘',feet)}
     <div class="egg-actions"><button data-key="auto" aria-pressed="${d.auto}">${d.auto?'✓ 自动扭蛋':'手动扭蛋'} · ${interval} 秒 / 颗</button><button data-key="merge" aria-pressed="${d.merge}">${d.merge?'✓ 同款三合一':'不合成，留长队'}</button></div>
     <small>3 只同款合成 1 只皇冠巨兽，攻击变为 4 倍。关闭合成可以拉更长的火车。</small></div>
    </div>
    <div class="egg-roster"><p>随行 ${n} 只　·　皇冠 ${kings(d)} 只</p><small>至少 3 只按 G 发车，追撞 8 秒。换层时带走全队，原厂新扭出的怪兽留在原层。</small>
      <div class="egg-list">${pets||'<small>返回战场自动出蛋，或点「立刻扭一颗」。</small>'}</div>
      <small>${Object.keys(net.sites).map(f=>'第 '+(+f+1)+' 层 · '+total(net.lines[f])+' 只 '+(net.lines[f].auto?'自动':'手动')).join('　 /　 ')}</small>
    </div>`;
   el.scrollTop=y;
 }
 el.onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   const key=b.dataset.key;
   if(key==='exit'){resume();return;}
   showResult=false;
   if(key==='spin'){
     const k=spin(line);if(k<0)return;
     showResult=true;arrived(k);
   }else if(key==='auto')line.auto=!line.auto;
   else if(key==='merge'){line.merge=!line.merge;mergeAll(line);}
   else if(key==='face'||key==='foot')line[key]=Number(b.dataset.i);
   save();draw();
 };
 return {el,open(d){line=d;showResult=d.last>=0;el.hidden=false;draw();el.scrollTop=0;}};
}