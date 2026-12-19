import {sides} from './canal-state.js';
const paths={3:'M50 -2V19Q50 50 81 50H102',6:'M102 50H81Q50 50 50 81V102',12:'M50 102V81Q50 50 19 50H-2',9:'M-2 50H19Q50 50 50 19V-2',5:'M50 -2V102',10:'M-2 50H102'};
const sprout=`<path fill="#227349" d="M0 13V0Q-16 2-17-12-1-13 1-2 4-15 17-14 17 0 4 1v12Z"/><path stroke="#79ba3e" fill="none" stroke-width="2.5" d="M-12-9-1 0M12-10 3 0"/>`;
const berry=`<path fill="#ed4335" d="M-14-2C-17-15 17-15 14-2Q11 12 0 17-12 12-14-2"/><path fill="#17683c" d="M0-10Q-11-17-15-10l10 2-6 6L0-6l9 4-4-6 11-3Q9-15 3-11L4-17h-5Z"/><path stroke="#ffe998" stroke-width="2.5" stroke-linecap="round" d="M-7 0v1M1-1v1M7 1v1M-2 7v1"/>`;
const melon=`<circle r="15" fill="#277644"/><path stroke="#9cd546" stroke-width="4" fill="none" d="M0-14v28M5-13q11 13 0 26M-5-13q-11 13 0 26"/><path stroke="#d6ee74" d="M-8-9l-2 4" stroke-width="3" stroke-linecap="round"/>`;
export const fruitName=f=>f==='melon'?'西瓜':'草莓';
const pathStarts={3:1,6:2,12:4,9:8,5:1,10:8};
export function tileArt(mask,water,bed,width){
 const size=18+width*1.6,d=paths[mask];
 const free=sides.filter(side=>!(mask&side));
 const x=free.includes(8)?22:78,y=free.includes(1)?22:78;
 return `<svg viewBox="0 0 100 100" aria-hidden="true">
 <path stroke="#6da544" stroke-linecap="round" stroke-width="4" d="m16 82-3-5m10 4 1-7m54-50-3-5m9 5 2-6" opacity=".68"/>
 <g fill="none" stroke-linejoin="round">
 <path d="${d}" stroke="#daac6a" stroke-width="${size+12}"/>
 <path d="${d}" stroke="#88583d" stroke-width="${size+4}"/>
 <path d="${d}" stroke="${water?'#148cae':'#ad7750'}" stroke-width="${size}"/>
 ${water?`<path d="${d}" stroke="#42d5e8" stroke-width="${size-5}"/><path d="${d}" class="foam" style="animation-direction:${water===pathStarts[mask]?'normal':'reverse'}" stroke="#ccffff" stroke-width="4" stroke-linecap="round"/>`:''}
 </g>${bed?`<g transform="translate(${x} ${y}) scale(.94)"><circle r="19" fill="${water?'#ebffae':'#fff5c8'}" stroke="${water?'#348353':'#d59a4a'}" stroke-width="3"/>${sprout}</g>`:''}</svg>`;
}
export function fieldArt(fruit,wet,ripe){
 return `<svg viewBox="0 0 90 59" aria-hidden="true">
 <rect x="2" y="15" width="86" height="43" rx="10" fill="${wet?'#59803d':'#986b41'}"/>
 <rect x="2" y="11" width="86" height="42" rx="10" fill="${wet?'#92c456':'#d7a963'}"/>
 <path d="M14 24H76M14 39H76" stroke="${wet?'#648b36':'#b7814e'}" stroke-width="9" stroke-linecap="round"/>
 ${[19,45,71].map((x,i)=>`<g transform="translate(${x} ${i===1?34:23}) scale(${ripe?1.04:wet?.86:.63})" opacity="${wet?1:.56}">${ripe?(fruit==='melon'?melon:berry):sprout}</g>`).join('')}</svg>`;
}
export function gateArt(inlet,on){
 return `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="17" fill="${on?'#1a96ab':'#527953'}"/>
 ${inlet?'<path fill="#bbffff" d="M18 5C14 11 9 16 9 21a9 9 0 1 0 18 0C27 16 21 10 18 5"/><path d="M13 21q0 4 4 5" stroke="#fff" stroke-width="3" fill="none"/>':'<path d="M8 18h19m-9-9 9 9-9 9" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>'}</svg>${inlet?'泉眼':'出口'}`;
}
