const themes=[
 {name:'林间营地',props:['tree','bench','fence','rock'],species:['wood','pinecone','sprout']},
 {name:'月湾码头',props:['pool','platform','car','bench'],species:['shell','iceblade','machine']},
 {name:'矿区前哨',props:['rock','house','platform','fence'],species:['mineral','geode','machine']},
 {name:'山顶花园',props:['tree','platform','pool','house'],species:['mushroom','curledleaf','sprout']}
];
const titles=['探路','巡查','搜救'];
function generate(tier){
 const seed=crypto.getRandomValues(new Uint32Array(1))[0],id=crypto.randomUUID();
 return {id,seed,tier,version:2,active:false};
}
export function specialInfo(job){
 const theme=themes[job.seed%themes.length],floors=1+job.tier,count=floors*(3+((job.seed>>>6)%3));
 const rule=job.version>=2?(job.seed>>>12)%4:0;
 const rules=['常规搜索','限时搜索','精打细算','无提示追踪'];
 return {name:theme.name+' · '+titles[job.tier]+' '+job.id.slice(0,4).toUpperCase(),theme,floors,count,rule:rules[rule],
  reward:25+job.tier*45+count*3+(rule?15:0),ammo:count+(rule===2?2:5+job.tier),
  seconds:rule===1?50+floors*35:85+floors*50,hints:rule===3?0:1+job.tier};
}
export function specialTrade(w,a){
 if(a.type==='openSpecialBoard'){
  if(w.specialBoard)return false;
  w.specialBoard=titles.map((_,i)=>generate(i));return true;
 }
 const index=w.specialBoard?.findIndex(j=>j.id===a.id)??-1;
 if(index<0)return false;
 const job=w.specialBoard[index];
 if(a.type==='acceptSpecial'&&!job.active){job.active=true;return true;}
 if(a.type==='winSpecial'&&job.active){
  const {count,reward,name}=specialInfo(job);
  if(!Array.isArray(a.found)||new Set(a.found.filter(n=>Number.isInteger(n)&&n>=0&&n<count)).size!==count)return false;
  const next=generate(job.tier);
  w.coins+=reward;w.lastSpecial={id:job.id,name,reward,next:next.id};
  w.specialBoard[index]=next;return {coins:reward,next:specialInfo(next).name};
 }
 return false;
}
export const specialSaveKey=id=>'alien-hideout:special-run:'+id;
export function readSpecialSave(id){
 try{return JSON.parse(localStorage.getItem(specialSaveKey(id)));}catch{return null;}
}
export function buildSpecialMap(job){
 const info=specialInfo(job),objects=[];let seed=job.seed;
 const freshLayout=job.version>=2;
 if(freshLayout)for(const c of job.id)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const pick=a=>a[Math.floor(random()*a.length)];
 const add=(group,type,x,z,y,floor,angle=0)=>objects.push({id:job.id+'-'+objects.length,group,type,x,z,y,floor,scale:1,angle});
 const cols=freshLayout?3+Math.floor(random()*3):3,rows=freshLayout?3+Math.floor(random()*2):3;
 const stepX=freshLayout?12+Math.floor(random()*6):14,stepZ=freshLayout?11+Math.floor(random()*5):11;
 const width=freshLayout?cols*stepX+4:48,depth=freshLayout?rows*stepZ+4:40;
 for(let f=0;f<info.floors;f++){
  const cells=freshLayout?Array.from({length:rows*cols},(_,i)=>[
   (i%cols-(cols-1)/2)*stepX+(random()-.5)*3,(Math.floor(i/cols)-(rows-1)/2)*stepZ+(random()-.5)*3
  ]):[[-15,-10],[-1,-10],[14,-10],[-15,1],[0,1],[14,1],[-14,12],[0,12],[14,12]];
  for(let i=cells.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
  if(freshLayout){
   for(const skill of ['radar','thermal']){
    const [x,z]=cells.pop();add('box',skill,x,z,0,f);
   }
  }
  const theme=freshLayout&&f>0?pick(themes):info.theme;
  for(const [i,[cx,cz]] of cells.entries()){
   if(freshLayout&&i>=info.count/info.floors&&random()<.28)continue;
   const x=cx+random()*2-1,z=cz+random()*2-1,type=pick(theme.props);
   add('prop',type,x,z,0,f,freshLayout?Math.round(random()*180-90):0);
   if(i<info.count/info.floors){
    const roof=type==='platform'?2.18:type==='house'?5.32:0;
    const side=freshLayout&&random()<.5?-1:1;
    add('alien',pick(theme.species),x+side*(roof?1:2.1),z+(roof?0.6:2.8),roof,f,random()*120-60);
    objects[objects.length-1].hint='看看'+({platform:'平台顶上',house:'屋顶',rock:'岩石旁边',pool:'水池边缘',car:'车旁',bench:'长椅旁边',fence:'围栏旁边',tree:'树下'}[type])+'。';
   }
  }
  if(!freshLayout){add('box','radar',-8,7,0,f);add('box','thermal',8,-4,0,f);}
 }
 return {id:job.id,name:info.name,special:true,width,depth,floors:info.floors,ammo:info.ammo,seconds:info.seconds,hints:info.hints,
  boxLimit:2*info.floors,limits:{radar:info.floors,thermal:info.floors},objects};
}
