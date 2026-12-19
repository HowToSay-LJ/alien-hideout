// One clock per sword and mission. The next interval uses the new rate.
export function rushState(run,item){
 return (run.rushBlades??={})[item.id]??={cuts:0,wear:0,wait:0};
}
export const rate=(s,item)=>item.speed+s.cuts/10;
export const rushReach=(s,item)=>item.range+Math.min(93,8+Math.floor(10*Math.log2(Math.max(1,rate(s,item)/5))));
export function rushLabel(s,item){
 const v=rate(s,item);
 return '无限加速剑 · '+(v<1e7?v.toLocaleString('zh-CN',{minimumFractionDigits:1,maximumFractionDigits:2}):v.toExponential(3))+' 剑/秒 · 追击 '+rushReach(s,item)+' 米 · 耐久 '+item.durability+' · 按住左键或 K';
}
export function advanceRush(s,item,dt,held){
 if(!held){s.wait=Math.max(0,s.wait-dt);return 0;}
 s.wait-=dt;
 let n=0;
 while(s.wait<=0){
   const v=rate(s,item);
   if(v<1000){
     s.cuts++;n++;
     const interval=1/rate(s,item);
     s.wait+=interval;s.wear+=interval;
   }else{
     // Integrate the reciprocal intervals with the midpoint rule.
     // Cost per frame stays constant even beyond millions of swings.
     const count=1+Math.floor((v+.05)*10*Math.expm1(-s.wait*.1));
     const interval=10*Math.log1p(count/((v+.05)*10));
     s.cuts+=count;n+=count;s.wear+=interval;
     s.wait=Math.max(0,s.wait+interval);
     break;
   }
 }
 return n;
}
export function restoreRush(saved){
 const result={};
 for(const [id,s] of Object.entries(saved??{})){
   if(/^[a-zA-Z0-9-]{1,80}$/.test(id)&&Number.isInteger(s?.cuts)&&s.cuts>=0&&s.cuts<1e60&&Number.isFinite(s.wear)&&s.wear>=0&&s.wear<1.25&&Number.isFinite(s.wait)&&s.wait>=0&&s.wait<=.21)
     result[id]={cuts:s.cuts,wear:s.wear,wait:s.wait};
 }
 return result;
}