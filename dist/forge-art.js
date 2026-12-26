// Original faceted illustrations for the fantasy collectibles.
export function relic(kind){
 if(kind==='capsule')return `<g transform="rotate(-14)" stroke="#261a3b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
 <path fill="#473369" d="M-58 36H22L-9 128H-56L-42 68Z"/><path fill="#f780a3" d="M-50 77L-23 83L-32 116H-57Z"/>
 <path fill="#ac87ff" d="M32-9H103V49H32Z"/><rect x="84" y="-21" width="24" height="80" rx="9" fill="#ffe260"/>
 <path fill="#92effb" d="M-72-8A64 64 0 1 1 42-9Z"/>
 <circle fill="#79ffc4" cx="-48" cy="-34" r="18"/><circle fill="#ffbb37" cx="11" cy="-32" r="18"/>
 <path fill="#ff83b7" d="M-40-49L-52-91Q-54-111-38-101L-24-74L-19-107Q-14-124-4-109L-4-67Q15-44-6-35H-37Z"/>
 <path stroke="#321e46" d="M-34-57V-53M-16-59V-55"/><path stroke="#fff" fill="none" d="M-60-71Q-49-99-27-102"/>
 <path fill="#ff5c91" d="M-93-12L58-20L67 52L-88 66Z"/><path fill="#ffeec1" d="M-98-14L60-24L62-5L-96 5Z"/>
 <circle cx="-25" cy="31" r="28" fill="#563375"/><circle cx="-25" cy="31" r="20" fill="#ffb238"/>
 <rect x="-50" y="23" width="50" height="14" rx="6" fill="#fffbb9" transform="rotate(-30 -25 30)"/>
 <path stroke="#fff2af" stroke-width="9" d="M21 14H43M24 30H35"/>
 </g>`;
 if(kind==='factory')return `<g transform="rotate(19)" stroke="#0d2031" stroke-width="5" stroke-linejoin="round">
 <path fill="#37546e" d="M-39 43L-15 42L-28 133L-75 121Z M29 29H62L76 96L34 103Z"/>
 <path fill="#78a6be" d="M-61 19L-45-108L27-132L74 5Z"/>
 <path fill="#162941" d="M-53-83L-44-127L32-142L45-98Z M-79-35L50-62L96-17L83 51L-46 79L-99 36Z"/>
 <path fill="#f6ad3e" d="M-76-18L45-46L72-11L-64 17Z M-68 24L76-5L69 34L-45 58Z"/>
 <path stroke="#68ffe1" stroke-width="9" d="M-22-104L-27-68 M7-111L11-76 M-58 108L-36 115"/>
 <circle r="42" cy="16" fill="#20344b" stroke="#add5df"/><path fill="#61f6c9" d="M0-13L24 1V29L0 44L-24 29V1Z"/><circle cy="16" r="10" fill="#f4ffff"/></g>`;
 if(kind==='magnet')return `<g transform="rotate(28)" stroke-linejoin="round" stroke="#10283d" stroke-width="5">
 <path fill="#38658a" d="M-12-45H12V128H-12Z"/><path stroke="#73faff" d="M0-34V68"/>
 <path fill="#ffac43" d="M-18 71H18V88H-18Z M-19 119H19V137H-19Z"/>
 <path fill="#204262" d="M-99-95L-72-118H72L99-95V-33L68-11H-68L-99-33Z"/>
 <path fill="#8ab9dd" d="M-107-106H-74V-21H-107Z M74-106H107V-21H74Z"/>
 <path fill="none" stroke="#ffb645" stroke-width="9" d="M-53-96V-34M53-96V-34"/>
 <path fill="#0d233c" stroke="#50efff" d="M-33-78L0-101L33-78V-48L0-25L-33-48Z"/>
 <path stroke="none" fill="#afffff" d="M8-92L-17-60H-3L-10-36L18-69H4Z"/>
 <path fill="#5dfbff" d="M-88 4L-62 15L-81 29Z M77 14L95 28L66 38Z M-66 57L-47 40L-39 62Z"/></g>`;
 if(kind==='chicken')return `<g transform="rotate(16)" stroke="#7b341d" stroke-linejoin="round" stroke-width="3">
 <path fill="#ff8729" d="M-24 87L-30 122 -54 135 -28 133 -15 142 -9 115 -6 86 M12 80L14 126 44 140 34 125 56 121 24 111 31 85"/>
 <path fill="#f14432" d="M-24 -107Q-42 -152 -18 -140L-9 -123Q-6 -162 9 -148L13 -125Q42 -155 28 -109Z"/>
 <path fill="#ffcc28" d="M-17 -50C-81 -76 -34 -139 6 -122Q58 -118 42 -76L17 -50 19 4Q68 12 50 72C32 133 -61 111 -52 43Q-47 12 -15 6Z"/>
 <path fill="#f64b32" d="M-22 -36L22 -38 24 -26 -21 -24Z"/>
 <path fill="#ff9a13" d="M-41 27Q-70 75 -32 89L-32 73 -14 80Q-4 49 -41 27Z"/>
 <g fill="#fffcec"><circle cx="-18" cy="-97" r="17"/><circle cx="19" cy="-99" r="18"/></g>
 <g fill="#321d36" stroke="none"><circle cx="-12" cy="-92" r="6"/><circle cx="23" cy="-106" r="6"/></g>
 <ellipse cy="-68" rx="24" ry="19" fill="#ff7730"/><ellipse cy="-68" rx="14" ry="14" fill="#48172e"/>
 <path stroke="#fff09d" stroke-width="6" stroke-linecap="round" fill="none" d="M-8 -16V2 M27 26Q46 47 32 67"/>
 <path stroke="#ffe574" stroke-width="6" fill="none" d="M58 -99L84 -116 M60 -76L100 -70 M-59 -87L-92 -98"/>
 </g>`;

 if(kind==='bow')return `<g transform="rotate(19)" stroke-linejoin="round">
 <path d="M-45 -133L-94 0 -45 133" fill="none" stroke="#99ffff" stroke-width="2"/>
 <g fill="#51448b" stroke="#ffe296" stroke-width="3">
 ${[1,-1].map(d=>'<g transform="scale(1 '+d+')"><path d="M27 0 Q16 -55 -33 -94 L-46 -139 -15 -112 -17 -99 42 -72 31 -53 59 -34 44 0Z"/><path d="M37 -15L15 -69 -30 -106 31 -78 52 -29Z" fill="#65edff" stroke="none"/><path d="M-36 -111L-64 -103 -42 -126Z" fill="#ffc458"/><path d="M-6 -73L-31 -63 -20 -42 -10 -62Z" fill="#95faff"/></g>').join('')}
 </g><path d="M-101 0H101" stroke="#e6ffff" stroke-width="5"/>
 <path d="M-97 0L-112 -17 -77 -9 -66 0 -77 9 -112 17Z M116 0L69 -19 83 0 69 19Z" fill="#8ffaff" stroke="#fef0af" stroke-width="3"/>
 <path d="M32 -32L42 -10 68 0 42 9 32 32 21 10 -4 0 21 -10Z" fill="#ffd165" stroke="#fff4ce" stroke-width="3"/>
 <path d="M32 -15L45 0 32 15 19 0Z" fill="#32d5e8"/></g>`;
 if(kind==='dragon')return `<g transform="rotate(24)" stroke-linejoin="round">
 <path d="M-9 -44 L-5 125 0 146 6 124 9 -44Z" fill="#193032" stroke="#ffd075" stroke-width="4"/>
 <path d="M0 -38V123" stroke="#8dffdb" stroke-width="3"/>
 <path d="M-8 108 Q34 80 0 64T4 20Q57 -12 0 -40T-37 -99L-55 -132 -15 -111 0 -139 15 -111 55 -132 37 -99 Q53 -46 0 -40" fill="none" stroke="#ffb542" stroke-width="10"/>
 <path d="M-32 -107L0 -122 32 -107 12 -68 0 -57 -13 -68Z" fill="#257764" stroke="#ffe19b" stroke-width="3"/>
 <path d="M-25 -101L-5 -91 -16 -90 M25 -101L5 -91 16 -90" fill="white"/>
 ${['#ffdb42','#64fa85','#52dfff','#ff6738','#e29f61'].map((c,i)=>'<circle cx="'+((i-2)*21)+'" cy="'+(-42-Math.abs(i-2)*9)+'" r="9" stroke="#fff3d2" stroke-width="2" fill="'+c+'"/>').join('')}</g>`;
 if(kind==='wand')return `<g transform="rotate(29)" stroke-linejoin="round">
 <path d="M-9 -46 L-5 128 0 142 5 128 9 -46Z" fill="#39255f" stroke="#fbd489" stroke-width="4"/>
 <path d="M0 -27V115" stroke="#be8cff" stroke-width="4"/>
 <path d="M-15 80H14M-14 100H13M-16 -23H16" stroke="#ffcb69" stroke-width="7"/>
 <g transform="translate(0 -84)"><circle r="48" stroke="#ffe391" fill="#291751" stroke-width="5"/>
 <ellipse rx="66" ry="24" stroke="#65fbff" fill="none" transform="rotate(36)" stroke-width="4"/>
 <ellipse rx="66" ry="24" stroke="#e59aff" fill="none" transform="rotate(-36)" stroke-width="4"/>
 <path d="M0 -45L23 0 0 45 -23 0Z" fill="#c07aff" stroke="white" stroke-width="3"/><path d="M0 -42L0 42 -21 0Z" fill="#78faff"/>
 <circle cy="-56" r="8" fill="#fff0ad"/></g></g>`;
 if(kind==='jiang')return `<g stroke-linejoin="round">
  <ellipse cy="135" rx="76" ry="10" fill="#21152c" opacity=".5"/>
  <path d="M-34 65H34L38 122H5L0 80 -5 122H-38Z" fill="#312c50"/>
  <path d="M-39 110H-8V132H-55Q-56 117-39 110M39 110H8V132H55Q56 117 39 110" fill="#211c35" stroke="#d99159" stroke-width="4"/>
  <path d="M-43 10Q0-7 43 10L55 89 0 74 -55 89Z" fill="#534178" stroke="#ffc675" stroke-width="4"/>
  <path d="M-39 11L0 78 39 11Z" fill="#fff1c4"/><path d="M-56 16L-12 79 -48 72 M56 16L12 79 48 72" fill="#312849"/>
  <path d="M-36 12L36 37V7L-36 37Z" fill="#ff6944"/><circle cy="22" r="9" fill="#ffca58"/>
  <circle cy="-34" r="54" fill="#ffcc71" stroke="#ffecaa" stroke-width="5"/>
  <path d="M-30 -35q9-14 18 0M12-35q9-14 18 0M-16-18q16 17 32 0" stroke="#37283f" stroke-width="6" stroke-linecap="round" fill="none"/>
  <circle cx="21" cy="-35" r="18" stroke="#fff2ad" fill="#7bf9fb" fill-opacity=".22" stroke-width="4"/>
  <g transform="rotate(-7 0 -80)"><path d="M-42-67L-54-134Q0-149 54-134L42-67Z" fill="#332849" stroke="#ffda77" stroke-width="4"/>
  <path d="M-45-95H45L43-73H-43Z" fill="#cc553c"/><ellipse cy="-72" rx="73" ry="10" fill="#43315d" stroke="#ffcd65" stroke-width="4"/>
  <path d="M0-109L13-89 0-72 -13-89Z" fill="#74fff3"/></g>
  <path d="M-44 25L-75 63M44 24L83 35" stroke="#382d53" stroke-width="21" stroke-linecap="round"/>
  <path d="M77 124L94-18" stroke="#ffc853" stroke-width="9"/><circle cx="95" cy="-27" r="17" fill="#64fbde" stroke="#fff2b4" stroke-width="5"/>
  <g fill="#fff6da"><circle cx="-75" cy="63" r="14"/><circle cx="87" cy="35" r="14"/></g>
 </g>`;
 const colors=kind==='rush'?['#caffdf','#37fba5','#117b76']:kind==='mirror'?['#acfff1','#3ddacd','#1b638a']:kind==='rain'?['#fff49e','#ffab3e','#bd443c']:kind==='comet'?['#95f7ff','#2bb8ff','#224895']:kind==='orbit'?['#ffafff','#ab55ee','#542281']:kind==='spear'?['#69eacf','#2796a3','#144e69']:kind==='sword'?['#a8baff','#6579da','#323777']:['#ffb15c','#e46037','#882456'];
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
 }else if(kind==='rush'){
   g+=crystal(22,-154,-84,52,15);
   for(const s of [-1,1])g+='<g transform="scale('+s+' 1)">'+
     shape('M7 56L27 7L59 -33L46 25L18 58Z','#108378')+
     shape('M13 46L59 -33L37 20Z','#87ffd0')+
     shape('M30 -55L43 -80L35 -42L26 -30Z','#f4ff9a')+
     shape('M50 -58L80 -112L61 -54L45 -36Z','#36eba1')+
     shape('M17 52L70 18L46 58L0 69Z','#ffd570')+'</g>';
   g+=shape('M0 27L17 51L0 76L-17 51Z','#10505b')+shape('M0 36L9 51L0 65L-9 51Z','#85ffbc');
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
 if(pattern==='capsule')return icon('capsule');
 if(pattern==='factory')return icon('factory');
 if(pattern==='magnet')return icon('magnet');
 if(pattern==='chicken')return icon('chicken');
 if(pattern==='bow')return icon('bow');
 if(pattern==='dragon')return icon('dragon');
 if(pattern==='magic')return icon('wand');
 if(pattern==='summon')return icon('jiang');
 if(pattern==='mirror')return '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M32 5L44 19 32 33 20 19Z M32 33V38L13 42 M32 38L51 42 M13 42L21 51 13 60 5 51Z M51 42L59 51 51 60 43 51Z"/><path d="M26 20L33 13M30 24L37 17"/></svg>';
 if(pattern==='rain')return '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="currentColor" fill="none" stroke-width="2"><ellipse cx="32" cy="48" rx="27" ry="9"/><ellipse cx="32" cy="48" rx="11" ry="4"/><path d="M32 8V42M26 31L32 42 38 31M14 15V34M9 26L14 34 19 26M50 15V34M45 26L50 34 55 26"/></g></svg>';
 if(pattern==='throw')return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="10" cy="23" r="5" fill="currentColor"/><path d="M12 23Q42 21 54 48" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="4 3"/><path d="M42 43L56 52 56 37Z" fill="currentColor"/><path d="M4 55H60" stroke="#ffffff55" stroke-width="2"/></svg>';
 const shape=pattern==='spin'?'<circle cx="32" cy="32" r="26"/>':
   (pattern==='sweep'||pattern==='rush')?'<path d="M6 32a26 26 0 0 1 52 0Z"/>':'<path d="M29 32V12H26L32 5 38 12H35V32Z"/>';
 return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#ffffff55" stroke-dasharray="3 4"/><g stroke="currentColor" stroke-width="1.8" fill="currentColor" fill-opacity=".25">'+shape+'</g><circle cx="32" cy="32" r="7" fill="#201c29"/><path d="M32 25L37 36 32 34 27 36Z" fill="white"/></svg>';
}
export function workshop(kind){
 const color={capsule:'#ff74ad',factory:'#ffbd59',rush:'#5dffad',magnet:'#58edff',spear:'#60f7d3',sword:'#9aabff',great:'#ff9a49',orbit:'#eb8dff',comet:'#56dcff',rain:'#ffcc58',mirror:'#64ffde',jiang:'#ffc768',wand:'#ba8cff',dragon:'#6efabd',bow:'#7edfff',chicken:'#ffde51'}[kind];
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
 ${dust}<g transform="${kind==='chicken'?'translate(302 209) scale(.78)':kind==='jiang'?'translate(302 209) scale(.89)':'translate(280 177)'}"><g class="${kind==='jiang'?'':'floating'}">${relic(kind)}</g></g>
 </svg>`;
}
