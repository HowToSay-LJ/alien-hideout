// Original faceted illustrations for the fantasy collectibles.
export function relic(kind){
 const colors=kind==='mirror'?['#acfff1','#3ddacd','#1b638a']:kind==='rain'?['#fff49e','#ffab3e','#bd443c']:kind==='comet'?['#95f7ff','#2bb8ff','#224895']:kind==='orbit'?['#ffafff','#ab55ee','#542281']:kind==='spear'?['#69eacf','#2796a3','#144e69']:kind==='sword'?['#a8baff','#6579da','#323777']:['#ffb15c','#e46037','#882456'];
 const [a,b,c]=colors;
 const shape=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>';
 const crystal=(w,tip,shoulder,base,end)=>[
  shape('M0 '+tip+' L'+w+' '+shoulder+' '+end+' '+base+' 0 '+(base+11)+' Z',b),
  shape('M0 '+tip+' L-'+w+' '+shoulder+' -'+end+' '+base+' 0 '+(base+11)+' Z',a),
  shape('M0 '+tip+' L-'+w+' '+shoulder+' -'+end+' '+base+' -'+(w-6)+' '+(shoulder+4)+' Z','#f7fff6'),
  shape('M0 '+tip+' L'+w+' '+shoulder+' '+end+' '+base+' '+(w-7)+' '+(shoulder+5)+' Z',c),
  shape('M0 '+(shoulder-16)+' L5 '+(base-19)+' 0 '+(base+6)+' -5 '+(base-19)+' Z',c)
 ].join('');
 const base=kind==='spear'?-53:52;
 let g='<g transform="rotate(32)">';
 g+=shape('M-8 '+base+'H8 V131 L0 146 -8 131Z','#3e2839');
 g+=shape('M-8 '+base+'H-3V133H-8Z','#ba7455');
 for(let y=base+6;y<128;y+=15)g+=shape('M-9 '+y+'l18 -7v5l-18 7Z','#ffc760');
 g+=shape('M0 148L-14 130 0 117 14 130Z','#ffbd54')+shape('M0 144L0 124 9 130Z',c);
 if(kind==='spear'){
   g+=crystal(29,-160,-96,-56,9);
   for(const m of [-1,1])g+='<g transform="scale('+m+' 1)">'+shape('M6 -57L33 -83 23 -51 10 -39Z','#c09548')+shape('M8 -55L33 -83 16 -52Z','#ffec91')+'</g>';
 }else if(kind==='mirror'){
   for(const side of [-1,1])g+='<g transform="scale('+side+' 1)">'+
     shape('M25 24L48 -107 64 -72 45 4Z','#27889d')+
     shape('M25 24L48 -107 49 -47Z','#9affee')+
     shape('M48 -107L64 -72 49 -47Z','#ebfffc')+
     shape('M7 54L70 8 57 43 22 65Z','#cc813e')+
     shape('M7 54L70 8 49 36Z','#fff2a0')+'</g>';
   g+=crystal(27,-160,-87,48,10)+shape('M0 -132L6 -63 0 22 -6 -63Z','#ffffff');
   g+=shape('M-20 -43L-4 -49 0 -68 4 -49 20 -43 4 -39 0 -20 -4 -39Z','#fffbe0');
 }else if(kind==='rain'){
   for(const side of [-1,1])g+='<g transform="scale('+side+' 1)">'+
     shape('M8 49L59 -62 51 12 16 66Z','#ff9a45')+
     shape('M19 42L59 -62 35 20Z','#fff2a0')+
     shape('M57 0L84 -53 74 -9 61 16Z','#ffe281')+
     shape('M38 -82L48 -109 55 -84 46 -68Z','#ffdd67')+'</g>';
   g+=crystal(28,-164,-72,48,10);
   g+=shape('M0 -81L9 -48 0 -4 -9 -48Z','#fff9cc')+
      shape('M-68 10L0 45 68 10 48 55 0 68 -48 55Z','#ea5834')+
      shape('M-68 10L0 45 68 10 33 44 0 53 -33 44Z','#ffed8f');
 }else if(kind==='comet'){
   g+=crystal(38,-155,-31,55,13);
   for(const m of [-1,1])g+='<g transform="scale('+m+' 1)">'+
    shape('M10 52L68 -18 57 27 20 68 0 60Z','#1b508d')+
    shape('M17 47L68 -18 42 35 23 49Z','#b2fcff')+
    shape('M19 50L42 35 68 -18 56 15Z','#42ceff')+
    shape('M0 58L69 26 47 55 14 72Z','#ffc86c')+
    shape('M17 59L69 26 44 38Z','#fffbdf')+
    shape('M54 -65L59 -87 64 -65 59 -52Z','#ceffff')+'</g>';
   g+=shape('M0 -110L9 -23 0 5 -9 -23Z','#fff9ea');
 }else if(kind==='orbit'){
   // A pair of crescent shards orbit a violet crystal.
   for(const rot of [0,180]){
     g+='<g transform="translate(0 -35) rotate('+rot+')">'+
       shape('M-87 30Q-124 -84 0 -108L60 -99Q-71 -72 -87 30Z',c)+
       shape('M-91 6Q-105 -92 6 -107L60 -99Q-49 -99 -91 6Z',a)+
       shape('M-87 30L-76 -30 -24 -70 8 -70Q-69 -39 -87 30Z',b)+
       shape('M-91 6L-83 -50 -47 -84 -75 -45Z','#fff7e0')+
       shape('M-69 -63L-54 -49 -36 -68 -54 -81Z','#ffca63')+
       shape('M-63 -64L-54 -55 -44 -66 -54 -75Z','#fff5ca')+'</g>';
   }
   g+=crystal(29,-162,-55,55,12)+shape('M0 -144L5 -50 0 9 -5 -50Z','#fff5ff');
   g+=shape('M-53 19L0 44 53 19 34 55 0 67 -34 55Z','#d78743')+
     shape('M-53 19L0 44 53 19 31 44 0 55 -31 44Z','#ffeda4');
 }else{
   const heavy=kind==='great';
   g+=heavy?crystal(48,-145,-99,55,39):crystal(21,-154,-103,52,17);
   for(const m of [-1,1])g+='<g transform="scale('+m+' 1)">'+
     (heavy?shape('M17 51L28 -50 39 -21 30 41Z',c)+shape('M24 39L30 -17 34 0 30 36Z','#ffd674'):'')+
     shape('M0 48L38 37 59 14 54 55 10 71 0 67Z','#9b5140')+
     shape('M0 43L38 34 59 14 50 45 0 61Z','#ffcb67')+
     shape('M0 43L38 34 59 14 40 40 0 50Z','#fff3ae')+
     shape('M9 50L21 36 12 12 0 28Z','#ffad54')+'</g>';
 }
 g+='<g transform="translate(0 '+base+')">'+shape('M0 -24L21 -1 0 23 -21 -1Z','#ffe58d')+shape('M0 -17L13 -1 0 15 -13 -1Z',c)+shape('M0 -13L10 -2 0 8 -10 -2Z',a)+shape('M0 -13L0 0 -10 -2Z','#ffffff')+'</g></g>';
 return g;
}
export function icon(kind){
 return '<svg viewBox="-132 -155 264 310" aria-hidden="true">'+relic(kind)+'</svg>';
}
export function patternIcon(pattern){
 if(pattern==='mirror')return '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M32 5L44 19 32 33 20 19Z M32 33V38L13 42 M32 38L51 42 M13 42L21 51 13 60 5 51Z M51 42L59 51 51 60 43 51Z"/><path d="M26 20L33 13M30 24L37 17"/></svg>';
 if(pattern==='rain')return '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="currentColor" fill="none" stroke-width="2"><ellipse cx="32" cy="48" rx="27" ry="9"/><ellipse cx="32" cy="48" rx="11" ry="4"/><path d="M32 8V42M26 31L32 42 38 31M14 15V34M9 26L14 34 19 26M50 15V34M45 26L50 34 55 26"/></g></svg>';
 if(pattern==='throw')return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="10" cy="23" r="5" fill="currentColor"/><path d="M12 23Q42 21 54 48" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="4 3"/><path d="M42 43L56 52 56 37Z" fill="currentColor"/><path d="M4 55H60" stroke="#ffffff55" stroke-width="2"/></svg>';
 const shape=pattern==='spin'?'<circle cx="32" cy="32" r="26"/>':
   pattern==='sweep'?'<path d="M6 32a26 26 0 0 1 52 0Z"/>':'<path d="M29 32V12H26L32 5 38 12H35V32Z"/>';
 return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#ffffff55" stroke-dasharray="3 4"/><g stroke="currentColor" stroke-width="1.8" fill="currentColor" fill-opacity=".25">'+shape+'</g><circle cx="32" cy="32" r="7" fill="#201c29"/><path d="M32 25L37 36 32 34 27 36Z" fill="white"/></svg>';
}
export function workshop(kind){
 const color={spear:'#60f7d3',sword:'#9aabff',great:'#ff9a49',orbit:'#eb8dff',comet:'#56dcff',rain:'#ffcc58',mirror:'#64ffde'}[kind];
 let ticks='',rocks='',dust='';
 for(let i=0;i<48;i++)ticks+='<path transform="rotate('+i*7.5+')" d="M0 -147v'+(i%6===0?13:i%2===0?7:4)+'" stroke="#fdd39f" stroke-width="'+(i%6===0?3:1)+'"/>';
 for(let i=0;i<13;i++){
   const x=i*47-40,y=235+(i*83)%74;
   rocks+='<path d="M'+x+' 360v-'+(360-y)+'l28 -28 27 14v141Z" fill="'+(i%2?'#2c273c':'#3b2d42')+'"/><path d="M'+x+' '+y+'l28 -28 27 14 -34 19Z" fill="#563a4b"/>';
 }
 for(let i=0;i<52;i++)dust+='<rect class="ember" x="'+(i*113%568)+'" y="'+(i*59%335+20)+'" width="'+(2+i%3)+'" height="'+(2+i%3)+'" fill="'+(i%4?'#ffc379':'#fff4ce')+'" style="animation-delay:-'+(i*.321)+'s"/>';
 return `<svg viewBox="0 0 560 410" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
 <linearGradient id="night" x2="0" y2="1"><stop stop-color="#131628"/><stop offset=".5" stop-color="#492e49"/><stop offset=".86" stop-color="#ed6735"/><stop offset="1" stop-color="#ffcd61"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="${color}" stop-opacity=".44"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
 <linearGradient id="metal" x2=".8" y2=".7"><stop stop-color="#f8ac66"/><stop offset=".4" stop-color="#985748"/><stop offset="1" stop-color="#39293a"/></linearGradient>
 </defs>
 <path fill="url(#night)" d="M0 0H560V410H0Z"/>
 <path fill="#301f39" d="M0 256V62L122 218 174 157 259 258 374 189 424 205 560 42V300Z" opacity=".6"/>
 ${rocks}
 <g transform="translate(280 181)"><circle r="190" fill="url(#halo)"/>
 <g fill="none" stroke="#ffddb0" opacity=".4"><circle r="151"/><circle r="129" stroke-dasharray="2 9"/><path d="M0 -135L135 0 0 135 -135 0Z" opacity=".35"/>${ticks}</g></g>
 <path fill="#f6883e" d="M0 313L154 323 328 312 560 330V410H0Z"/>
 <path fill="#ffdb76" d="M0 327L169 337 40 338 273 362 0 347ZM560 334L378 344 527 353 304 370 560 358Z"/>
 <path fill="#211d31" d="M0 280L64 294 93 346 214 382 360 379 483 342 525 286 560 283V410H0Z"/>
 <path fill="#392638" d="M0 343L149 369 235 402H0ZM560 349L442 366 364 410H560Z"/>
 <g transform="translate(280 334)">
 <path d="M-133 -3H133L101 25H79L65 45 98 66V79H-98V66L-65 45 -79 25H-101Z" fill="#1a192b"/>
 <path d="M-132 -3H0V28L-79 25H-101Z" fill="#653c42"/>
 <path d="M-132 -3L-84 -17H84L132 -3 0 10Z" fill="url(#metal)" stroke="#ffbf68" stroke-width="2"/>
 <ellipse cy="-2" rx="73" ry="7" fill="#180d21" opacity=".66"/>
 <path d="M-105 13L0 24 105 13 100 19 0 32 -100 19Z" fill="#ff8b40"/>
 <path d="M0 53L-22 27 0 8 22 27Z" fill="#ffc362"/><path d="M0 44L-13 27 0 15 13 27Z" fill="#5c3542"/><path d="M0 36L-6 27 0 20 6 27Z" fill="${color}"/>
 </g>
 ${dust}<g transform="translate(280 177)"><g class="floating">${relic(kind)}</g></g>
 </svg>`;
}
